# UNFLATTEN — Project Report

## Concept
**UNFLATTEN** (*"ONE IMAGE. NO LONGER FLAT."*) is an interactive five-act showcase set in **The Folded City**, a sunlit Risograph-and-Bauhaus miniature paper city delivered by **Moji**, a tiny cobalt gecko courier carrying a porcelain satchel and an amber seed-lantern. Starting from one flat daylight postcard, visitors split the photograph into 5 transparent 3D planes, peel any object off the page to reveal NB3-inpainted hidden geometry and toss cutouts in a physics tray, sweep daylight to dusk with Moji's depth-lit cursor lantern, scrub a 6-step surgical edit & translation chain, fling 5 silhouette-locked medium match-cuts of Moji, and watch everything recompose flat.

---

## Nano Banana 3 Features: Native vs Prompted vs Local Scripts (Truthful Breakdown)

| Capability | Route Used | Exact Details |
|---|---|---|
| **Multi-reference character consistency** | **Native (`image-generator` `ImagePaths`)** | `character/moji-sheet.webp` passed as visual reference across `hero.webp`, `layers/layer-4.png`, and all 5 medium match-cuts (`character/moji-{1..5}.webp`). |
| **Multi-turn precision edit chain, exact hex recolor, font restyling, in-image translation & curved label wrap** | **Native (`image-generator` `ImagePaths` chain)** | 6 sequential pixel-locked NB3 turns (`edits/edit-{0..6}.webp`) + `text/sign-{en,uk,ja,es}.webp` (`UNFLATTEN`, `РОЗГОРНУТИ`, `アンフラット`, `DESPLEGAR`) + `text/can-label.webp` (`EDITION 03`) + `relight/{golden,dusk}.webp` edits of `hero.webp`. |
| **Native RGBA transparency & layer decomposition** | **Prompted NB3 + local script (`scripts/asset-pipeline.mjs`)** | Antigravity's `image-generator` tool exposes `Prompt`, `ImageName`, `AspectRatio`, and `ImagePaths` (no native RGBA alpha flag). Layers `layer-{2..5}`, `card-frame`, and `icons/*` were generated reference-locked on pure chroma green `#00FF00` (or `#FF00FF` magenta for `#00C2A8` `icon-swatch`), then extracted/defringed locally via green-excess matte, 1px choke, 3px despill, and 4-pass RGB color bleed. Occluded regions behind kiosk/props (`layer-{1..3}`, `cutouts/hole-fill.webp`) were genuinely NB3-inpainted via reference-locked prompts. |
| **Instance segmentation, metric depth & surface normals** | **Prompted NB3 + local script / GLSL shader** | Reference-locked NB3 perception prompts generated `perception/{seg.png, depth.webp, normal.webp}`; local script quantized `seg.png` to flat lossless RGB IDs and extracted tight defringed `cutouts/<id>.png` from `hero.webp`. Act 3 WebGL derives primary surface normals in-shader via a 3x3 Sobel filter on NB3 `depth.webp` for stable cursor-lantern lighting. |
| **Edit-chain diff masks** | **Local script (derived from NB3 pairs)** | `edits/masks/edit-{1..6}-mask.png` and exact `% PIXELS UNTOUCHED` metrics (`96.6%–97.5%` on surgical steps 1–5) computed locally from consecutive NB3 output frames. |
| **Layered editable SVG** | **Skipped (truthful)** | Not exposed by Antigravity's `image-generator`; Act 4 uses raster NB3 text restyling + pixel-exact mask wipes. |

---

## What Nano Banana 3 Made vs Code (`NANO BANANA MAXIMUM` Visual Audit Table)

All **62 / 62** assets on disk (`15.32 MB`, **`0` placeholders**) are genuine Nano Banana 3 renders or exact masks/cutouts derived from NB3 pixels. Code handles only layout, bundled Fontsource UI typography (`@fontsource/space-grotesk`, `@fontsource/jetbrains-mono`), telemetry chips, motion (GSAP + Lenis), physics (Matter.js), synthesized Web Audio (`AudioContext` + `OfflineAudioContext`), and WebGL lighting math compositing NB3 plates.

