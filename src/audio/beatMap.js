// Shared deterministic beat map for both the live/offline Web Audio engine
// and the frame-locked 36s /demo GSAP master timeline (120 BPM, 60fps).

export const BPM = 120;
export const FPS = 60;
export const BEAT_SEC = 60 / BPM; // 0.5s exactly -> 30 frames/beat at 60fps
export const BAR_SEC = BEAT_SEC * 4; // 2.0s exactly -> 120 frames/bar
export const DEMO_DURATION = 36; // 18 bars, 72 beats, 2160 frames
export const TOTAL_BEATS = DEMO_DURATION / BEAT_SEC; // 72
export const TOTAL_FRAMES = DEMO_DURATION * FPS; // 2160

export const ACTS = Object.freeze({
  coldOpen: { id: 'coldOpen', start: 0, end: 3, startBeat: 0, endBeat: 6, title: '1 IMAGE · 1 LAYER' },
  split: { id: 'split', start: 3, end: 8, startBeat: 6, endBeat: 16, title: 'UNFLATTEN' },
  relight: { id: 'relight', start: 8, end: 14, startBeat: 16, endBeat: 28, title: 'DEPTH + LIGHT' },
  editChain: { id: 'editChain', start: 14, end: 22, startBeat: 28, endBeat: 44, title: 'CHAINED EDITS' },
  sameMoji: { id: 'sameMoji', start: 22, end: 28, startBeat: 44, endBeat: 56, title: 'SAME MOJI' },
  recompose: { id: 'recompose', start: 28, end: 34, startBeat: 56, endBeat: 68, title: 'RECOMPOSE' },
  credits: { id: 'credits', start: 34, end: 36, startBeat: 68, endBeat: 72, title: 'CREDITS' },
});

export const ACT_LIST = Object.values(ACTS);

export function beatToSec(beat) {
  return beat * BEAT_SEC;
}

export function secToBeat(sec) {
  return sec / BEAT_SEC;
}

export function getActAt(sec) {
  for (const act of ACT_LIST) {
    if (sec >= act.start && sec < act.end) return act;
  }
  return ACTS.credits;
}

