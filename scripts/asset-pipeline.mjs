#!/usr/bin/env node
/**
 * UNFLATTEN — Local Asset Pipeline
 * Zero-dependency Node ESM + ImageMagick 7 (magick) utility for:
 *  - optimize       : convert & resize images to crisp WebP / PNG
 *  - clean-rgba     : defringe native RGBA or chroma-key fallback (#FF00FF / #00FF00 / custom)
 *  - verify-alpha   : render dark/light/checkerboard QA strip for visual alpha check
 *  - extract-cutouts: snap NB3 segmentation map to flat RGB IDs, write seg.png/seg.json & tight cutouts
 *  - diff-mask      : compute exact pixel-diff mask + untouched % between consecutive edit chain frames
 *  - build-manifest : scan public/assets/ and emit public/assets/manifest.json
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PROJECT_ROOT = path.resolve(import.meta.dirname, "..");
const ASSETS_DIR = path.join(PROJECT_ROOT, "public", "assets");

function runMagick(args, inputBuffer = null) {
  return execFileSync("magick", args, {
    input: inputBuffer ?? undefined,
    maxBuffer: 256 * 1024 * 1024,
  });
}

function identifyImage(filePath) {
  const out = runMagick(["identify", "-format", "%w %h %[channels] %[opaque]", filePath])
    .toString("utf8")
    .trim();
  const [w, h, channels, opaque] = out.split(/\s+/);
  return {
    width: Number(w),
    height: Number(h),
    channels,
    hasAlpha: channels.includes("a") && opaque.toLowerCase() !== "true",
    bytes: fs.statSync(filePath).size,
  };
}

function readRGBA(filePath, width, height) {
  const args = [filePath];
  if (width && height) {
    args.push("-resize", `${width}x${height}!`);
  }
  args.push("-alpha", "on", "-depth", "8", "rgba:-");
  return runMagick(args);
}

function writeRGBA(buffer, width, height, outPath, extraArgs = []) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  runMagick(
    ["-size", `${width}x${height}`, "-depth", "8", "rgba:-", ...extraArgs, outPath],
    buffer,
  );
}

function parseFlags(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        flags[k] = true;
      } else {
        flags[k] = next;
        i++;
      }
    }
  }
  return flags;
}

function hexToRgb(hex) {
  const h = hex.replace(/^#/, "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

/**
 * Dilate RGB color from opaque neighbors into transparent pixels (alpha=0)
 * to eliminate dark/white bilinear-filtering fringes in WebGL/CSS.
 */
function bleedTransparentRgb(buf, w, h, passes = 4) {
  const cur = Buffer.from(buf);
  const next = Buffer.from(buf);
  const alphaKnown = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (cur[i * 4 + 3] > 24) alphaKnown[i] = 1;
  }

  for (let p = 0; p < passes; p++) {
    const nextKnown = new Uint8Array(alphaKnown);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        if (alphaKnown[idx]) continue;
        let r = 0, g = 0, b = 0, cnt = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= w) continue;
            const nIdx = ny * w + nx;
            if (alphaKnown[nIdx]) {
              r += cur[nIdx * 4];
              g += cur[nIdx * 4 + 1];
              b += cur[nIdx * 4 + 2];
              cnt++;
            }
          }
        }
        if (cnt > 0) {
          next[idx * 4] = Math.round(r / cnt);
          next[idx * 4 + 1] = Math.round(g / cnt);
          next[idx * 4 + 2] = Math.round(b / cnt);
          nextKnown[idx] = 1;
        }
      }
    }
    cur.set(next);
    alphaKnown.set(nextKnown);
  }
  // Preserve original alpha channel
  for (let i = 0; i < w * h; i++) {
    cur[i * 4 + 3] = buf[i * 4 + 3];
  }
  return cur;
}

/**
 * Chroma-key removal fallback with green-excess alpha & spill suppression + 1px edge choke.
 * Designed for zero-halo extraction from JPEG/PNG chroma plates (#00FF00 or #FF00FF).
 */