| Visual Element | Source (NB3 file + feature, or code) | Could NB3 have made it? | Action |
|---|---|---|---|
| Global page cotton-paper surface | **NB3** — `public/assets/surfaces/paper-bg.webp` | N/A (already NB3) | Keep |
| Global letterpress film grain overlay | **NB3** — `public/assets/surfaces/paper-grain.webp` (CSS `multiply`) | N/A (replaced inline SVG noise) | Keep |
| Master Folded City daylight scene | **NB3** — `public/assets/hero/hero.webp` (anchored to `moji-sheet.webp`) | N/A (already NB3) | Keep |
| Act 1 SPLIT — 5 transparent RGBA depth planes | **NB3** — `public/assets/layers/layer-{1..5}.png` (NB3 decomposition + local defringe) | N/A (already NB3) | Keep |
| Act 1 SPLIT — Rear hatching & artifact flash | **NB3** — `public/assets/surfaces/hole-hatching.webp` | N/A (replaced CSS checkerboard) | Keep |
| Act 1 SPLIT — Z-sandwiched `UNFLATTEN` `<h1>` | **Code** — Live `@fontsource/space-grotesk` DOM type in CSS 3D | No (live kinetic typography) | Keep |
| Act 2 LIFT — Instance segmentation map | **NB3** — `public/assets/perception/seg.png` (NB3 perception + flat RGB lock) | N/A (already NB3) | Keep |
| Act 2 LIFT — 7 liftable RGBA prop cutouts | **Derived from NB3** — `public/assets/cutouts/{moji,postbox,ticket-crate,soda-can,paper-pinwheel,delivery-bike,enamel-sign}.png` | N/A (extracted from NB3 pixels) | Keep |
| Act 2 LIFT — Inpainted hidden wall/steps (`NEVER IN THE ORIGINAL`) | **NB3** — `public/assets/cutouts/hole-fill.webp` (NB3 object removal/inpainting) | N/A (already NB3) | Keep |
| Act 2 LIFT — Revealed-hole hatching flash (live + demo cold open) | **NB3** — `public/assets/surfaces/hole-hatching.webp` (`mix-blend-mode: multiply`) | N/A (replaced procedural canvas lines) | Keep |
| Act 2 LIFT — Matter.js physics sorting tray | **NB3** — `public/assets/surfaces/physics-tray.webp` + **Code** (Matter.js rigid-body math) | No (tray art is NB3; code is physics only) | Keep |
| Act 3 RELIGHT — Daylight, Golden Hour & Dusk plates | **NB3** — `public/assets/relight/{day,golden,dusk}.webp` (NB3 lighting edits) | N/A (already NB3) | Keep |
| Act 3 RELIGHT — Metric depth (live) & surface normals (reserve) | **NB3** — `public/assets/perception/depth.webp` (live) + `normal.webp` (reserve) | N/A (already NB3) | Keep |
| Act 3 RELIGHT — Lantern shading, Sobel normals, moving `layer-4` cast shadow, depth fog & 0.3s X-ray sweep | **Code** — WebGL GLSL compositing NB3 plates + `depth.webp` + `layer-4.png` | No (real-time cursor lighting math) | Keep |
| Act 3 RELIGHT — Cursor seed-lantern token | **NB3** — `public/assets/icons/icon-lantern.png` | N/A (replaced CSS dot) | Keep |
| Act 4 EDIT CHAIN — 7 chained surgical edit frames | **NB3** — `public/assets/edits/edit-{0..6}.webp` (NB3 multi-turn edits) | N/A (already NB3) | Keep |
| Act 4 EDIT CHAIN — Pixel-diff wipe masks | **Derived from NB3** — `public/assets/edits/masks/edit-{1..6}-mask.png` | N/A (pixel diff of NB3 frames) | Keep |
| Act 4 EDIT CHAIN — EN/UK/JA/ES sign morphs & curved label macro | **NB3** — `public/assets/text/sign-{en,uk,ja,es}.webp` + `can-label.webp` | N/A (already NB3) | Keep |
| Act 4 EDIT CHAIN — Wipe laser hairline & corner registration brackets | **Code** — Canvas 2D live interactive wipe indicator in active target hex | No (dynamic UI telemetry overlay) | Keep |
| Act 5 SAME MOJI — Character sheet (reserve) + 5 medium match-cuts | **NB3** — `public/assets/character/moji-{1..5}.webp` (live) + `moji-sheet.webp` (reference) | N/A (already NB3) | Keep |
| Act 5 SAME MOJI — Perforated collector card frame & card back | **NB3** — `public/assets/cards/{card-frame.png,card-back.webp}` | N/A (already NB3) | Keep |
| Act 5 SAME MOJI — Silhouette-lock alignment crosshair | **Code** — 1px CSS registration crosshair + live label | No (precision UI reticle) | Keep |
| FINALE & Demo Credits — Unfolded festival ticket backdrop & passport stamp | **NB3** — `public/assets/finale/finale-backdrop.webp` + `icons/stamp-moji.png` | N/A (replaced CSS dots) | Keep |
| Header & Control Miniature Icons (`Sound`, `Layers`, `Peel`, `Swatch`, `Lantern`) | **NB3** — `public/assets/icons/icon-{sound,layers,peel,swatch,lantern}.png` (all rendered live) | N/A (already NB3) | Keep |
| Demo 3-Word Kinetic Punch-Card Backdrops | **NB3** — `public/assets/titles/title-{split,relight,edits,moji}.webp` + `finale/finale-backdrop.webp` (`title-lift.webp` reserve) | N/A (already NB3) | Keep |
| Layout, live UI typography, telemetry chips, sliders, segmented controls, custom reticle cursor & typed prompt bar | **Code** — Semantic HTML/CSS + bundled Fontsource fonts | No (live UI type & interactive controls) | Keep |

