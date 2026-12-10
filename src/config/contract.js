/**
 * UNFLATTEN (Concept v2 Final + NANO BANANA MAXIMUM)
 * Central Art & Asset Contract synced verbatim to art/ART.md Sections 8 & 9.
 * Hydrated dynamically at boot from public/assets/*.json manifests.
 */

export const PALETTE = {
  bg: '#F6F1E4',
  surface: '#EBE4D3',
  surfaceCard: '#FAF7F0',
  surfaceInk: '#14151A',
  text: '#14151A',
  muted: '#4C5264',
  textInv: '#FAF7F0',
  accent: '#1B4DFF',
  secondary: '#FF3B2F',
  gold: '#FFB81C',
  lantern: '#FFAA1D',
  hexLock: '#00C2A8',
};

export const BRAND = {
  name: 'UNFLATTEN',
  thesis: 'ONE IMAGE. NO LONGER FLAT.',
  world: 'The Folded City',
  hero: 'Moji',
  credits: 'Every image: Nano Banana 3. Every motion: Gemini 4 Neon.',
};

export const ACT_COPY = {
  split: {
    id: 'split',
    audioAct: 'split',
    navLabel: 'Split',
    wordmark: 'UNFLATTEN',
    lead: 'One flat image, peeled into five live planes with native transparency.',
    flatChip: '1 IMAGE · 1 LAYER',
    splitChip: '1 IMAGE -> 5 LAYERS',
  },
  lift: {
    id: 'lift',
    audioAct: 'lift',
    navLabel: 'Lift',
    title: 'Pull anything off the page.',
    body: 'Click any object in the flat photograph. Nano Banana 3 lifts a clean RGBA cutout and paints the hidden wall behind it.',
    hoverChip: 'NATIVE RGBA',
    holeChip: 'NEVER IN THE ORIGINAL',
    trayHint: 'Lifted props drop here. Grab and toss.',
  },
  relight: {
    id: 'relight',
    audioAct: 'relight',
    navLabel: 'Relight',
    title: 'Move the sun. Carry the lamp.',
    body: "A pixel-aligned depth map turns one daylight photo into a relightable stage. Sweep from morning to dusk and guide Moji's lantern.",
    xrayChip: 'METRIC DEPTH + SOBEL NORMALS',
    duskChip: 'LIVE DEPTH LIGHT',
    modes: [
      { id: 'day', label: 'Daylight', value: 0.0 },
      { id: 'golden', label: 'Golden Hour', value: 0.5 },
      { id: 'dusk', label: 'Dusk', value: 1.0 },
    ],
  },
  editchain: {
    id: 'editchain',
    audioAct: 'edits',
    navLabel: 'Edit Chain',
    title: 'Change one detail. Keep the rest locked.',
    body: 'Six chained edits on the exact same kiosk counter. Each step rewrites only the masked pixels while lighting and geometry stay untouched.',
    languages: [
      { code: 'EN', label: 'English', signFile: '/assets/text/sign-en.webp', stepIndex: 2, chip: 'IN-IMAGE TYPE: English' },
      { code: 'UK', label: 'Українська', signFile: '/assets/text/sign-uk.webp', stepIndex: 3, chip: 'IN-IMAGE TYPE: Українська' },
      { code: 'JA', label: '日本語', signFile: '/assets/text/sign-ja.webp', stepIndex: 4, chip: 'IN-IMAGE TYPE: 日本語' },
      { code: 'ES', label: 'Español', signFile: '/assets/text/sign-es.webp', stepIndex: null, chip: 'IN-IMAGE TYPE: Español' },
    ],
  },
  moji: {
    id: 'moji',
    audioAct: 'moji',
    navLabel: 'Same Moji',
    title: 'One character. Five worlds.',
    body: "Fling through five mediums locked to Moji's exact silhouette, then watch every cutout snap back into a single flat photograph.",
  },
  finale: {
    id: 'finale',
    audioAct: 'finale',
    navLabel: 'Recompose',
    recomposeLine: 'ONE IMAGE. NO LONGER FLAT.',
    creditLine: 'Every image: Nano Banana 3. Every motion: Gemini 4 Neon.',
  },
};

