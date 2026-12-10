# Worker Front Status

- **Status**: DONE
- **Completed**: 2026-12-09 11:16 EET
- **Concept**: v2 Final ("UNFLATTEN — ONE IMAGE. NO LONGER FLAT.", The Folded City / Moji) + **NANO BANANA MAXIMUM**
- **Owned Paths**: `src/` (excluding `src/audio/`), `status/worker-front.md`

## Summary of Implementation
Built the complete 5-act interactive experience, Finale, and frame-locked 120 BPM `/demo` director against `art/ART.md` (Sections 8 & 9) and `src/audio/{beatMap,index}.js`:

- **Core Engine & Design System (`src/config/contract.js`, `src/core/`, `src/styles/`)**:
  - Daylight Risograph/Bauhaus tokens synced verbatim to `art/ART.md` (`#F6F1E4` paper, `#14151A` ink, `#1B4DFF` cobalt, `#FF3B2F` vermilion, `#FFB81C` marigold, `#00C2A8` hex lock).
  - Bundled `@fontsource/space-grotesk` (`400/500/700`) and `@fontsource/jetbrains-mono` (`500/700`) locally — zero runtime CDN requests, strict 2 font families and 3 body font sizes below the hero.
  - Dynamic manifest hydration (`hydrateContractFromManifests`) reading all 9 JSON manifests under `public/assets/**` and preloading/decoding all **61/61** assets (`img.decode()`) before `window.__show.ready` resolves.
  - **NANO BANANA MAXIMUM compliant**: zero procedural/SVG/canvas/shader imagery anywhere in `src/`. All tactile surfaces (`paper-bg`, `paper-grain`, `hole-hatching`, `physics-tray`), relight master plates (`day`, `golden`, `dusk`), card frame/back, title punch-card backdrops, miniature UI icons, passport stamp, and finale backdrop load directly from NB3 asset paths and automatically upgrade the moment `worker-art` replaces placeholders with final NB3 renders.
  - Lenis smooth scroll + GSAP ScrollTrigger pinning, custom reticle/lantern cursor (desktop fine pointer only), `prefers-reduced-motion` support, borderless single-line header with clean scrolled separation, and audio bridge emitting `CustomEvent('sfx', { detail: { name, ... } })` wired directly to lead's `src/audio/index.js`.

- **5 Acts + Finale (`src/acts/`)**:
  - `src/acts/split.js` (**Act 1 SPLIT**): Monumental `UNFLATTEN` wordmark Z-sandwiched behind foreground planes at rest (`zSandwichedAfterOrder` from `layers.json`); scroll/slider accordions all 5 transparent RGBA layers along Z in 3D with cursor parallax tilt, `1 IMAGE · 1 LAYER` -> `1 IMAGE -> 5 LAYERS` + `L1..L5` tethered telemetry chips, and rear artifact flash.
  - `src/acts/lift.js` (**Act 2 LIFT**): Exact RGB pixel hit-test against `perception/seg.png` (`seg.json`). Clicking any object peels its RGBA cutout off with live shadow into a live Matter.js physics tray (`surfaces/physics-tray.webp`) with velocity-scaled `'bounce'` SFX, revealing `cutouts/hole-fill.webp` flashed with `surfaces/hole-hatching.webp` + tethered `NEVER IN THE ORIGINAL` chip.
  - `src/acts/relight.js` (**Act 3 RELIGHT**): WebGL shader blending the 3 NB3 relight plates (`relight/{day,golden,dusk}.webp`) driven by `perception/depth.webp`, deriving calibrated normals in-shader via a 3x3 Sobel filter, with a 0.3s X-Ray scanline sweep (`METRIC DEPTH + SOBEL NORMALS`), Day/Golden/Dusk segmented control + scrubber, Moji's cursor lantern (`icons/icon-lantern.png`) 3D point light + rim glow + depth fog + moving cast shadow from `layer-4.png`.
  - `src/acts/editchain.js` (**Act 4 EDIT CHAIN**): Scrubbable 6-step surgical edit chain (`edits/edit-{0..6}.webp`) with pixel-exact mask wipes derived from `edits/masks/edit-{1..6}-mask.png` outlined in the target hex, persistent `INPUT` PiP thumbnail, `{N}% PIXELS UNTOUCHED` chip, kinetic typed prompt bar, EN/UK/JA/ES sign morph strip (`text/sign-*.webp`), and curved label crop (`text/can-label.webp`).
  - `src/acts/moji.js` (**Act 5 SAME MOJI**): 5 silhouette-locked match-cut cards (`character/moji-{1..5}.webp`) framed by `cards/card-frame.png` / `cards/card-back.webp`, precision `SILHOUETTE LOCK` alignment crosshair, and velocity-driven drag/fling card deck.
  - `src/acts/finale.js` (**FINALE**): Cutouts fly back into exact normalized positions and snap flat into `hero/hero.webp`, locking onto `finale/finale-backdrop.webp` + `icons/stamp-moji.png`, `"ONE IMAGE. NO LONGER FLAT."`, and verbatim `"Every image: Nano Banana 3. Every motion: Gemini 4 Neon."`.

