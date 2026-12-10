// Pure Web Audio synthesizer — zero external samples.
// Works identically on live AudioContext and OfflineAudioContext.

import { BEAT_SEC, DEMO_CUES, DEMO_DURATION, getActAt } from './beatMap.js';

// Deterministic PRNG for repeatable crisp noise buffers across offline & live runs.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createNoiseBuffer(ctx, durationSec = 1.5, seed = 42019) {
  const len = Math.floor(ctx.sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const rand = mulberry32(seed);
  for (let i = 0; i < len; i++) {
    data[i] = rand() * 2 - 1;
  }
  return buffer;
}

export function createMasterChain(ctx, initialGain = 0.85) {
  const input = ctx.createGain();
  input.gain.value = 1.0;

  // Gentle warm saturation / bus glue via compressor
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 18;
  compressor.ratio.value = 3.5;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.14;

  // Crisp stereo slap/dotted-8th delay send for space without muddiness
  const delaySend = ctx.createGain();
  delaySend.gain.value = 0.22;

  const delayL = ctx.createDelay(1.0);
  delayL.delayTime.value = BEAT_SEC * 0.75; // dotted 8th
  const delayR = ctx.createDelay(1.0);
  delayR.delayTime.value = BEAT_SEC * 0.5; // quarter

  const delayFilter = ctx.createBiquadFilter();
  delayFilter.type = 'bandpass';
  delayFilter.frequency.value = 1650;
  delayFilter.Q.value = 0.9;

  const fbL = ctx.createGain();
  fbL.gain.value = 0.28;
  const fbR = ctx.createGain();
  fbR.gain.value = 0.24;

  const panL = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  const panR = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
  if (panL) panL.pan.value = -0.55;
  if (panR) panR.pan.value = 0.55;

  delaySend.connect(delayFilter);
  delayFilter.connect(delayL);
  delayFilter.connect(delayR);
  delayL.connect(fbL);
  fbL.connect(delayR);
  delayR.connect(fbR);
  fbR.connect(delayL);

  const master = ctx.createGain();
  master.gain.value = initialGain;

  input.connect(compressor);
  if (panL && panR) {
    delayL.connect(panL);
    delayR.connect(panR);
    panL.connect(compressor);
    panR.connect(compressor);
  } else {
    delayL.connect(compressor);
    delayR.connect(compressor);
  }

  compressor.connect(master);
  master.connect(ctx.destination);

  return { input, delaySend, master, compressor };
}

// Musical notes in Hz (Sunlit D Major 9 / B Minor 9 palette)
const N = {
  G1: 49.0,
  A1: 55.0,
  B1: 61.74,
  Cs2: 69.3,
  D2: 73.42,
  E2: 82.41,
  Fs2: 92.5,
  G2: 98.0,
  A2: 110.0,
  B2: 123.47,
  Cs3: 138.59,
  D3: 146.83,
  E3: 164.81,
  Fs3: 185.0,
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  Cs4: 277.18,
  D4: 293.66,
  E4: 329.63,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  Cs5: 554.37,
  D5: 587.33,
  E5: 659.25,
  Fs5: 739.99,
  A5: 880.0,
  B5: 987.77,
  Cs6: 1108.73,
  D6: 1174.66,
  E6: 1318.51,
};

// 4-bar sunlit chord progression: Dmaj9 -> Bm9 -> Gmaj9 -> A13
const CHORDS = [
  { root: N.D2, oct: N.D3, notes: [N.D4, N.Fs4, N.A4, N.Cs5, N.E5] },
  { root: N.B1, oct: N.B2, notes: [N.B3, N.D4, N.Fs4, N.A4, N.Cs5] },
  { root: N.G1, oct: N.G2, notes: [N.G3, N.B3, N.D4, N.Fs4, N.A4] },
  { root: N.A1, oct: N.A2, notes: [N.A3, N.Cs4, N.E4, N.G4, N.B4] },
];

// ---- Drum & Instrument Primitives ----

