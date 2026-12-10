# UNFLATTEN — Art Direction Bible & Asset Contract (v2 Final)

**Project:** UNFLATTEN
**Thesis:** ONE IMAGE. NO LONGER FLAT.
**World:** The Folded City
**Hero:** Moji
**Credits (verbatim):** `Every image: Nano Banana 3. Every motion: Gemini 4 Neon.`

---

## 1. World Story

**The Folded City** is a sunlit miniature hillside town of letterpress print shops, enamel-signed soda kiosks, folded paper awnings, and stair-stacked tiled rooftops, folded cleanly out of one giant perforated festival ticket. Every surface is physical and bright: cotton paper stock, painted birch, porcelain-enameled tin signs, and glossy curved aluminum soda cans. Bright morning daylight exposes clean RGBA cutout edges, real directional cast shadows, and curved specular highlights.

---

## 2. Character Bible: Moji

Moji is a tiny cobalt-blue gecko courier delivering folded festival tickets across The Folded City. Keep Moji identical in proportion, palette, and signature gear across every generated frame by passing `public/assets/character/moji-sheet.webp` as a visual reference.

- **Silhouette:** Upright miniature tree gecko (~12 cm tall in world scale), expressive oversized rounded head with wide golden-amber eyes, slim upright torso, gently curled balancing tail with a pale sky-blue underside stripe, large flat gecko toe-pads.
- **Material Finish:** Tactile matte-satin sculpted ceramic and fine painted miniature texture (micro-scale pebble texture on skin, crisp paper-craft edges on accessories). Never generic shiny CGI.
- **Exact Colors:**
  - Body: Cobalt blue `#1B4DFF`
  - Belly & tail stripe: Sky cobalt `#6BA8FF`
  - Toe-pads & ear-dot accent: Hot vermilion `#FF3B2F`
  - Eyes: Sunlit marigold irises `#FFB81C` with deep press-ink pupils `#14151A`
  - Satchel: Porcelain white `#FAF7F0` with cobalt stitching and tiny brass clasp
  - Seed-lantern: Translucent amber glass `#FFAA1D` in a thin brass wire cage
- **3 Signature Details (Required in Every Frame):**
  1. **Porcelain-white diagonal courier satchel** slung across her chest with a perforated marigold paper ticket peeking out from under the flap.
  2. **Glowing amber seed-lantern** clipped to the brass ring on her front satchel strap (catches sunlit caustics by day; becomes the warm cursor lamp at dusk).
  3. **Vermilion-coral gecko toe-pads** paired with a tiny cobalt-and-white stamp badge (`M`) on the satchel buckle.

---

## 3. Palette & Design Tokens

Bold daylight Risograph / Bauhaus chromatic palette. Avoid pure `#000000` / `#FFFFFF`, avoid beige/terracotta, and avoid dark cyberpunk neon.

```css
:root {
  /* Core Surfaces */
  --bg: #F6F1E4;          /* Warm sunlit Risograph cotton paper */
  --surface: #EBE4D3;     /* Folded ticket stock secondary surface */
  --surface-ink: #14151A; /* Deep press ink (dusk relight backdrop & telemetry chips) */

  /* Typography */
  --text: #14151A;        /* Primary press ink (15.8:1 on --bg) */
  --muted: #4C5264;       /* Cool press slate (7.2:1 WCAG AAA on --bg) */
  --text-inv: #FAF7F0;    /* Porcelain paper ink on dark chips/dusk */

  /* Chromatic Accents */
  --accent: #1B4DFF;      /* Moji cobalt (primary interactive accent) */
  --secondary: #FF3B2F;   /* Risograph vermilion (active highlight / alert) */
  --gold: #FFB81C;        /* Marigold soda & amber seed-lantern */

  /* Semantic / Demo Lock Tokens */
  --hex-lock: #00C2A8;    /* Exact Bauhaus turquoise target in Act 4 Edit 1 */
  --border-ink: rgba(20, 21, 26, 0.16);
}
```

---

## 4. Typography Pairing (Max 2 Font Families, Fontsource)

Install and bundle locally via npm (zero runtime CDN requests):

1. **Display & UI / Body:** `@fontsource/space-grotesk` (weights `400`, `500`, `700`)
   - *Rationale:* Geometric Bauhaus architecture with crisp ink-trap energy. At `700` weight and `-0.04em` tracking, the giant `UNFLATTEN` wordmark reads like a monumental Risograph poster; at `400`/`500` with `font-variant-numeric: tabular-nums`, body prose stays sharp and effortless.
