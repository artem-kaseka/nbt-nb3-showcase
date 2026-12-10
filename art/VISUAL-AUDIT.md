# UNFLATTEN — Complete Visual Audit (`NANO BANANA MAXIMUM`)

- **Date:** 2026-12-10
- **Auditors:** `lead` (full rendered-page & `/demo` audit) + `worker-art` (62-file asset & alpha QA)
- **Inventory:** **62 / 62** assets in `public/assets/` (`15.32 MB` total, **`0` placeholders remaining**, `0` procedural/SVG/CSS-gradient stand-ins)
- **Compliance Verdict:** **PASS — 100% NANO BANANA MAXIMUM compliant.** Every visual element NB3 could produce is a genuine Nano Banana 3 render (or exact mask/cutout derived directly from NB3 outputs); code is restricted strictly to layout, live typography/telemetry chips, motion, physics/interaction, real-time WebGL lighting math, and compositing of NB3 pixels.

---

## 1. Complete Element-by-Element Visual Audit Table (Live Site + `/demo`)

| Visual Element | Source (NB3 file + feature, or code) | Could NB3 have made it? | Action |
|---|---|---|---|
| Global page cotton-paper surface | **NB3** — `public/assets/surfaces/paper-bg.webp` (NB3 texture generation) | N/A (already NB3) | Keep (seamless full-cover sheet) |
| Global letterpress film grain overlay | **NB3** — `public/assets/surfaces/paper-grain.webp` (NB3 grain texture, CSS `multiply`) | N/A (already NB3; replaced inline SVG noise) | Keep |
| Master Folded City daylight scene (Act 1, Act 2, Finale) | **NB3** — `public/assets/hero/hero.webp` (NB3 generation anchored to `moji-sheet.webp`) | N/A (already NB3) | Keep |
| Act 1 SPLIT — 5 transparent RGBA depth planes | **NB3** — `public/assets/layers/layer-{1..5}.png` (NB3 reference-locked decomposition + local defringe) | N/A (already NB3) | Keep |
| Act 1 SPLIT — Rear hatching & artifact flash | **NB3** — `public/assets/surfaces/hole-hatching.webp` (NB3 45° Risograph hatching) | N/A (already NB3; replaced CSS checkerboard) | Keep |
| Act 1 SPLIT — Z-sandwiched `UNFLATTEN` monumental `<h1>` | **Code** — Live `@fontsource/space-grotesk` DOM type in CSS 3D plane | No (live accessible kinetic typography) | Keep |
| Act 2 LIFT — Pixel-aligned instance segmentation map | **NB3** — `public/assets/perception/seg.png` (NB3 reference-locked segmentation + palette lock) | N/A (already NB3) | Keep |
| Act 2 LIFT — 7 liftable RGBA prop cutouts | **Derived from NB3** — `public/assets/cutouts/{moji,postbox,ticket-crate,soda-can,paper-pinwheel,delivery-bike,enamel-sign}.png` (extracted from NB3 `hero.webp` + `seg.png`) | N/A (derived directly from NB3 pixels) | Keep |
| Act 2 LIFT — Inpainted hidden wall/steps (`NEVER IN THE ORIGINAL`) | **NB3** — `public/assets/cutouts/hole-fill.webp` (NB3 reference-locked object removal/inpainting) | N/A (already NB3) | Keep |
| Act 2 LIFT — Revealed-hole hatching flash (interactive + demo cold open) | **NB3** — `public/assets/surfaces/hole-hatching.webp` (NB3 pattern masked to NB3 `seg.png`) | N/A (already NB3; replaced procedural canvas lines) | Keep |
| Act 2 LIFT — Matter.js physics sorting tray | **NB3** — `public/assets/surfaces/physics-tray.webp` (NB3 mitered birch tray) + **Code** (Matter.js rigid-body physics) | No (tray imagery is NB3; code is physics math only) | Keep |
| Act 3 RELIGHT — Daylight, Golden Hour & Dusk master plates | **NB3** — `public/assets/relight/{day,golden,dusk}.webp` (NB3 reference-locked lighting edits of `hero.webp`) | N/A (already NB3; shader blends NB3 plates) | Keep |
| Act 3 RELIGHT — Metric depth map (live WebGL) + surface normal map (reserve NB3 reference) | **NB3** — `public/assets/perception/depth.webp` (live WebGL) + `perception/normal.webp` (reserve NB3 asset; shader derives primary normals via Sobel filter on `depth.webp` per plan) | N/A (already NB3) | Keep |
| Act 3 RELIGHT — Interactive lantern shading, Sobel normals, moving `layer-4` cast shadow, depth fog & 0.3s X-ray sweep | **Code** — WebGL GLSL lighting math compositing NB3 plates + `depth.webp` + `layer-4.png` | No (real-time cursor-driven lighting math) | Keep |
| Act 3 RELIGHT — Cursor seed-lantern token | **NB3** — `public/assets/icons/icon-lantern.png` (NB3 transparent cutout) | N/A (already NB3; replaced CSS dot) | Keep |
| Act 4 EDIT CHAIN — 7 chained surgical edit frames | **NB3** — `public/assets/edits/edit-{0..6}.webp` (NB3 multi-turn edits: `#00C2A8` hex lock, font restyle, UK/JA translation, curved label, dusk rain) | N/A (already NB3) | Keep |
| Act 4 EDIT CHAIN — Pixel-diff wipe masks | **Derived from NB3** — `public/assets/edits/masks/edit-{1..6}-mask.png` (local pixel diff of NB3 frames) | N/A (data derived from NB3 outputs) | Keep |
| Act 4 EDIT CHAIN — EN/UK/JA/ES sign morphs & curved label macro | **NB3** — `public/assets/text/sign-{en,uk,ja,es}.webp` + `public/assets/text/can-label.webp` | N/A (already NB3) | Keep |
| Act 4 EDIT CHAIN — Wipe laser hairline & corner registration brackets | **Code** — Canvas 2D live interactive wipe indicator in active target hex | No (live UI telemetry indicator) | Keep |
| Act 5 SAME MOJI — Character reference sheet (reserve) + 5 medium match-cuts (live) | **NB3** — `public/assets/character/moji-{1..5}.webp` (live) + `moji-sheet.webp` (NB3 generation reference sheet) | N/A (already NB3) | Keep |
| Act 5 SAME MOJI — Perforated collector card frame & card back | **NB3** — `public/assets/cards/{card-frame.png,card-back.webp}` (NB3 generation + defringe) | N/A (already NB3) | Keep |
| Act 5 SAME MOJI — Silhouette-lock alignment crosshair | **Code** — 1px CSS registration crosshair + live label | No (precision UI reticle) | Keep |
| FINALE & Demo Credits — Unfolded festival ticket backdrop & passport stamp | **NB3** — `public/assets/finale/finale-backdrop.webp` + `public/assets/icons/stamp-moji.png` | N/A (already NB3; replaced CSS dots) | Keep |
| Header & Control Miniature Icons (`Sound`, `Layers`, `Peel`, `Swatch`, `Lantern`) | **NB3** — `public/assets/icons/icon-{sound,layers,peel,swatch,lantern}.png` (all 5 rendered live in header & Act 1/2/3/4 controls) | N/A (already NB3) | Keep |
| Demo 3-Word Kinetic Punch-Card Backdrops | **NB3** — `public/assets/titles/title-{split,relight,edits,moji}.webp` + `finale/finale-backdrop.webp` (live); `titles/title-lift.webp` (reserve) | N/A (already NB3) | Keep |
| Layout, live UI typography, telemetry chips, sliders, segmented controls, custom reticle cursor & typed prompt bar | **Code** — Semantic HTML/CSS + bundled Fontsource `@fontsource/space-grotesk` & `@fontsource/jetbrains-mono` | No (live UI type, telemetry & interactive controls) | Keep |