export function trigKick(ctx, bus, noiseBuf, time, accent = 1.0) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(148, time);
  osc.frequency.exponentialRampToValueAtTime(46, time + 0.065);
  osc.frequency.exponentialRampToValueAtTime(34, time + 0.19);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.68 * accent, time + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0008, time + 0.22);

  osc.connect(gain);
  gain.connect(bus.input);
  osc.start(time);
  osc.stop(time + 0.24);

  // Tactile paper-click attack
  const click = ctx.createBufferSource();
  click.buffer = noiseBuf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 1850;
  bp.Q.value = 1.4;
  const cg = ctx.createGain();
  cg.gain.setValueAtTime(0.16 * accent, time);
  cg.gain.exponentialRampToValueAtTime(0.0008, time + 0.018);

  click.connect(bp);
  bp.connect(cg);
  cg.connect(bus.input);
  click.start(time);
  click.stop(time + 0.025);
}

export function trigSnare(ctx, bus, noiseBuf, time, accent = 1.0) {
  // Crisp rim/paper snap body
  const body = ctx.createOscillator();
  const bg = ctx.createGain();
  body.type = 'triangle';
  body.frequency.setValueAtTime(240, time);
  body.frequency.exponentialRampToValueAtTime(132, time + 0.055);
  bg.gain.setValueAtTime(0.28 * accent, time);
  bg.gain.exponentialRampToValueAtTime(0.0008, time + 0.09);
  body.connect(bg);
  bg.connect(bus.input);
  body.start(time);
  body.stop(time + 0.1);

  // Crisp filtered noise burst
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'bandpass';
  hp.frequency.setValueAtTime(2400, time);
  hp.Q.value = 0.85;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(0.32 * accent, time);
  ng.gain.exponentialRampToValueAtTime(0.0008, time + 0.115);

  src.connect(hp);
  hp.connect(ng);
  ng.connect(bus.input);
  ng.connect(bus.delaySend);
  src.start(time);
  src.stop(time + 0.13);
}

export function trigHat(ctx, bus, noiseBuf, time, velocity = 0.5, open = false) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = open ? 6800 : 8200;
  const gain = ctx.createGain();
  const dur = open ? 0.16 : 0.038;
  gain.gain.setValueAtTime(0.14 * velocity, time);
  gain.gain.exponentialRampToValueAtTime(0.0008, time + dur);

  src.connect(hp);
  hp.connect(gain);
  gain.connect(bus.input);
  src.start(time);
  src.stop(time + dur + 0.01);
}

export function trigBass(ctx, bus, time, freq, dur = 0.18, velocity = 0.7) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  osc1.type = 'sawtooth';
  osc2.type = 'sine';
  osc1.frequency.setValueAtTime(freq, time);
  osc2.frequency.setValueAtTime(freq, time);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1150, time);
  filter.frequency.exponentialRampToValueAtTime(220, time + dur);
  filter.Q.value = 2.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(0.28 * velocity, time + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0008, time + dur + 0.04);

  const g1 = ctx.createGain();
  g1.gain.value = 0.48;
  const g2 = ctx.createGain();
  g2.gain.value = 0.72;

  osc1.connect(g1);
  osc2.connect(g2);
  g1.connect(filter);
  g2.connect(filter);
  filter.connect(gain);
  gain.connect(bus.input);

  osc1.start(time);
  osc2.start(time);
  osc1.stop(time + dur + 0.06);
  osc2.stop(time + dur + 0.06);
}

export function trigChordStab(ctx, bus, time, freqs, dur = 0.35, velocity = 0.4, brightness = 2400) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(brightness, time);
  filter.frequency.exponentialRampToValueAtTime(620, time + dur);
  filter.Q.value = 1.1;

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime((0.22 * velocity) / Math.sqrt(freqs.length), time + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0008, time + dur);

  filter.connect(env);
  env.connect(bus.input);
  env.connect(bus.delaySend);

  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(f, time);
    osc.detune.value = (idx - 2) * 3.5;
    osc.connect(filter);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  });
}

export function trigPluck(ctx, bus, time, freq, velocity = 0.45, dur = 0.22) {
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, time);

  // Subtle FM harmonic shimmer for tactile marimba/bell character
  const mod = ctx.createOscillator();
  const modGain = ctx.createGain();
  mod.frequency.setValueAtTime(freq * 2.0, time);
  modGain.gain.setValueAtTime(freq * 0.65, time);
  modGain.gain.exponentialRampToValueAtTime(0.5, time + 0.07);
  mod.connect(modGain);
  modGain.connect(osc.frequency);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(0.18 * velocity, time + 0.004);
  env.gain.exponentialRampToValueAtTime(0.0008, time + dur);

  osc.connect(env);
  env.connect(bus.input);
  env.connect(bus.delaySend);

  osc.start(time);
  mod.start(time);
  osc.stop(time + dur + 0.02);
  mod.stop(time + dur + 0.02);
}