function chromaKeyRGBA(buf, w, h, keyRgb, tolLow = 45, tolHigh = 105) {
  const out = Buffer.from(buf);
  const [kr, kg, kb] = keyRgb;
  const isMagenta = kr > 200 && kg < 60 && kb > 200;
  const isGreen = kg > 200 && kr < 60 && kb < 60;

  if (isGreen) {
    // 1. Green-excess matte: immune to JPEG chroma subsampling & luminance shifts
    const alpha = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const o = i * 4;
      const r = out[o], g = out[o + 1], b = out[o + 2];
      const maxRB = Math.max(r, b);
      const excess = g - maxRB;
      if (excess >= 52) {
        alpha[i] = 0;
      } else if (excess > 18) {
        alpha[i] = Math.round(((52 - excess) / (52 - 18)) * 255);
      } else {
        alpha[i] = 255;
      }
    }
    // 2. Soft 1px alpha choke (min of 3x3 cross) to eliminate 1px JPEG fringe
    const choked = new Uint8Array(alpha);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (alpha[idx] === 0) continue;
        const m = Math.min(
          alpha[idx],
          alpha[idx - 1],
          alpha[idx + 1],
          alpha[idx - w],
          alpha[idx + w],
        );
        if (m < 255) {
          choked[idx] = Math.round(alpha[idx] * 0.35 + m * 0.65);
          if (choked[idx] < 24) choked[idx] = 0;
        }
      }
    }
    // 3. Despill any pixel within 3px of transparent background
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const o = idx * 4;
        out[o + 3] = choked[idx];
        if (choked[idx] === 0) continue;
        // Check if near edge (within 3px of alpha < 250)
        let nearEdge = choked[idx] < 255;
        if (!nearEdge) {
          outer: for (let dy = -3; dy <= 3; dy++) {
            const ny = y + dy;
            if (ny < 0 || ny >= h) continue;
            for (let dx = -3; dx <= 3; dx++) {
              const nx = x + dx;
              if (nx < 0 || nx >= w) continue;
              if (choked[ny * w + nx] < 200) { nearEdge = true; break outer; }
            }
          }
        }
        if (nearEdge) {
          const r = out[o], g = out[o + 1], b = out[o + 2];
          const limit = Math.max(r, b);
          if (g > limit) {
            out[o + 1] = limit;
          }
        }
      }
    }
    return bleedTransparentRgb(out, w, h, 4);
  }

  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    let r = out[o], g = out[o + 1], b = out[o + 2];
    const dist = Math.hypot(r - kr, g - kg, b - kb);
    if (dist <= tolLow) {
      out[o + 3] = 0;
    } else if (dist < tolHigh) {
      const t = (dist - tolLow) / (tolHigh - tolLow);
      out[o + 3] = Math.round(t * 255);
      if (isMagenta) {
        const avgRB = Math.min(r, b);
        const spill = Math.max(0, avgRB - g);
        out[o] = Math.max(0, Math.round(r - spill * (1 - t) * 0.7));
        out[o + 2] = Math.max(0, Math.round(b - spill * (1 - t) * 0.7));
      }
    } else {
      out[o + 3] = 255;
      if (isMagenta && r > g + 70 && b > g + 70 && Math.abs(r - b) < 40) {
        const spill = Math.min(r, b) - g;
        out[o] = Math.max(0, Math.round(r - spill * 0.35));
        out[o + 2] = Math.max(0, Math.round(b - spill * 0.35));
      }
    }
  }
  return bleedTransparentRgb(out, w, h, 4);
}

