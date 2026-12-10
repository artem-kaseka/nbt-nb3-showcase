/**
 * UNFLATTEN, Opus cut (/?demo=opus&t=<sec>).
 *
 * 37.5 s, 128 BPM, full-bleed 1920x1080. Every frame is a pure function of time, drawn by the
 * WebGL2 compositor in ./opus/gl.js from the NB3 files in public/assets plus bundled type.
 */
import '../styles/demoOpus.css';
import { createCompositor, W, H, D } from './opus/gl.js';
import { BOX, DURATION, LANDINGS, RELEASES, SEC, SPB, T } from './opus/beats.js';
import { MOJI_HOVER, TRAY_Y, simulateTray, trayPose } from './opus/tray.js';

const C = {
  ink: '#14151A', cream: '#F6F1E4', cobalt: '#1B4DFF', vermilion: '#FF3B2F',
  gold: '#FFB81C', lantern: '#FFAA1D', hex: '#00C2A8',
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const tint = (h, k = 1) => [...rgb(h), k];

// ------------------------------------------------------------------ easing
const cl = (x) => Math.max(0, Math.min(1, x));
const mix = (a, b, k) => a + (b - a) * k;
const lin = (x) => x;
const outExpo = (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));
const inExpo = (x) => (x <= 0 ? 0 : 2 ** (10 * x - 10));
const inOutExpo = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 2 ** (20 * x - 10) / 2 : (2 - 2 ** (-20 * x + 10)) / 2);
const outCubic = (x) => 1 - (1 - x) ** 3;
const inCubic = (x) => x ** 3;
const inOut = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
const inOutSine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
const outBack = (x, k = 1.9) => 1 + (k + 1) * (x - 1) ** 3 + k * (x - 1) ** 2;
const EPS = 1e-4;
const on = (t, beat) => t >= T(beat) - EPS;
const seg = (t, beat, dur, e = lin) => e(cl((t - T(beat) + EPS) / dur));
const segS = (t, sec, dur, e = lin) => e(cl((t - sec + EPS) / dur));
const decay = (t, sec, rate) => (t < sec - EPS ? 0 : Math.exp(-(t - sec) * rate));
const prand = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

/** Chained tweens: each key eases every listed property from wherever the chain left it. */
function keys(t, start, list) {
  const v = { ...start };
  for (const [sec, dur, e, to] of list) {
    if (t < sec - EPS) break;
    const k = e(cl((t - sec) / dur));
    for (const p in to) v[p] = mix(v[p], to[p], k);
  }
  return v;
}

const FILES = {
  hero: 'hero/hero.webp', hole: 'cutouts/hole-fill.webp',
  l1: 'layers/layer-1.png', l2: 'layers/layer-2.png', l3: 'layers/layer-3.png', l4: 'layers/layer-4.png', l5: 'layers/layer-5.png',
  moji: 'cutouts/moji.png', postbox: 'cutouts/postbox.png', 'ticket-crate': 'cutouts/ticket-crate.png', 'soda-can': 'cutouts/soda-can.png',
  'paper-pinwheel': 'cutouts/paper-pinwheel.png', 'delivery-bike': 'cutouts/delivery-bike.png', 'enamel-sign': 'cutouts/enamel-sign.png',
  day: 'relight/day.webp', golden: 'relight/golden.webp', dusk: 'relight/dusk.webp', depth: 'perception/depth.webp', normal: 'perception/normal.webp',
  e0: 'edits/edit-0.webp', e1: 'edits/edit-1.webp', e2: 'edits/edit-2.webp', e3: 'edits/edit-3.webp', e4: 'edits/edit-4.webp', e5: 'edits/edit-5.webp', e6: 'edits/edit-6.webp',
  en: 'text/sign-en.webp', uk: 'text/sign-uk.webp', ja: 'text/sign-ja.webp', es: 'text/sign-es.webp', label: 'text/can-label.webp',
  m1: 'character/moji-1.webp', m2: 'character/moji-2.webp', m3: 'character/moji-3.webp', m4: 'character/moji-4.webp', m5: 'character/moji-5.webp',
  back: 'cards/card-back.webp', frame: 'cards/card-frame.png',
  tSplit: 'titles/title-split.webp', tLift: 'titles/title-lift.webp', tRelight: 'titles/title-relight.webp', tEdits: 'titles/title-edits.webp', tMoji: 'titles/title-moji.webp',
  paper: 'surfaces/paper-bg.webp', grain: 'surfaces/paper-grain.webp', hatch: 'surfaces/hole-hatching.webp', tray: 'surfaces/physics-tray.webp',
  ticket: 'finale/finale-backdrop.webp',
  iLantern: 'icons/icon-lantern.png', iSwatch: 'icons/icon-swatch.png', iStamp: 'icons/stamp-moji.png', iLayers: 'icons/icon-layers.png',
};
const MASKS = { k1: 'edits/masks/edit-1-mask.png', k5: 'edits/masks/edit-5-mask.png' };
const TILED = new Set(['paper', 'grain', 'hatch']);

async function loadImage(path) {
  const img = new Image();
  const baseUrl = (import.meta.env && import.meta.env.BASE_URL) || './';
  img.src = `${baseUrl}assets/${path.replace(/^\/+/, '').replace(/^assets\//, '')}`;
  await img.decode();
  return img;
}