// ---- Tactile UI & Demo SFX ----

export function scheduleSfx(ctx, bus, noiseBuf, type, time, opts = {}) {
  const t = Math.max(ctx.currentTime || 0, time);
  const vel = typeof opts.velocity === 'number' ? Math.max(0.15, Math.min(1, opts.velocity)) : 0.8;
  const step = typeof opts.step === 'number' ? opts.step : 0;

  switch (type) {
    case 'lift': {
      // Crisp paper peel + cheerful hollow pop
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(290, t);
      osc.frequency.exponentialRampToValueAtTime(660, t + 0.09);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.28 * vel, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
      osc.connect(g);
      g.connect(bus.input);
      g.connect(bus.delaySend);
      osc.start(t);
      osc.stop(t + 0.16);

      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1200, t);
      bp.frequency.exponentialRampToValueAtTime(4200, t + 0.12);
      bp.Q.value = 1.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.16 * vel, t);
      ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.13);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(bus.input);
      src.start(t);
      src.stop(t + 0.15);
      break;
    }

    case 'hatch': {
      // Crisp telemetry double-blip for "NEVER IN THE ORIGINAL"
      trigPluck(ctx, bus, t, N.A5, 0.55 * vel, 0.09);
      trigPluck(ctx, bus, t + 0.065, N.D6, 0.65 * vel, 0.14);
      break;
    }

    case 'slam': {
      // Motion-design kinetic slam on bar downbeat
      trigKick(ctx, bus, noiseBuf, t, 1.15 * vel);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3200, t);
      bp.frequency.exponentialRampToValueAtTime(420, t + 0.24);
      bp.Q.value = 1.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.26 * vel, t);
      ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.25);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(bus.input);
      ng.connect(bus.delaySend);
      src.start(t);
      src.stop(t + 0.27);
      break;
    }

    case 'split': {
      // 5-layer rising accordion fan arpeggio
      const fan = [N.D5, N.Fs5, N.A5, N.Cs6, N.E6];
      fan.forEach((freq, i) => {
        trigPluck(ctx, bus, t + i * 0.055, freq, (0.48 + i * 0.06) * vel, 0.28);
      });
      break;
    }

    case 'xray': {
      // 0.3s scanline radar sweep for depth/normal X-ray
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(360, t);
      osc.frequency.exponentialRampToValueAtTime(1920, t + 0.15);
      osc.frequency.exponentialRampToValueAtTime(640, t + 0.3);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(900, t);
      bp.frequency.exponentialRampToValueAtTime(3400, t + 0.18);
      bp.Q.value = 3.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.2 * vel, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.32);
      osc.connect(bp);
      bp.connect(g);
      g.connect(bus.input);
      g.connect(bus.delaySend);
      osc.start(t);
      osc.stop(t + 0.34);
      break;
    }

    case 'relight': {
      // Warm glowing harmonic swell for day->dusk & lantern activation
      trigChordStab(ctx, bus, t, [N.D4, N.A4, N.E5, N.Fs5], 0.65, 0.55 * vel, 1800);
      break;
    }

    case 'wipe': {
      // Mask wipe swoosh + pitch-stepped HEX LOCK ping
      const scale = [N.D5, N.E5, N.Fs5, N.A5, N.B5, N.D6, N.E6];
      const note = scale[Math.abs(step) % scale.length];
      trigPluck(ctx, bus, t, note, 0.65 * vel, 0.16);

      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(800, t);
      bp.frequency.exponentialRampToValueAtTime(3600, t + 0.11);
      bp.Q.value = 2.0;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.18 * vel, t);
      ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.12);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(bus.input);
      src.start(t);
      src.stop(t + 0.14);
      break;
    }

    case 'morph': {
      // Typographic language morph shimmer
      [N.Fs5, N.A5, N.D6].forEach((f, i) => {
        trigPluck(ctx, bus, t + i * 0.04, f, 0.5 * vel, 0.2);
      });
      break;
    }

    case 'fling': {
      // Crisp cardstock swoosh + flick
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2800, t);
      bp.frequency.exponentialRampToValueAtTime(650, t + 0.13);
      bp.Q.value = 1.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.22 * vel, t);
      ng.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(bus.input);
      src.start(t);
      src.stop(t + 0.16);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 + (step % 4) * 75, t);
      osc.frequency.exponentialRampToValueAtTime(210, t + 0.07);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.16 * vel, t);
      og.gain.exponentialRampToValueAtTime(0.0008, t + 0.08);
      osc.connect(og);
      og.connect(bus.input);
      osc.start(t);
      osc.stop(t + 0.09);
      break;
    }

    case 'bounce': {
      // Velocity-sensitive tactile physics tray thud/clack
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const baseFreq = 160 + vel * 140;
      osc.frequency.setValueAtTime(baseFreq * 1.4, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, t + 0.065);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.26 * vel, t + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.085);
      osc.connect(g);
      g.connect(bus.input);
      osc.start(t);
      osc.stop(t + 0.1);
      break;
    }

    case 'recompose': {
      // Uplifting resolving chord swell
      const notes = [N.D4, N.Fs4, N.A4, N.Cs5, N.E5, N.A5];
      notes.forEach((f, i) => {
        trigPluck(ctx, bus, t + i * 0.045, f, 0.52 * vel, 0.55);
      });
      break;
    }

    case 'tick':
    default: {
      // Ultra-clean mechanical micro-click
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1480, t);
      osc.frequency.exponentialRampToValueAtTime(620, t + 0.018);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14 * vel, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.024);
      osc.connect(g);
      g.connect(bus.input);
      osc.start(t);
      osc.stop(t + 0.03);
      break;
    }
  }
}