// Canonical 36s demo cues shared between the visual timeline and OfflineAudioContext SFX.
export const DEMO_CUES = Object.freeze([
  // 0-3s: Cold open (flat postcard, tap Moji, lifts off, hole flashes "NEVER DRAWN")
  { t: 0.0, beat: 0, act: 'coldOpen', kind: 'open', sfx: 'tick', label: 'Flat postcard' },
  { t: 1.0, beat: 2, act: 'coldOpen', kind: 'tap', sfx: 'lift', label: 'Tap Moji — lifts off' },
  { t: 1.5, beat: 3, act: 'coldOpen', kind: 'reveal', sfx: 'hatch', label: 'Hole flashes NEVER DRAWN' },

  // 3-8s: UNFLATTEN slam + 5 transparent layers accordion in 3D
  { t: 3.0, beat: 6, act: 'split', kind: 'cut', sfx: 'slam', label: 'UNFLATTEN slam' },
  { t: 4.0, beat: 8, act: 'split', kind: 'accordion', sfx: 'split', label: '5 RGBA layers accordion' },
  { t: 5.0, beat: 10, act: 'split', kind: 'flash', sfx: 'tick', label: 'Alpha checkerboard flash' },
  { t: 6.0, beat: 12, act: 'split', kind: 'tilt', sfx: 'morph', label: '3D parallax orbit' },

  // 8-14s: Relight sweep day -> golden -> dusk with Moji's amber lantern
  { t: 8.0, beat: 16, act: 'relight', kind: 'cut', sfx: 'slam', label: 'Hard cut to RELIGHT' },
  { t: 8.5, beat: 17, act: 'relight', kind: 'xray', sfx: 'xray', label: '0.3s depth/normal X-ray sweep' },
  { t: 9.0, beat: 18, act: 'relight', kind: 'sweep', sfx: 'relight', label: 'Day to golden hour to dusk' },
  { t: 11.0, beat: 22, act: 'relight', kind: 'lantern', sfx: 'relight', label: 'Moji lantern cursor lamp at dusk' },

  // 14-22s: Edit chain (most shareable — mask wipes + 2 edits/beat climax)
  { t: 14.0, beat: 28, act: 'editChain', kind: 'cut', sfx: 'slam', label: 'Punch into can + sign' },
  { t: 14.5, beat: 29, act: 'editChain', kind: 'edit', sfx: 'wipe', step: 1, label: 'Edit 1: HEX LOCK recolor' },
  { t: 15.5, beat: 31, act: 'editChain', kind: 'edit', sfx: 'wipe', step: 2, label: 'Edit 2: Sign text / font swap' },
  { t: 16.5, beat: 33, act: 'editChain', kind: 'edit', sfx: 'morph', step: 3, label: 'Edit 3: EN -> UK translation' },
  { t: 17.5, beat: 35, act: 'editChain', kind: 'edit', sfx: 'morph', step: 4, label: 'Edit 4: UK -> JA translation' },
  { t: 18.5, beat: 37, act: 'editChain', kind: 'edit', sfx: 'wipe', step: 5, label: 'Edit 5: Curved label wrap' },
  { t: 19.5, beat: 39, act: 'editChain', kind: 'edit', sfx: 'wipe', step: 6, label: 'Edit 6: Weather / season shift' },
  // 2 edits per beat rapid flex (beats 41..43.5)
  { t: 20.5, beat: 41.0, act: 'editChain', kind: 'flashEdit', sfx: 'wipe', step: 1, label: 'Rapid edit 1' },
  { t: 20.75, beat: 41.5, act: 'editChain', kind: 'flashEdit', sfx: 'tick', step: 2, label: 'Rapid edit 2' },
  { t: 21.0, beat: 42.0, act: 'editChain', kind: 'flashEdit', sfx: 'wipe', step: 3, label: 'Rapid edit 3' },
  { t: 21.25, beat: 42.5, act: 'editChain', kind: 'flashEdit', sfx: 'tick', step: 4, label: 'Rapid edit 4' },
  { t: 21.5, beat: 43.0, act: 'editChain', kind: 'flashEdit', sfx: 'wipe', step: 5, label: 'Rapid edit 5' },
  { t: 21.75, beat: 43.5, act: 'editChain', kind: 'flashEdit', sfx: 'tick', step: 6, label: 'Rapid edit 6' },

  // 22-28s: Moji match-cuts + flingable card deck
  { t: 22.0, beat: 44, act: 'sameMoji', kind: 'cut', sfx: 'slam', label: 'SAME MOJI punch card' },
  { t: 22.5, beat: 45, act: 'sameMoji', kind: 'matchCut', sfx: 'fling', step: 0, label: 'Moji frame 1' },
  { t: 23.0, beat: 46, act: 'sameMoji', kind: 'matchCut', sfx: 'fling', step: 1, label: 'Moji frame 2' },
  { t: 23.5, beat: 47, act: 'sameMoji', kind: 'matchCut', sfx: 'fling', step: 2, label: 'Moji frame 3' },
  { t: 24.0, beat: 48, act: 'sameMoji', kind: 'matchCut', sfx: 'fling', step: 3, label: 'Moji frame 4' },
  { t: 24.5, beat: 49, act: 'sameMoji', kind: 'matchCut', sfx: 'fling', step: 4, label: 'Moji frame 5' },
  { t: 25.5, beat: 51, act: 'sameMoji', kind: 'deckFling', sfx: 'fling', step: 1, label: 'Card fling 1' },
  { t: 26.5, beat: 53, act: 'sameMoji', kind: 'deckFling', sfx: 'fling', step: 2, label: 'Card fling 2' },
  { t: 27.25, beat: 54.5, act: 'sameMoji', kind: 'deckFling', sfx: 'fling', step: 3, label: 'Card fling 3' },

  // 28-34s: Cutouts fall back in and recompose into flat hero
  { t: 28.0, beat: 56, act: 'recompose', kind: 'cut', sfx: 'recompose', label: 'Cutouts return' },
  { t: 29.0, beat: 58, act: 'recompose', kind: 'land', sfx: 'bounce', velocity: 0.7, label: 'Cutout snaps in 1' },
  { t: 29.5, beat: 59, act: 'recompose', kind: 'land', sfx: 'bounce', velocity: 0.85, label: 'Cutout snaps in 2' },
  { t: 30.0, beat: 60, act: 'recompose', kind: 'collapse', sfx: 'recompose', label: 'Layers collapse to flat' },
  { t: 32.0, beat: 64, act: 'recompose', kind: 'lockup', sfx: 'morph', label: 'ONE IMAGE. NO LONGER FLAT.' },

  // 34-36s: Final credit card
  { t: 34.0, beat: 68, act: 'credits', kind: 'credits', sfx: 'slam', label: 'Credit card hit' },
]);