---

## 2. Asset Pipeline & Alpha QA Summary (62 / 62 Files)

| Category | Files | Dimensions | Alpha QA (Dark/Light) | Visual Verdict |
|---|---:|---|---|---|
| `hero/hero.webp` | 1 | `1920x1080` | N/A (opaque master) | **PASS** — Crisp daylight Folded City, clean upper-36% sky pocket for Z-sandwiched `UNFLATTEN`, zero overlapping props |
| `layers/layer-{1..5}.png` | 5 | `1920x1080` | **PASS** (zero green halo) | **PASS** — Recomposite test (`art/raw/qa-5layer-stack.jpg`) matches `hero.webp` seamlessly; all occluded areas genuinely NB3-inpainted |
| `perception/{seg,depth,normal}` | 3 | `1920x1080` | Lossless flat RGB / Gray | **PASS** — Pixel-locked 1:1 silhouettes; smooth metric depth gradients; R-calibrated surface normals |
| `cutouts/*` (7 props + `hole-fill.webp`) | 8 | Tight RGBA + `1920x1080` | **PASS** (`qa-layer4.png`) | **PASS** — All 7 cutouts defringed & tight-cropped (`enamel-sign` stray anti-alias pixels caught & fixed); `hole-fill.webp` reconstructs hidden stairs, house, kiosk & sky cleanly |
| `relight/{day,golden,dusk}.webp` | 3 | `1920x1080` | N/A | **PASS** — 100% pixel-aligned morning -> peach golden-hour -> blue-hour dusk with glowing kiosk interior, lit windows & glowing amber seed-lantern |
| `edits/edit-{0..6}.webp` + `masks/` | 13 | `1920x1080` | Crisp binary/feathered masks | **PASS** — Genuine 6-turn pixel-locked chain; locally measured untouched pixels: `97.5%` (`#00C2A8`), `97.2%` (`UNFLATTEN`), `97.0%` (`РОЗГОРНУТИ`), `96.6%` (`アンフラット`), `97.2%` (`EDITION 03`), `1.3%` (full twilight rain relight) |
| `text/sign-{en,uk,ja,es}.webp` + `can-label.webp` | 5 | `1200x480` / `760x760` | N/A | **PASS** — All 4 scripts (`UNFLATTEN`, `РОЗГОРНУТИ`, `アンフラット`, `DESPLEGAR`) verified character-by-character; curved `EDITION 03` wrap exhibits true cylindrical highlights |
| `character/moji-sheet.webp` + `moji-{1..5}.webp` | 6 | `1920x1080` / `1024x1280` | N/A | **PASS** — Exact character consistency across 5 radically different mediums locked to identical centered silhouette |
| `cards/{card-back.webp, card-frame.png}` | 2 | `1024x1280` | **PASS** (`qa-card-frame.png`) | **PASS** — Zero green fringe inside frame aperture; clean perforated ticket notches & registration crosshairs |
| `surfaces/*` | 4 | `1024x1024` / `1920x480` | N/A | **PASS** — Cotton paper (`paper-bg`), neutral grain (`paper-grain`), Risograph 45° cobalt hatching (`hole-hatching`), birch specimen tray (`physics-tray`) |
| `titles/title-{split,lift,relight,edits,moji}.webp` | 5 | `1920x1080` | N/A | **PASS** — Uncluttered central pockets with exact high-contrast ink pairing (`#14151A` on light paper, `#FAF7F0` on deep indigo/cobalt) |
| `icons/*.png` (5 icons + `stamp-moji.png`) | 6 | `512x512` RGBA | **PASS** (`qa-all-icons.png`) | **PASS** — Verified on `#14151A` dark and `#F6F1E4` light; zero green/magenta fringe |
| `finale/finale-backdrop.webp` | 1 | `1920x1080` | N/A | **PASS** — Unfolded 8-panel perforated festival ticket with calm cream center pocket for finale lockup & credit line |