2. **Telemetry Chips & Live Prompts:** `@fontsource/jetbrains-mono` (weights `500`, `700`)
   - *Rationale:* Razor-sharp monospace with native Latin + Cyrillic glyph coverage (`IN-IMAGE TYPE: Українська`). Used exclusively for tethered NB3 telemetry chips, exact hex readouts (`#00C2A8`), and typed prompt captions.

### Type Scale (Strict 3-Size Body Discipline Below Hero)
- **Hero Monumental Wordmark (exempt):** `clamp(4rem, min(14vw, 22dvh), 13.5rem)`, `Space Grotesk 700`, `line-height: 0.88`, `letter-spacing: -0.04em`.
- **Body Scale (3 sizes only):**
  - `--text-heading`: `clamp(2rem, 4vw, 3.5rem)` (`Space Grotesk 700`, `line-height: 1.0`, `letter-spacing: -0.03em`)
  - `--text-body`: `clamp(1rem, 1.15vw, 1.125rem)` (`Space Grotesk 400/500`, `line-height: 1.5`)
  - `--text-sm`: `0.8125rem` (`13px` minimum; `JetBrains Mono 500/700` for telemetry chips & controls, `Space Grotesk 500` for labels)

---

## 5. Act Copy & Telemetry Chips

*(No em-dashes or spaced en-dashes. No pre-heading eyebrows. Direct, concrete copy.)*

### Act 1: SPLIT (Hero)
- **Giant Z-Sandwiched Wordmark:** `UNFLATTEN`
- **Lead Line (<= 20 words):** `One flat image, peeled into five live planes with native transparency.`
- **Opening Chip (flat state):** `1 IMAGE · 1 LAYER`
- **Split Chip (accordion state):** `1 IMAGE -> 5 LAYERS`
- **Layer Chips:** `L1 SKY PAPER` · `L2 PRINT TOWERS` · `L3 KIOSK STREET` · `L4 MOJI & PROPS` · `L5 TICKET FRAME`

### Act 2: LIFT (Signature Interaction)
- **Headline:** `Pull anything off the page.`
- **Body:** `Click any object in the flat photograph. Nano Banana 3 lifts a clean RGBA cutout and paints the hidden wall behind it.`
- **Object Hover Chip:** `NATIVE RGBA`
- **Revealed Hole Chip:** `NEVER IN THE ORIGINAL`
- **Physics Tray Hint:** `Lifted props drop here. Grab and toss.`

### Act 3: RELIGHT (Depth + Lantern)
- **Headline:** `Move the sun. Carry the lamp.`
- **Body:** `A pixel-aligned depth map turns one daylight photo into a relightable stage. Sweep from morning to dusk and guide Moji's lantern.`
- **X-Ray Sweep Chip (0.3s):** `METRIC DEPTH + SOBEL NORMALS`
- **Mode Switch (segmented control):** `Daylight` / `Golden Hour` / `Dusk`
- **Dusk Cursor Chip:** `LIVE DEPTH LIGHT`

### Act 4: EDIT CHAIN (Precision Surgical Edits)
- **Headline:** `Change one detail. Keep the rest locked.`
- **Body:** `Six chained edits on the exact same kiosk counter. Each step rewrites only the masked pixels while lighting and geometry stay untouched.`
- **Step Chips (per edit in `edits.json`):**
  - Step 0: `ORIGINAL INPUT`
  - Step 1: `HEX LOCK #00C2A8`
  - Step 2: `FONT RESTYLE`
  - Step 3: `IN-IMAGE TYPE: Українська`
  - Step 4: `IN-IMAGE TYPE: 日本語`
  - Step 5: `CURVED WRAP`
  - Step 6: `SCENE RELIGHT`
- **Persistent Telemetry:** Tiny `INPUT` thumbnail + `{N}% PIXELS UNTOUCHED` chip + kinetic typed prompt line.
- **Note on Layered SVG:** Antigravity's built-in image generator outputs raster PNG/WebP rather than layered SVG files, so Act 4 uses raster NB3 text restyling + crisp mask-wipe transitions (no fake SVG wrapper).

### Act 5: SAME MOJI + FINALE
- **Headline:** `One character. Five worlds.`
- **Body:** `Fling through five mediums locked to Moji's exact silhouette, then watch every cutout snap back into a single flat photograph.`
- **Match-Cut Chips:**
  - `35MM MACRO DIORAMA`
  - `UKIYO-E WOODBLOCK`
  - `ARCHITECTURAL BLUEPRINT`
  - `DESIGNER VINYL TOY`
  - `RAINY ROOFTOP`