export const DEMO_PUNCH_CARDS = {
  coldOpen: { text: 'PEEL ONE OBJECT', titleKey: 'title.lift', tone: 'light' },
  split: { text: 'FIVE LIVE PLANES', titleKey: 'title.split', tone: 'light' },
  relight: { text: 'RELIGHT FROM DEPTH', titleKey: 'title.relight', tone: 'dark' },
  editChain: { text: 'SURGICAL EDIT CHAIN', titleKey: 'title.edits', tone: 'light' },
  sameMoji: { text: 'ONE CONSISTENT HERO', titleKey: 'title.moji', tone: 'dark' },
  recompose: { text: 'SNAP BACK FLAT', titleKey: 'finale.backdrop', tone: 'light' },
  credits: { text: 'Every image: Nano Banana 3. Every motion: Gemini 4 Neon.', titleKey: 'finale.backdrop', tone: 'light' },
};

/**
 * Default asset contract matching art/ART.md Sections 8 & 9 verbatim.
 * Mutated cleanly in-place when hydrateContractFromManifests() loads live JSONs.
 */
export const CONTRACT = {
  heroFile: '/assets/hero/hero.webp',
  holeFillFile: '/assets/cutouts/hole-fill.webp',
  closeup4kFile: '/assets/closeup/closeup-4k.webp',
  canLabelFile: '/assets/text/can-label.webp',
  perception: {
    seg: '/assets/perception/seg.png',
    depth: '/assets/perception/depth.webp',
    normal: '/assets/perception/normal.webp',
  },
  relightMeta: {
    width: 1920,
    height: 1080,
    depthFile: '/assets/perception/depth.webp',
    normalFile: '/assets/perception/normal.webp',
    plates: {
      day: '/assets/relight/day.webp',
      golden: '/assets/relight/golden.webp',
      dusk: '/assets/relight/dusk.webp',
    },
  },
  surfaces: {
    paperBg: '/assets/surfaces/paper-bg.webp',
    paperGrain: '/assets/surfaces/paper-grain.webp',
    holeHatching: '/assets/surfaces/hole-hatching.webp',
    physicsTray: '/assets/surfaces/physics-tray.webp',
  },
  cards: {
    cardBack: '/assets/cards/card-back.webp',
    cardFrame: '/assets/cards/card-frame.png',
  },
  titles: {
    split: '/assets/titles/title-split.webp',
    lift: '/assets/titles/title-lift.webp',
    relight: '/assets/titles/title-relight.webp',
    edits: '/assets/titles/title-edits.webp',
    moji: '/assets/titles/title-moji.webp',
  },
  icons: {
    lantern: '/assets/icons/icon-lantern.png',
    layers: '/assets/icons/icon-layers.png',
    peel: '/assets/icons/icon-peel.png',
    swatch: '/assets/icons/icon-swatch.png',
    sound: '/assets/icons/icon-sound.png',
    stampMoji: '/assets/icons/stamp-moji.png',
  },
  finale: {
    backdrop: '/assets/finale/finale-backdrop.webp',
  },
  layersMeta: {
    width: 1920,
    height: 1080,
    zSandwichedAfterOrder: 2,
    layers: [
      { id: 'layer-1', file: '/assets/layers/layer-1.png', order: 1, z: -2.0, parallax: 0.15, label: 'Sky Paper Backdrop', chip: 'L1 SKY PAPER' },
      { id: 'layer-2', file: '/assets/layers/layer-2.png', order: 2, z: -1.0, parallax: 0.40, label: 'Distant Print Towers', chip: 'L2 PRINT TOWERS' },
      { id: 'layer-3', file: '/assets/layers/layer-3.png', order: 3, z: 0.0, parallax: 0.70, label: 'Kiosk Street Stage', chip: 'L3 KIOSK STREET' },
      { id: 'layer-4', file: '/assets/layers/layer-4.png', order: 4, z: 1.0, parallax: 1.05, label: 'Moji & Hero Props', chip: 'L4 MOJI & PROPS' },
      { id: 'layer-5', file: '/assets/layers/layer-5.png', order: 5, z: 2.0, parallax: 1.55, label: 'Ticket Curb & Bunting', chip: 'L5 TICKET FRAME' },
    ],
  },
  segMeta: {
    width: 1920,
    height: 1080,
    holeFillFile: '/assets/cutouts/hole-fill.webp',
    objects: [
      { id: 'moji', label: 'Moji the Gecko Courier', chip: 'NATIVE RGBA', colorHex: '#1B4DFF', rgb: [27, 77, 255], normBbox: [0.28125, 0.48148, 0.13542, 0.35185], cutoutFile: '/assets/cutouts/moji.png', areaPct: 4.76 },
      { id: 'soda-can', label: 'Solar Soda Curved Can', chip: 'NATIVE RGBA', colorHex: '#FFB81C', rgb: [255, 184, 28], normBbox: [0.59896, 0.47222, 0.08854, 0.23148], cutoutFile: '/assets/cutouts/soda-can.png', areaPct: 2.05 },
      { id: 'enamel-sign', label: 'Solar Soda Enamel Sign', chip: 'NATIVE RGBA', colorHex: '#00C2A8', rgb: [0, 194, 168], normBbox: [0.55208, 0.25, 0.30208, 0.13426], cutoutFile: '/assets/cutouts/enamel-sign.png', areaPct: 4.06 },
      { id: 'postbox', label: 'Vermilion Enamel Postbox', chip: 'NATIVE RGBA', colorHex: '#FF3B2F', rgb: [255, 59, 47], normBbox: [0.11458, 0.57407, 0.07813, 0.24074], cutoutFile: '/assets/cutouts/postbox.png', areaPct: 1.88 },
      { id: 'ticket-crate', label: 'Folded Ticket Crate', chip: 'NATIVE RGBA', colorHex: '#D97706', rgb: [217, 119, 6], normBbox: [0.46354, 0.68519, 0.10938, 0.15741], cutoutFile: '/assets/cutouts/ticket-crate.png', areaPct: 1.72 },
      { id: 'delivery-bike', label: 'Cobalt Courier Bike', chip: 'NATIVE RGBA', colorHex: '#7C3AED', rgb: [124, 58, 237], normBbox: [0.77083, 0.63889, 0.14063, 0.19444], cutoutFile: '/assets/cutouts/delivery-bike.png', areaPct: 2.73 },
      { id: 'paper-pinwheel', label: 'Origami Paper Pinwheel', chip: 'NATIVE RGBA', colorHex: '#EC4899', rgb: [236, 72, 153], normBbox: [0.70573, 0.49537, 0.0599, 0.18056], cutoutFile: '/assets/cutouts/paper-pinwheel.png', areaPct: 1.08 },
    ],
  },
  editsMeta: {
    width: 1920,
    height: 1080,
    steps: [
      { index: 0, id: 'edit-0', file: '/assets/edits/edit-0.webp', maskFile: null, label: 'Original Kiosk Close-Up', shortLabel: 'Original', chip: 'ORIGINAL INPUT', prompt: 'Daylight macro shot of the Solar Soda kiosk counter, cobalt enamel sign, and marigold curved aluminum soda can.', hex: '#FFB81C', untouchedPct: 100.0, maskRegion: [0.0, 0.0, 1.0, 1.0], nb3Feature: 'base-scene' },
      { index: 1, id: 'edit-1', file: '/assets/edits/edit-1.webp', maskFile: '/assets/edits/masks/edit-1-mask.png', label: 'Exact Hex Recolor', shortLabel: 'Hex Lock', chip: 'HEX LOCK #00C2A8', prompt: 'Recolor only the glossy soda can body to exact hex #00C2A8 while keeping reflections, label, and kiosk untouched.', hex: '#00C2A8', untouchedPct: 93.0, maskRegion: [0.56, 0.34, 0.24, 0.52], nb3Feature: 'exact-hex-recolor' },
      { index: 2, id: 'edit-2', file: '/assets/edits/edit-2.webp', maskFile: '/assets/edits/masks/edit-2-mask.png', label: 'Font Restyle', shortLabel: 'Font Swap', chip: 'FONT RESTYLE', prompt: "Swap only the enamel shop sign lettering to 'UNFLATTEN' in bold geometric Bauhaus condensed type.", hex: '#1B4DFF', untouchedPct: 98.7, maskRegion: [0.14, 0.12, 0.48, 0.28], nb3Feature: 'font-by-name-restyle' },
      { index: 3, id: 'edit-3', file: '/assets/edits/edit-3.webp', maskFile: '/assets/edits/masks/edit-3-mask.png', label: 'Ukrainian Translation', shortLabel: 'Українська', chip: 'IN-IMAGE TYPE: Українська', prompt: "Translate only the enamel shop sign text into Ukrainian 'РОЗГОРНУТИ' matching enamel sheen and rivets.", hex: '#1B4DFF', untouchedPct: 98.7, maskRegion: [0.14, 0.12, 0.48, 0.28], nb3Feature: 'in-image-translation' },
      { index: 4, id: 'edit-4', file: '/assets/edits/edit-4.webp', maskFile: '/assets/edits/masks/edit-4-mask.png', label: 'Japanese Translation', shortLabel: '日本語', chip: 'IN-IMAGE TYPE: 日本語', prompt: "Translate only the enamel shop sign text into Japanese 'アンフラット' preserving sign lighting and perspective.", hex: '#1B4DFF', untouchedPct: 98.8, maskRegion: [0.14, 0.12, 0.48, 0.28], nb3Feature: 'in-image-translation' },
      { index: 5, id: 'edit-5', file: '/assets/edits/edit-5.webp', maskFile: '/assets/edits/masks/edit-5-mask.png', label: 'Curved Label Wrap', shortLabel: 'Curved Wrap', chip: 'CURVED WRAP', prompt: 'Wrap a bold vermilion-and-cream geometric festival label around the curved cylindrical soda can with specular highlights.', hex: '#FF3B2F', untouchedPct: 95.6, maskRegion: [0.56, 0.42, 0.24, 0.34], nb3Feature: 'curved-surface-wrap' },
      { index: 6, id: 'edit-6', file: '/assets/edits/edit-6.webp', maskFile: '/assets/edits/masks/edit-6-mask.png', label: 'Golden Rain Shift', shortLabel: 'Rain & Lamp', chip: 'SCENE RELIGHT', prompt: 'Shift the exact same locked kiosk to golden-hour rain with wet counter reflections and warm lamp glow.', hex: '#FFAA1D', untouchedPct: 0.0, maskRegion: [0.04, 0.04, 0.92, 0.92], nb3Feature: 'multi-turn-relight' },
    ],
  },
  characterMeta: {
    sheetFile: '/assets/character/moji-sheet.webp',
    aspect: '4:5',
    width: 1024,
    height: 1280,
    anchor: { x: 0.5, y: 0.54 },
    frames: [
      { id: 'moji-1', file: '/assets/character/moji-1.webp', title: '35mm Macro Diorama', chip: '35MM MACRO DIORAMA', caption: 'Print-shop workbench macro with crisp cotton-paper fibers and warm natural bounce light.', accentHex: '#1B4DFF' },
      { id: 'moji-2', file: '/assets/character/moji-2.webp', title: 'Ukiyo-e Woodblock', chip: 'UKIYO-E WOODBLOCK', caption: 'Multi-block woodgrain overprint preserving cobalt crest, satchel clasp, and marigold iris.', accentHex: '#FF3B2F' },
      { id: 'moji-3', file: '/assets/character/moji-3.webp', title: 'Architectural Blueprint', chip: 'ARCHITECTURAL BLUEPRINT', caption: 'Orthographic cyanotype drafting elevation with exact satchel strap and lantern cage geometry.', accentHex: '#6BA8FF' },
      { id: 'moji-4', file: '/assets/character/moji-4.webp', title: 'Designer Vinyl Toy', chip: 'DESIGNER VINYL TOY', caption: 'Gallery plinth sofubi vinyl figurine with high-gloss cobalt glaze and translucent amber lantern.', accentHex: '#FFB81C' },
      { id: 'moji-5', file: '/assets/character/moji-5.webp', title: 'Rainy Twilight Rooftop', chip: 'RAINY ROOFTOP', caption: 'Twilight tiled roof miniature illuminated directly by Moji’s glowing amber seed-lantern.', accentHex: '#FFAA1D' },
    ],
  },
};