export async function mountOpusDirector({ root, initialTime = 0 }) {
  document.documentElement.classList.add('is-opus-mode');
  root.innerHTML = '<canvas class="opus-canvas" role="img" aria-label="UNFLATTEN, 37-second motion reel"></canvas>';
  const canvas = root.querySelector('canvas');

  await Promise.all([
    document.fonts.load('700 200px "Space Grotesk"', 'UNFLATTEN'),
    document.fonts.load('700 40px "JetBrains Mono"', 'UNFLATTEN'),
    document.fonts.load('700 40px "JetBrains Mono"', 'РОЗГОРНУТИ Українська'),
  ]);
  await document.fonts.ready;

  const [imgs, masks] = await Promise.all([
    Promise.all(Object.entries(FILES).map(async ([k, p]) => [k, await loadImage(p)])),
    Promise.all(Object.entries(MASKS).map(async ([k, p]) => [k, await loadImage(p)])),
  ]);
  const G = createCompositor(canvas);
  const { q, cam, hud, project } = G;
  const X = {};
  for (const [k, img] of imgs) X[k] = G.texture(img, { repeat: TILED.has(k) });
  const M = Object.fromEntries(masks);

  // ---------------------------------------------------------------- masks for the edit outlines
  function canvasOf(w, h, fn) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    fn(c.getContext('2d', { willReadFrequently: true }));
    return c;
  }
  // can silhouette = row-filled union of the two NB3 diff masks, so the outline is one clean contour
  const canMask = G.texture(canvasOf(W, H, (x) => {
    x.drawImage(M.k1, 0, 0, W, H);
    x.globalCompositeOperation = 'lighten';
    x.drawImage(M.k5, 0, 0, W, H);
    const id = x.getImageData(0, 0, W, H);
    for (let y = 0; y < H; y++) {
      let a = -1, b = -1;
      for (let i = 0; i < W; i++) if (id.data[(y * W + i) * 4] > 128) { if (a < 0) a = i; b = i; }
      for (let i = 0; i < W; i++) {
        const v = a >= 0 && i >= a && i <= b && b - a > 60 ? 255 : 0;
        id.data.set([v, v, v, 255], (y * W + i) * 4);
      }
    }
    x.putImageData(id, 0, 0);
  }));
  const signMask = G.texture(canvasOf(W, H, (x) => {
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#fff'; x.beginPath(); x.roundRect(492, 64, 938, 224, 40); x.fill();
  }));

  // ---------------------------------------------------------------- type (bundled Fontsource faces)
  const cache = new Map();
  const memo = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };
  const meas = document.createElement('canvas').getContext('2d');
  const DISPLAY = (px) => `700 ${px}px "Space Grotesk"`;
  const MONO = (px) => `700 ${px}px "JetBrains Mono"`;

  /** Text trimmed to its ink box. */
  function text(str, font, color, track = 0) {
    return memo(`t|${str}|${font}|${color}|${track}`, () => {
      meas.font = font; meas.letterSpacing = `${track}px`;
      const m = meas.measureText(str);
      const l = Math.ceil(m.actualBoundingBoxLeft) + 3, r = Math.ceil(m.actualBoundingBoxRight) + 3;
      const a = Math.ceil(m.actualBoundingBoxAscent) + 3, d = Math.ceil(m.actualBoundingBoxDescent) + 3;
      return G.texture(canvasOf(l + r, a + d, (x) => {
        x.font = font; x.letterSpacing = `${track}px`; x.fillStyle = color; x.fillText(str, l, a);
      }));
    });
  }
  /** Display word fitted inside maxW x maxH. */
  function word(str, maxW, maxH, color) {
    return memo(`w|${str}|${maxW}|${maxH}|${color}`, () => {
      meas.font = DISPLAY(1000); meas.letterSpacing = '-30px';
      const m = meas.measureText(str);
      const w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft - 0;
      const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      const px = Math.floor(1000 * Math.min(maxW / w, maxH / h));
      return text(str, DISPLAY(px), color, -0.03 * px);
    });
  }
  /** Per-letter sprites with kerned positions, relative to the word's ink centre. */
  function letters(str, width, color) {
    return memo(`l|${str}|${width}|${color}`, () => {
      meas.font = DISPLAY(1000); meas.letterSpacing = '-25px';
      const full = meas.measureText(str);
      const px = (1000 * width) / (full.actualBoundingBoxRight + full.actualBoundingBoxLeft);
      const tr = -0.025 * px;
      meas.font = DISPLAY(px); meas.letterSpacing = `${tr}px`;
      const all = meas.measureText(str);
      const x0 = -all.actualBoundingBoxLeft, total = all.actualBoundingBoxRight + all.actualBoundingBoxLeft;
      const cap = all.actualBoundingBoxAscent;
      const list = [...str].map((ch, i) => {
        const pen = meas.measureText(str.slice(0, i + 1)).width - meas.measureText(ch).width;
        const m = meas.measureText(ch);
        const cx = pen + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
        const cy = (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2;
        return { ch, x: cx - x0 - total / 2, y: cy, left: pen - m.actualBoundingBoxLeft - x0 - total / 2 };
      });
      for (const l of list) { l.y += cap / 2; l.tex = text(l.ch, DISPLAY(px), color); }
      return { list, cap, px };
    });
  }
  /** Telemetry chip: ink slab, mono caps, one accent block. */
  function chipTex(str, accent, px = 32) {
    return memo(`c|${str}|${accent}|${px}`, () => {
      meas.font = MONO(px); meas.letterSpacing = '0px';
      const tw = Math.ceil(meas.measureText(str).width);
      const ph = Math.round(px * 0.62), pv = Math.round(px * 0.46), bar = Math.round(px * 0.42);
      const h = px + pv * 2;
      return G.texture(canvasOf(tw + ph * 2 + bar, h, (x) => {
        x.fillStyle = C.ink; x.fillRect(0, 0, tw + ph * 2 + bar, h);
        x.fillStyle = accent; x.fillRect(0, 0, bar, h);
        x.font = MONO(px); x.fillStyle = C.cream; x.textBaseline = 'middle'; x.fillText(str, bar + ph, h / 2 + px * 0.04);
      }));
    });
  }
  /** Chip at screen (x,y), anchored left/centre/right; p = wipe-on progress. */
  function chip(str, x, y, { p = 1, align = 'l', accent = C.cobalt, px = 32, a = 1 } = {}) {
    if (p <= 0.01) return;
    const t = chipTex(str, accent, px);
    const full = t.w, w = full * p;
    const left = align === 'l' ? x : align === 'r' ? x - full : x - full / 2;
    q(t, { x: left + w / 2, y, w, h: t.h, uv: [0, 0, p, 1], a });
  }
  const chipP = (t, a, b = 1e9, inD = 0.2) => seg(t, a, inD, outExpo) * (1 - segS(t, (b > 1e8 ? 1e9 : T(b) - 0.12), 0.12, inCubic));

  // ---------------------------------------------------------------- shared draws
  const rect = (x, y, w, h, color, a = 1, extra = {}) => q(G.WHITE, { x: x + w / 2, y: y + h / 2, w, h, tint: tint(color), a, ...extra });
  const full = (tex, o = {}) => q(tex, { x: W / 2, y: H / 2, w: W, h: H, ...o });
  const shake = (t, hits, amp = 1) => {
    let x = 0, y = 0;
    for (const [sec, k] of hits) {
      const e = decay(t, sec, 13) * k * amp;
      if (e > 0.001) { x += e * Math.sin((t - sec) * 118 + sec * 9); y += e * Math.cos((t - sec) * 97 + sec * 5); }
    }
    return [x, y];
  };

  /** Hero pixels that belong to an object plus its contact shadow: [left, top, right, bottom] margins. */
  const PAD = {
    moji: [26, 22, 190, 26], postbox: [150, 40, 160, 26], 'ticket-crate': [14, 16, 50, 22], 'soda-can': [30, 24, 60, 14],
    'paper-pinwheel': [34, 22, 46, 14], 'delivery-bike': [30, 26, 110, 26], 'enamel-sign': [22, 22, 30, 14],
  };
  function patch(tex, id, a = 1) {
    const [x, y, w, h] = BOX[id];
    const p = PAD[id];
    const X0 = x - p[0], Y0 = y - p[1], X1 = x + w + p[2], Y1 = y + h + p[3];
    q(tex, { x: (X0 + X1) / 2, y: (Y0 + Y1) / 2, w: X1 - X0, h: Y1 - Y0, uv: [X0 / W, Y0 / H, X1 / W, Y1 / H], feather: 13, a });
  }
  const IDS = Object.keys(BOX);
  function cutout(id, o) {
    const [, , w, h] = BOX[id];
    const pad = 16;
    const lift = o.lift ?? 0;
    if (lift > 0.01)
      q(X[id], { ...o, x: o.x + 26 * lift, y: o.y + 34 * lift, w, h, pad: 70, mode: 'shadow', blur: 6 + 22 * lift, a: 0.36 * Math.min(1, lift * 1.6) * (o.a ?? 1) });
    q(X[id], { ...o, w, h, pad, stick: o.stick ?? 0, sharp: 0.35 });
  }

  // ---------------------------------------------------------------- 1. COLD OPEN
  const tray = simulateTray();
  const contactHits = Object.entries(tray.contacts).map(([id, c]) => [c.t, id === 'moji' ? 20 : id === 'postbox' || id === 'delivery-bike' ? 13 : 7]);
  const cursorTex = G.texture(canvasOf(160, 160, (x) => {
    x.translate(80, 80);
    x.lineWidth = 16; x.strokeStyle = C.cream; x.beginPath(); x.arc(0, 0, 54, 0, 7); x.stroke();
    x.lineWidth = 8; x.strokeStyle = C.ink; x.beginPath(); x.arc(0, 0, 54, 0, 7); x.stroke();
    x.fillStyle = C.cream; x.beginPath(); x.arc(0, 0, 17, 0, 7); x.fill();
    x.fillStyle = C.vermilion; x.beginPath(); x.arc(0, 0, 12, 0, 7); x.fill();
  }));
  const ringTex = G.texture(canvasOf(512, 512, (x) => { x.lineWidth = 5; x.strokeStyle = '#fff'; x.beginPath(); x.arc(256, 256, 250, 0, 7); x.stroke(); }));

  function scCold(t) {
    const [sx, sy] = shake(t, [[T(2), 8], ...contactHits]);
    const c = keys(t, { fx: 960, fy: 540, s: 1.015 }, [
      [0, T(2), lin, { s: 1.06, fx: 930, fy: 555 }],
      [T(2), 0.34, outExpo, { fx: 770, fy: 640, s: 1.45 }],
      [T(2) + 0.3, 0.6, inOutSine, { s: 1.5 }],
      [T(4) - 0.12, 0.42, inOut, { fx: 960, fy: 1016, s: 1.035 }],
      [T(7.25), T(8) - T(7.25), inExpo, { fx: 960, fy: 250, s: 1.5 }],
    ]);
    cam({ ...c, fx: c.fx + sx, fy: c.fy + sy, rz: sx * 0.03 });
    q(X.paper, { x: 960, y: 1900, w: 2600, h: 800, tile: true });
    q(X.hero, { x: 960, y: 540, w: W, h: H, sharp: 0.2 });

    // everything that has been pulled off shows NB3's inpainted reconstruction
    const peelT = T(2) + 0.02;
    if (t >= peelT) patch(X.hole, 'moji');
    for (const [id, b] of RELEASES) if (id !== 'moji' && on(t, b)) patch(X.hole, id);
    const [mx, my, mw, mh] = BOX.moji;
    const mcx = mx + mw / 2, mcy = my + mh / 2;
    if (t >= peelT) {
      const h = seg(t, 2.7, 0.06, lin) * mix(1, 0.12, seg(t, 3.1, 0.5, outCubic)) * (1 - seg(t, 4.2, 0.2));
      q(X.moji, { x: mcx, y: mcy, w: mw, h: mh, mode: 'pattern', pat: X.hatch, blend: 'mul', a: h });
      q(X.moji, { x: mcx, y: mcy, w: mw, h: mh, pad: 16, mode: 'outline', stick: 4, tint: tint(C.cobalt), a: h * 1.2 });
    }
    for (const [id, b] of RELEASES) {
      const hk = decay(t, T(b), 5) * 0.85;
      if (id !== 'moji' && hk > 0.02) {
        const [x, y, w, h] = BOX[id];
        q(X[id], { x: x + w / 2, y: y + h / 2, w, h, mode: 'pattern', pat: X.hatch, blend: 'mul', a: hk });
      }
    }
    q(X.tray, { x: 960, y: TRAY_Y + 240, w: W, h: 480 });

    // anti-gravity pull into the slam
    const upT = T(7.25);
    const rise = t > upT ? 5200 * (t - upT) ** 2.2 : 0;
    for (const [id] of RELEASES) {
      const pose = trayPose(id, t);
      if (!pose) continue;
      const age = t - tray.tracks[id].start;
      const pop = Math.exp(-age * 7);
      const base = id === 'moji' ? mix(MOJI_HOVER.scale, 1, cl(age * 4)) : 1 + 0.2 * Math.sin(cl(age * 5) * Math.PI) * pop * 2;
      const k = 1 + prand(id.length * 3.3) * 0.8;
      cutout(id, {
        x: pose[0], y: pose[1] - rise * k, rz: (pose[2] * 180) / Math.PI + rise * 0.02 * (k - 1.4),
        z: rise * 0.25 * k, s: base, stick: 5, lift: 0.16 + pop * 0.6 + Math.min(0.8, rise * 0.003),
      });
    }

    // Moji: tap, curl off like a sticker, hover
    if (t < T(6.1)) {
      const tap = seg(t, 1.86, 0.05) * (1 - segS(t, peelT, 0.02));
      if (tap > 0) q(X.moji, { x: mcx, y: mcy, w: mw, h: mh, pad: 16, mode: 'outline', stick: 6, tint: tint(C.cobalt), a: tap });
      if (t >= peelT) {
        const k = segS(t, peelT + 0.3, 0.46, (x) => outBack(x, 1.5));
        const curlK = segS(t, peelT + 0.02, 0.36, inOut) - segS(t, peelT + 0.36, 0.36, outCubic);
        const dir = [0.42, 0.907];
        const ext = (mw / 2) * dir[0] + (mh / 2) * dir[1] + 30;
        const front = mix(ext, -ext * 0.12, cl(curlK));
        const bob = Math.sin((t - peelT) * 5.2) * 7 * cl((t - peelT - 0.5) * 2);
        const pre = cl((t - peelT) / 0.2);
        const o = {
          x: mix(mcx, MOJI_HOVER.x, k), y: mix(mcy, MOJI_HOVER.y, k) + bob - pre * 4,
          rz: mix(0, (MOJI_HOVER.rot * 180) / Math.PI, k), s: mix(1, MOJI_HOVER.scale, k), w: mw, h: mh,
        };
        const L = 0.12 + 0.95 * cl(k);
        q(X.moji, { ...o, x: o.x + 46 * L, y: o.y + 60 * L, pad: 90, mode: 'shadow', blur: 8 + 26 * L, a: 0.06 + 0.36 * cl(k) });
        q(X.moji, { ...o, pad: 16, stick: 6, sharp: 0.45, curl: [...dir, front, 46] });
      }
    }

    // pointer
    const hole = project(mcx + 8, my + mh + 34);
    hud();
    chip('1 IMAGE · 1 LAYER', 56, 72, { p: chipP(t, 0.35, 2), accent: C.cobalt });
    chip('NEVER IN THE ORIGINAL', hole[0], hole[1], { p: chipP(t, 2.95, 3.95), align: 'c', accent: C.vermilion, px: 36 });
    chip('LIFT ANYTHING', 56, 72, { p: chipP(t, 4.4, 7.3), accent: C.vermilion });
    const moveK = seg(t, 0.25, T(1.75) - T(0.25), inOut);
    const press = seg(t, 1.8, 0.06) * (1 - seg(t, 2, 0.16));
    const gone = seg(t, 2.3, 0.15);
    const arc = Math.sin(moveK * Math.PI) * -90;
    cam(c);
    const target = project(mcx + 8, mcy - 120);
    hud();
    if (gone < 1) {
      q(cursorTex, { x: mix(1500, target[0], moveK), y: mix(1180, target[1], moveK) + arc, s: 0.8 - press * 0.26, a: 1 - gone });
      const rk = seg(t, 2, 0.4, outExpo);
      if (rk > 0 && rk < 1) q(ringTex, { x: target[0], y: target[1], w: 60 + rk * 520, tint: tint(C.vermilion), a: (1 - rk) * 1 });
    }
  }

  // ---------------------------------------------------------------- 2. UNFLATTEN + SPLIT
  const Z = { l1: -700, word: -24, l2: -200, l3: 0, l4: 120, l5: 300 };
  /** Registered placement at depth z: identical to the flat image from the home camera. */
  const reg = (x, y, z) => { const k = (D - z) / D; return { x: 960 + (x - 960) * k, y: 540 + (y - 540) * k, z, s: k }; };
  const WORD_Y = 262, WORD_W = 1570, WORD_SY = 1.55;
  const uw = () => letters('UNFLATTEN', WORD_W, C.ink);

  function wordmark(t, t0, { color = C.ink, y = WORD_Y, z = Z.word, dx = 0, dy = 0, blend, a = 1, width = WORD_W, sy = WORD_SY, stag = 0.026, from = 2.4, shadow = 0 } = {}) {
    const L = letters('UNFLATTEN', width, color);
    const k0 = (D - z) / D;
    L.list.forEach((l, i) => {
      const k = segS(t, t0 + Math.abs(i - 4) * stag, 0.34, outExpo);
      const s = mix(from, 1, k);
      const r = reg(960 + l.x * mix(1.5, 1, k) + dx, y + l.y * sy + dy, z);
      if (shadow > 0.01) q(l.tex, { ...r, x: r.x + 14, y: r.y + 20, s: k0 * s, sy, pad: 40, mode: 'shadow', blur: 16, a: shadow });
      q(l.tex, { ...r, s: k0 * s, sy, rz: (1 - k) * (i - 4) * 5, a: a * cl(k * 6), blend });
    });
  }

  /** Redraw just the kiosk from plane 3 so the headline sits in front of the wall and behind the kiosk. */
  function kioskOver(dy = 0, a = 1) {
    const [x0, y0, x1, y1] = [960, 375, 1668, 1010];
    q(X.l3, { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + dy, w: x1 - x0, h: y1 - y0, uv: [x0 / W, y0 / H, x1 / W, y1 / H], a, sharp: 0.2 });
  }

  function diorama(t, t0, pops) {
    // pops: entry seconds for each plane (0 = already in)
    const r1 = reg(960, 540, Z.l1);
    q(X.l1, { ...r1, s: r1.s * 1.22, w: W, h: H });
    const k2 = segS(t, pops.l2, 0.34, (x) => outBack(x, 1.4));
    const r2 = reg(960, 540 + (1 - k2) * 520, Z.l2);
    q(X.l2, { ...r2, w: W, h: H, sx: 1.04, a: cl(k2 * 4) });
    const k3 = segS(t, pops.l3 - 0.2, 0.2, inCubic);
    const bounce = decay(t, pops.l3, 9) * Math.sin((t - pops.l3) * 34) * 26;
    q(X.l3, { x: 960, y: 540 + (1 - k3) * 1150 + bounce * 0.6, z: Z.l3, w: W, h: H, sharp: 0.2 });
    wordmark(t, t0, { shadow: cl(k3) * 0.3 });
    if (k3 >= 1) kioskOver(bounce * 0.6);
    IDS.forEach((id) => {
      const tt = pops.props[id];
      const k = segS(t, tt, 0.3, (x) => outBack(x, 2.1));
      if (k <= 0) return;
      const [x, y, w, h] = BOX[id];
      const drop = id === 'enamel-sign';
      const r = reg(x + w / 2, drop ? y + h / 2 - (1 - k) * 420 : y + h - (h * k) / 2, Z.l4);
      q(X[id], { ...r, w, h, pad: 4, sy: drop ? 1 : k, sx: drop ? 1 : mix(1.3, 1, k), sharp: 0.25 });
    });
    const k5 = segS(t, pops.l5, 0.3, (x) => outBack(x, 1.5));
    if (k5 > 0) {
      const top = reg(960, 270 - (1 - k5) * 420, Z.l5), bot = reg(960, 810 + (1 - k5) * 380, Z.l5);
      q(X.l5, { ...top, w: W * 1.02, h: H / 2, uv: [0, 0, 1, 0.5] });
      q(X.l5, { ...bot, w: W * 1.02, h: H / 2, uv: [0, 0.5, 1, 1] });
    }
  }
  const POPS = {
    l2: T(8.75), l3: T(9.25), l5: T(10.25),
    props: { moji: T(9.5), postbox: T(9.625), 'soda-can': T(9.75), 'ticket-crate': T(9.875), 'paper-pinwheel': T(9.9), 'delivery-bike': T(10), 'enamel-sign': T(9.75) },
  };
  const ALLIN = { l2: 0, l3: 0, l5: 0, props: Object.fromEntries(IDS.map((i) => [i, 0])) };

  function scSplit(t) {
    if (t < T(8) + 0.05) {
      // impact frames: cobalt plate, reversed type
      const k = t < T(8) + 0.0333 ? 1.28 : 1.18;
      full(X.tMoji, { s: 1.25 });
      wordmark(1e6, 0, { color: C.cream, y: 540, z: 0, width: 1720, sy: 2.9 * k * 0.8 });
      return;
    }
    const [sx, sy] = shake(t, [[T(8), 26], [T(8.75), 8], [T(9.25), 22], [T(9.5), 6], [T(10), 6], [T(10.25), 10]]);
    const c = keys(t, { fx: 960, fy: 540, s: 1.16, ry: -3.2, rx: 1.2 }, [
      [T(8), 0.5, outExpo, { s: 1.05 }],
      [T(8.2), T(12) - T(8.2), inOutSine, { ry: 3.4, rx: -1, s: 1.1 }],
    ]);
    const beatKick = [8, 9, 10, 11].reduce((a, b) => a + decay(t, T(b), 12), 0);
    cam({ ...c, s: c.s * (1 + beatKick * 0.014), fx: c.fx + sx, fy: c.fy + sy, rz: sx * 0.02 });
    diorama(t, T(8), POPS);
    hud();
    chip('1 IMAGE → 5 LAYERS', 56, 1012, { p: chipP(t, 10.6, 12), accent: C.vermilion });
  }

  const SHEETS = [
    ['l1', 'L1 SKY PAPER', C.gold], ['l2', 'L2 PRINT TOWERS', C.gold], ['l3', 'L3 KIOSK STREET', C.cobalt],
    ['l4', 'L4 MOJI & PROPS', C.cobalt], ['l5', 'L5 TICKET FRAME', C.cream],
  ];
  function scFan(t) {
    const st = T(SEC.collapse) - 0.26;
    const back = segS(t, st, 0.26, inCubic);
    const e = keys(t, { E: 10, ry: 0, rx: 0, rz: 0, s: 1, fx: 960, fy: 540 }, [
      [T(12), 0.5, outExpo, { E: 520, ry: 42, rx: 12, s: 0.62 }],
      [T(12) + 0.2, T(14) - T(12) - 0.35, inOutSine, { ry: 30, s: 0.64 }],
      [T(14) - 0.12, 0.46, inOutExpo, { ry: -44, rx: 14, E: 520 }],
      [T(14) + 0.3, T(15.5) - T(14) - 0.3, inOutSine, { ry: -32 }],
      [T(15.5) - 0.08, 0.42, inOutExpo, { rx: 56, ry: 0, rz: 24, E: 340, s: 0.6, fx: 840 }],
      [T(15.5) + 0.3, 0.6, lin, { rz: 17 }],
      [st, 0.26, inCubic, { fx: 960, E: 0, ry: 0, rx: 0, rz: 0, s: 1.04 }],
    ]);
    const [sx, sy] = shake(t, [[T(12), 16], [T(14), 14], [T(15.5), 12]]);
    // NB3 paper printed in vermilion ink
    hud();
    full(X.tLift, { s: 1.18 + 0.02 * (t - T(12)), mul: [1.02, 0.262, 0.215] });
    cam({ fx: e.fx + sx, fy: 540 + sy, s: e.s, ry: e.ry, rx: e.rx, rz: e.rz });
    const hatch = decay(t, T(14), 6) + decay(t, T(12), 7) * 0.7;
    const order = SHEETS.map((s, i) => ({ s, i, z: (i - 2) * e.E }));
    const drawWord = () => {
      const L = uw();
      L.list.forEach((l) => q(l.tex, { x: 960 + l.x, y: WORD_Y + l.y * WORD_SY, z: 0.5 * e.E, sy: WORD_SY, s: 1 }));
    };
    order.forEach(({ s, i, z }) => {
      const f = { x: 960, y: 540, z, w: W, h: H };
      const line = 1 - back;
      q(X[s[0]], { ...f, x: 960 + 34, y: 540 + 46, z: z - 40, mode: 'shadow', blur: 34, pad: 60, a: (i === 0 ? 0.42 : 0.3) * line });
      if (hatch > 0.02) q(X.hatch, { ...f, tile: 1500, blend: 'mul', a: cl(hatch) * (i < 2 ? 0 : 0.8) });
      q(X[s[0]], { ...f, sharp: 0.15 });
      if (line > 0.02) {
        const ln = 3.5, col = i === 4 ? C.cream : C.ink;
        [[960, 0, W, ln], [960, H, W, ln], [0, 540, ln, H], [W, 540, ln, H]].forEach(([x, y, w, h]) => q(G.WHITE, { x, y, z, w, h, tint: tint(col), a: 0.85 * line }));
      }
      if (i === 2) { drawWord(); if (back > 0.55) kioskOver(); }
    });
    const iso = t > T(15.5) - 0.05;
    const pts = order.map(({ z }) => project(e.ry > 0 ? 0 : W, 0, z));
    hud();
    if (back < 0.3) {
      const shown = t < T(14) ? (t - T(12.5)) / (SPB / 4) : t < T(15.5) ? (t - T(14.5)) / (SPB / 5) : 9;
      SHEETS.forEach((s, i) => {
        const [x, y] = pts[i];
        if (iso) chip(s[1], 56, 330 + i * 84, { p: chipP(t, 15.8 + i * 0.1, 16.7, 0.15), accent: s[2], px: 34 });
        else if (shown >= i && !(t > T(13.8) && t < T(14.4))) {
          if (i % 2) rect(x - (e.ry > 0 ? 0 : 3), y - 62, 3, 62, C.ink);
          chip(`L${i + 1}`, x, y - 30 - (i % 2) * 58, { align: e.ry > 0 ? 'l' : 'r', accent: s[2], px: 30 });
        }
      });
      if (!iso && shown >= 0) {
        const i = Math.min(4, Math.floor(shown));
        chip(SHEETS[i][1], 56, 1012, { accent: SHEETS[i][2], px: 40 });
      }
    }
  }

  function scDolly(t) {
    const t0 = T(SEC.collapse);
    const L = uw();
    const li = L.list[3]; // the stem of the L is the door
    const k0 = (D - Z.word) / D;
    const doorX = 960 + (li.left + L.px * 0.085) * k0;
    const doorY = 540 + (WORD_Y - 540) * k0;
    const [sx, sy] = shake(t, [[t0, 24]]);
    const kick = decay(t, t0, 11);
    const d = seg(t, 17.75, T(20) - T(17.75), (x) => x ** 1.7);
    const f = seg(t, 17.6, T(19.4) - T(17.6), inOut);
    const s0 = 1.04 + kick * 0.05;
    const d0 = D / s0 - Z.word;
    const z = Z.word + d0 * (12 / d0) ** d - D / s0;
    cam({ fx: mix(960, doorX, f) + sx, fy: mix(540, doorY, f) + sy, s: s0, z, rz: d * -8 });
    const camZ = z + D / s0;
    const near = (zz) => cl((camZ - zz - 20) / 200);
    const r1 = reg(960, 540, Z.l1);
    q(X.l1, { ...r1, s: r1.s * 1.22, w: W, h: H });
    if (near(Z.l2) > 0) q(X.l2, { ...reg(960, 540, Z.l2), w: W, h: H, sx: 1.04, a: near(Z.l2) });
    if (near(Z.l3) > 0) q(X.l3, { x: 960, y: 540, z: 0, w: W, h: H, a: near(0), sharp: 0.2 });
    wordmark(1e6, 0, { shadow: 0.3 * near(Z.l3) });
    if (near(Z.l3) > 0) kioskOver(0, near(0));
    if (near(Z.l4) > 0) q(X.l4, { ...reg(960, 540, Z.l4), w: W, h: H, a: near(Z.l4), sharp: 0.2 });
    if (near(Z.l5) > 0) q(X.l5, { ...reg(960, 540, Z.l5), w: W * 1.02, h: H, a: near(Z.l5) });
    hud();
    full(G.WHITE, { tint: tint('#12182a'), a: seg(t, 19.9, 0.05) });
    chip('UNFLATTEN', 56, 1012, { p: chipP(t, 17.1, 18.2), accent: C.vermilion });
  }

  // ---------------------------------------------------------------- kinetic word plates
  function plate(t, t0, str, bg, { color = C.ink, ghost = C.cobalt, dark = false, maxW = 1700, maxH = 620, mulc, a = 1, rot = 0 } = {}) {
    const dt = t - t0;
    hud();
    full(bg, { s: 1.07 - Math.min(0.06, dt * 0.06) + 0.06 * Math.exp(-dt * 16), mul: mulc, rz: rot, a });
    const w = word(str, maxW, maxH, color);
    const g = word(str, maxW, maxH, ghost);
    const s = 1 + 0.42 * Math.exp(-dt * 20) - dt * 0.02;
    const off = 9 + 34 * Math.exp(-dt * 15);
    q(g, { x: 960 + off, y: 540 + off * 0.75, s, blend: dark ? undefined : 'mul', a: 0.95 });
    q(w, { x: 960, y: 540, s });
  }

  // ---------------------------------------------------------------- 3. RELIGHT
  function slantX(x, dir) {
    // half-plane to the right (dir 1) or left (dir -1) of a line slanted like a page corner
    const nx = 1, ny = 0.22, n = Math.hypot(nx, ny);
    return [(dir * nx) / n, (dir * ny) / n, (dir * (-x - 540 * ny)) / n];
  }
  const slantBar = (x, w, color, a = 1) => full(G.WHITE, { tint: tint(color), a, planes: [slantX(x, 1), slantX(x + w, -1)] });

  function lampAt(t) {
    const p = keys(t, { x: -0.06, y: 0.1, z: 0.62 }, [
      [T(25.4), 0.8, outCubic, { x: 0.2, y: 0.42 }],
      [T(26.6), T(28) - T(26.6), inOutSine, { x: 0.5, y: 0.52, z: 0.66 }],
      [T(28), T(29.4) - T(28), inOutSine, { x: 0.83, y: 0.46, z: 0.6 }],
      [T(29.4), T(31) - T(29.4), inOutSine, { x: 0.27, y: 0.33, z: 0.64 }],
    ]);
    const dip = Math.sin(seg(t, 26.6, T(28) - T(26.6)) * Math.PI) * -0.1 + Math.sin(seg(t, 28, T(29.4) - T(28)) * Math.PI) * 0.13;
    return { x: p.x, y: p.y + dip, z: p.z };
  }

  function scRelight(t) {
    if (t < T(22) - EPS) {
      const n = t < T(20.5) - EPS ? 0 : t < T(21) - EPS ? 1 : 2;
      plate(t, T(20 + n * 0.5), ['MOVE', 'THE', 'SUN.'][n], X.tRelight, {
        dark: true, color: n === 2 ? C.gold : C.cream, ghost: n === 2 ? C.vermilion : C.cobalt, maxW: 1560,
      });
      return;
    }
    if (t < T(25.5) - EPS) {
      // day + X-ray, then a slanted triptych of the three NB3 plates
      const kick = [22, 23, 24, 25].reduce((a, b) => a + decay(t, T(b), 12), 0);
      const [sx, sy] = shake(t, [[T(22), 10], [T(23), 16], [T(24), 16]]);
      cam({ s: 1.05 + kick * 0.025, fx: 960 + sx, fy: 540 + sy });
      const xr = segS(t, T(22) + 0.06, 0.36, (x) => mix(x, inOutSine(x), 0.6));
      const xrOn = t > T(22) + 0.05 && xr < 1;
      G.relight(X, { tod: 0, xray: mix(-260, 3300, xr), xw: xrOn ? 1050 : 0 });
      const g = mix(2350, 640, seg(t, 23, 0.26, outExpo)), du = mix(2350, 1290, seg(t, 24, 0.26, outExpo));
      const out = seg(t, 25, T(25.5) - T(25), inOut);
      const gx = mix(g, -420, out), dx = mix(du, -400, out);
      cam({ s: 1.05 + kick * 0.04, fx: 960 + sx, fy: 540 + sy });
      if (on(t, 23)) G.relight(X, { tod: 0.5, planes: [slantX(gx, 1), slantX(dx + 8, -1)] });
      if (on(t, 24)) G.relight(X, { tod: 1, planes: [slantX(dx, 1)] });
      hud();
      if (on(t, 23)) slantBar(gx - 6, 12, C.cream, 1 - cl(out * 5));
      if (on(t, 24)) slantBar(dx - 6, 12, C.cream, 1 - cl(out * 5));
      chip('METRIC DEPTH + SURFACE NORMALS', 56, 72, { p: chipP(t, 22.1, 23), accent: C.vermilion });
      const hide = 1 - seg(t, 24.85, 0.1);
      chip('DAY', 56, 1012, { p: chipP(t, 23.15) * hide, accent: C.cobalt });
      chip('GOLDEN HOUR', gx + 70, 1012, { p: seg(t, 23.2, 0.2, outExpo) * hide, accent: C.gold });
      chip('DUSK', 1380 + (dx - 1290), 1012, { p: seg(t, 24.2, 0.2, outExpo) * hide, accent: C.vermilion });
      return;
    }
    // deep dusk, seed-lantern
    const lp = lampAt(t);
    const c = keys(t, { fx: 900, fy: 560, s: 1.06 }, [
      [T(25.5), T(27.5) - T(25.5), inOutSine, { fx: 760, fy: 620, s: 1.36 }],
      [T(27.5), T(29.2) - T(27.5), inOutSine, { fx: 1240, fy: 600, s: 1.42 }],
      [T(29.2), T(31) - T(29.2), inOutSine, { fx: 700, fy: 640, s: 1.72 }],
    ]);
    const rew = seg(t, 30.75, T(32) - T(30.75), inCubic);
    const lampOn = seg(t, 25.5, 0.35, outCubic) * (1 - rew);
    const parx = (c.fx - 960) / 960 * 0.012, pary = (c.fy - 540) / 540 * 0.008;
    cam({ ...c, s: c.s * (1 + rew * 0.12) });
    const tod = 1 - rew;
    G.relight(X, { tod, expo: mix(0.56, 1, rew), lamp: lampOn * 1.55, lampPos: [lp.x, lp.y, lp.z], par: [parx, pary] });
    // the lantern itself
    const v = lampAt(t + 0.02).x - lampAt(t - 0.02).x;
    const lx = lp.x * W, ly = lp.y * H;
    if (lampOn > 0.02) {
      const o = { x: lx, y: ly - 60, py: -70, rz: -v * 420 + Math.sin(t * 5) * 5, s: 0.36, a: cl(lampOn * 3) };
      q(X.iLantern, { ...o, blur: 46, pad: 60, blend: 'add', a: 0.5 * lampOn, mul: [1, 0.62, 0.2] });
      q(X.iLantern, { ...o, gain: 1.18 });
    }
    hud();
chip('LIVE DEPTH LIGHT', 56, 1012, { p: chipP(t, 26, 28), accent: C.lantern, px: 40 });
    chip('SHADOWS FROM THE DEPTH MAP', 56, 1012, { p: chipP(t, 28.1, 30.7), accent: C.cobalt, px: 40 });
  }

  // ---------------------------------------------------------------- 4. EDIT CHAIN
  const STEPS = [
    { b: 36, k: 1, hex: C.hex, chip: 'HEX LOCK #00C2A8', pct: 97.5, region: 'can' },
    { b: 38, k: 2, hex: C.cobalt, chip: 'FONT SWAP: UNFLATTEN', pct: 97.2, region: 'sign' },
    { b: 39, k: 3, hex: C.gold, chip: 'УКРАЇНСЬКА: РОЗГОРНУТИ', pct: 97.0, region: 'sign' },
    { b: 40, k: 4, hex: C.vermilion, chip: '日本語: アンフラット', pct: 96.6, region: 'sign' },
    { b: 43.5, k: 5, hex: C.vermilion, chip: 'CURVED WRAP: EDITION 03', pct: 97.2, region: 'can' },
    { b: 45, k: 6, hex: C.lantern, chip: 'SCENE RELIGHT: GOLDEN RAIN', pct: null, region: 'all' },
  ];
  const E = (k) => X[`e${k}`];
  const CAN = { fx: 960, fy: 771, s: 1.75 };
  const SIGN = { fx: 960, fy: 338, s: 1.6 };

  function kiosk(t) {
    let cur = 0, wiping = null;
    for (const st of STEPS) if (on(t, st.b)) { wiping = st; cur = st.k; }
    const dur = wiping?.region === 'all' ? 0.5 : 0.26;
    const p = wiping ? seg(t, wiping.b, dur, wiping.region === 'all' ? inOut : outCubic) : 1;
    if (!wiping || p >= 1) full(E(cur), { sharp: 0.45 });
    else {
      const range = wiping.region === 'can' ? [836, 1086] : wiping.region === 'sign' ? [488, 1434] : [-320, 2240];
      const wx = mix(range[0], range[1], p);
      const [px] = project(wx, 540);
      full(E(cur - 1), { sharp: 0.45 });
      full(E(cur), { sharp: 0.45, planes: wiping.region === 'all' ? [slantX(px, -1)] : [[-1, 0, px]] });
      if (wiping.region === 'all') { hud(); slantBar(px - 7, 14, C.lantern); }
      else {
        const yr = wiping.region === 'can' ? [590, 996] : [52, 300];
        rect(wx - 3, yr[0], 6, yr[1] - yr[0], wiping.hex);
      }
    }
    return { cur, st: wiping };
  }

  function editHud(t, st, { pct, label, accent, num, compact = false }) {
    hud();
    const inK = seg(t, 34.9, 0.4, outExpo);
    if (inK <= 0) return;
    // INPUT thumbnail: the full frame flies into its dock
    const dw = compact ? 232 : 320, dh = (dw * 9) / 16, cy = compact ? 996 : 986;
    const w = mix(W, dw, inK), h = (w * 9) / 16;
    const x = mix(960, 56 + dw / 2, inK), y = mix(540, compact ? 996 : 1080 - 48 - dh / 2, inK);
    q(G.WHITE, { x: x + 8 * inK, y: y + 10 * inK, w: w + 10, h: h + 10, tint: tint(C.ink), a: 0.35 * inK });
    q(G.WHITE, { x, y, w: w + 12 * inK, h: h + 12 * inK, tint: tint(C.cream) });
    q(X.e0, { x, y, w, h });
    if (inK > 0.95) chip('INPUT', 56, y - dh / 2 + 18, { px: 24, accent: C.gold });
    if (label) chip(label, 92 + dw, cy, { accent, px: 36, p: num ?? 1 });
    if (pct !== null && pct !== undefined) chip(`${pct.toFixed(1)}% PIXELS UNTOUCHED`, 1864, cy, { align: 'r', accent: C.hex, px: 36 });
  }
  function pctAt(t) {
    let from = 100, v = 100;
    for (const st of STEPS) {
      if (!on(t, st.b)) break;
      if (st.pct === null) return null;
      const k = seg(t, st.b, 0.3, outExpo);
      const dip = st.pct - 9 * (1 - k);
      v = k >= 1 ? st.pct : Math.max(0, mix(from, dip, Math.min(1, k * 2)));
      from = st.pct;
    }
    return v;
  }

  function strips(t) {
    const rows = [['en', 41, 1, 0, 216], ['uk', 41.25, -1, 216, 216], ['ja', 41.5, 1, 432, 264], ['es', 41.75, -1, 696, 216]];
    hud();
    q(X.paper, { x: 960, y: 960, w: W, h: 260, tile: true });
    rows.forEach(([k, b, d, y0, h]) => {
      if (!on(t, b)) return;
      const p = seg(t, b, 0.24, outExpo);
      const cw = 1194 - (t - T(b)) * 16, ch = (cw * h) / W;
      q(X[k], { x: 960 - d * (1 - p) * 2100, y: y0 + h / 2, w: W, h, uv: [0.5 - cw / 2400, (202 - ch / 2) / 480, 0.5 + cw / 2400, (202 + ch / 2) / 480], sharp: 0.5 });
      rect(0, y0 + h - 5, W, 8, C.cream, p);
    });
    editHud(t, null, { pct: 96.6, label: on(t, 42) ? '4 LANGUAGES, 1 SIGN' : null, accent: C.vermilion, num: seg(t, 42, 0.2, outExpo), compact: true });
  }

  const MONTAGE = [
    [46, 'cam', 1, { fx: 960, fy: 790, s: 2.05 }], [46.5, 'cam', 2, { fx: 960, fy: 300, s: 1.8 }], [47, 'cam', 3, { fx: 960, fy: 300, s: 1.95 }],
    [47.5, 'cam', 4, { fx: 960, fy: 300, s: 1.8 }], [48, 'cam', 5, { fx: 960, fy: 790, s: 2.05 }], [48.5, 'cam', 6, { fx: 960, fy: 640, s: 1.3 }],
    [49, 'cam', 1, { fx: 960, fy: 540, s: 1.02 }], [49.25, 'cam', 2, { fx: 960, fy: 540, s: 1.06 }], [49.5, 'cam', 4, { fx: 960, fy: 540, s: 1.1 }], [49.75, 'cam', 5, { fx: 960, fy: 540, s: 1.16 }],
  ];
  const clampCam = (c) => ({ ...c, fx: Math.max(960 / c.s, Math.min(W - 960 / c.s, c.fx)), fy: Math.max(540 / c.s, Math.min(H - 540 / c.s, c.fy)) });

  function scEdit(t) {
    if (t < T(34) - EPS) {
      const n = t < T(32.5) - EPS ? 0 : t < T(33) - EPS ? 1 : 2;
      plate(t, T(32 + n * 0.5), ['CHANGE', 'ONE', 'THING.'][n], X.tEdits, [
        { color: C.ink, ghost: C.gold, maxW: 1560 },
        { color: C.ink, ghost: C.vermilion, maxW: 1560, mulc: [1.02, 0.77, 0.16] },
        { color: C.cream, ghost: C.ink, dark: true, maxW: 1560, mulc: [0.02, 0.79, 0.74] },
      ][n]);
      return;
    }
    if (t >= T(41) - EPS && t < T(43) - EPS) return strips(t);
    if (t >= T(50) - EPS) {
      const k = seg(t, 50, 0.4, outExpo);
      const x = mix(2300, 900, k) + (t - T(50)) * 60;
      const kick = decay(t, T(50), 10) + decay(t, T(51), 10);
      cam(clampCam({ fx: 960, fy: 540, s: 1.03 + kick * 0.03 }));
      full(X.e0, { sharp: 0.2 });
      full(X.e6, { sharp: 0.2, planes: [slantX(x, 1)] });
      hud();
      slantBar(x - 7, 14, C.cream);
      chip('INPUT', 56, 72, { p: chipP(t, 50.2), accent: C.gold, px: 40 });
      chip('OUTPUT', 1864, 72, { p: chipP(t, 50.2), align: 'r', accent: C.hex, px: 40 });
      chip('6 CHAINED EDITS', 960, 1004, { p: chipP(t, 51), align: 'c', accent: C.vermilion, px: 40 });
      return;
    }
    if (t >= T(46) - EPS) {
      let m = MONTAGE[0];
      for (const x of MONTAGE) if (on(t, x[0])) m = x;
      const dt = t - T(m[0]);
      const c = clampCam({ ...m[3], s: m[3].s * (1 + 0.07 * Math.exp(-dt * 16) + dt * 0.06) });
      cam(c);
      full(E(m[2]), { sharp: 0.45 });
      const st = STEPS[m[2] - 1];
      const ok = Math.exp(-dt * 7);
      if (st.region === 'can') q(E(1), { x: 960, y: 540, w: W, h: H, mode: 'maskOutline', mask: canMask, stick: 5, tint: tint(st.hex), a: ok });
      if (st.region === 'sign') q(E(1), { x: 960, y: 540, w: W, h: H, mode: 'maskOutline', mask: signMask, stick: 5, tint: tint(st.hex), a: ok });
      editHud(t, st, { pct: st.pct, label: st.chip, accent: st.hex });
      return;
    }
    const c = keys(t, { fx: 960, fy: 540, s: 1.1 }, [
      [T(34), 0.35, outExpo, { s: 1.0 }],
      [T(35), 0.5, outExpo, CAN],
      [T(36), T(37.5) - T(36), lin, { s: 1.82 }],
      [T(37.5) - 0.04, 0.3, inOutExpo, SIGN],
      [T(38), T(41) - T(38), lin, { s: 1.72 }],
      [T(43), 0.001, lin, { ...CAN, s: 2.1 }],
      [T(43), 0.3, outExpo, { s: 1.86 }],
      [T(43.5), T(45) - T(43.5), lin, { s: 1.94 }],
      [T(45) - 0.06, 0.5, inOut, { fx: 960, fy: 540, s: 1.0 }],
    ]);
    const hits = [[T(34), 10], [T(36), 14], [T(38), 14], [T(39), 12], [T(40), 12], [T(43.5), 14], [T(45), 8]];
    const [sx, sy] = shake(t, hits);
    const kick = hits.reduce((a, [s]) => a + decay(t, s, 12), 0);
    const full1 = clampCam({ ...c, s: Math.max(1.015, c.s) * (1 + kick * 0.035) });
    const c2 = clampCam({ ...full1, fx: full1.fx + sx, fy: full1.fy + sy });
    cam(c2);
    const { st } = kiosk(t);
    cam(c2);
    if (st && st.region !== 'all') {
      const a = 1 - seg(t, st.b, 0.85, inCubic);
      q(E(1), { x: 960, y: 540, w: W, h: H, mode: 'maskOutline', mask: st.region === 'can' ? canMask : signMask, stick: 5, tint: tint(st.hex), a });
    }
    if (st && st.k === 1) {
      // the NB3 enamel swatch that carries the target hex
      const k = seg(t, 36.1, 0.34, (x) => outBack(x, 2.2)) * (1 - seg(t, 37.4, 0.16, inCubic));
      if (k > 0) {
        hud();
        q(X.iSwatch, { x: 385, y: 345, s: 0.95 * k, rz: 9 + (1 - k) * 40, mode: 'shadow', blur: 20, pad: 60, a: 0.3 });
        q(X.iSwatch, { x: 370, y: 330, s: 0.95 * k, rz: 9 + (1 - k) * 40 });
        chip('#00C2A8', 370, 640, { align: 'c', accent: C.hex, px: 46, p: seg(t, 36.3, 0.2, outExpo) * (1 - seg(t, 37.3, 0.1)) });
      }
    }
    editHud(t, st, { pct: pctAt(t), label: st ? st.chip : null, accent: st?.hex || C.gold, num: st ? seg(t, st.b, 0.2, outExpo) : 0 });
  }

  // ---------------------------------------------------------------- 5. SAME MOJI
  const MEDIA = ['35MM MACRO DIORAMA', 'UKIYO-E WOODBLOCK', 'ARCHITECTURAL BLUEPRINT', 'DESIGNER VINYL TOY', 'RAINY ROOFTOP'];
  const ACC = [C.cobalt, C.vermilion, '#6BA8FF', C.gold, C.lantern];
  const MJ = (i) => X[`m${i + 1}`];
  const uvr = (x, y, w, h) => [x / 1024, y / 1280, (x + w) / 1024, (y + h) / 1280];

  function scMoji(t) {
    if (t < T(54) - EPS) {
      const n = t < T(53) - EPS ? 0 : 1;
      plate(t, T(52 + n), ['ONE HERO.', 'FIVE WORLDS.'][n], X.tMoji, { dark: true, color: n ? C.gold : C.cream, ghost: n ? C.vermilion : C.ink, maxW: 1720 });
      return;
    }
    if (t < T(59) - EPS) {
      let i = 0;
      while (i < 4 && on(t, 55 + i)) i++;
      const t0 = T(54 + i);
      const dt = t - t0;
      const pop = Math.exp(-dt * 15);
      const s = 1 + 0.045 * pop + dt * 0.03;
      const dir = i % 2 ? 1 : -1;
      const kk = i === 0 ? 1 : segS(t, t0, 0.2, outExpo);
      hud();
      // side panels: locked macro crops (eye / lantern), same rectangle in every medium
      const prev = MJ((i + 4) % 5);
      const side = (x, w, uv, d) => {
        const planes = [[1, 0, -(x - w / 2)], [-1, 0, x + w / 2]];
        if (kk < 1 && i > 0) q(prev, { x, y: 540, w, h: H, uv, planes, sharp: 0.5 });
        q(MJ(i), { x, y: 540 + d * (1 - kk) * H, w, h: H, uv, s, planes, sharp: 0.5 });
      };
      side(260, 520, uvr(452, 110, 350, 727), dir);
      side(1660, 520, uvr(452, 560, 340, 706), -dir);
      q(MJ(i), { x: 960, y: 540, w: 864, h: 1080, s, sharp: 0.3, planes: [[1, 0, -528], [-1, 0, 1392]] });
      rect(520, 0, 8, H, C.cream); rect(1392, 0, 8, H, C.cream);
      // registration flash
      const a = Math.exp(-dt * 4.5);
      const col = C.vermilion;
      rect(528, 585, 864, 3, col, a); rect(958, 0, 3, H, col, a);
      const rw = mix(700, 470, kk);
      q(ringTex, { x: 960, y: 585, w: rw, tint: tint(col), a });
      chip('SILHOUETTE LOCK', 960, 72, { align: 'c', accent: C.vermilion, px: 32 });
      chip(`${i + 1}/5  ${MEDIA[i]}`, 960, 1004, { align: 'c', accent: ACC[i], px: 38, p: segS(t, t0, 0.16, outExpo) });
      return;
    }
    if (t < T(60.5) - EPS) {
      // one face, five mediums, reshuffled on sixteenths
      let step = 0;
      while (step < 5 && on(t, 59 + (step + 1) * 0.25)) step++;
      const dt = t - T(59 + step * 0.25);
      const z = 1.0 + (t - T(59)) * 0.05 + 0.02 * Math.exp(-dt * 20);
      hud();
      const bounds = [-500, 700, 880, 1060, 1240, 2500];
      for (let i = 0; i < 5; i++) {
        const m = (i * 2 + step) % 5;
        q(MJ(m), { x: 960, y: 800, w: 1920, h: 2400, py: 0, s: z, sharp: 0.55, planes: [slantX(bounds[i], 1), slantX(bounds[i + 1], -1)] });
      }
      for (let i = 1; i < 5; i++) slantBar(bounds[i] - 4, 8, C.cream);
      chip('5 MEDIUMS, 1 SILHOUETTE', 960, 1004, { align: 'c', accent: C.vermilion, px: 38 });
      return;
    }
    scCards(t);
  }

  /** NB3 collector card: face in frame, or printed back. flip in degrees. */
  function card(i, o) {
    const w = o.w, h = w * 1.25;
    let a = ((o.flip || 0) % 360 + 360) % 360;
    const backSide = a > 90 && a < 270;
    q(X.back, { x: o.x + w * 0.05, y: o.y + w * 0.08, z: (o.z || 0) - 10, w, h, rz: o.rz, ry: a, mode: 'shadow', blur: 40, pad: w * 0.16, a: 0.45 });
    if (backSide) { q(X.back, { x: o.x, y: o.y, z: o.z, w, h, rz: o.rz, ry: a + 180, radius: 10 }); return; }
    const k = w / 1024;
    const base = { x: o.x, y: o.y, z: o.z, rz: o.rz, ry: a };
    q(G.WHITE, { ...base, w: w * 0.96, h: h * 0.96, tint: tint(C.cream) });
    q(MJ(i), { ...base, w: 828 * k, h: 1036 * k, px: -0 * k, py: -(585 - 640) * k * -1, sharp: 0.25 });
    q(X.frame, { ...base, w, h });
  }

  function scCards(t) {
    hud();
    const kick = [61, 62, 63].reduce((a, b) => a + decay(t, T(b), 10), 0);
    full(X.tMoji, { s: 1.14 + (t - T(60.5)) * 0.03 + kick * 0.02, rz: 0 });
    const [sx, sy] = shake(t, [[T(60.5), 10], [T(62), 12], [T(62.5), 10], [T(62.75), 10], [T(63), 10], [T(63.25), 10]]);
    cam({ fx: 960 + sx, fy: 540 + sy, s: 1 + kick * 0.02 });
    const gather = seg(t, 62.2, 0.22, inOutExpo);
    const FL = [[62.5, -1], [62.75, 1], [63, -1], [63.25, 1]];
    const zoom = seg(t, 63.4, T(64) - T(63.4), inExpo);
    // paint order: back of the stack first; top of the stack is card 4
    for (let n = 0; n < 5; n++) {
      const i = n;
      const o = n - 2;
      const inn = seg(t, 60.5 + n * 0.125, 0.3, (x) => outBack(x, 1.4));
      const turn = seg(t, 61.1 + n * 0.125, 0.28, inOut);
      const fan = { x: 960 + o * 318, y: 552 + o * o * 24, rz: o * 7.5, w: 452 };
      const stack = { x: 960 + o * 7, y: 540 - o * 6, rz: o * 2.4, w: 716 };
      let p = {
        x: mix(fan.x, stack.x, gather), y: mix(fan.y, stack.y, gather) + (1 - inn) * 1200,
        rz: mix(fan.rz, stack.rz, gather) + (1 - inn) * 50 * Math.sign(o || 1), w: mix(fan.w, stack.w, gather), flip: 180 - 180 * turn, z: 0,
      };
      const fi = 4 - n; // fling order from the top
      if (n > 0) {
        const [b, d] = FL[fi];
        const f = seg(t, b, 0.42, (x) => x * (0.55 + 0.45 * x));
        if (f > 0) p = { ...p, x: p.x + d * f * 2100, y: p.y - f * 420 + f * f * 700, rz: p.rz + d * f * 70, z: f * 620, flip: d * f * 200 };
        if (f >= 1) continue;
      } else {
        const fl = seg(t, 63.35, 0.2, inOut);
        p = { ...p, rz: p.rz * (1 - fl), x: mix(p.x, 960, fl), y: mix(p.y, 540, fl), flip: p.flip + 180 * fl, w: p.w * (1 + zoom * 2.4) };
      }
      card(i, p);
    }
    hud();
    chip('SAME MOJI', 56, 72, { p: chipP(t, 61.2, 62.4), accent: C.gold, px: 40 });
  }

  // ---------------------------------------------------------------- 6. FINALE
  const FROM = {
    'ticket-crate': [500, 500, -60], 'paper-pinwheel': [600, -500, 200], 'soda-can': [-500, -520, -120], 'enamel-sign': [300, -700, 25],
    'delivery-bike': [900, 300, 50], postbox: [-800, 200, -50], moji: [-100, -300, -14],
  };
  function scFinale(t) {
    const landHits = LANDINGS.map(([id, b]) => [T(b), id === 'moji' ? 26 : 9]);
    const [sx, sy] = shake(t, [[T(64), 10], ...landHits]);
    const toCard = T(70);
    if (t < toCard) {
      const c = keys(t, { fx: 1180, fy: 600, s: 1.5 }, [
        [T(64), 0.6, outExpo, { s: 1.4 }],
        [T(64), T(68) - T(64), inOutSine, { fx: 930, fy: 560, s: 1.1 }],
        [T(68), 0.3, outExpo, { fx: 960, fy: 540, s: 1.03 }],
      ]);
      const kick = landHits.reduce((a, [s, k]) => a + decay(t, s, 13) * (k / 12), 0);
      const c2 = clampCam({ ...c, s: c.s * (1 + kick * 0.016) });
      const c3 = clampCam({ ...c2, fx: c2.fx + sx, fy: c2.fy + sy });
      cam(c3);
      full(X.hole, { sharp: 0.2 });
      const done = t >= T(68);
      if (done) full(X.hero, { sharp: 0.2 });
      else for (const [id, b] of LANDINGS) if (on(t, b)) patch(X.hero, id);
      for (const [id, b] of LANDINGS) {
        const [x, y, w, h] = BOX[id];
        const age = t - T(b);
        if (age >= 0) {
          const e = Math.exp(-age * 7);
          if (e > 0.03) q(X[id], { x: x + w / 2, y: y + h / 2, w, h, pad: 16, mode: 'outline', stick: 3 + (1 - e) * 10, tint: tint(id === 'moji' ? C.vermilion : C.cobalt), a: e });
          continue;
        }
        const dur = id === 'moji' ? 0.6 : 0.46;
        const k = segS(t, T(b) - dur, dur, (x) => x * x * (0.35 + 0.65 * x));
        if (k <= 0) continue;
        const f = FROM[id];
        cutout(id, {
          x: x + w / 2 + f[0] * (1 - k), y: y + h / 2 + f[1] * (1 - k), rz: f[2] * (1 - k), z: (1 - k) * 760,
          stick: 6, lift: 0.1 + (1 - k) * 1.2, a: cl(k * 12),
        });
      }
      hud();
      const n = LANDINGS.filter(([, b]) => on(t, b)).length;
      chip(n < 7 ? `RECOMPOSING ${n}/7` : '1 IMAGE · 1 LAYER', 56, 72, { p: chipP(t, 64.4), accent: n < 7 ? C.cobalt : C.vermilion });
      return;
    }
    // a physical postcard that flips into the ticket
    const k = seg(t, 70, 0.42, outExpo);
    const fl = seg(t, 71.1, T(72) - T(71.1), (x) => x ** 2.6);
    hud();
    full(X.tSplit, { s: 1.2 - 0.04 * k, mul: rgb(C.gold) });
    const s = mix(mix(1.03, 0.66, k), 1, fl);
    const o = { x: 960, y: 540 - Math.sin(fl * Math.PI) * 40, rz: mix(-5 * k, 0, fl) + (t - T(70)) * 0.8 * (1 - fl), ry: fl * 180, rx: mix(k * 8, 0, fl), z: Math.sin(fl * Math.PI) * 180 };
    q(X.hero, { ...o, x: o.x + 30 * k, y: o.y + 46 * k, w: W, h: H, s, mode: 'shadow', blur: 60, pad: 90, a: 0.5 * k * (1 - fl) });
    if (fl * 180 < 90) {
      q(G.WHITE, { ...o, w: W + 70 * k, h: H + 70 * k, s, tint: tint('#FBF8F1') });
      q(X.hero, { ...o, w: W, h: H, s, sharp: 0.2 });
    } else q(X.ticket, { ...o, ry: o.ry + 180, w: W, h: H, s });
  }

  // ---------------------------------------------------------------- 7. CREDITS
  function scCredits(t) {
    const t0 = T(72);
    const [sx, sy] = shake(t, [[t0, 24], [T(74), 16]]);
    const z = 1.02 + (t - t0) * 0.011 + decay(t, t0, 9) * 0.06 + decay(t, T(74), 12) * 0.012;
    cam({ s: z, fx: 958 + sx, fy: 540 + sy });
    full(X.ticket);
    wordmark(t, t0, { y: 512, z: 0, width: 1260, sy: 1.1, stag: 0.018, from: 1.9 });
    const th = text('ONE IMAGE. NO LONGER FLAT.', DISPLAY(62), C.cobalt, -0.5);
    const k1 = seg(t, 73, 0.36, outExpo);
    q(th, { x: 960, y: 690 + (1 - k1) * 24, a: cl(k1 * 2) });
    const cr = text('Every image: Nano Banana 3. Every motion: Gemini 4 Neon.', MONO(34), C.ink);
    const k2 = seg(t, 75, 0.36, outExpo);
    q(cr, { x: 960, y: 788 + (1 - k2) * 20, a: cl(k2 * 2) });
    const k3 = seg(t, 73.6, T(74) - T(73.6), inCubic);
    if (k3 > 0) {
      const st = { x: 960, y: 288, s: mix(1.8, 0.37, k3), rz: mix(40, -9, k3) };
      q(X.iStamp, { ...st, x: st.x + 60 * (1 - k3), y: st.y + 90 * (1 - k3), mode: 'shadow', blur: 24, pad: 60, a: 0.25 * k3 });
      q(X.iStamp, { ...st, a: cl(k3 * 4) });
    }
  }

  // ---------------------------------------------------------------- post: misregistration + flashes on the hits
  const MIS = [
    [T(2), 3], [T(8), 9], [T(9.25), 6], [T(12), 5], [T(14), 4], [T(17), 6], [T(22), 4], [T(23), 5], [T(24), 5], [T(34), 4], [T(36), 4], [T(38), 5], [T(39), 4], [T(40), 4],
    [T(43), 4], [T(45), 3], ...[46, 46.5, 47, 47.5, 48, 48.5, 49, 49.25, 49.5, 49.75, 50].map((b) => [T(b), 5]), ...[54, 55, 56, 57, 58].map((b) => [T(b), 6]), [T(59), 5], [T(60.5), 4],
    [T(68), 6], [T(72), 8], [T(74), 3],
  ];
  const FLASH = [[T(8), 0.0], [T(12), 0.5], [T(17), 0.75], [T(22), 0.7], [T(34), 0.55], [T(46), 0.35], [T(50), 0.6], [T(54), 0.5], [T(60.5), 0.5], [T(68), 0.45], [T(72), 0.5]];
  function postAt(t) {
    let mis = 0, fl = 0;
    for (const [s, k] of MIS) mis += decay(t, s, 15) * k;
    for (const [s, k] of FLASH) if (t >= s - EPS && t - s < 0.12) fl = Math.max(fl, k * (1 - (t - s) / 0.12) ** 2);
    const white = seg(t, 31.6, T(32) - T(31.6), inCubic);
    return { mis: mis > 0.12 ? mis : 0, flash: [0.984, 0.966, 0.92, Math.max(fl, on(t, 32) ? 0 : white)] };
  }

  const SCENES = [
    [SEC.cold, scCold], [SEC.split, scSplit], [SEC.fan, scFan], [SEC.collapse, scDolly], [SEC.relight, scRelight],
    [SEC.edit, scEdit], [SEC.moji, scMoji], [SEC.finale, scFinale], [SEC.credits, scCredits],
  ];
  let samples = Number(new URLSearchParams(location.search).get('ss')) || 12;
  let now = 0;

  function seek(sec) {
    now = Math.max(0, Math.min(DURATION, Number(sec) || 0));
    let fn = scCold;
    for (const [b, f] of SCENES) if (on(now, b)) fn = f;
    G.frame(now, fn, { samples, shutter: 0.62, post: postAt(now), grain: X.grain });
    return now;
  }

  // warm every texture / shader path once so capture never sees a first-use hitch
  seek(initialTime);

  /** Live preview: click or press space to play with the synthesised track. */
  let playing = null;
  async function play() {
    if (playing) { playing.stop(); playing = null; return; }
    const { renderOpusBuffer } = await import('../audio/opusTrack.js');
    const buf = await renderOpusBuffer();
    const ctx = new AudioContext({ sampleRate: 48000 });
    const src = ctx.createBufferSource();
    src.buffer = buf; src.connect(ctx.destination);
    const from = now >= DURATION - 0.1 ? 0 : now;
    const t0 = ctx.currentTime + 0.1;
    src.start(t0, from);
    const prevSamples = samples;
    samples = 3;
    let live = true;
    const stop = () => { live = false; samples = prevSamples; try { src.stop(); } catch { /* already stopped */ } ctx.close(); };
    playing = { stop };
    const tick = () => {
      if (!live) return;
      const t = from + ctx.currentTime - t0;
      if (t >= DURATION) { stop(); playing = null; return; }
      seek(Math.max(0, t));
      requestAnimationFrame(tick);
    };
    tick();
  }
  canvas.addEventListener('click', play);
  window.addEventListener('keydown', (e) => { if (e.code === 'Space') { e.preventDefault(); play(); } });

  return {
    duration: DURATION,
    seek,
    play,
    setSamples: (n) => { samples = n; },
    getState: () => ({ time: now, beat: now / SPB, contacts: tray.contacts }),
  };
}