function cmdOptimize(flags) {
  const { src, out, width, height, quality = "90", lossless } = flags;
  if (!src || !out) throw new Error("optimize requires --src and --out");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const args = [src];
  if (width && height) {
    args.push("-filter", "Lanczos", "-resize", `${width}x${height}^`, "-gravity", "center", "-extent", `${width}x${height}`);
  } else if (width) {
    args.push("-filter", "Lanczos", "-resize", `${width}x`);
  }
  if (out.endsWith(".webp")) {
    if (lossless) {
      args.push("-define", "webp:lossless=true");
    } else {
      args.push("-quality", String(quality), "-define", "webp:method=6");
    }
  } else if (out.endsWith(".png")) {
    args.push("-strip", "PNG32:" + out);
    runMagick(args);
    console.log(JSON.stringify({ out, ...identifyImage(out) }));
    return;
  }
  args.push("-strip", out);
  runMagick(args);
  console.log(JSON.stringify({ out, ...identifyImage(out) }));
}

function cmdCleanRgba(flags) {
  const { src, out, width, height, chroma, tolLow = "45", tolHigh = "105", trim } = flags;
  if (!src || !out) throw new Error("clean-rgba requires --src and --out");
  const info = identifyImage(src);
  const w = width ? Number(width) : info.width;
  const h = height ? Number(height) : info.height;
  let rgba = readRGBA(src, width ? w : null, height ? h : null);

  let mode = "native-alpha";
  if (chroma) {
    mode = `chroma-key(${chroma})`;
    rgba = chromaKeyRGBA(rgba, w, h, hexToRgb(chroma), Number(tolLow), Number(tolHigh));
  } else {
    // Check if actually transparent; if almost all pixels opaque, warn
    let transCount = 0;
    for (let i = 0; i < w * h; i++) {
      if (rgba[i * 4 + 3] < 245) transCount++;
    }
    if (transCount / (w * h) < 0.01) {
      console.warn(`WARNING: ${src} has <1% transparent pixels (opaque). Pass --chroma if chroma-keying is needed.`);
    }
    // Remove tiny stray dust (alpha < 10 -> 0) and bleed RGB into transparent pixels
    for (let i = 0; i < w * h; i++) {
      if (rgba[i * 4 + 3] < 10) rgba[i * 4 + 3] = 0;
    }
    rgba = bleedTransparentRgb(rgba, w, h, 4);
  }

  let minX = w, minY = h, maxX = -1, maxY = -1, opaquePixels = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = rgba[(y * w + x) * 4 + 3];
      if (a > 12) {
        opaquePixels++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (trim && maxX >= minX) {
    const pad = 2;
    const x0 = Math.max(0, minX - pad);
    const y0 = Math.max(0, minY - pad);
    const x1 = Math.min(w - 1, maxX + pad);
    const y1 = Math.min(h - 1, maxY + pad);
    const tw = x1 - x0 + 1;
    const th = y1 - y0 + 1;
    const cropped = Buffer.alloc(tw * th * 4);
    for (let y = 0; y < th; y++) {
      rgba.copy(cropped, y * tw * 4, ((y0 + y) * w + x0) * 4, ((y0 + y) * w + x0 + tw) * 4);
    }
    writeRGBA(cropped, tw, th, out, ["-strip"]);
    console.log(JSON.stringify({
      out, mode, width: tw, height: th,
      bbox: [x0, y0, tw, th],
      opaquePct: Number(((opaquePixels / (w * h)) * 100).toFixed(2)),
    }));
  } else {
    writeRGBA(rgba, w, h, out, ["-strip"]);
    console.log(JSON.stringify({
      out, mode, width: w, height: h,
      bbox: maxX >= minX ? [minX, minY, maxX - minX + 1, maxY - minY + 1] : [0, 0, 0, 0],
      opaquePct: Number(((opaquePixels / (w * h)) * 100).toFixed(2)),
    }));
  }
}

function cmdVerifyAlpha(flags) {
  const { src, out } = flags;
  if (!src || !out) throw new Error("verify-alpha requires --src and --out");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  // Create a 3-up strip: dark (#14151A), light (#F6F1E4), and checkerboard
  runMagick([
    "(", src, "-resize", "640x360", "-background", "#14151A", "-flatten", ")",
    "(", src, "-resize", "640x360", "-background", "#F6F1E4", "-flatten", ")",
    "(", "-size", "640x360", "pattern:checkerboard", "(", src, "-resize", "640x360", ")", "-composite", ")",
    "+append", out,
  ]);
  console.log(JSON.stringify({ out, verified: src }));
}

/**
 * Snap NB3 color segmentation map to exact target RGB colors, clean small speckles,
 * emit lossless seg.png + seg.json + tight RGBA cutouts from hero.
 */
function cmdExtractCutouts(flags) {
  const { hero, seg, config, outSeg, outJson, outDir, holeFill = "cutouts/hole-fill.webp" } = flags;
  if (!hero || !seg || !config || !outSeg || !outJson || !outDir) {
    throw new Error("extract-cutouts requires --hero --seg --config --outSeg --outJson --outDir");
  }
  const cfg = JSON.parse(fs.readFileSync(config, "utf8"));
  const heroInfo = identifyImage(hero);
  const w = heroInfo.width;
  const h = heroInfo.height;
  const heroBuf = readRGBA(hero, w, h);
  const segBuf = readRGBA(seg, w, h);

  // Palette entries: [{ id, label, chip, sourceHex, targetHex }]
  const bgRgb = hexToRgb(cfg.backgroundHex || "#000000");
  const objects = cfg.objects.map((o) => ({
    ...o,
    srcRgb: hexToRgb(o.sourceHex || o.targetHex),
    dstRgb: hexToRgb(o.targetHex),
    maxDist: o.maxDist ?? 85,
  }));

  // Assign each pixel to object index (0..N-1) or -1 (background)
  const labels = new Int16Array(w * h).fill(-1);
  for (let i = 0; i < w * h; i++) {
    const r = segBuf[i * 4];
    const g = segBuf[i * 4 + 1];
    const b = segBuf[i * 4 + 2];
    const bgDist = Math.hypot(r - bgRgb[0], g - bgRgb[1], b - bgRgb[2]);
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let k = 0; k < objects.length; k++) {
      const obj = objects[k];
      if (obj.roi) {
        const px = i % w;
        const py = (i - px) / w;
        const [rx, ry, rw, rh] = obj.roi;
        if (px < rx || px > rx + rw || py < ry || py > ry + rh) continue;
      }
      const [sr, sg, sb] = obj.srcRgb;
      const d = Math.hypot(r - sr, g - sg, b - sb);
      if (d < bestDist && d <= obj.maxDist) {
        bestDist = d;
        bestIdx = k;
      }
    }
    if (bestIdx >= 0 && bestDist < bgDist * 1.15) {
      labels[i] = bestIdx;
    }
  }

  // Majority-filter 3x3 once to remove 1px edge speckles between regions
  const cleanLabels = new Int16Array(labels);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const center = labels[idx];
      let same = 0;
      const counts = new Map();
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const v = labels[(y + dy) * w + (x + dx)];
          if (v === center) same++;
          counts.set(v, (counts.get(v) || 0) + 1);
        }
      }
      if (same <= 2) {
        let topV = center, topC = 0;
        for (const [v, c] of counts) {
          if (c > topC) { topV = v; topC = c; }
        }
        cleanLabels[idx] = topV;
      }
    }
  }

  // Write crisp flat-RGB seg.png (background = #000000 alpha 0 or 255)
  const segOutBuf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const k = cleanLabels[i];
    if (k >= 0) {
      const [dr, dg, db] = objects[k].dstRgb;
      segOutBuf[i * 4] = dr;
      segOutBuf[i * 4 + 1] = dg;
      segOutBuf[i * 4 + 2] = db;
      segOutBuf[i * 4 + 3] = 255;
    } else {
      segOutBuf[i * 4] = 0;
      segOutBuf[i * 4 + 1] = 0;
      segOutBuf[i * 4 + 2] = 0;
      segOutBuf[i * 4 + 3] = 255;
    }
  }
  writeRGBA(segOutBuf, w, h, outSeg, ["-strip", "-define", "png:color-type=2"]);

  fs.mkdirSync(outDir, { recursive: true });
  const manifestObjects = [];

  for (let k = 0; k < objects.length; k++) {
    const obj = objects[k];
    let minX = w, minY = h, maxX = -1, maxY = -1, count = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (cleanLabels[y * w + x] === k) {
          count++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (count < 200) {
      console.warn(`Skipping ${obj.id}: only ${count} pixels matched`);
      continue;
    }
    const pad = 2;
    const x0 = Math.max(0, minX - pad);
    const y0 = Math.max(0, minY - pad);
    const x1 = Math.min(w - 1, maxX + pad);
    const y1 = Math.min(h - 1, maxY + pad);
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;

    // Build smooth 1px anti-aliased alpha from 3x3 neighborhood of binary mask
    const cutBuf = Buffer.alloc(bw * bh * 4);
    for (let y = 0; y < bh; y++) {
      const sy = y0 + y;
      for (let x = 0; x < bw; x++) {
        const sx = x0 + x;
        const hi = (sy * w + sx) * 4;
        const ci = (y * bw + x) * 4;
        cutBuf[ci] = heroBuf[hi];
        cutBuf[ci + 1] = heroBuf[hi + 1];
        cutBuf[ci + 2] = heroBuf[hi + 2];
        if (cleanLabels[sy * w + sx] === k) {
          // Check if border pixel for smooth edge
          let neighbors = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const ny = sy + dy, nx = sx + dx;
              if (ny >= 0 && ny < h && nx >= 0 && nx < w && cleanLabels[ny * w + nx] === k) {
                neighbors++;
              }
            }
          }
          cutBuf[ci + 3] = neighbors >= 7 ? 255 : Math.round((neighbors / 9) * 255);
        } else {
          cutBuf[ci + 3] = 0;
        }
      }
    }
    const bled = bleedTransparentRgb(cutBuf, bw, bh, 3);
    const cutPath = path.join(outDir, `${obj.id}.png`);
    writeRGBA(bled, bw, bh, cutPath, ["-strip"]);

    manifestObjects.push({
      id: obj.id,
      label: obj.label,
      chip: obj.chip || "NATIVE RGBA",
      colorHex: obj.targetHex.toUpperCase(),
      rgb: obj.dstRgb,
      bbox: [x0, y0, bw, bh],
      normBbox: [
        Number((x0 / w).toFixed(5)),
        Number((y0 / h).toFixed(5)),
        Number((bw / w).toFixed(5)),
        Number((bh / h).toFixed(5)),
      ],
      cutoutFile: `cutouts/${obj.id}.png`,
      areaPct: Number(((count / (w * h)) * 100).toFixed(2)),
    });
  }

  const segJson = {
    width: w,
    height: h,
    holeFillFile: holeFill,
    objects: manifestObjects,
  };
  fs.mkdirSync(path.dirname(outJson), { recursive: true });
  fs.writeFileSync(outJson, JSON.stringify(segJson, null, 2) + "\n");
  console.log(JSON.stringify({ outSeg, outJson, objectCount: manifestObjects.length, objects: manifestObjects.map((o) => ({ id: o.id, areaPct: o.areaPct, bbox: o.bbox })) }, null, 2));
}