---

## 3. Issues Caught & Fixed During Lead + Art QA
1. **Asset Alpha & Alignment Fixes (`worker-art`):** Green-excess matte + 1px alpha choke + 3px green despill + 4-pass RGB bleed removed `layer-2` green halo; ROI tightening fixed `enamel-sign` bbox height bleed; R-channel negation calibrated `normal.webp` X polarity; magenta `#FF00FF` chroma key preserved `#00C2A8` turquoise saturation on `icon-swatch.png`.
2. **Live Integration & Polish Fixes (`lead`):**
   - Removed opaque dark `.intro-curtain` so desktop & mobile open directly into the sunlit hero at `y = 0`.
   - Switched `paper-bg.webp` on `body` and `.split-pin` from `512px` tiling to full-cover archival sheet (eliminated faint tile seams).
   - Adjusted hero `UNFLATTEN` padding/scale and `L1`/`L2` telemetry chip coordinates so all 9 letters read unobstructed behind `SOLAR SODA`.
   - Replaced duplicate `"Solar"` quick-lift button labels in Act 2 with distinct noun labels (`Moji`, `Postbox`, `Ticket Crate`, `Soda Can`, `Pinwheel`, `Bike`, `Shop Sign`).
   - Switched `.edits-lang-img` to `object-fit: contain` so all 4 translated signs (`UNFLATTEN`, `РОЗГОРНУТИ`, `アンフラット`, `DESPLEGAR`) render 100% unclipped on desktop and mobile.
   - Removed duplicate eyebrow badge above Act 5 `<h3>` title (`gemini-frontend-design` compliance).
   - Calibrated Act 3 dusk lantern shader attenuation so foreground steps retain warm-on-indigo contrast without clipping.
   - Aligned `/demo` punch cards to introduce each incoming act with tone-matched ink (`#14151A` on light paper vs `#FAF7F0` on dark indigo), glided/faded the cold-open synthetic cursor off `"NEVER IN THE ORIGINAL"`, and added explicit `document.fonts.load(...)` preloading before frame 0.
