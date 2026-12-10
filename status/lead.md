# Lead Status

- **Status**: **DONE** — Critic approved (**READY TO DELIVER**, **9.5 / 10** in `docs/CRITIQUE.md`), final `demo/nbt-nb3-showcase.mp4` (`10.83 MB`, `36.000s`, `1920x1080@60`, AAC stereo) verified via `ffprobe` + stills, `art/VISUAL-AUDIT.md` & `REPORT.md` finalized. Dev server live on `http://127.0.0.1:5311/`.
- **Concept**: v2 ("UNFLATTEN — The Folded City", daylight Risograph/Bauhaus palette, Moji cobalt gecko courier, 5 acts + 36s frame-locked `/demo` at 120 BPM) + **NANO BANANA MAXIMUM** (zero procedural/SVG/CSS/canvas imagery where NB3 can generate it)
- **Updated**: 2026-12-10 03:16 EET

## NANO BANANA MAXIMUM — Canonical Surface Contract (synced with `art/ART.md` Section 9)
`worker-art` published Section 9 of `art/ART.md` and populated temporary structural placeholders (`placeholder: true`) for all 62 assets so `worker-front` can wire every surface now:
- `relight/{day,golden,dusk}.webp` + `relight/relight.json` (Act 3 WebGL blends NB3 plates + Sobel normals / lantern / rim / fog)
- `surfaces/{paper-bg,paper-grain,hole-hatching,physics-tray}.webp` + `surfaces/surfaces.json`
- `cards/{card-back.webp,card-frame.png}`
- `titles/title-{split,lift,relight,edits,moji}.webp` + `titles/titles.json`
- `icons/{icon-lantern,icon-layers,icon-peel,icon-swatch,icon-sound,stamp-moji}.png` + `icons/icons.json`
- `finale/finale-backdrop.webp`

Before recording the final demo, Lead will run a complete visual audit of the live site and `/demo` route, write `art/VISUAL-AUDIT.md`, regenerate any remaining procedural element NB3 could have made, verify zero `placeholder: true` assets remain, and include the final audit table in `REPORT.md`.

## Owned Files
- `package.json`, `vite.config.js` (host `127.0.0.1`, port `5311`, `strictPort: true`), `index.html`
- `src/audio/` (shared beat map, live Web Audio synth engine + UI SFX, `OfflineAudioContext` offline renderer)
- `status/lead.md`, `demo/nbt-nb3-showcase.mp4`, `REPORT.md`

## Scaffold & Contracts for `worker-front` and `worker-art`
- Dev server: `127.0.0.1:5311` (`strictPort: true`).
- Entry point: `index.html` mounts `<div id="app"></div>` (pre-paint `#F6F1E4` / `#14151A` synced with `art/ART.md`) and loads `/src/main.js`.
- Core deps installed: `vite`, `gsap`, `lenis`, `three`, `matter-js`, `playwright-core`, `@fontsource/space-grotesk`, `@fontsource/jetbrains-mono`.
- Window SFX bridge active: `src/audio/index.js` listens to `CustomEvent('sfx', { detail: { name, time, beat, act, intensity, velocity, step } })` on `window` AND exports `initAudio`, `toggleMute`, `setMuted`, `isMuted`, `setAct`, `playSfx`, `renderOfflineDemoAudio`, `audioEngine`. Note: `worker-front` should import `src/audio/index.js` once in `src/main.js` so the bridge and `window.__renderDemoAudioWav` are always registered.

### Audio & Beat Map Contract (`src/audio/`)
`src/audio/beatMap.js`:
- `BPM = 120` (0.5s/beat, 2.0s/bar, 30 frames/beat at 60fps)
- `FPS = 60`
- `DEMO_DURATION = 36` (2160 frames, 72 beats, 18 bars)
- `BEAT_SEC = 0.5`, `BAR_SEC = 2.0`
- `ACTS`: `{ coldOpen: [0, 3], split: [3, 8], relight: [8, 14], editChain: [14, 22], sameMoji: [22, 28], recompose: [28, 34], credits: [34, 36] }`
- `CUES`: array of `{ t, beat, type, act, label, sfx }` for every kick cut, snare snap-zoom, X-ray sweep, edit wipe, match-cut, and credit hit so the `/demo` GSAP timeline and the `OfflineAudioContext` audio renderer share the exact same beat map.