function cmdDiffMask(flags) {
  const { before, after, outMask, threshold = "22" } = flags;
  if (!before || !after || !outMask) throw new Error("diff-mask requires --before --after --outMask");
  const info = identifyImage(before);
  const w = info.width;
  const h = info.height;
  const aBuf = readRGBA(before, w, h);
  const bBuf = readRGBA(after, w, h);
  const thresh = Number(threshold);

  const rawMask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    const d = Math.hypot(
      aBuf[o] - bBuf[o],
      aBuf[o + 1] - bBuf[o + 1],
      aBuf[o + 2] - bBuf[o + 2],
    );
    rawMask[i] = d >= thresh ? 255 : 0;
  }

  // Write raw binary mask, then apply ImageMagick morphological Open + Close + soft 2px feather
  const tmpPng = outMask + ".tmp.png";
  fs.mkdirSync(path.dirname(outMask), { recursive: true });
  const rgbaMask = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const v = rawMask[i];
    rgbaMask[i * 4] = v;
    rgbaMask[i * 4 + 1] = v;
    rgbaMask[i * 4 + 2] = v;
    rgbaMask[i * 4 + 3] = 255;
  }
  writeRGBA(rgbaMask, w, h, tmpPng);

  runMagick([
    tmpPng,
    "-colorspace", "Gray",
    "-morphology", "Open", "Disk:2",
    "-morphology", "Close", "Disk:5",
    "-blur", "0x2",
    "-strip",
    outMask,
  ]);
  fs.unlinkSync(tmpPng);

  // Measure cleaned mask changed percentage
  const cleanMaskBuf = readRGBA(outMask, w, h);
  let changed = 0;
  for (let i = 0; i < w * h; i++) {
    if (cleanMaskBuf[i * 4] >= 128) changed++;
  }
  const changedPct = Number(((changed / (w * h)) * 100).toFixed(1));
  const untouchedPct = Number((100 - changedPct).toFixed(1));
  console.log(JSON.stringify({ outMask, changedPct, untouchedPct }));
}

