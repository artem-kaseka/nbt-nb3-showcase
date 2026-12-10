/**
 * Soundtrack for the Opus cut: 128 BPM, F minor, every sample synthesised here.
 * Cut and hit times come from demo/opus/beats.js, tray thuds from the same physics
 * simulation that moves the props on screen.
 */
import { BPM, DURATION, LANDINGS, RELEASES, SPB, T } from '../demo/opus/beats.js';
import { simulateTray } from '../demo/opus/tray.js';

const SR = 48000;
const B = (beat) => beat * SPB;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// F minor harmony (MIDI)
const CH = {
  Fm: { r: 29, v: [56, 60, 63, 67, 72] },
  Db: { r: 25, v: [56, 60, 61, 65, 68] },
  Eb: { r: 27, v: [55, 58, 63, 65, 70] },
  Ab: { r: 32, v: [56, 60, 63, 67, 70] },
  Cm: { r: 24, v: [55, 58, 60, 63, 67] },
};
// chord for each half bar where the groove runs: [startBeat, endBeat, chord]
const HARM = [
  [8, 12, 'Fm'], [12, 14, 'Db'], [14, 16, 'Ab'], [16, 18, 'Eb'], [18, 20, 'Cm'],
  [24, 28, 'Db'], [28, 30, 'Eb'], [30, 32, 'Cm'],
  [34, 38, 'Fm'], [38, 40, 'Db'], [40, 42, 'Ab'], [42, 44, 'Eb'], [44, 46, 'Db'], [46, 48, 'Fm'], [48, 50, 'Ab'], [50, 52, 'Eb'],
  [54, 56, 'Fm'], [56, 58, 'Db'], [58, 60, 'Ab'], [60, 62, 'Eb'], [62, 64, 'Cm'],
  [64, 68, 'Db'], [68, 70, 'Eb'], [70, 72, 'Cm'],
];
const chordAt = (b) => { const h = HARM.find(([a, z]) => b >= a - 1e-6 && b < z - 1e-6); return h ? CH[h[2]] : null; };