const BASE_URL = (import.meta.env && import.meta.env.BASE_URL) || './';

function normalizeAssetPath(p) {
  if (!p) return null;
  if (p.startsWith('http') || p.startsWith('data:')) return p;
  const clean = p.replace(/^\.?\//, '').replace(/^assets\//, '');
  return `${BASE_URL}assets/${clean}`;
}

async function fetchJsonOrNull(url) {
  try {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function hydrateContractFromManifests() {
  const [layersJson, segJson, editsJson, charJson, relightJson, surfacesJson, titlesJson, iconsJson] =
    await Promise.all([
      fetchJsonOrNull(normalizeAssetPath('layers/layers.json')),
      fetchJsonOrNull(normalizeAssetPath('perception/seg.json')),
      fetchJsonOrNull(normalizeAssetPath('edits/edits.json')),
      fetchJsonOrNull(normalizeAssetPath('character/character.json')),
      fetchJsonOrNull(normalizeAssetPath('relight/relight.json')),
      fetchJsonOrNull(normalizeAssetPath('surfaces/surfaces.json')),
      fetchJsonOrNull(normalizeAssetPath('titles/titles.json')),
      fetchJsonOrNull(normalizeAssetPath('icons/icons.json')),
    ]);

  if (layersJson && Array.isArray(layersJson.layers) && layersJson.layers.length) {
    CONTRACT.layersMeta = {
      width: layersJson.width || 1920,
      height: layersJson.height || 1080,
      zSandwichedAfterOrder: layersJson.zSandwichedAfterOrder ?? 2,
      layers: layersJson.layers.map((l, idx) => ({
        id: l.id || `layer-${idx + 1}`,
        file: normalizeAssetPath(l.file),
        order: l.order ?? idx + 1,
        z: typeof l.z === 'number' ? l.z : idx - 2,
        parallax: typeof l.parallax === 'number' ? l.parallax : 0.15 + idx * 0.35,
        label: l.label || `Layer ${idx + 1}`,
        chip: l.chip || `L${idx + 1}`,
      })),
    };
  }

  if (segJson && Array.isArray(segJson.objects) && segJson.objects.length) {
    const w = segJson.width || 1920;
    const h = segJson.height || 1080;
    CONTRACT.holeFillFile = normalizeAssetPath(segJson.holeFillFile) || CONTRACT.holeFillFile;
    CONTRACT.segMeta = {
      width: w,
      height: h,
      holeFillFile: CONTRACT.holeFillFile,
      objects: segJson.objects.map((o) => {
        const normBbox =
          Array.isArray(o.normBbox) && o.normBbox.length === 4
            ? o.normBbox
            : Array.isArray(o.bbox) && o.bbox.length === 4
              ? [o.bbox[0] / w, o.bbox[1] / h, o.bbox[2] / w, o.bbox[3] / h]
              : [0.4, 0.4, 0.2, 0.2];
        return {
          id: o.id,
          label: o.label || o.id,
          chip: o.chip || 'NATIVE RGBA',
          colorHex: o.colorHex || '#1B4DFF',
          rgb: Array.isArray(o.rgb) ? o.rgb : [27, 77, 255],
          normBbox,
          cutoutFile: normalizeAssetPath(o.cutoutFile || `cutouts/${o.id}.png`),
          areaPct: o.areaPct ?? 3.0,
        };
      }),
    };
  }

  if (editsJson && Array.isArray(editsJson.steps) && editsJson.steps.length) {
    CONTRACT.editsMeta = {
      width: editsJson.width || 1920,
      height: editsJson.height || 1080,
      steps: editsJson.steps.map((s, idx) => {
        const fallback = CONTRACT.editsMeta.steps[idx] || {};
        return {
          index: s.index ?? idx,
          id: s.id || `edit-${idx}`,
          file: normalizeAssetPath(s.file),
          maskFile: normalizeAssetPath(s.maskFile),
          label: s.label || fallback.label || `Edit ${idx}`,
          shortLabel: s.shortLabel || fallback.shortLabel || (idx === 0 ? 'Original' : `Edit ${idx}`),
          chip: s.chip || fallback.chip || `EDIT ${idx}`,
          prompt: s.prompt || fallback.prompt || '',
          hex: s.hex || fallback.hex || '#00C2A8',
          untouchedPct: typeof s.untouchedPct === 'number' ? s.untouchedPct : (fallback.untouchedPct ?? 92.0),
          maskRegion: s.maskRegion || fallback.maskRegion || [0.15, 0.15, 0.7, 0.7],
          nb3Feature: s.nb3Feature || fallback.nb3Feature || 'edit',
        };
      }),
    };
  }

  if (charJson && Array.isArray(charJson.frames) && charJson.frames.length) {
    CONTRACT.characterMeta = {
      sheetFile: normalizeAssetPath(charJson.sheetFile) || CONTRACT.characterMeta.sheetFile,
      aspect: charJson.aspect || '4:5',
      width: charJson.width || 1024,
      height: charJson.height || 1280,
      anchor: charJson.anchor || { x: 0.5, y: 0.54 },
      frames: charJson.frames.map((f, idx) => {
        const fallback = CONTRACT.characterMeta.frames[idx] || {};
        return {
          id: f.id || `moji-${idx + 1}`,
          file: normalizeAssetPath(f.file),
          title: f.title || fallback.title || `Scene ${idx + 1}`,
          chip: f.chip || fallback.chip || `SCENE ${idx + 1}`,
          caption: f.caption || fallback.caption || '',
          accentHex: f.accentHex || fallback.accentHex || '#1B4DFF',
        };
      }),
    };
  }

  if (relightJson?.plates) {
    CONTRACT.relightMeta = {
      width: relightJson.width || 1920,
      height: relightJson.height || 1080,
      depthFile: normalizeAssetPath(relightJson.depthFile) || CONTRACT.perception.depth,
      normalFile: normalizeAssetPath(relightJson.normalFile) || CONTRACT.perception.normal,
      plates: {
        day: normalizeAssetPath(relightJson.plates.day) || CONTRACT.relightMeta.plates.day,
        golden: normalizeAssetPath(relightJson.plates.golden) || CONTRACT.relightMeta.plates.golden,
        dusk: normalizeAssetPath(relightJson.plates.dusk) || CONTRACT.relightMeta.plates.dusk,
      },
    };
  }

  if (surfacesJson) {
    if (surfacesJson.paperBg) CONTRACT.surfaces.paperBg = normalizeAssetPath(surfacesJson.paperBg.file || surfacesJson.paperBg);
    if (surfacesJson.paperGrain) CONTRACT.surfaces.paperGrain = normalizeAssetPath(surfacesJson.paperGrain.file || surfacesJson.paperGrain);
    if (surfacesJson.holeHatching) CONTRACT.surfaces.holeHatching = normalizeAssetPath(surfacesJson.holeHatching.file || surfacesJson.holeHatching);
    if (surfacesJson.physicsTray) CONTRACT.surfaces.physicsTray = normalizeAssetPath(surfacesJson.physicsTray.file || surfacesJson.physicsTray);
  }

  if (titlesJson) {
    for (const k of ['split', 'lift', 'relight', 'edits', 'moji']) {
      const entry = titlesJson[k] || titlesJson.titles?.[k];
      if (entry) {
        CONTRACT.titles[k] = normalizeAssetPath(typeof entry === 'string' ? entry : entry.file);
      }
    }
  }

  if (iconsJson) {
    const map = iconsJson.icons || iconsJson;
    for (const k of ['lantern', 'layers', 'peel', 'swatch', 'sound', 'stampMoji']) {
      if (map[k]) {
        CONTRACT.icons[k] = normalizeAssetPath(typeof map[k] === 'string' ? map[k] : map[k].file);
      }
    }
  }

  return CONTRACT;
}

export function getAllAssetSpecs() {
  const specs = [
    { key: 'hero', src: CONTRACT.heroFile, w: 1920, h: 1080 },
    { key: 'holeFill', src: CONTRACT.holeFillFile, w: 1920, h: 1080 },
    { key: 'perception.seg', src: CONTRACT.perception.seg, w: 1920, h: 1080 },
    { key: 'perception.depth', src: CONTRACT.perception.depth, w: 1920, h: 1080 },
    { key: 'text.canLabel', src: CONTRACT.canLabelFile, w: 800, h: 600 },

    // Section 9: NANO BANANA MAXIMUM Visual Surfaces
    { key: 'relight.day', src: CONTRACT.relightMeta.plates.day, fallbackKey: 'hero', w: 1920, h: 1080 },
    { key: 'relight.golden', src: CONTRACT.relightMeta.plates.golden, fallbackKey: 'hero', w: 1920, h: 1080, tint: '#E9C28A' },
    { key: 'relight.dusk', src: CONTRACT.relightMeta.plates.dusk, fallbackKey: 'hero', w: 1920, h: 1080, tint: '#222D4C' },

    { key: 'surface.paperBg', src: CONTRACT.surfaces.paperBg, w: 512, h: 512, tint: '#F6F1E4' },
    { key: 'surface.paperGrain', src: CONTRACT.surfaces.paperGrain, w: 512, h: 512, tint: 'transparent' },
    { key: 'surface.holeHatching', src: CONTRACT.surfaces.holeHatching, w: 512, h: 512, tint: '#EBE4D3' },
    { key: 'surface.physicsTray', src: CONTRACT.surfaces.physicsTray, w: 1280, h: 320, tint: '#EFE8D8' },

    { key: 'card.back', src: CONTRACT.cards.cardBack, w: 512, h: 640, tint: '#EBE4D3' },
    { key: 'card.frame', src: CONTRACT.cards.cardFrame, w: 512, h: 640, tint: 'transparent' },

    { key: 'title.split', src: CONTRACT.titles.split, w: 1280, h: 720, tint: '#14151A' },
    { key: 'title.relight', src: CONTRACT.titles.relight, w: 1280, h: 720, tint: '#14151A' },
    { key: 'title.edits', src: CONTRACT.titles.edits, w: 1280, h: 720, tint: '#14151A' },
    { key: 'title.moji', src: CONTRACT.titles.moji, w: 1280, h: 720, tint: '#14151A' },

    { key: 'icon.lantern', src: CONTRACT.icons.lantern, w: 128, h: 128, tint: 'transparent' },
    { key: 'icon.layers', src: CONTRACT.icons.layers, w: 128, h: 128, tint: 'transparent' },
    { key: 'icon.peel', src: CONTRACT.icons.peel, w: 128, h: 128, tint: 'transparent' },
    { key: 'icon.swatch', src: CONTRACT.icons.swatch, w: 128, h: 128, tint: 'transparent' },
    { key: 'icon.sound', src: CONTRACT.icons.sound, w: 128, h: 128, tint: 'transparent' },
    { key: 'icon.stampMoji', src: CONTRACT.icons.stampMoji, w: 256, h: 256, tint: 'transparent' },

    { key: 'finale.backdrop', src: CONTRACT.finale.backdrop, w: 1280, h: 720, tint: '#F6F1E4' },
  ];

  CONTRACT.layersMeta.layers.forEach((l) => {
    specs.push({ key: `layer.${l.id}`, src: l.file, w: 1920, h: 1080, tint: 'transparent' });
  });

  CONTRACT.segMeta.objects.forEach((obj) => {
    specs.push({
      key: `cutout.${obj.id}`,
      src: obj.cutoutFile,
      w: Math.max(120, Math.round(obj.normBbox[2] * 1920)),
      h: Math.max(120, Math.round(obj.normBbox[3] * 1080)),
      tint: 'transparent',
    });
  });

  CONTRACT.editsMeta.steps.forEach((st) => {
    specs.push({ key: `edit.${st.id}`, src: st.file, w: 1920, h: 1080 });
    if (st.maskFile) {
      specs.push({ key: `mask.${st.id}`, src: st.maskFile, w: 960, h: 540, tint: '#000000' });
    }
  });

  ACT_COPY.editchain.languages.forEach((lang) => {
    specs.push({ key: `sign.${lang.code}`, src: lang.signFile, w: 800, h: 360 });
  });

  CONTRACT.characterMeta.frames.forEach((frame) => {
    specs.push({ key: `moji.${frame.id}`, src: frame.file, w: 1024, h: 1280 });
  });

  return specs.map((s) => ({ ...s, src: normalizeAssetPath(s.src) }));
}