function cmdBuildManifest(flags) {
  const metaPath = flags.meta || path.join(PROJECT_ROOT, "art", "asset-meta.json");
  const outPath = flags.out || path.join(ASSETS_DIR, "manifest.json");
  const meta = fs.existsSync(metaPath) ? JSON.parse(fs.readFileSync(metaPath, "utf8")) : {};

  const files = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(webp|png|jpg|jpeg)$/i.test(entry.name)) {
        const rel = path.relative(ASSETS_DIR, full).split(path.sep).join("/");
        const info = identifyImage(full);
        const m = meta[rel] || {};
        files.push({
          path: rel,
          act: m.act || rel.split("/")[0],
          width: info.width,
          height: info.height,
          bytes: info.bytes,
          hasAlpha: info.hasAlpha,
          nb3Feature: m.nb3Feature || "nano-banana-3",
          route: m.route || "local-placeholder",
          placeholder: m.placeholder !== undefined ? m.placeholder : true,
        });
      }
    }
  }
  walk(ASSETS_DIR);
  files.sort((a, b) => a.path.localeCompare(b.path));

  const totalBytes = files.reduce((s, f) => s + f.bytes, 0);
  const manifest = {
    project: "UNFLATTEN",
    world: "The Folded City",
    generatedAt: new Date().toISOString(),
    fileCount: files.length,
    totalBytes,
    files,
  };
  fs.writeFileSync(outPath, JSON.stringify(manifest, null, 2) + "\n");
  console.log(JSON.stringify({ outPath, fileCount: files.length, totalMB: Number((totalBytes / 1048576).toFixed(2)) }));
}

const [cmd, ...rest] = process.argv.slice(2);
const flags = parseFlags(rest);

switch (cmd) {
  case "optimize":
    cmdOptimize(flags);
    break;
  case "clean-rgba":
    cmdCleanRgba(flags);
    break;
  case "verify-alpha":
    cmdVerifyAlpha(flags);
    break;
  case "extract-cutouts":
    cmdExtractCutouts(flags);
    break;
  case "diff-mask":
    cmdDiffMask(flags);
    break;
  case "build-manifest":
    cmdBuildManifest(flags);
    break;
  default:
    console.error("Usage: asset-pipeline.mjs <optimize|clean-rgba|verify-alpha|extract-cutouts|diff-mask|build-manifest> [--flags]");
    process.exit(1);
}