// ---- Step Sequencer (shared by live playback and offline 36s demo render) ----

// 16th-note index `step16` (0..N, each step = BEAT_SEC / 4 = 0.125s at 120 BPM)
export function scheduleMusicStep(ctx, bus, noiseBuf, step16, time, actId, intensity = 0.85) {
  const barIndex = Math.floor(step16 / 16);
  const pos = step16 % 16; // 0..15 within bar
  const chord = CHORDS[barIndex % CHORDS.length];
  const stepDur = BEAT_SEC / 4;

  // Act energy profiles: builds cleanly from cold open -> slam -> relight -> edit frenzy -> match cuts -> finale
  const isCold = actId === 'coldOpen';
  const isCredits = actId === 'credits';
  const isRelight = actId === 'relight';
  const isEdits = actId === 'editChain' || actId === 'edits';
  const isMoji = actId === 'sameMoji' || actId === 'moji';
  const isRecompose = actId === 'recompose' || actId === 'finale';

  if (isCredits) {
    // Clean resolving Dmaj9 chime on first step of credits (t=34.0s), then let tail ring out!
    if (pos === 0 || pos === 8) {
      if (pos === 0) {
        trigChordStab(ctx, bus, time, [N.D4, N.Fs4, N.A4, N.Cs5, N.E5, N.A5], 1.6, 0.72, 2600);
        trigBass(ctx, bus, time, N.D2, 1.2, 0.75);
      }
    }
    return;
  }

  // Kick pattern
  if (isCold) {
    // Minimal heartbeat pulse in cold open
    if (pos === 0 || pos === 8) trigKick(ctx, bus, noiseBuf, time, 0.65);
  } else if (isRelight) {
    // Four-on-the-floor warm pulse
    if (pos % 4 === 0) trigKick(ctx, bus, noiseBuf, time, 0.85);
  } else {
    // Punchy motion-design kick (4-on-the-floor + occasional syncopated pickup on 14)
    if (pos % 4 === 0) trigKick(ctx, bus, noiseBuf, time, pos === 0 ? 1.0 : 0.9);
    if ((isEdits || isMoji) && pos === 14) trigKick(ctx, bus, noiseBuf, time, 0.58);
  }

  // Snare / rim snap on beats 2 & 4 (pos 4, 12)
  if (!isCold) {
    if (pos === 4 || pos === 12) {
      trigSnare(ctx, bus, noiseBuf, time, isRelight ? 0.68 : 0.95);
    }
    // Ghost rim tick on 15 during editChain / sameMoji
    if ((isEdits || isMoji) && pos === 15) {
      trigSnare(ctx, bus, noiseBuf, time, 0.3);
    }
  } else if (pos === 12) {
    trigSnare(ctx, bus, noiseBuf, time, 0.45);
  }

  // Crisp 16th hi-hats
  if (isCold) {
    if (pos % 2 === 0) trigHat(ctx, bus, noiseBuf, time, pos % 4 === 2 ? 0.42 : 0.22, false);
  } else {
    const hatVel = pos % 4 === 2 ? 0.72 : pos % 2 === 0 ? 0.36 : 0.2;
    const isOpen = pos === 10 && !isRelight;
    trigHat(ctx, bus, noiseBuf, time, hatVel * (0.7 + intensity * 0.3), isOpen);
  }

  // Syncopated warm bassline
  if (!isCold) {
    const bassPattern = isEdits
      ? [0, 3, 6, 8, 10, 12, 14]
      : [0, 3, 6, 10, 12];
    if (bassPattern.includes(pos)) {
      const useOct = pos === 6 || pos === 14;
      const freq = useOct ? chord.oct : chord.root;
      trigBass(ctx, bus, time, freq, stepDur * 1.6, isRelight ? 0.65 : 0.85);
    }
  } else if (pos === 0 || pos === 8) {
    trigBass(ctx, bus, time, N.D2, stepDur * 2.2, 0.5);
  }

  // Sunlit chord stabs (offbeat Bauhaus rhythm)
  if (isCold) {
    if (pos === 0) trigChordStab(ctx, bus, time, chord.notes.slice(0, 4), 0.45, 0.35, 1600);
  } else if (isRelight) {
    if (pos === 0 || pos === 6) {
      trigChordStab(ctx, bus, time, chord.notes, 0.75, 0.52, pos === 0 ? 1500 : 2100);
    }
  } else if (isRecompose) {
    if (pos === 0 || pos === 4 || pos === 10) {
      trigChordStab(ctx, bus, time, chord.notes, 0.55, 0.6, 2600);
    }
  } else {
    if (pos === 0 || pos === 6 || pos === 10) {
      trigChordStab(ctx, bus, time, chord.notes.slice(0, 4), 0.32, 0.54, 2450);
    }
  }

  // Sparkling marimba/pluck motif for editChain, sameMoji, split, recompose
  if (isEdits || isMoji || isRecompose || actId === 'split') {
    const arpSteps = isEdits ? [0, 2, 4, 6, 8, 10, 12, 14] : [2, 6, 10, 14];
    if (arpSteps.includes(pos)) {
      const idx = (pos / 2 + barIndex) % chord.notes.length;
      const freq = chord.notes[idx] * (pos >= 10 ? 2 : 1);
      trigPluck(ctx, bus, time, freq, isEdits ? 0.5 : 0.4, 0.16);
    }
  }
}