function build(ctx) {
  const rand = rng(90210);
  const noise = ctx.createBuffer(1, SR * 3, SR);
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1; }

  // ---------------------------------------------------------------- buses
  const master = ctx.createGain(); master.gain.value = 0.92;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -13; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.12;
  const clip = ctx.createWaveShaper();
  { const c = new Float32Array(4097); for (let i = 0; i < c.length; i++) { const x = (i / 2048 - 1) * 1.6; c[i] = Math.tanh(x * 1.1) / Math.tanh(1.76); } clip.curve = c; clip.oversample = '4x'; }
  const mud = ctx.createBiquadFilter(); mud.type = 'peaking'; mud.frequency.value = 135; mud.Q.value = 0.8; mud.gain.value = -3.5;
  const air = ctx.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 3800; air.gain.value = 5.5;
  master.connect(mud); mud.connect(air); air.connect(comp); comp.connect(clip); clip.connect(ctx.destination);

  const bus = (g) => { const n = ctx.createGain(); n.gain.value = g; n.connect(master); return n; };
  const drums = bus(0.82), bass = bus(1.05), music = bus(0.8), fx = bus(0.8);
  const duck = ctx.createGain(); duck.connect(music);
  const bduck = ctx.createGain(); bduck.connect(bass);

  // room
  const ir = ctx.createBuffer(2, SR * 1.9, SR);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (rand() * 2 - 1) * Math.exp(-i / SR * 3.6) * Math.min(1, i / 300); }
  const verb = ctx.createConvolver(); verb.buffer = ir;
  const verbHP = ctx.createBiquadFilter(); verbHP.type = 'highpass'; verbHP.frequency.value = 260;
  const verbOut = ctx.createGain(); verbOut.gain.value = 0.5;
  verb.connect(verbHP); verbHP.connect(verbOut); verbOut.connect(master);
  const send = (node, amt) => { const g = ctx.createGain(); g.gain.value = amt; node.connect(g); g.connect(verb); };
  // dotted-eighth ping-pong
  const dl = ctx.createDelay(1), dr = ctx.createDelay(1), fb = ctx.createGain(), dIn = ctx.createGain();
  dl.delayTime.value = SPB * 0.75; dr.delayTime.value = SPB * 0.75; fb.gain.value = 0.42;
  const pl = ctx.createStereoPanner(), pr = ctx.createStereoPanner(); pl.pan.value = -0.8; pr.pan.value = 0.8;
  dIn.connect(dl); dl.connect(dr); dr.connect(fb); fb.connect(dl); dl.connect(pl); dr.connect(pr);
  const dOut = ctx.createGain(); dOut.gain.value = 0.34; pl.connect(dOut); pr.connect(dOut); dOut.connect(duck);

  // ---------------------------------------------------------------- primitives
  const env = (t, a, peak, d, curve = 0.0001) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(curve, t + a + d);
    return g;
  };
  const osc = (type, f, t, dur, dest, detune = 0) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune;
    o.connect(dest); o.start(t); o.stop(t + dur); return o;
  };
  const nz = (t, dur, dest, off = 0) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.connect(dest); s.start(t, off % 2.5); s.stop(t + dur); return s; };
  const filt = (type, f, q = 0.8) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const pan = (p, dest) => { const n = ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p)); n.connect(dest); return n; };

  // ---------------------------------------------------------------- drums
  function kick(t, g = 1, long = 0.26) {
    const e = env(t, 0.002, g, long); e.connect(drums);
    const o = osc('sine', 165, t, long + 0.1, e);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    o.frequency.exponentialRampToValueAtTime(41, t + long);
    const c = env(t, 0.001, g * 0.35, 0.018); const f = filt('highpass', 2200); c.connect(f); f.connect(drums); nz(t, 0.04, c, t);
    for (const [n, floor, rec] of [[duck, 0.32, 0.24], [bduck, 0.12, 0.17]]) {
      n.gain.setValueAtTime(floor, t); n.gain.linearRampToValueAtTime(1, t + rec);
    }
  }
  function clap(t, g = 0.6) {
    const f = filt('bandpass', 1750, 0.9); const p = ctx.createGain(); f.connect(p); p.connect(drums); send(p, 0.35);
    for (const [o, k] of [[0, 0.6], [0.011, 0.7], [0.023, 1]]) { const e = env(t + o, 0.001, g * k, o > 0.02 ? 0.15 : 0.016); e.connect(f); nz(t + o, 0.2, e, t * 3 + o); }
    const s = env(t, 0.001, g * 0.3, 0.09); s.connect(drums); const o = osc('triangle', 230, t, 0.12, s); o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
  }
  function hat(t, g = 0.16, d = 0.035, p = 0) {
    const f = filt('highpass', 8200); const e = env(t, 0.001, g, d); e.connect(f); f.connect(pan(p, drums)); nz(t, d + 0.03, e, t * 7.7);
  }
  function rim(t, g = 0.2, p = 0.3) { const e = env(t, 0.001, g, 0.03); e.connect(pan(p, drums)); osc('square', 1720, t, 0.05, e); osc('sine', 890, t, 0.05, e); }
  function snare(t, g = 0.4) {
    const f = filt('highpass', 1400); const e = env(t, 0.001, g, 0.08); e.connect(f); f.connect(drums); nz(t, 0.12, e, t * 5);
    const b = env(t, 0.001, g * 0.6, 0.06); b.connect(drums); osc('triangle', 210, t, 0.1, b);
  }
  function crash(t, g = 0.3, d = 1.4) { const f = filt('highpass', 5200); const e = env(t, 0.003, g, d); e.connect(f); f.connect(drums); send(f, 0.3); nz(t, d + 0.1, e, 1); }

  // ---------------------------------------------------------------- tonal
  function bassNote(t, m, dur = 0.12, g = 0.8) {
    const f = filt('lowpass', 300, 7); const e = env(t, 0.004, g, dur); f.connect(e); e.connect(bduck);
    f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(190, t + dur);
    osc('sawtooth', hz(m + 12), t, dur + 0.08, f, -7); osc('sawtooth', hz(m + 12), t, dur + 0.08, f, 8);
    const s = env(t, 0.004, g * 0.45, dur + 0.03); s.connect(bduck); osc('sine', hz(m + 12), t, dur + 0.1, s);
    const s2 = env(t, 0.006, g * 0.6, dur + 0.05); s2.connect(bduck); osc('sine', hz(m), t, dur + 0.12, s2);
  }
  function stab(t, notes, dur = 0.16, g = 0.2, cut = 3400) {
    const f = filt('lowpass', cut, 2); const e = env(t, 0.003, g, dur); f.connect(e); e.connect(duck); send(e, 0.45);
    f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(500, t + dur + 0.05);
    for (const n of notes) { osc('sawtooth', hz(n), t, dur + 0.1, f, -9); osc('sawtooth', hz(n), t, dur + 0.1, f, 9); osc('square', hz(n), t, dur + 0.1, f, 2); }
  }
  function pluck(t, m, g = 0.2, dur = 0.16, p = 0, dly = 0.7, dest = duck) {
    // two-operator FM
    const c = ctx.createOscillator(), mo = ctx.createOscillator(), mg = ctx.createGain(), e = env(t, 0.002, g, dur);
    c.frequency.value = hz(m); mo.frequency.value = hz(m) * 2.005;
    mg.gain.setValueAtTime(hz(m) * 2.4, t); mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.8);
    mo.connect(mg); mg.connect(c.frequency); c.connect(e);
    const pn = pan(p, dest); e.connect(pn);
    if (dly) { const s = ctx.createGain(); s.gain.value = dly; e.connect(s); s.connect(dIn); }
    c.start(t); mo.start(t); c.stop(t + dur + 0.05); mo.stop(t + dur + 0.05);
  }
  function bell(t, m, g = 0.16, dur = 1.4, p = 0) {
    const e = env(t, 0.002, g, dur); const pn = pan(p, fx); e.connect(pn); send(e, 0.9);
    const c = ctx.createOscillator(), mo = ctx.createOscillator(), mg = ctx.createGain();
    c.frequency.value = hz(m); mo.frequency.value = hz(m) * 3.51;
    mg.gain.setValueAtTime(hz(m) * 1.6, t); mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.6);
    mo.connect(mg); mg.connect(c.frequency); c.connect(e);
    c.start(t); mo.start(t); c.stop(t + dur + 0.1); mo.stop(t + dur + 0.1);
  }
  function pad(t, dur, notes, g = 0.07, f0 = 400, f1 = 1800) {
    const f = filt('lowpass', f0, 0.9); f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + dur);
    const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); g *= 0.4; e.gain.linearRampToValueAtTime(g, t + Math.min(0.5, dur * 0.3)); e.gain.setValueAtTime(g, t + dur - 0.12); e.gain.linearRampToValueAtTime(0.0001, t + dur);
    e.connect(duck); send(e, 0.5);
    const fl = f, fr = filt('lowpass', f0, 0.9); fr.frequency.setValueAtTime(f0, t); fr.frequency.linearRampToValueAtTime(f1 * 1.15, t + dur);
    const pL = pan(-0.7, e), pR = pan(0.7, e); fl.connect(pL); fr.connect(pR);
    notes.forEach((n, i) => { osc('sawtooth', hz(n), t, dur + 0.05, fl, -11 + i); osc('sawtooth', hz(n), t, dur + 0.05, fr, 12 - i); osc('triangle', hz(n), t, dur + 0.05, fl, 4); });
  }

  // ---------------------------------------------------------------- sound design
  function whoosh(end, dur, { f0 = 400, f1 = 4200, g = 0.4, p0 = -0.6, p1 = 0.6, tail = 0.12 } = {}) {
    const t = Math.max(0, end - dur);
    const f = filt('bandpass', f0, 1.1); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, end); f.frequency.exponentialRampToValueAtTime(f0, end + tail);
    const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g, end); e.gain.exponentialRampToValueAtTime(0.0001, end + tail);
    const pn = ctx.createStereoPanner(); pn.pan.setValueAtTime(p0, t); pn.pan.linearRampToValueAtTime(p1, end + tail);
    f.connect(e); e.connect(pn); pn.connect(fx); send(e, 0.2); nz(t, dur + tail + 0.02, f, end * 1.7);
  }
  function impact(t, g = 1, d = 0.9) {
    const e = env(t, 0.002, g * 0.9, d); e.connect(fx);
    const o = osc('sine', 130, t, d + 0.1, e); o.frequency.exponentialRampToValueAtTime(34, t + d * 0.7);
    const f = filt('lowpass', 3000); f.frequency.setValueAtTime(7000, t); f.frequency.exponentialRampToValueAtTime(220, t + 0.35);
    const n = env(t, 0.001, g * 0.5, 0.35); f.connect(n); n.connect(fx); send(n, 0.6); nz(t, 0.45, f, t);
  }
  function riser(t0, t1, g = 0.2) {
    const f = filt('bandpass', 500, 1.4); f.frequency.setValueAtTime(400, t0); f.frequency.exponentialRampToValueAtTime(7500, t1);
    const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t0); e.gain.exponentialRampToValueAtTime(g, t1 - 0.02); e.gain.linearRampToValueAtTime(0, t1);
    f.connect(e); e.connect(fx); nz(t0, t1 - t0, f, t0);
    const e2 = ctx.createGain(); e2.gain.setValueAtTime(0.0001, t0); e2.gain.exponentialRampToValueAtTime(g * 0.28, t1 - 0.02); e2.gain.linearRampToValueAtTime(0, t1); e2.connect(fx); send(e2, 0.4);
    for (const dt of [-10, 10]) { const o = osc('sawtooth', hz(41), t0, t1 - t0, e2, dt); o.frequency.exponentialRampToValueAtTime(hz(65), t1); }
  }
  function tick(t, g = 0.2, f = 2600, p = 0) { const e = env(t, 0.0008, g, 0.022); e.connect(pan(p, fx)); osc('sine', f, t, 0.04, e); const n = env(t, 0.0005, g * 0.5, 0.008); const h = filt('highpass', 4000); n.connect(h); h.connect(pan(p, fx)); nz(t, 0.02, n, t * 9); }
  function pop(t, m = 72, g = 0.4, p = 0) { const e = env(t, 0.002, g, 0.09); e.connect(pan(p, fx)); send(e, 0.2); const o = osc('sine', hz(m), t, 0.14, e); o.frequency.exponentialRampToValueAtTime(hz(m + 14), t + 0.07); }
  function thud(t, g = 0.7, p = 0, f = 150) {
    const pn = pan(p, fx);
    const e = env(t, 0.002, g, 0.2); e.connect(pn); const o = osc('sine', f, t, 0.3, e); o.frequency.exponentialRampToValueAtTime(52, t + 0.12);
    const n = env(t, 0.001, g * 0.55, 0.06); const l = filt('bandpass', 620, 0.8); n.connect(l); l.connect(pn); send(l, 0.25); nz(t, 0.1, n, t * 2);
  }
  function clank(t, g = 0.16, p = 0) { for (const [f, k] of [[1480, 1], [2390, 0.8], [3720, 0.6], [5230, 0.4]]) { const e = env(t, 0.001, g * k, 0.13 + 0.1 * k); e.connect(pan(p, fx)); osc('sine', f, t, 0.3, e); } }
  function peel(t, dur = 0.36, g = 0.5) {
    const n = 34;
    for (let i = 0; i < n; i++) { const tt = t + (i / n) ** 0.85 * dur; const f = filt('bandpass', 1300 + (i / n) * 4200, 1.8); const e = env(tt, 0.001, g * (0.4 + rand() * 0.6), 0.013); f.connect(e); e.connect(pan(-0.2 + i / n * 0.4, fx)); nz(tt, 0.03, f, rand() * 2); }
  }
  function zap(t, dur = 0.36, g = 0.16) {
    const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + 0.02); e.gain.setValueAtTime(g, t + dur * 0.8); e.gain.linearRampToValueAtTime(0.0001, t + dur);
    const pn = ctx.createStereoPanner(); pn.pan.setValueAtTime(-0.9, t); pn.pan.linearRampToValueAtTime(0.9, t + dur); e.connect(pn); pn.connect(fx); send(e, 0.5);
    const o = osc('sawtooth', 180, t, dur, e); o.frequency.exponentialRampToValueAtTime(3400, t + dur);
    const o2 = osc('square', 91, t, dur, e); o2.frequency.exponentialRampToValueAtTime(1700, t + dur);
  }
  function shutter(t, g = 0.4) { for (const [d, f] of [[0, 3200], [0.035, 2100]]) { const b = filt('bandpass', f, 1.2); const e = env(t + d, 0.001, g, 0.02); b.connect(e); e.connect(fx); nz(t + d, 0.04, b, t + d); } }
  function wipe(t, g = 0.26, d = 0.26) { whoosh(t + d * 0.8, d * 0.8, { f0: 900, f1: 6500, g, p0: -0.7, p1: 0.7, tail: 0.06 }); tick(t, 0.25, 1900); }

  // ================================================================ ARRANGEMENT
  // --- 0..8 cold open
  for (let b = 0; b < 4; b += 0.5) tick(B(b), b % 1 ? 0.06 : 0.14, b % 1 ? 3200 : 2400, b % 1 ? 0.3 : -0.2);
  pad(0, B(7.7), [41, 53, 56, 60], 0.06, 220, 1700);
  pluck(B(0), 77, 0.16, 0.3); pluck(B(0.75), 72, 0.12, 0.3); pluck(B(1.5), 80, 0.12, 0.3);
  whoosh(T(1.85), 0.6, { g: 0.08, f0: 800, f1: 2400, p0: 0.6, p1: -0.2 });
  tick(T(2), 0.55, 1500); impact(T(2), 0.34, 0.4); kick(T(2), 0.8);
  peel(T(2) + 0.04, 0.36, 0.55);
  whoosh(T(2) + 0.52, 0.22, { g: 0.3, p0: -0.3, p1: 0.3 });
  pop(T(2) + 0.36, 70, 0.4);
  bell(T(3), 84, 0.14, 1.2, -0.3); bell(T(3) + SPB / 4, 91, 0.1, 1.2, -0.2); tick(T(3), 0.3, 2000, -0.3);
  whoosh(T(4) + 0.12, 0.3, { g: 0.34, f0: 2600, f1: 320, p0: 0, p1: 0 });
  RELEASES.forEach(([id, b], i) => pop(T(b), 66 + i * 2, 0.34, ((id === 'postbox' ? -0.6 : id === 'moji' ? 0 : 0.35))));
  for (const [id, c] of Object.entries(simulateTray().contacts)) {
    const p = (c.x / 960 - 1) * 0.8;
    const big = { postbox: 0.85, 'delivery-bike': 0.7, 'enamel-sign': 0.6, moji: 1.0, 'ticket-crate': 0.6 }[id] ?? 0.35;
    thud(c.t, big, p, id === 'moji' ? 120 : 170);
    if (id === 'soda-can' || id === 'delivery-bike' || id === 'enamel-sign') clank(c.t, id === 'soda-can' ? 0.15 : 0.09, p);
  }
  for (let b = 4; b < 7; b++) kick(B(b), 0.7);
  for (let b = 4.5; b < 7.5; b++) hat(B(b), 0.16, 0.05);
  for (let i = 0; i < 12; i++) snare(B(6 + i * 0.125 + (i > 7 ? 0 : 0)), 0.05 + i * 0.02);
  riser(B(5), T(7.75), 0.26);
  whoosh(T(7.75), 0.3, { g: 0.5, f0: 500, f1: 7000, p0: 0, p1: 0, tail: 0.04 });

  // --- groove engine
  const groove = (from, to, { hats = 1, bassOn = true, stabs = true, arp = false, kicks = true, claps = true, hook = false } = {}) => {
    for (let s = Math.round(from * 4); s < Math.round(to * 4); s++) {
      const b = s / 4, t = B(b), six = s % 16, ch = chordAt(b);
      if (kicks && s % 4 === 0) kick(t, 1);
      if (kicks && six === 15 && Math.floor(s / 16) % 2) kick(t, 0.55, 0.16);
      if (claps && (six === 4 || six === 12)) clap(t, 0.62);
      if (hats) {
        if (s % 4 === 2) hat(t, 0.34 * hats, 0.09, 0.15);
        else hat(t, (s % 2 ? 0.1 : 0.16) * hats, 0.025, s % 2 ? -0.35 : 0.3);
        if (six === 3 || six === 6 || six === 11) rim(t, 0.13 * hats, six === 6 ? -0.5 : 0.4);
      }
      // pumping chord bed, re-struck at each harmony change
      const h = HARM.find(([a]) => Math.abs(a - b) < 1e-6);
      if (h && stabs) pad(t, B(Math.min(h[1], to) - b), ch.v, 0.09, 900, 2200);
      if (!ch) continue;
      if (bassOn && [2, 3, 6, 8, 10, 11, 14].includes(six)) bassNote(t, ch.r + (six === 11 ? 12 : six === 14 ? 7 : 0), six === 8 ? 0.2 : 0.11, 0.8);
      if (stabs && [0, 3, 6, 11].includes(six)) stab(t, ch.v.slice(0, 4), six === 0 ? 0.24 : 0.13, 0.15, 2600 + six * 160);
      if (arp) pluck(t, ch.v[[0, 2, 4, 1, 3, 2, 4, 3][s % 8]] + 12, 0.11, 0.13, s % 2 ? 0.5 : -0.5, 0.5);
      if (hook) {
        const n = { 0: 77, 3: 80, 6: 84, 8: 82, 11: 80, 14: 79 }[six];
        if (n) pluck(t, n, 0.21, 0.26, 0.05, 0.8);
      }
    }
  };

  // --- 8..20 UNFLATTEN / split
  impact(T(8), 1, 1.3); crash(B(8), 0.34); stab(B(8), [41, 53, 56, 60, 63, 68], 0.7, 0.2, 5200);
  groove(8, 17.75, { hook: true });
  thud(T(8.75), 0.5, -0.3); thud(T(9.25), 0.9, 0.3, 110);
  [9.5, 9.625, 9.75, 9.875, 10].forEach((b, i) => pop(T(b), 72 + i * 2, 0.26, -0.5 + i * 0.25));
  thud(T(10.25), 0.45);
  whoosh(T(12) + 0.1, 0.34, { g: 0.42 }); impact(T(12), 0.5, 0.5);
  [12.5, 12.75, 13, 13.25, 13.5].forEach((b, i) => tick(T(b), 0.2, 1800 + i * 250, -0.4 + i * 0.2));
  whoosh(T(14) + 0.1, 0.34, { g: 0.45, p0: 0.8, p1: -0.8 }); zap(T(14), 0.16, 0.06);
  whoosh(T(15.5) + 0.12, 0.32, { g: 0.36, f0: 2800, f1: 500 });
  whoosh(T(17), 0.28, { g: 0.5, f0: 300, f1: 5000, p0: 0, p1: 0, tail: 0.05 }); impact(T(17), 0.8, 0.7); crash(T(17), 0.18, 0.8);
  riser(B(17.8), T(19.7), 0.36); pad(B(18), B(1.7), CH.Cm.v, 0.07, 400, 4200);
  for (let i = 0; i < 12; i++) snare(B(18 + i * 0.125), 0.06 + i * 0.022);
  kick(B(18), 0.9);

  // --- 20..32 MOVE THE SUN / relight
  [[20, [41, 53, 56, 60]], [20.5, [41, 53, 56, 60]], [21, [44, 56, 60, 63, 68, 75]]].forEach(([b, n], i) => {
    kick(B(b), 1); stab(B(b), n, i === 2 ? 0.6 : 0.16, 0.2, 5200); impact(T(b), 0.5 + i * 0.14, i === 2 ? 0.8 : 0.3); clap(B(b), 0.4);
  });
  zap(T(22) + 0.05, 0.38, 0.15); kick(B(22), 0.9); hat(B(22.5), 0.2, 0.08);
  [23, 24].forEach((b, i) => { whoosh(T(b) + 0.05, 0.22, { g: 0.4, p0: 0.8, p1: 0 }); kick(B(b), 0.95); clap(B(b), 0.5); stab(B(b), (i ? CH.Db : CH.Ab).v, 0.4, 0.15, 3000 - i * 900); impact(T(b), 0.35, 0.4); });
  whoosh(T(25.4), 0.4, { g: 0.34, f0: 2400, f1: 300, p0: 0.7, p1: -0.7 });
  pad(B(24), B(4), [...CH.Db.v, 37], 0.085, 420, 1500); pad(B(28), B(2), [...CH.Eb.v, 39], 0.085, 800, 1900); pad(B(30), B(2), [...CH.Cm.v, 36], 0.085, 900, 4200);
  for (const [b, m, p] of [[25.5, 89, -0.7], [26, 84, -0.5], [26.5, 87, -0.2], [27, 92, 0], [27.75, 89, 0.3], [28.5, 91, 0.6], [29, 87, 0.6], [29.5, 94, 0.2], [30, 91, -0.3], [30.5, 96, -0.4]]) bell(B(b), m, 0.12, 1.6, p);
  for (let b = 26; b < 31; b++) { if (b % 2 === 0) kick(B(b), 0.7, 0.34); else clap(B(b), 0.22); hat(B(b + 0.5), 0.1, 0.06); }
  for (let b = 25; b < 31.5; b += 0.5) bassNote(B(b), (chordAt(b) || CH.Db).r, 0.16, 0.42);
  riser(B(29.5), T(31.9), 0.34);
  for (let i = 0; i < 8; i++) snare(B(31 + i * 0.125), 0.1 + i * 0.03);
  for (let i = 0; i < 8; i++) tick(B(30.75) + (i / 8) ** 0.7 * B(1.15), 0.12, 1400 + i * 260);

  // --- 32..52 CHANGE ONE THING / edit chain
  [[32, CH.Fm.v], [32.5, CH.Fm.v], [33, [41, 56, 60, 63, 72, 75]]].forEach(([b, n], i) => {
    kick(B(b), 1); stab(B(b), n, i === 2 ? 0.5 : 0.16, 0.2, 5200); impact(T(b), i === 0 ? 0.9 : 0.5, 0.5); clap(B(b), 0.4);
  });
  crash(B(32), 0.26); whoosh(T(34), 0.3, { g: 0.4 });
  impact(T(34), 0.6, 0.6); crash(B(34), 0.24);
  groove(34, 45, { arp: true });
  groove(45, 50, { arp: true, hook: true, hats: 1.25 });
  whoosh(T(35) + 0.16, 0.2, { g: 0.3 }); pop(T(35) + 0.2, 79, 0.24, -0.7);
  wipe(T(36)); bell(T(36) + 0.2, 89, 0.18, 0.9, 0.3); pop(T(36.1) + 0.05, 74, 0.3, 0.5);
  whoosh(T(37.5) + 0.16, 0.26, { g: 0.44, f0: 300, f1: 5200, p0: 0, p1: 0 });
  [38, 39, 40].forEach((b, i) => { wipe(T(b)); bell(T(b) + 0.18, 84 + i * 3, 0.14, 0.7, 0); });
  [41, 41.25, 41.5, 41.75].forEach((b, i) => { whoosh(T(b) + 0.06, 0.14, { g: 0.34, p0: i % 2 ? 0.9 : -0.9, p1: 0 }); thud(T(b) + 0.08, 0.4, i % 2 ? 0.4 : -0.4); pluck(T(b) + 0.08, 72 + i * 3, 0.2, 0.2); });
  whoosh(T(43) + 0.05, 0.24, { g: 0.44, f0: 4000, f1: 400 }); wipe(T(43.5)); bell(T(43.5) + 0.2, 92, 0.16, 0.8, 0.2);
  whoosh(T(45) + 0.3, 0.46, { g: 0.4, f0: 260, f1: 3000 }); impact(T(45), 0.4, 0.8);
  for (let i = 0; i < 26; i++) tick(T(45.2) + i * 0.034 + rand() * 0.02, 0.035 + rand() * 0.04, 3000 + rand() * 3500, rand() * 1.6 - 0.8);
  [46, 46.5, 47, 47.5, 48, 48.5, 49, 49.25, 49.5, 49.75].forEach((b, i) => { shutter(T(b), 0.5); pluck(T(b), [77, 80, 84, 80, 82, 87, 84, 87, 89, 92][i], 0.22, 0.14); if (i > 5) snare(B(b), 0.3); else thud(T(b), 0.3); });
  for (let i = 0; i < 8; i++) snare(B(49 + i * 0.125), 0.1 + i * 0.03);
  impact(T(50), 0.9, 1); crash(B(50), 0.3); whoosh(T(50) + 0.1, 0.24, { g: 0.4, p0: 0.8, p1: -0.3 }); stab(B(50), CH.Eb.v, 0.8, 0.18, 4200); kick(B(50), 1); kick(B(51), 0.9); clap(B(51), 0.5);
  for (let b = 50.5; b < 52; b += 0.5) bassNote(B(b), CH.Eb.r, 0.18, 0.7);
  riser(B(50.5), T(51.95), 0.22);

  // --- 52..64 same Moji
  [[52, CH.Fm.v], [53, [44, 60, 63, 68, 72, 75]]].forEach(([b, n], i) => { kick(B(b), 1); stab(B(b), n, 0.45, 0.2, 5200); impact(T(b), 0.7 + i * 0.1, 0.6); clap(B(b), 0.45); hat(B(b + 0.5), 0.2, 0.08); kick(B(b + 0.75), 0.6, 0.16); });
  for (let i = 0; i < 4; i++) snare(B(53.5 + i * 0.125), 0.14 + i * 0.05);
  impact(T(54), 0.8, 0.8); crash(B(54), 0.28);
  groove(54, 62.5, { arp: true, hook: true, hats: 1.2 });
  [54, 55, 56, 57, 58].forEach((b, i) => { shutter(T(b), 0.6); whoosh(T(b) + 0.04, 0.12, { g: 0.26, p0: i % 2 ? 0.7 : -0.7, p1: 0 }); pluck(T(b), 84 + [0, 3, 5, 7, 12][i], 0.2, 0.3); });
  for (let i = 0; i < 6; i++) { shutter(T(59) + i * SPB / 4, 0.42); pluck(T(59) + i * SPB / 4, 80 + [0, 4, 7, 12, 16, 19][i], 0.14, 0.12); }
  for (let i = 0; i < 5; i++) { whoosh(T(60.5 + i * 0.125) + 0.12, 0.12, { g: 0.26, p0: -0.6 + i * 0.3, p1: -0.4 + i * 0.2 }); thud(T(60.5 + i * 0.125) + 0.16, 0.22, -0.5 + i * 0.25, 220); tick(T(61.1 + i * 0.125) + 0.14, 0.3, 1600 + i * 180, -0.5 + i * 0.25); }
  whoosh(T(62.2) + 0.12, 0.2, { g: 0.36, f0: 600, f1: 3600 });
  kick(B(62.5), 1); kick(B(63), 1); kick(B(63.5), 0.8);
  [62.5, 62.75, 63, 63.25].forEach((b, i) => { whoosh(T(b) + 0.1, 0.16, { g: 0.44, p0: 0, p1: i % 2 ? 0.95 : -0.95, tail: 0.2 }); tick(T(b), 0.35, 1400 + i * 200); snare(B(b), 0.2 + i * 0.06); });
  whoosh(T(64), 0.3, { g: 0.5, f0: 350, f1: 6000, p0: 0, p1: 0, tail: 0.06 });

  // --- 64..72 recompose
  impact(T(64), 0.45, 0.7); pad(B(64), B(4), [...CH.Db.v, 37], 0.085, 700, 1900); pad(B(68), B(2), [...CH.Eb.v, 39], 0.09, 1200, 2600); pad(B(70), B(1.9), [...CH.Cm.v, 36], 0.09, 1400, 5200);
  for (let b = 64; b < 68; b += 0.5) { hat(B(b), b % 1 ? 0.16 : 0.08, 0.05); bassNote(B(b), CH.Db.r, 0.16, 0.5); }
  LANDINGS.forEach(([id, b], i) => {
    const p = [0.1, 0.4, 0.2, 0.3, 0.7, -0.7, -0.3][i];
    whoosh(T(b), 0.24, { g: 0.2, p0: -p, p1: p, tail: 0.03 });
    thud(T(b), id === 'moji' ? 1 : 0.55, p, id === 'moji' ? 120 : 190);
    pluck(T(b), [68, 72, 75, 77, 80, 84, 87][i], 0.26, 0.4, p, 0.8, fx);
    clap(T(b), id === 'moji' ? 0.6 : 0.22);
  });
  impact(T(68), 0.9, 0.9); crash(B(68), 0.3); stab(B(68), CH.Eb.v, 0.7, 0.16, 4600);
  groove(68, 71.5, { hats: 1, stabs: false, arp: true });
  whoosh(T(70) + 0.14, 0.26, { g: 0.36 });
  riser(B(69.5), T(71.9), 0.34);
  for (let i = 0; i < 12; i++) snare(B(70.5 + i * 0.125), 0.07 + i * 0.024);
  whoosh(T(72), 0.4, { g: 0.5, f0: 300, f1: 5600, p0: -0.7, p1: 0.3, tail: 0.05 });

  // --- 72..80 end card: resolve to A-flat major
  impact(T(72), 1.1, 1.8); crash(B(72), 0.36, 2.4); kick(B(72), 1, 0.4);
  stab(B(72), [44, 56, 60, 63, 67, 72, 75], 1.6, 0.17, 5200);
  pad(B(72), B(7.8), [44, 56, 60, 63, 67, 70], 0.085, 2600, 500);
  osc('sine', hz(32), B(72), 2.4, (() => { const e = env(B(72), 0.01, 0.3, 2.2); e.connect(fx); return e; })());
  [[72.75, 80], [73, 84], [73.25, 87], [73.5, 91], [74.75, 84], [75, 87], [75.25, 92], [75.75, 91], [76.5, 87], [77, 96]].forEach(([b, m], i) => bell(B(b), m, 0.11, 1.6, i % 2 ? 0.4 : -0.4));
  thud(T(74), 1, 0, 130); clap(T(74), 0.4); tick(T(75), 0.3, 1700);
  kick(B(74), 0.8); 
  for (let b = 76; b < 78; b += 0.5) hat(B(b), 0.05, 0.06);
  // fade the room out on the last beat so the file ends clean
  master.gain.setValueAtTime(0.92, B(78.6)); master.gain.linearRampToValueAtTime(0.0001, DURATION);
}

