#!/usr/bin/env node
/**
 * UNFLATTEN — Temporary Structural Placeholders Generator
 * Used ONLY while waiting for Nano Banana 3 quota reset so worker-front can develop
 * and test all 5 acts against exact paths, dimensions, RGBA channels, seg.png hit-test
 * RGB keys, depth/normal maps, edit masks, and JSON schemas.
 * Every file is tagged `placeholder: true` in manifest.json and MUST be replaced with
 * genuine Nano Banana 3 generations before worker-art marks DONE.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const ASSETS = path.join(ROOT, "public", "assets");

function magick(args) {
  execFileSync("magick", args, { maxBuffer: 128 * 1024 * 1024 });
}

function ensureDir(p) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
}

const W = 1920;
const H = 1080;

// 1. Layers (5 full-canvas RGBA PNGs with real transparency & distinct Z planes)
const layer1 = path.join(ASSETS, "layers/layer-1.png");
ensureDir(layer1);
magick([
  "-size", `${W}x${H}`, "gradient:#E8E1CE-#F6F1E4",
  "-fill", "#FAF7F0", "-stroke", "#D9D0BC", "-strokewidth", "2",
  "-draw", "polygon 1360,170 1560,110 1740,160 1690,220 1420,230",
  "-draw", "polygon 1140,210 1280,175 1370,225 1200,245",
  "-fill", "#4C5264", "-pointsize", "20", "-gravity", "NorthWest",
  "-annotate", "+28+24", "[TEMP PLACEHOLDER — L1 SKY PAPER · awaiting NB3 quota reset]",
  "PNG32:" + layer1,
]);

const layer2 = path.join(ASSETS, "layers/layer-2.png");
magick([
  "-size", `${W}x${H}`, "xc:none",
  "-fill", "#8AA8F8", "-stroke", "#14151A", "-strokewidth", "3",
  "-draw", "polygon 110,640 110,410 260,330 410,410 410,640",
  "-fill", "#FFD470", "-draw", "polygon 390,640 390,370 550,295 710,370 710,640",
  "-fill", "#B9CBF9", "-draw", "polygon 1240,640 1240,340 1420,250 1600,340 1600,640",
  "-fill", "#FF9A8B", "-draw", "polygon 1560,640 1560,410 1720,345 1860,410 1860,640",
  "PNG32:" + layer2,
]);

const layer3 = path.join(ASSETS, "layers/layer-3.png");
magick([
  "-size", `${W}x${H}`, "xc:none",
  // Stepped terrace & street
  "-fill", "#EBE4D3", "-stroke", "#14151A", "-strokewidth", "3",
  "-draw", "rectangle 0,620 1920,1080",
  "-fill", "#DFD6C0", "-draw", "rectangle 0,760 1920,860",
  "-fill", "#CFC5AC", "-draw", "rectangle 0,920 1920,1080",
  // Left print shop poster wall
  "-fill", "#FAF7F0", "-draw", "rectangle 80,380 560,760",
  "-fill", "#1B4DFF", "-draw", "rectangle 120,430 280,620",
  "-fill", "#FFB81C", "-draw", "rectangle 310,430 510,590",
  // Right Solar Soda kiosk structure
  "-fill", "#FAF7F0", "-draw", "rectangle 980,320 1760,790",
  // Striped awning
  "-fill", "#1B4DFF", "-draw", "polygon 950,430 1790,430 1830,520 910,520",
  "-fill", "#FAF7F0", "-draw", "rectangle 1040,430 1130,520",
  "-draw", "rectangle 1240,430 1330,520",
  "-draw", "rectangle 1440,430 1530,520",
  "-draw", "rectangle 1640,430 1730,520",
  // Kiosk counter
  "-fill", "#E2D9C4", "-draw", "rectangle 980,680 1760,790",
  "PNG32:" + layer3,
]);

// Interactive objects definition (exact bboxes shared across layer-4, seg.png, cutouts/)
const objects = [
  {
    id: "moji",
    label: "Moji the Gecko Courier",
    chip: "NATIVE RGBA",
    colorHex: "#1B4DFF",
    rgb: [27, 77, 255],
    bbox: [540, 520, 260, 380],
    draw: [
      "-fill", "#1B4DFF", "-stroke", "#14151A", "-strokewidth", "4",
      "-draw", "roundrectangle 585,620 755,865 55,55",
      "-draw", "circle 670,585 670,528",
      "-fill", "#FFB81C", "-draw", "circle 642,578 642,562", "-draw", "circle 698,578 698,562",
      "-fill", "#FAF7F0", "-draw", "polygon 600,660 745,730 725,805 585,740",
      "-fill", "#FFAA1D", "-draw", "circle 715,725 715,698",
      "-fill", "#FF3B2F", "-draw", "ellipse 625,882 28,12 0,360", "-draw", "ellipse 715,882 28,12 0,360",
    ],
  },
  {
    id: "soda-can",
    label: "Solar Soda Curved Can",
    chip: "NATIVE RGBA",
    colorHex: "#FFB81C",
    rgb: [255, 184, 28],
    bbox: [1150, 510, 170, 250],
    draw: [
      "-fill", "#FFB81C", "-stroke", "#14151A", "-strokewidth", "4",
      "-draw", "roundrectangle 1165,530 1305,745 24,24",
      "-fill", "#FAF7F0", "-draw", "ellipse 1235,534 68,16 0,360",
      "-fill", "#1B4DFF", "-draw", "rectangle 1167,605 1303,675",
    ],
  },
  {
    id: "enamel-sign",
    label: "Solar Soda Enamel Sign",
    chip: "NATIVE RGBA",
    colorHex: "#00C2A8",
    rgb: [0, 194, 168],
    bbox: [1060, 270, 580, 145],
    draw: [
      "-fill", "#1B4DFF", "-stroke", "#14151A", "-strokewidth", "5",
      "-draw", "roundrectangle 1070,280 1630,405 16,16",
      "-fill", "#FAF7F0", "-stroke", "none", "-pointsize", "58",
      "-annotate", "+1145+362", "SOLAR SODA",
    ],
  },
  {
    id: "postbox",
    label: "Vermilion Enamel Postbox",
    chip: "NATIVE RGBA",
    colorHex: "#FF3B2F",
    rgb: [255, 59, 47],
    bbox: [220, 620, 150, 260],
    draw: [
      "-fill", "#FF3B2F", "-stroke", "#14151A", "-strokewidth", "4",
      "-draw", "roundrectangle 235,640 355,865 36,36",
      "-fill", "#14151A", "-draw", "rectangle 258,705 332,722",
    ],
  },
  {
    id: "ticket-crate",
    label: "Folded Ticket Crate",
    chip: "NATIVE RGBA",
    colorHex: "#D97706",
    rgb: [217, 119, 6],
    bbox: [890, 740, 210, 170],
    draw: [
      "-fill", "#E0A85B", "-stroke", "#14151A", "-strokewidth", "4",
      "-draw", "rectangle 905,780 1085,895",
      "-fill", "#FAF7F0", "-draw", "polygon 920,780 960,748 1060,752 1070,780",
    ],
  },
  {
    id: "delivery-bike",
    label: "Cobalt Courier Bike",
    chip: "NATIVE RGBA",
    colorHex: "#7C3AED",
    rgb: [124, 58, 237],
    bbox: [1480, 690, 270, 210],
    draw: [
      "-fill", "none", "-stroke", "#14151A", "-strokewidth", "10",
      "-draw", "circle 1545,830 1545,782", "-draw", "circle 1690,830 1690,782",
      "-stroke", "#1B4DFF", "-strokewidth", "10",
      "-draw", "polyline 1545,830 1615,745 1690,830 1610,830 1545,830",
      "-fill", "#FFB81C", "-stroke", "#14151A", "-strokewidth", "3",
      "-draw", "rectangle 1665,710 1730,755",
    ],
  },
  {
    id: "paper-pinwheel",
    label: "Origami Paper Pinwheel",
    chip: "NATIVE RGBA",
    colorHex: "#EC4899",
    rgb: [236, 72, 153],
    bbox: [1355, 535, 115, 195],
    draw: [
      "-fill", "#FAF7F0", "-stroke", "#14151A", "-strokewidth", "3",
      "-draw", "polygon 1380,660 1445,660 1435,720 1390,720",
      "-draw", "line 1412,660 1412,585",
      "-fill", "#FF3B2F", "-draw", "polygon 1412,585 1368,550 1412,545",
      "-fill", "#1B4DFF", "-draw", "polygon 1412,585 1456,555 1452,595",
      "-fill", "#FFB81C", "-draw", "polygon 1412,585 1448,625 1408,628",
      "-fill", "#00C2A8", "-draw", "polygon 1412,585 1370,618 1375,580",
    ],
  },
];

// Layer 4: All interactive props on transparent canvas
const layer4 = path.join(ASSETS, "layers/layer-4.png");
const layer4Args = ["-size", `${W}x${H}`, "xc:none"];
for (const o of objects) layer4Args.push(...o.draw);
layer4Args.push("PNG32:" + layer4);
magick(layer4Args);

// Layer 5: Near-lens foreground ticket corners & upper bunting
const layer5 = path.join(ASSETS, "layers/layer-5.png");
magick([
  "-size", `${W}x${H}`, "xc:none",
  // Upper-left & upper-right bunting flags
  "-fill", "#FF3B2F", "-stroke", "#14151A", "-strokewidth", "3",
  "-draw", "polygon 0,0 130,0 75,115",
  "-fill", "#FFB81C", "-draw", "polygon 130,0 260,0 195,95",
  "-fill", "#1B4DFF", "-draw", "polygon 1660,0 1790,0 1725,95",
  "-fill", "#FF3B2F", "-draw", "polygon 1790,0 1920,0 1855,115",
  // Bottom foreground paper curb corners
  "-fill", "#FAF7F0", "-draw", "polygon 0,930 280,1010 340,1080 0,1080",
  "-fill", "#1B4DFF", "-draw", "polygon 1580,1080 1650,995 1920,920 1920,1080",
  "PNG32:" + layer5,
]);

// Hole-fill reference = layer1 + layer2 + layer3 + layer5 (all movable props removed!)
const holeFill = path.join(ASSETS, "cutouts/hole-fill.webp");
ensureDir(holeFill);
magick([
  layer1, layer2, "-composite", layer3, "-composite", layer5, "-composite",
  "-quality", "90", holeFill,
]);

// Hero master = layer1 + layer2 + layer3 + layer4 + layer5
const heroWebp = path.join(ASSETS, "hero/hero.webp");
ensureDir(heroWebp);
magick([
  layer1, layer2, "-composite", layer3, "-composite", layer4, "-composite", layer5, "-composite",
  "-quality", "90", heroWebp,
]);

// layers.json
fs.writeFileSync(
  path.join(ASSETS, "layers/layers.json"),
  JSON.stringify({
    width: W,
    height: H,
    zSandwichedAfterOrder: 2,
    placeholder: true,
    layers: [
      { id: "layer-1", file: "layers/layer-1.png", order: 1, z: -2.0, parallax: 0.15, label: "Sky Paper Backdrop", chip: "L1 SKY PAPER" },
      { id: "layer-2", file: "layers/layer-2.png", order: 2, z: -1.0, parallax: 0.40, label: "Folded Print Towers", chip: "L2 PRINT TOWERS" },
      { id: "layer-3", file: "layers/layer-3.png", order: 3, z: 0.0, parallax: 0.70, label: "Kiosk Street Terrace", chip: "L3 KIOSK STREET" },
      { id: "layer-4", file: "layers/layer-4.png", order: 4, z: 1.0, parallax: 1.05, label: "Moji & Hero Props", chip: "L4 MOJI & PROPS" },
      { id: "layer-5", file: "layers/layer-5.png", order: 5, z: 2.0, parallax: 1.55, label: "Near Ticket Frame", chip: "L5 TICKET FRAME" },
    ],
  }, null, 2) + "\n",
);

// 2. Perception: seg.png + cutouts/<id>.png + seg.json
const segPng = path.join(ASSETS, "perception/seg.png");
ensureDir(segPng);
const segArgs = ["-size", `${W}x${H}`, "xc:#000000", "+antialias"];
const segJsonObjects = [];
for (const o of objects) {
  const [x, y, bw, bh] = o.bbox;
  segArgs.push("-fill", o.colorHex, "-stroke", "none", "-draw", `roundrectangle ${x + 4},${y + 4} ${x + bw - 4},${y + bh - 4} 18,18`);
  // Render individual tight cutout PNG
  const cutPath = path.join(ASSETS, `cutouts/${o.id}.png`);
  ensureDir(cutPath);
  magick([
    "-size", `${W}x${H}`, "xc:none",
    ...o.draw,
    "-crop", `${bw}x${bh}+${x}+${y}`, "+repage",
    "PNG32:" + cutPath,
  ]);
  segJsonObjects.push({
    id: o.id,
    label: o.label,
    chip: o.chip,
    colorHex: o.colorHex,
    rgb: o.rgb,
    bbox: o.bbox,
    normBbox: [
      Number((x / W).toFixed(5)),
      Number((y / H).toFixed(5)),
      Number((bw / W).toFixed(5)),
      Number((bh / H).toFixed(5)),
    ],
    cutoutFile: `cutouts/${o.id}.png`,
    areaPct: Number(((bw * bh) / (W * H) * 100).toFixed(2)),
  });
}
segArgs.push("-define", "png:color-type=2", segPng);
magick(segArgs);

fs.writeFileSync(
  path.join(ASSETS, "perception/seg.json"),
  JSON.stringify({
    width: W,
    height: H,
    placeholder: true,
    holeFillFile: "cutouts/hole-fill.webp",
    objects: segJsonObjects,
  }, null, 2) + "\n",
);

// Depth map (white=near, black=far) + normal map
const depthWebp = path.join(ASSETS, "perception/depth.webp");
magick([
  "-size", `${W}x${H}`, "gradient:#151515-#B8B8B8",
  "-fill", "#525252", "-draw", "rectangle 80,380 560,760",
  "-fill", "#787878", "-draw", "rectangle 980,320 1760,790",
  "-fill", "#D8D8D8", "-draw", "roundrectangle 560,520 780,890 48,48",
  "-fill", "#C8C8C8", "-draw", "roundrectangle 1160,520 1310,750 20,20",
  "-fill", "#EFEFEF", "-draw", "polygon 0,930 280,1010 340,1080 0,1080",
  "-draw", "polygon 1580,1080 1650,995 1920,920 1920,1080",
  "-blur", "0x6",
  "-define", "webp:lossless=true",
  depthWebp,
]);

const normalWebp = path.join(ASSETS, "perception/normal.webp");
magick([
  "-size", `${W}x${H}`, "xc:#8080FF",
  "-fill", "#9078F5", "-draw", "rectangle 0,620 1920,1080",
  "-fill", "#6888F8", "-draw", "rectangle 980,320 1760,790",
  "-fill", "#A090FF", "-draw", "roundrectangle 560,520 780,890 48,48",
  "-blur", "0x4",
  "-define", "webp:lossless=true",
  normalWebp,
]);

// 3. Edit Chain (edit-0..6 + masks + edits.json) + text/sign-{en,uk,ja,es}.webp + text/can-label.webp
const editSpecs = [
  {
    index: 0, id: "edit-0", label: "Original Kiosk Close-Up", chip: "ORIGINAL INPUT",
    prompt: "Daylight macro shot of the Solar Soda kiosk counter, cobalt enamel sign, and marigold curved aluminum soda can.",
    hex: "#FFB81C", nb3Feature: "base-scene",
    canColor: "#FFB81C", signText: "PRINT & FIZZ", bgSky: "#EFE9DA", wrappedLabel: false, rain: false,
  },
  {
    index: 1, id: "edit-1", label: "Exact Hex Recolor", chip: "HEX LOCK #00C2A8",
    prompt: "Recolor only the glossy soda can body to exact hex #00C2A8 while keeping reflections, label, and kiosk untouched.",
    hex: "#00C2A8", nb3Feature: "exact-hex-recolor",
    canColor: "#00C2A8", signText: "PRINT & FIZZ", bgSky: "#EFE9DA", wrappedLabel: false, rain: false,
  },
  {
    index: 2, id: "edit-2", label: "Font Restyle & Text Swap", chip: "FONT RESTYLE",
    prompt: "Swap only the enamel shop sign lettering to 'UNFLATTEN' in bold geometric Bauhaus condensed type.",
    hex: "#1B4DFF", nb3Feature: "font-by-name-restyle",
    canColor: "#00C2A8", signText: "UNFLATTEN", bgSky: "#EFE9DA", wrappedLabel: false, rain: false,
  },
  {
    index: 3, id: "edit-3", label: "In-Image Translation (Ukrainian)", chip: "IN-IMAGE TYPE: Українська",
    prompt: "Translate only the enamel shop sign text into Ukrainian 'РОЗГОРНУТИ' matching enamel sheen and rivets.",
    hex: "#1B4DFF", nb3Feature: "in-image-translation",
    canColor: "#00C2A8", signText: "РОЗГОРНУТИ", bgSky: "#EFE9DA", wrappedLabel: false, rain: false,
  },
  {
    index: 4, id: "edit-4", label: "In-Image Translation (Japanese)", chip: "IN-IMAGE TYPE: 日本語",
    prompt: "Translate only the enamel shop sign text into Japanese 'アンフラット' preserving sign lighting and perspective.",
    hex: "#1B4DFF", nb3Feature: "in-image-translation",
    canColor: "#00C2A8", signText: "ANFLAT [JA]", bgSky: "#EFE9DA", wrappedLabel: false, rain: false,
  },
  {
    index: 5, id: "edit-5", label: "Curved Surface Label Wrap", chip: "CURVED WRAP",
    prompt: "Wrap a bold vermilion-and-cream geometric festival label around the curved cylindrical soda can with specular highlights.",
    hex: "#FF3B2F", nb3Feature: "curved-surface-wrap",
    canColor: "#00C2A8", signText: "UNFLATTEN", bgSky: "#EFE9DA", wrappedLabel: true, rain: false,
  },
  {
    index: 6, id: "edit-6", label: "Golden Rain Lighting Shift", chip: "SCENE RELIGHT",
    prompt: "Shift the exact same locked kiosk to golden-hour rain with wet counter reflections and warm lamp glow.",
    hex: "#FFAA1D", nb3Feature: "multi-turn-relight",
    canColor: "#00C2A8", signText: "UNFLATTEN", bgSky: "#2C354C", wrappedLabel: true, rain: true,
  },
];

for (const s of editSpecs) {
  const out = path.join(ASSETS, `edits/${s.id}.webp`);
  ensureDir(out);
  const args = [
    "-size", `${W}x${H}`, `xc:${s.bgSky}`,
    // Counter
    "-fill", s.rain ? "#3F3A36" : "#E5DCC8", "-stroke", "#14151A", "-strokewidth", "4",
    "-draw", "rectangle 0,720 1920,1080",
    // Kiosk rear wall
    "-fill", s.rain ? "#4C4742" : "#FAF7F0", "-draw", "rectangle 160,120 1760,720",
    // Enamel shop sign
    "-fill", "#1B4DFF", "-stroke", "#14151A", "-strokewidth", "6",
    "-draw", "roundrectangle 420,160 1500,360 22,22",
    "-fill", "#FAF7F0", "-stroke", "none", "-pointsize", "96", "-gravity", "North",
    "-annotate", "+0+215", s.signText,
    // Curved soda can
    "-gravity", "NorthWest",
    "-fill", s.canColor, "-stroke", "#14151A", "-strokewidth", "5",
    "-draw", "roundrectangle 790,440 1130,900 44,44",
    "-fill", "#E8ECF2", "-draw", "ellipse 960,446 164,26 0,360",
  ];
  if (s.wrappedLabel) {
    args.push(
      "-fill", "#FF3B2F", "-stroke", "#14151A", "-strokewidth", "3",
      "-draw", "rectangle 793,560 1127,760",
      "-fill", "#FAF7F0", "-stroke", "none", "-pointsize", "42",
      "-annotate", "+835+670", "EDITION 03",
    );
  } else {
    args.push(
      "-fill", "#14151A", "-stroke", "none", "-pointsize", "42",
      "-annotate", "+830+670", "SOLAR SODA",
    );
  }
  if (s.rain) {
    args.push("-fill", "rgba(255,184,28,0.20)", "-draw", "rectangle 0,0 1920,1080");
  }
  args.push("-quality", "90", out);
  magick(args);
}

// Compute real diff masks via asset-pipeline.mjs
const editJsonSteps = [
  {
    index: 0, id: "edit-0", file: "edits/edit-0.webp", maskFile: null,
    label: editSpecs[0].label, chip: editSpecs[0].chip, prompt: editSpecs[0].prompt,
    hex: editSpecs[0].hex, untouchedPct: 100.0, nb3Feature: editSpecs[0].nb3Feature,
  },
];
for (let i = 1; i < editSpecs.length; i++) {
  const prev = path.join(ASSETS, `edits/edit-${i - 1}.webp`);
  const curr = path.join(ASSETS, `edits/edit-${i}.webp`);
  const maskRel = `edits/masks/edit-${i}-mask.png`;
  const maskAbs = path.join(ASSETS, maskRel);
  const res = JSON.parse(
    execFileSync("node", [
      path.join(ROOT, "scripts/asset-pipeline.mjs"),
      "diff-mask", "--before", prev, "--after", curr, "--outMask", maskAbs, "--threshold", "18",
    ]).toString("utf8"),
  );
  editJsonSteps.push({
    index: i,
    id: editSpecs[i].id,
    file: `edits/${editSpecs[i].id}.webp`,
    maskFile: maskRel,
    label: editSpecs[i].label,
    chip: editSpecs[i].chip,
    prompt: editSpecs[i].prompt,
    hex: editSpecs[i].hex,
    untouchedPct: res.untouchedPct,
    nb3Feature: editSpecs[i].nb3Feature,
  });
}
fs.writeFileSync(
  path.join(ASSETS, "edits/edits.json"),
  JSON.stringify({ width: W, height: H, placeholder: true, steps: editJsonSteps }, null, 2) + "\n",
);

// Text crops: sign-{en,uk,ja,es}.webp + can-label.webp
const signs = [
  { lang: "en", text: "UNFLATTEN" },
  { lang: "uk", text: "РОЗГОРНУТИ" },
  { lang: "ja", text: "ANFLAT [JA]" },
  { lang: "es", text: "DESPLEGAR" },
];
for (const sg of signs) {
  const p = path.join(ASSETS, `text/sign-${sg.lang}.webp`);
  ensureDir(p);
  magick([
    "-size", "1200x480", "xc:#F6F1E4",
    "-fill", "#1B4DFF", "-stroke", "#14151A", "-strokewidth", "6",
    "-draw", "roundrectangle 60,70 1140,410 26,26",
    "-fill", "#FAF7F0", "-stroke", "none", "-pointsize", "96", "-gravity", "Center",
    "-annotate", "+0+0", sg.text,
    "-quality", "90", p,
  ]);
}
const canLabel = path.join(ASSETS, "text/can-label.webp");
magick([
  path.join(ASSETS, "edits/edit-5.webp"),
  "-crop", "760x760+580+300", "+repage", "-quality", "90", canLabel,
]);

// 4. Character sheet + 5 Match-Cut Cards (1024x1280, Moji centered at 0.5, 0.54)
const mojiSheet = path.join(ASSETS, "character/moji-sheet.webp");
ensureDir(mojiSheet);
magick([
  "-size", "1920x1080", "xc:#F6F1E4",
  "-fill", "#1B4DFF", "-stroke", "#14151A", "-strokewidth", "4",
  "-draw", "roundrectangle 140,260 440,820 80,80",
  "-draw", "roundrectangle 580,260 880,820 80,80",
  "-draw", "roundrectangle 1020,260 1320,820 80,80",
  "-draw", "roundrectangle 1460,260 1760,820 80,80",
  "-fill", "#14151A", "-stroke", "none", "-pointsize", "36", "-gravity", "North",
  "-annotate", "+0+64", "MOJI CHARACTER SHEET [TEMP PLACEHOLDER]",
  "-quality", "90", mojiSheet,
]);

const mojiFrames = [
  { id: "moji-1", title: "35mm Macro Diorama", chip: "35MM MACRO DIORAMA", bg: "#F6F1E4", accentHex: "#1B4DFF" },
  { id: "moji-2", title: "Ukiyo-e Woodblock", chip: "UKIYO-E WOODBLOCK", bg: "#ECE2C9", accentHex: "#FF3B2F" },
  { id: "moji-3", title: "Architectural Blueprint", chip: "ARCHITECTURAL BLUEPRINT", bg: "#10356B", accentHex: "#6BA8FF" },
  { id: "moji-4", title: "Designer Vinyl Toy", chip: "DESIGNER VINYL TOY", bg: "#E7EBF2", accentHex: "#FFB81C" },
  { id: "moji-5", title: "Rainy Twilight Rooftop", chip: "RAINY ROOFTOP", bg: "#1C2438", accentHex: "#FFAA1D" },
];
for (const f of mojiFrames) {
  const out = path.join(ASSETS, `character/${f.id}.webp`);
  magick([
    "-size", "1024x1280", `xc:${f.bg}`,
    "-fill", f.id === "moji-3" ? "none" : "#1B4DFF",
    "-stroke", f.id === "moji-3" ? "#FAF7F0" : "#14151A",
    "-strokewidth", "5",
    "-draw", "roundrectangle 350,510 674,980 95,95",
    "-draw", "circle 512,430 512,320",
    "-fill", "#FAF7F0", "-draw", "polygon 380,600 650,720 615,830 355,710",
    "-fill", "#FFAA1D", "-draw", "circle 600,720 600,675",
    "-fill", f.id === "moji-3" || f.id === "moji-5" ? "#FAF7F0" : "#14151A",
    "-stroke", "none", "-pointsize", "34", "-gravity", "South",
    "-annotate", "+0+64", `${f.chip} [TEMP]`,
    "-quality", "90", out,
  ]);
}
fs.writeFileSync(
  path.join(ASSETS, "character/character.json"),
  JSON.stringify({
    sheetFile: "character/moji-sheet.webp",
    aspect: "4:5",
    width: 1024,
    height: 1280,
    placeholder: true,
    anchor: { x: 0.5, y: 0.54 },
    frames: mojiFrames.map((f) => ({
      id: f.id,
      file: `character/${f.id}.webp`,
      title: f.title,
      chip: f.chip,
      accentHex: f.accentHex,
    })),
  }, null, 2) + "\n",
);

// 5. NANO BANANA MAXIMUM — Relight Master Plates (day / golden / dusk, pixel-aligned to hero)
const relightDay = path.join(ASSETS, "relight/day.webp");
const relightGolden = path.join(ASSETS, "relight/golden.webp");
const relightDusk = path.join(ASSETS, "relight/dusk.webp");
ensureDir(relightDay);
fs.copyFileSync(heroWebp, relightDay);
magick([
  heroWebp,
  "-modulate", "94,118,98",
  "-fill", "#FF9A2E", "-colorize", "16%",
  "-quality", "90", relightGolden,
]);
magick([
  heroWebp,
  "-modulate", "48,108,103",
  "-fill", "#101E4A", "-colorize", "34%",
  "-quality", "90", relightDusk,
]);
fs.writeFileSync(
  path.join(ASSETS, "relight/relight.json"),
  JSON.stringify({
    width: W,
    height: H,
    placeholder: true,
    depthFile: "perception/depth.webp",
    normalFile: "perception/normal.webp",
    plates: {
      day: "relight/day.webp",
      golden: "relight/golden.webp",
      dusk: "relight/dusk.webp",
    },
  }, null, 2) + "\n",
);

// 6. NANO BANANA MAXIMUM — Surfaces (paper-bg, paper-grain, hole-hatching, physics-tray)
const paperBg = path.join(ASSETS, "surfaces/paper-bg.webp");
const paperGrain = path.join(ASSETS, "surfaces/paper-grain.webp");
const holeHatching = path.join(ASSETS, "surfaces/hole-hatching.webp");
const physicsTray = path.join(ASSETS, "surfaces/physics-tray.webp");
ensureDir(paperBg);
magick([
  "-size", "1024x1024", "xc:#F6F1E4",
  "-attenuate", "0.18", "+noise", "Gaussian",
  "-blur", "0x0.5", "-quality", "88", paperBg,
]);
magick([
  "-size", "1024x1024", "xc:#808080",
  "-attenuate", "0.45", "+noise", "Uniform",
  "-colorspace", "Gray", "-quality", "88", paperGrain,
]);
// Diagonal architectural hatching tile
const hatchDraws = [];
for (let k = -1024; k < 2048; k += 24) {
  hatchDraws.push("-draw", `line ${k},0 ${k + 1024},1024`);
}
magick([
  "-size", "1024x1024", "xc:#FAF7F0",
  "-stroke", "rgba(27,77,255,0.42)", "-strokewidth", "3",
  ...hatchDraws,
  "-stroke", "#FF3B2F", "-strokewidth", "2", "-fill", "none",
  "-draw", "circle 128,128 128,112", "-draw", "circle 896,896 896,880",
  "-quality", "90", holeHatching,
]);
magick([
  "-size", "1920x480", "xc:#DFC89E",
  "-fill", "#FAF7F0", "-stroke", "#14151A", "-strokewidth", "8",
  "-draw", "roundrectangle 28,28 1892,452 24,24",
  "-fill", "#EBE4D3", "-stroke", "#4C5264", "-strokewidth", "2",
  "-draw", "roundrectangle 54,54 1866,426 14,14",
  "-fill", "#FFB81C", "-stroke", "#14151A", "-strokewidth", "2",
  "-draw", "circle 78,78 78,66", "-draw", "circle 1842,78 1842,66",
  "-draw", "circle 78,402 78,390", "-draw", "circle 1842,402 1842,390",
  "-quality", "90", physicsTray,
]);
fs.writeFileSync(
  path.join(ASSETS, "surfaces/surfaces.json"),
  JSON.stringify({
    placeholder: true,
    paperBg: { file: "surfaces/paper-bg.webp", width: 1024, height: 1024, mode: "tile" },
    paperGrain: { file: "surfaces/paper-grain.webp", width: 1024, height: 1024, mode: "tile" },
    holeHatching: { file: "surfaces/hole-hatching.webp", width: 1024, height: 1024, mode: "tile" },
    physicsTray: { file: "surfaces/physics-tray.webp", width: 1920, height: 480, mode: "cover" },
  }, null, 2) + "\n",
);

// 7. NANO BANANA MAXIMUM — Card Back & Transparent-Center Card Frame (4:5 1024x1280)
const cardBack = path.join(ASSETS, "cards/card-back.webp");
const cardFrame = path.join(ASSETS, "cards/card-frame.png");
ensureDir(cardBack);
magick([
  "-size", "1024x1280", "xc:#1B4DFF",
  "-fill", "none", "-stroke", "#FAF7F0", "-strokewidth", "6",
  "-draw", "roundrectangle 44,44 980,1236 28,28",
  "-stroke", "#FFB81C", "-strokewidth", "4",
  "-draw", "roundrectangle 76,76 948,1204 18,18",
  "-fill", "#FFB81C", "-stroke", "#14151A", "-strokewidth", "5",
  "-draw", "circle 512,640 512,430",
  "-fill", "#FAF7F0", "-stroke", "none", "-pointsize", "48", "-gravity", "Center",
  "-annotate", "+0+0", "THE FOLDED CITY",
  "-quality", "90", cardBack,
]);
magick([
  "-size", "1024x1280", "xc:#FAF7F0",
  "-fill", "#FF00FF", "-draw", "roundrectangle 52,52 972,1130 20,20",
  "-transparent", "#FF00FF",
  "-fill", "none", "-stroke", "#14151A", "-strokewidth", "4",
  "-draw", "roundrectangle 52,52 972,1130 20,20",
  "PNG32:" + cardFrame,
]);

// 8. NANO BANANA MAXIMUM — Act & Demo Punch-Card Backdrops (16:9 1920x1080)
const titleSpecs = [
  { id: "split", file: "titles/title-split.webp", bg: "#F6F1E4", accent: "#1B4DFF", ink: "#14151A", punch: "FIVE LIVE PLANES" },
  { id: "lift", file: "titles/title-lift.webp", bg: "#EBE4D3", accent: "#FF3B2F", ink: "#14151A", punch: "PEEL ONE OBJECT" },
  { id: "relight", file: "titles/title-relight.webp", bg: "#14151A", accent: "#FFB81C", ink: "#FAF7F0", punch: "RELIGHT FROM DEPTH" },
  { id: "edits", file: "titles/title-edits.webp", bg: "#F6F1E4", accent: "#00C2A8", ink: "#14151A", punch: "SURGICAL EDIT CHAIN" },
  { id: "moji", file: "titles/title-moji.webp", bg: "#1B4DFF", accent: "#FFB81C", ink: "#FAF7F0", punch: "ONE CONSISTENT HERO" },
];
for (const t of titleSpecs) {
  const out = path.join(ASSETS, t.file);
  ensureDir(out);
  magick([
    "-size", `${W}x${H}`, `xc:${t.bg}`,
    "-fill", t.accent, "-stroke", "none",
    "-draw", "polygon 0,0 380,0 0,320",
    "-draw", "polygon 1920,1080 1540,1080 1920,760",
    "-quality", "90", out,
  ]);
}
fs.writeFileSync(
  path.join(ASSETS, "titles/titles.json"),
  JSON.stringify({
    width: W,
    height: H,
    placeholder: true,
    titles: titleSpecs.map(({ id, file, ink, punch }) => ({ id, file, ink, punch })),
  }, null, 2) + "\n",
);

// 9. NANO BANANA MAXIMUM — Miniature Tactile UI Icons & Brand Stamp (512x512 RGBA PNGs)
const iconSpecs = [
  { id: "lantern", file: "icons/icon-lantern.png", label: "Amber Seed Lantern", fill: "#FFB81C", accent: "#FF3B2F" },
  { id: "layers", file: "icons/icon-layers.png", label: "Five Folded Planes", fill: "#1B4DFF", accent: "#FFB81C" },
  { id: "peel", file: "icons/icon-peel.png", label: "Peeled Sticker Corner", fill: "#FF3B2F", accent: "#FAF7F0" },
  { id: "swatch", file: "icons/icon-swatch.png", label: "Hex Lock Ink Swatch", fill: "#00C2A8", accent: "#14151A" },
  { id: "sound", file: "icons/icon-sound.png", label: "Audio Toggle Bell", fill: "#FFB81C", accent: "#1B4DFF" },
  { id: "stamp-moji", file: "icons/stamp-moji.png", label: "Moji Festival Passport Stamp", fill: "#1B4DFF", accent: "#FF3B2F" },
];
for (const ic of iconSpecs) {
  const out = path.join(ASSETS, ic.file);
  ensureDir(out);
  magick([
    "-size", "512x512", "xc:none",
    "-fill", ic.fill, "-stroke", "#14151A", "-strokewidth", "14",
    "-draw", "circle 256,256 256,76",
    "-fill", ic.accent, "-draw", "roundrectangle 176,176 336,336 28,28",
    "PNG32:" + out,
  ]);
}
fs.writeFileSync(
  path.join(ASSETS, "icons/icons.json"),
  JSON.stringify({
    size: 512,
    placeholder: true,
    icons: iconSpecs.map(({ id, file, label }) => ({ id, file, label })),
  }, null, 2) + "\n",
);

// 10. NANO BANANA MAXIMUM — Finale & Credit Card Backdrop (16:9 1920x1080)
const finaleBg = path.join(ASSETS, "finale/finale-backdrop.webp");
ensureDir(finaleBg);
magick([
  "-size", `${W}x${H}`, "xc:#EBE4D3",
  "-fill", "#FAF7F0", "-stroke", "#14151A", "-strokewidth", "6",
  "-draw", "roundrectangle 110,90 1810,990 28,28",
  "-fill", "none", "-stroke", "#1B4DFF", "-strokewidth", "4",
  "-draw", "roundrectangle 142,122 1778,958 18,18",
  "-fill", "#FFB81C", "-stroke", "none",
  "-draw", "rectangle 142,122 1778,154",
  "-draw", "rectangle 142,926 1778,958",
  "-quality", "90", finaleBg,
]);

console.log("Temporary structural placeholders (including NANO BANANA MAXIMUM surfaces) generated successfully.");