// ---- Offline Audio Renderer (OfflineAudioContext -> 16-bit Stereo PCM WAV) ----

export async function renderDemoOfflineBuffer(
  durationSec = DEMO_DURATION,
  cues = DEMO_CUES,
  sampleRate = 48000
) {
  const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineCtx) {
    throw new Error('OfflineAudioContext is not supported in this browser.');
  }

  const totalSamples = Math.ceil(durationSec * sampleRate);
  const ctx = new OfflineCtx(2, totalSamples, sampleRate);
  const noiseBuf = createNoiseBuffer(ctx, 1.5, 42019);
  const bus = createMasterChain(ctx, 0.88);

  const stepDur = BEAT_SEC / 4; // 0.125s per 16th note
  const totalSteps = Math.floor(durationSec / stepDur);

  // Schedule entire 120 BPM music bed aligned to exact ACT boundaries
  for (let s = 0; s < totalSteps; s++) {
    const t = s * stepDur;
    const act = getActAt(t);
    scheduleMusicStep(ctx, bus, noiseBuf, s, t, act.id, 0.9);
  }

  // Schedule all demo visual cues (SFX locked to exact timestamps)
  for (const cue of cues) {
    if (cue.t >= 0 && cue.t < durationSec && cue.sfx) {
      scheduleSfx(ctx, bus, noiseBuf, cue.sfx, cue.t, {
        velocity: cue.velocity ?? 0.9,
        step: cue.step ?? 0,
      });
    }
  }

  // Gentle 0.18s fade-out at the very end so there is never an abrupt click at t=36.0s
  bus.master.gain.setValueAtTime(0.88, Math.max(0, durationSec - 0.22));
  bus.master.gain.linearRampToValueAtTime(0.0001, durationSec - 0.01);

  return ctx.startRendering();
}

export function encodeAudioBufferToWav(audioBuffer) {
  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const numFrames = audioBuffer.length;
  const bitsPerSample = 16;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = numFrames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(audioBuffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return buffer;
}