export async function renderOpusBuffer(sampleRate = SR) {
  const ctx = new OfflineAudioContext(2, Math.round(DURATION * sampleRate), sampleRate);
  build(ctx);
  const buf = await ctx.startRendering();
  // normalise, then soft-limit to -4.7 dBFS so the AAC encode keeps its true peak under 0 dB
  let peak = 0;
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); }
  const g = peak > 0 ? 1 / peak : 1;
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (0.58 * Math.tanh(d[i] * g * 1.35)) / Math.tanh(1.35); }
  return buf;
}

function wav16(buf) {
  const n = buf.length, ch = buf.numberOfChannels, out = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const str = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true);
  out.setUint32(24, buf.sampleRate, true); out.setUint32(28, buf.sampleRate * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, n * ch * 2, true);
  const d = [0, 1].map((c) => buf.getChannelData(c));
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { out.setInt16(o, Math.max(-1, Math.min(1, d[c][i])) * 32767, true); o += 2; }
  return new Uint8Array(out.buffer);
}

if (typeof window !== 'undefined') {
  window.__renderOpusAudioWav = async (sampleRate = SR) => {
    const bytes = wav16(await renderOpusBuffer(sampleRate));
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { bpm: BPM, duration: DURATION, sampleRate, byteLength: bytes.length, base64: btoa(bin) };
  };
}
