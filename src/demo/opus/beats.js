/**
 * Shared clock for the Opus cut: picture (demoDirectorOpus.js) and sound (audio/opusTrack.js)
 * both read these constants, so every cut and every hit comes from one source.
 * 128 BPM, 20 bars, 37.5 s, 2250 frames at 60 fps.
 */
export const BPM = 128;
export const FPS = 60;
export const SPB = 60 / BPM; // 0.46875 s
export const TOTAL_BEATS = 80;
export const DURATION = TOTAL_BEATS * SPB; // 37.5 s

/** Beat -> seconds, snapped to the nearest video frame so cuts never straddle a frame. */
export const T = (beat) => Math.round(beat * SPB * FPS) / FPS;

/** Section starts, in beats. */
export const SEC = Object.freeze({
  cold: 0,
  split: 8,
  fan: 12,
  collapse: 17,
  dolly: 18,
  relight: 20,
  edit: 32,
  moji: 52,
  finale: 64,
  credits: 72,
  end: 80,
});

/** Tray releases in the cold open (beats). */
export const RELEASES = Object.freeze([
  ['postbox', 4],
  ['soda-can', 4.5],
  ['ticket-crate', 5],
  ['paper-pinwheel', 5.25],
  ['delivery-bike', 5.5],
  ['enamel-sign', 5.75],
  ['moji', 6.1],
]);

/** Finale cascade landings (beats). */
export const LANDINGS = Object.freeze([
  ['ticket-crate', 64.5],
  ['paper-pinwheel', 65],
  ['soda-can', 65.5],
  ['enamel-sign', 66],
  ['delivery-bike', 66.5],
  ['postbox', 67],
  ['moji', 68],
]);

/** Object boxes in hero pixels (perception/seg.json). */
export const BOX = Object.freeze({
  moji: [523, 485, 228, 457],
  postbox: [155, 672, 181, 285],
  'ticket-crate': [946, 781, 187, 142],
  'soda-can': [1112, 550, 107, 189],
  'paper-pinwheel': [1319, 592, 97, 155],
  'delivery-bike': [1478, 674, 330, 276],
  'enamel-sign': [1069, 244, 416, 154],
});