- **Finale Recompose Line:** `ONE IMAGE. NO LONGER FLAT.`
- **Finale Credit Line (verbatim):** `Every image: Nano Banana 3. Every motion: Gemini 4 Neon.`

### Demo 3-Word Kinetic Punch Cards (120 BPM `/demo` Route)
- `0-3s`: `PEEL ONE OBJECT`
- `3-8s`: `FIVE LIVE PLANES`
- `8-14s`: `RELIGHT FROM DEPTH`
- `14-22s`: `SURGICAL EDIT CHAIN`
- `22-28s`: `ONE CONSISTENT HERO`
- `28-34s`: `SNAP BACK FLAT`
- `34-36s`: `Every image: Nano Banana 3. Every motion: Gemini 4 Neon.`

---

## 6. Master Art Direction Block (Shared Across Prompts)

Use this anchor verbatim (adapting only medium when Act 5 changes style):

> Crisp sunlit architectural miniature diorama of The Folded City, crafted from matte cotton paper stock, painted birch wood, glossy porcelain-enameled tin signs, and varnished aluminum soda cans, shot on a 50mm tilt-shift medium-format lens in bright clear morning daylight from upper-left with crisp natural shadows and warm bounce light, bold Risograph and Bauhaus palette of warm paper cream (#F6F1E4), cobalt blue (#1B4DFF), sunlit marigold (#FFB81C), deep press ink (#14151A), and hot vermilion (#FF3B2F), razor-sharp tactile material micro-texture, zero CGI gloss, zero dark neon.

---

## 7. Master Scene Composition & Sightline Map

All hero, layer, perception, and hole-fill assets share one exact `16:9` frame (`width` x `height` recorded in `layers.json` and `seg.json`, normalized `[0..1]` coordinates):

- **Upper 0%–38% (Calm Copy & Title Sky Pocket):** Pale warm sunlit paper sky (`#F2ECE0` to `#FAF7F0`) with subtle cotton-paper fiber and low-contrast folded clouds on the far right. Giant `UNFLATTEN` wordmark sits across `y: 12%–36%`, sandwiched in Z behind the top edge of the kiosk enamel sign (`layer-3`) and foreground awning pennants (`layer-5`).
- **Mid-Horizon `y: 35%–55%` (`layer-2`):** Distant stair-stacked folded-paper rooftops and pastel cobalt/marigold print-shop towers.
- **Main Street Stage `y: 32%–88%` (`layer-3`):** The sunlit paper-and-birch terrace with the **"SOLAR SODA"** kiosk on the right (`x: 52%–92%`), cobalt-and-cream striped awning, enamel sign mounted above the counter, letterpress poster wall on the left (`x: 6%–36%`), and stepped terrace across the lower middle.
- **Interactive Hero Props (`layer-4` + `cutouts/`):**
  1. `moji` — Moji the cobalt gecko courier standing on the sunlit front step (`x: ~28%–44%`, `y: ~48%–86%`)
  2. `soda-can` — Giant glossy marigold "SOLAR SODA" curved aluminum can standing prominently on the kiosk counter (`x: ~60%–72%`, `y: ~48%–76%`)
  3. `enamel-sign` — Cobalt-and-cream enamel shop sign ("SOLAR SODA") above the kiosk awning
  4. `postbox` — Vermilion-red miniature enamel postbox on the left stair landing
  5. `ticket-crate` — Birch crate overflowing with folded perforated festival tickets near the kiosk base
  6. `delivery-bike` — Cobalt miniature courier scooter/bicycle parked by the paper steps
  7. `paper-pinwheel` — Folded origami marigold-and-cobalt paper pinwheel in a porcelain cup on the counter edge *(zero bright green in scene so `#00FF00` chroma-key extraction stays 100% pure)*
- **Near-Lens Frame (`layer-5`):** Close overhanging folded paper bunting triangles along upper corners and a crisp foreground folded ticket curb edge anchored strictly along the bottom-left and bottom-right outer borders, keeping the center `72%` wide open.

---

## 8. Exact Asset Contract (`public/assets/`)

Every file path is relative to `public/assets/`. `worker-front` may safely code against these exact paths and JSON schemas immediately.

### A. Hero Master
- `hero/hero.webp` — 2K `16:9` flat master scene (all planes unified, high quality WebP).

### B. 5-Layer Decomposition (Act 1 SPLIT)
- `layers/layer-1.png` — Sky & folded-paper horizon backdrop (full-canvas RGBA, `z: -2.0`, `parallax: 0.15`)
- `layers/layer-2.png` — Distant folded rooftops & print towers (full-canvas RGBA, `z: -1.0`, `parallax: 0.40`)
- `layers/layer-3.png` — Main street & soda kiosk facade with foreground props inpainted out (full-canvas RGBA, `z: 0.0`, `parallax: 0.70`)
- `layers/layer-4.png` — Moji & foreground interactive props plane (full-canvas RGBA, `z: 1.0`, `parallax: 1.05`)
- `layers/layer-5.png` — Near-lens folded ticket curb & upper corner bunting frame (full-canvas RGBA, `z: 2.0`, `parallax: 1.55`)
- `layers/layers.json`:
```json
{
  "width": 1920,
  "height": 1080,
  "zSandwichedAfterOrder": 2,
  "layers": [
    {
      "id": "layer-1",
      "file": "layers/layer-1.png",
      "order": 1,
      "z": -2.0,
      "parallax": 0.15,
      "label": "Sky Paper Backdrop",
      "chip": "L1 SKY PAPER"
    }
  ]
}
```
*(Note: `UNFLATTEN` monumental type sits between `order: 2` and `order: 3` or between `order: 3` and `order: 4` so the kiosk sign/Moji silhouette overlaps the bottom of the letters! Exact Z-sandwich index is provided in `layers.json`.)*

### C. Perception Maps (Act 2 LIFT + Act 3 RELIGHT)
- `perception/seg.png` — Pixel-aligned `16:9` flat-color instance segmentation PNG (lossless, nearest-neighbor crisp flat RGB IDs, zero anti-aliasing). Canvas `getImageData` lookup at `(x, y)` matches `seg.json` exact `[r, g, b]` keys!
- `perception/seg.json`:
```json
{
  "width": 1920,
  "height": 1080,
  "holeFillFile": "cutouts/hole-fill.webp",
  "objects": [
    {
      "id": "moji",
      "label": "Moji the Gecko Courier",
      "chip": "NATIVE RGBA",
      "colorHex": "#1B4DFF",
      "rgb": [27, 77, 255],
      "bbox": [520, 480, 310, 440],
      "normBbox": [0.2708, 0.4444, 0.1615, 0.4074],
      "cutoutFile": "cutouts/moji.png",
      "areaPct": 4.2
    }
  ]
}
```
- `perception/depth.webp` — Pixel-aligned `16:9` monocular metric depth map (grayscale: white = near, black = far; smooth gradations suitable for WebGL Sobel normal filter + depth fog + lantern relighting).
- `perception/normal.webp` — Pixel-aligned `16:9` surface normal map (tangent space RGB; optional fallback/X-ray sweep preview; shader derives primary normals via Sobel filter on `depth.webp` for stability).

### D. Lifted Cutouts & Inpainted Hole-Fill (Act 2 LIFT)
- `cutouts/hole-fill.webp` — Pixel-aligned `16:9` NB3-inpainted hero plate with ALL liftable objects removed and hidden walls/steps reconstructed seamlessly (`NEVER IN THE ORIGINAL`).
- `cutouts/<id>.png` — Tight-cropped RGBA PNG for every object listed in `perception/seg.json` (clean defringed alpha, verified on light and dark backgrounds). Exact placement back onto the hero canvas is given by `bbox` / `normBbox` in `seg.json`!

### E. Precision Edit Chain (Act 4 EDIT CHAIN)
- `edits/edit-0.webp` — Original close-up of the Soda Kiosk Counter + Enamel Shop Sign + Marigold Solar Soda Can (`16:9`).
- `edits/edit-1.webp` — Exact hex recolor of soda can body to `#00C2A8`.
- `edits/edit-2.webp` — Shop sign text swap & Bauhaus font restyle (`"UNFLATTEN"`).
- `edits/edit-3.webp` — In-image translation of shop sign to Ukrainian (`"РОЗГОРНУТИ"`).
- `edits/edit-4.webp` — In-image translation of shop sign to Japanese (`"アンフラット"`).
- `edits/edit-5.webp` — Curved label wrap around the cylindrical soda can (`"EDITION 03"`).
- `edits/edit-6.webp` — Golden-hour rain & shop-lamp lighting shift on the exact same locked scene.
- `edits/masks/edit-{1..6}-mask.png` — Pixel-aligned grayscale/RGBA masks (white = changed pixels, black = untouched) computed directly from pixel-aligned pairs for crisp mask-wipe transitions outlined in the step's highlight hex.
- `edits/edits.json`:
```json
{
  "width": 1920,
  "height": 1080,
  "steps": [
    {
      "index": 0,
      "id": "edit-0",
      "file": "edits/edit-0.webp",
      "maskFile": null,
      "label": "Original Kiosk Close-Up",
      "chip": "ORIGINAL INPUT",
      "prompt": "Base daylight photograph of the Solar Soda kiosk counter.",
      "hex": "#FFB81C",
      "untouchedPct": 100.0,
      "nb3Feature": "base-scene"
    }
  ]
}
```

### F. In-Image Text & Curved Label Crops (Act 4 Language Switch)
- `text/sign-en.webp` — Enamel sign in English (`"UNFLATTEN"` / `"SOLAR SODA"`).
- `text/sign-uk.webp` — Enamel sign translated to Ukrainian (`"РОЗГОРНУТИ"`).
- `text/sign-ja.webp` — Enamel sign translated to Japanese (`"アンフラット"`).
- `text/sign-es.webp` — Enamel sign translated to Spanish (`"DESPLEGAR"`) *(generated if quota permits)*.
- `text/can-label.webp` — Tight macro crop of the curved wrapped label on the aluminum soda can.

### G. Character Consistency Match-Cuts (Act 5 SAME MOJI)
- `character/moji-sheet.webp` — Reference character sheet (front, 3/4, side, satchel/lantern callouts).
- `character/moji-{1..5}.webp` — 5 `4:5` (`1024x1280`) match-cut cards with Moji centered at the exact same silhouette position (`anchor: { x: 0.5, y: 0.54 }`) across 5 radically different mediums:
  1. `moji-1.webp` — 35mm macro diorama photograph (print shop bench)
  2. `moji-2.webp` — Japanese ukiyo-e woodblock print
  3. `moji-3.webp` — Crisp architectural CAD blueprint
  4. `moji-4.webp` — Glossy designer vinyl toy on Bauhaus plinth
  5. `moji-5.webp` — Rainy twilight rooftop miniature (amber seed-lantern glowing)
- `character/character.json`:
```json
{
  "sheetFile": "character/moji-sheet.webp",
  "aspect": "4:5",
  "width": 1024,
  "height": 1280,
  "anchor": { "x": 0.5, "y": 0.54 },
  "frames": [
    {
      "id": "moji-1",
      "file": "character/moji-1.webp",
      "title": "35mm Macro Diorama",
      "chip": "35MM MACRO DIORAMA",
      "accentHex": "#1B4DFF"
    }
  ]
}
```

### H. Optional 4K Close-Up (If Quota/Time Permits)
- `closeup/closeup-4k.webp` — Upscaled 4K macro punch-in on The Folded City kiosk revealing printed micro-type on the folded festival tickets.

---

## 9. NANO BANANA MAXIMUM — Visual Surfaces Contract (`public/assets/`)

**Strict Rule:** Zero procedural/SVG/canvas/shader-synthesized textures, backgrounds, hatching, frames, trays, icons, or sky/weather re-tints. Every visual surface below is a genuine Nano Banana 3 image; frontend code handles only layout, live typography/telemetry chips, motion, interaction, lighting math (Sobel normals from `depth.webp` + lantern shading + blending NB3 relight plates), and pixel compositing.

### J. Relight Master Plates (`relight/`, Act 3)
Pixel-aligned `16:9` (`1920x1080`) NB3 multi-turn relighting edits of `hero/hero.webp` (the WebGL shader cross-blends these real NB3 light plates using `depth.webp` + cursor lantern math rather than faking dusk with a flat tint):
- `relight/day.webp` — Morning daylight master plate (aligned with `hero/hero.webp`).
- `relight/golden.webp` — NB3 golden-hour edit of `hero/hero.webp` (low raking amber sunlight, long diagonal shadows, warm rim highlights, exact geometry locked).
- `relight/dusk.webp` — NB3 twilight-dusk edit of `hero/hero.webp` (deep cobalt-indigo twilight, warm glowing Soda Kiosk interior, cool ambient rim, ready for Moji's amber cursor lantern).
- `relight/relight.json`:
```json
{
  "width": 1920,
  "height": 1080,
  "depthFile": "perception/depth.webp",
  "normalFile": "perception/normal.webp",
  "plates": {
    "day": "relight/day.webp",
    "golden": "relight/golden.webp",
    "dusk": "relight/dusk.webp"
  }
}
```

### K. Tactile Surfaces, Hatching & Physics Tray (`surfaces/`)
- `surfaces/paper-bg.webp` — `1024x1024` tileable Risograph cotton paper stock (`#F6F1E4`) with fine tactile paper fibers (page background texture).
- `surfaces/paper-grain.webp` — `1024x1024` tileable letterpress & film micro-grain sheet (subtle blend overlay).
- `surfaces/hole-hatching.webp` — `1024x1024` tileable hand-inked architectural diagonal hatching pattern on warm paper with cobalt/vermilion print registration marks (flashed inside Act 2 lifted holes behind `"NEVER IN THE ORIGINAL"`).
- `surfaces/physics-tray.webp` — `1920x480` tactile miniature birch-wood and folded-cardboard specimen tray with recessed paper liner and brass corner rivets (Act 2 Matter.js physics drop tray backdrop).
- `surfaces/surfaces.json` — Metadata listing paths, dimensions, and intended CSS/canvas tiling mode.

### L. Match-Cut Card Back & Overlay Frame (`cards/`, Act 5)
- `cards/card-back.webp` — `1024x1280` (`4:5`) ornate Risograph/Bauhaus folded festival ticket card back (cobalt geometric grid, marigold Moji medallion, perforated border).
- `cards/card-frame.png` — `1024x1280` (`4:5`) RGBA transparent-center perforated paper ticket card frame with subtle bevel shadow (layered over `character/moji-{1..5}.webp`).

### M. Act & Demo Kinetic Punch-Card Backdrops (`titles/`)
Full-bleed `16:9` (`1920x1080`) tactile Risograph/paper-craft title-card backdrops with calm uncluttered center pockets for giant kinetic typography:
- `titles/title-split.webp` — Act 1 / `"FIVE LIVE PLANES"` (sunlit paper & cobalt folded planes).
- `titles/title-lift.webp` — Act 2 / `"PEEL ONE OBJECT"` (peeled paper corner over architectural hatching).
- `titles/title-relight.webp` — Act 3 / `"RELIGHT FROM DEPTH"` (pleated paper sweeping marigold sun to twilight cobalt).
- `titles/title-edits.webp` — Act 4 / `"SURGICAL EDIT CHAIN"` (printmaker proof sheet with `#00C2A8` / marigold / vermilion ink bars).
- `titles/title-moji.webp` — Act 5 / `"ONE CONSISTENT HERO"` (fanned miniature art stocks in five mediums).
- `titles/titles.json` — Maps each act key (`split`, `lift`, `relight`, `edits`, `moji`) to its backdrop file, recommended text ink token, and 3-word demo card copy.

### N. Tactile Miniature UI Icons & Brand Stamp (`icons/`)
`512x512` crisp RGBA PNG cutouts of real miniature physical objects (replaces inline SVG icons):
- `icons/icon-lantern.png` — Miniature amber glass seed-lantern in brass wire cage.
- `icons/icon-layers.png` — Fanned miniature stack of five colored folded paper planes.
- `icons/icon-peel.png` — Curled cobalt paper sticker peeling off a corner.
- `icons/icon-swatch.png` — Glossy `#00C2A8` Bauhaus enamel ink swatch stamp.
- `icons/icon-sound.png` — Miniature brass bell / folded paper horn for audio toggle.
- `icons/stamp-moji.png` — Circular cobalt-and-vermilion Risograph passport stamp of Moji.
- `icons/icons.json` — Lookup index of all icon paths and alt labels.

### O. Finale & Credit Card Backdrop (`finale/`)
- `finale/finale-backdrop.webp` — `1920x1080` (`16:9`) sunlit unfolded giant festival ticket lying on cotton studio paper with crisp perforated borders and a generous calm center clearing for `"ONE IMAGE. NO LONGER FLAT."` and `"Every image: Nano Banana 3. Every motion: Gemini 4 Neon."`.

### P. Master Manifest
- `public/assets/manifest.json` — Complete asset manifest listing every generated/processed file with `{ path, act, width, height, bytes, hasAlpha, nb3Feature, route, placeholder }` where `route` is `"native"`, `"prompted"`, or `"local"`. Every `placeholder: true` file is temporary while awaiting NB3 quota reset and will be replaced with genuine Nano Banana 3 art (`placeholder: false`) before `worker-art` marks DONE.