`src/audio/index.js`:
- `audioEngine` + named helpers:
  - `init()` / `unlock()` — call on first user gesture
  - `isMuted()` — returns boolean (`true` by default)
  - `setMuted(muted)` / `toggleMute()` — smooth gain ramp, returns new muted boolean
  - `setAct(actName)` — `'split' | 'lift' | 'relight' | 'edits' | 'moji' | 'finale'` (modulates live bed filter/layers)
  - `setIntensity(0..1)` — optional scroll/interaction modulation
  - `playSfx(type, opts)` — `'lift' | 'hatch' | 'split' | 'tick' | 'xray' | 'relight' | 'wipe' | 'morph' | 'fling' | 'bounce' | 'recompose' | 'slam'` (`opts.velocity` 0..1 for `'bounce'`)
  - `renderOfflineDemoAudio(durationSec, cues)` — renders the exact 120 BPM bed + cue SFX via `OfflineAudioContext` and returns a `Float32Array` stereo/interleaved WAV `ArrayBuffer` (also exposed on `window.__renderDemoAudioWav` for the Playwright capture script).

### Frame-Locked Demo Route Contract (`?demo=1`)
`worker-front` should expose `window.__show` when `?demo=1` (or `/demo`) is loaded:
- `window.__show.ready`: Promise that resolves once fonts and all images are loaded & decoded (`img.decode()`).
- `window.__show.duration`: `36` (seconds).
- `window.__show.seek(sec)`: synchronously seeks the GSAP master timeline + WebGL relight/shader + any canvas/physics/tray state to exact timestamp `sec` (`0..36`), updates DOM/Three.js render immediately.
- Optional query param `?demo=1&t=<sec>` seeks directly to `<sec>` on load for single-frame inspection.

## Milestones
- [x] Directory scaffold, `package.json`, `vite.config.js`, `index.html` (pre-paint `#F6F1E4` + favicon)
- [x] Core `npm install` complete (`vite`, `gsap`, `lenis`, `three`, `matter-js`, `playwright-core`)
- [x] Built `src/audio/beatMap.js`, `src/audio/synth.js`, and `src/audio/index.js` (live 120 BPM Web Audio bed + UI SFX + `OfflineAudioContext` WAV exporter `window.__renderDemoAudioWav`, verified 6,912,044 B 48kHz stereo 36.0s WAV)
- [x] Installed Fontsource fonts specified in `art/ART.md` (`@fontsource/space-grotesk`, `@fontsource/jetbrains-mono`)
- [x] `worker-front` DONE (61/61 assets bound, zero procedural imagery, zero console errors, zero external requests)
- [x] `worker-art` DONE (`62/62` genuine NB3 assets, `0` placeholders)
- [x] Integrated real NB3 assets, wrote `art/VISUAL-AUDIT.md`, visual QA & polish across desktop/mobile/demo
- [x] Recorded 36s 1080p60 demo video under `/tmp/ai-inspo-50-render.lock` (`demo/nbt-nb3-showcase.mp4`, `10.73 MB`, H.264 High `yuv420p` 60fps + 48 kHz stereo AAC)
- [x] Inspected 5+ rendered stills + verified `ffprobe`
- [x] Critic review (`docs/CRITIQUE.md`: **READY TO DELIVER**, **9.5 / 10**) -> all 3 MUST-FIX, 6 SHOULD-FIX, 3 NICE-TO-HAVE resolved -> re-recorded `demo/nbt-nb3-showcase.mp4` -> wrote `REPORT.md` -> **DONE**