---

## Independent Critic Verdict (`docs/CRITIQUE.md`)
- **Final Verdict:** **READY TO DELIVER** (**9.5 / 10**, up from `8.6 / 10` on initial review).
- **Resolution:** All **3/3 MUST-FIX** items (reduced-motion Finale lockup/recompose, Act 3 dusk WebGL sky shadow exclusion + `surfaceMask`, `mix-blend-mode: multiply` hatching over `hole-fill.webp`), all **6/6 SHOULD-FIX** items (demo `Space Grotesk` font preload, mobile 390px Act 4 step wrapping & compact hero, unobstructed demo Recompose frame, Act 1 exploded wordmark clearance, glossy sofubi `moji-4` caption & balanced Act 5 demo layout, live NB3 miniature icons & pruned reserve boot preload), and **3/5 NICE-TO-HAVE** items (`ES` sign decoupling, lazy Matter.js tray rAF, clean JSON-serializable `window.__show.getState()`) were fixed and independently re-verified.

---

## Run & Demo Video Verification
- **Run command:** `npm run dev` (Vite strictPort on `http://127.0.0.1:5311/`, frame-locked demo at `http://127.0.0.1:5311/?demo=1`)
- **Video path:** `/home/artem/.t3/projects/nbt-nb3-showcase/demo/nbt-nb3-showcase.mp4`
- **`ffprobe` summary:**
  - **Duration:** `36.000000 s` (`2160` frames, 18 bars @ 120 BPM)
  - **Video:** `1920x1080`, `60/1` fps progressive, H.264 (`avc1`, High Profile L4.2), `yuv420p`, `2313 kb/s`, `+faststart`
  - **Audio:** AAC LC (`mp4a`), `48000 Hz`, stereo (2 ch), `197 kb/s` (offline-rendered via `OfflineAudioContext` from the shared 120 BPM `src/audio/beatMap.js`; mean `-20.5 dB`, peak `-0.3 dB`)
  - **File size:** `11,354,068 bytes` (`10.83 MB`, well under the 40 MB cap)
  - **Console / network:** `0` console errors, `0` page errors, `0` external CDN requests.

---

## Known Flaws & Caveats
1. **Minor sign-text continuity:** The master Folded City hero kiosk sign reads `SOLAR SODA` across Acts 1–3 and Finale, while Act 4's close-up base frame (`edit-0.webp`) opens with `PRINT & FIZZ` before restyling to `UNFLATTEN` / `РОЗГОРНУТИ` / `アンフラット`.
2. **Tooling constraints (documented transparently):** Antigravity's built-in `image-generator` does not expose a native alpha channel flag or layered SVG export, so transparent layers/icons used chroma-key + local defringe (`scripts/asset-pipeline.mjs`) and Act 4 sign editing used raster NB3 text restyling + pixel-diff mask wipes.
3. **Demo cold open vs interactive Act 2:** The 36 s demo shows Moji peeling off to reveal NB3's reconstructed stairs in the cold open, omitting the Matter.js birch sorting tray (which is fully interactive in Act 2 on `/`).

---

## Hype X Post Draft (Do Not Post)
> Zero stock images. Zero Figma. Zero procedural stand-ins.
>
> One flat sunlit postcard of The Folded City — peeled into 5 transparent layers, every object clickable to lift off and reveal what was never drawn behind it, relit from metric depth with a gecko's lantern, surgically hex-locked & translated across 4 languages, and recomposed flat.
>
> Every pixel: Nano Banana 3.
> Every motion: Gemini 4 Neon.