- **Frame-Locked 120 BPM Demo Director (`src/demo/demoDirector.js`)**:
  - Activated via `?demo=1` (with optional `&t=<sec>`) or `/demo`.
  - Single paused 36.0s GSAP master timeline aligned to `src/audio/beatMap.js` (120 BPM, 0.5s/beat, 2160 frames at 60fps): Cold Open peel (`0–3s`), UNFLATTEN slam & 5-layer accordion (`3–8s`), X-Ray sweep & Day->Dusk lantern (`8–14s`), Edit Chain wipes + 2-edits-per-beat rapid flex (`14–22s`), Moji match-cuts & card flings (`22–28s`), Cutout recompose (`28–34s`), Credits card (`34–36s`), with NB3 `titles/title-*.webp` 3-word kinetic punch cards between acts and instant zero-transition chip snaps on `seek(t)`.

## `window.__show` API Contract
Exposed on both `/` and `/?demo=1` (and `/demo`):
- `window.__show.ready`: `Promise<{ mode, assets }>` — resolves once Fontsource fonts are loaded and all 61 assets are preloaded & decoded (`img.decode()`).
- `window.__show.duration`: `36` (seconds, matching `DEMO_DURATION` in `src/audio/beatMap.js`).
- `window.__show.seek(sec)`: synchronously seeks the 36s demo master timeline (and repaints WebGL + canvases immediately with zero transition lag) or scrolls interactive mode proportionally.
- `window.__show.scrollTo(y)`: jumps scroll immediately to pixel offset `y`.
- `window.__show.chapter(i)`: jumps to act index `0..5` (interactive) or act start timestamp `0..6` (demo).
- `window.__show.pointer(x, y)`: sets normalized (`-1..1`) or pixel pointer position for Split 3D tilt, Relight cursor lantern, and custom cursor.
- `window.__show.action(name, ...args)`: triggers deterministic interactive states (`'split'`, `'lift'`, `'resetLift'`, `'relight'`, `'xray'`, `'edit'`, `'lang'`, `'fling'`, `'recompose'`).
- `window.__show.getState()`: returns current asset/act/timeline state snapshot.

## Verification
- `npm run build` succeeded cleanly in `594ms` (zero warnings/errors; local Fontsource `.woff2`/`.woff` bundled).
- Headless Chromium QA on `http://127.0.0.1:5311/` (1440x900 desktop, 390x844 mobile) and `/?demo=1` (1920x1080):
  - `61/61` assets loaded from disk (`missingFromDisk: []`), `Space Grotesk` + `JetBrains Mono` loaded, zero page errors, zero failed asset responses, zero horizontal overflow on desktop (`1440 === 1440`) and mobile (`390 === 390`).
  - Visually inspected screenshots across all 5 acts, finale, mobile, and 8 demo timestamps; fixed hero Z-sandwiched wordmark visibility at rest, artifact-flash z-order behind 3D layers, Edit Chain chip clearance over Cyrillic sign type, mobile prompt-bar stacking, and zero-transition telemetry snaps in demo mode.

## Minor Notes for `lead` (`index.html`)
- Consider updating `index.html`'s inline pre-paint `background-color` from `#0b0d12` to `#F6F1E4` (and `color: #14151A`) for daylight Concept v2, and adding `<link rel="icon" type="image/png" href="/assets/icons/stamp-moji.png" />` so Chromium never logs a `/favicon.ico` 404.
