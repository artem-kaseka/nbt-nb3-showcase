// Live Web Audio engine + OfflineAudioContext exporter for UNFLATTEN.
// Muted by default behind user toggle; demo route uses renderOfflineDemoAudio().

import { BEAT_SEC, BPM, DEMO_CUES, DEMO_DURATION } from './beatMap.js';
import {
  createMasterChain,
  createNoiseBuffer,
  encodeAudioBufferToWav,
  renderDemoOfflineBuffer,
  scheduleMusicStep,
  scheduleSfx,
} from './synth.js';

export * from './beatMap.js';

class UnflattenAudioEngine {
  constructor() {
    this.ctx = null;
    this.bus = null;
    this.noiseBuf = null;
    this.muted = true; // Muted by default per spec
    this.running = false;
    this.currentAct = 'split';
    this.intensity = 0.75;
    this.step16 = 0;
    this.nextStepTime = 0;
    this.timerId = null;
    this.listeners = new Set();
  }

  init() {
    if (this.ctx) return this.ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    this.ctx = new AudioCtx();
    this.noiseBuf = createNoiseBuffer(this.ctx, 1.5, 42019);
    this.bus = createMasterChain(this.ctx, this.muted ? 0.0001 : 0.78);
    return this.ctx;
  }

  async unlock() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        // Ignore autoplay rejection until direct user gesture
      }
    }
  }

  isMuted() {
    return this.muted;
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    for (const fn of this.listeners) {
      try {
        fn({ muted: this.muted, act: this.currentAct });
      } catch {
        // Ignore listener errors
      }
    }
  }

  async setMuted(nextMuted) {
    this.muted = Boolean(nextMuted);
    if (!this.muted) {
      await this.unlock();
      this._startSequencer();
    }

    if (this.ctx && this.bus) {
      const now = this.ctx.currentTime;
      this.bus.master.gain.cancelScheduledValues(now);
      this.bus.master.gain.setTargetAtTime(this.muted ? 0.0001 : 0.78, now, 0.045);
    }

    if (this.muted) {
      this._stopSequencer();
    }

    this._emit();
    return this.muted;
  }

  async toggleMute() {
    return this.setMuted(!this.muted);
  }

  setAct(actName) {
    if (!actName) return;
    this.currentAct = actName;
  }

  setChapter(chapterName) {
    this.setAct(chapterName);
  }

  setIntensity(value) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      this.intensity = Math.max(0, Math.min(1, value));
    }
  }

  playSfx(type, opts = {}) {
    if (this.muted) return;
    this.init();
    if (!this.ctx || !this.bus) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    scheduleSfx(this.ctx, this.bus, this.noiseBuf, type, this.ctx.currentTime + 0.005, opts);
  }

  _startSequencer() {
    if (this.running || !this.ctx || !this.bus) return;
    this.running = true;
    this.nextStepTime = this.ctx.currentTime + 0.06;
    const stepDur = BEAT_SEC / 4; // 0.125s

    const tick = () => {
      if (!this.running || !this.ctx || this.muted) return;
      const lookahead = 0.14;
      while (this.nextStepTime < this.ctx.currentTime + lookahead) {
        scheduleMusicStep(
          this.ctx,
          this.bus,
          this.noiseBuf,
          this.step16,
          this.nextStepTime,
          this.currentAct,
          this.intensity
        );
        this.step16 += 1;
        this.nextStepTime += stepDur;
      }
      this.timerId = window.setTimeout(tick, 30);
    };
    tick();
  }

  _stopSequencer() {
    this.running = false;
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  dispose() {
    this._stopSequencer();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.bus = null;
    }
  }
}

export const audioEngine = new UnflattenAudioEngine();

export const initAudio = () => audioEngine.init();
export const unlockAudio = () => audioEngine.unlock();
export const isMuted = () => audioEngine.isMuted();
export const setMuted = (muted) => audioEngine.setMuted(muted);
export const toggleMute = () => audioEngine.toggleMute();
export const setAct = (act) => audioEngine.setAct(act);
export const setChapter = (ch) => audioEngine.setChapter(ch);
export const setIntensity = (v) => audioEngine.setIntensity(v);
export const playSfx = (type, opts) => audioEngine.playSfx(type, opts);

export async function renderOfflineDemoAudio(
  durationSec = DEMO_DURATION,
  cues = DEMO_CUES,
  sampleRate = 48000
) {
  const audioBuffer = await renderDemoOfflineBuffer(durationSec, cues, sampleRate);
  return encodeAudioBufferToWav(audioBuffer);
}

// Expose deterministic offline WAV renderer and window CustomEvent('sfx') bridge.
const SFX_ALIASES = {
  peel: 'lift',
  pop: 'lift',
  hole: 'hatch',
  never: 'hatch',
  hit: 'slam',
  kick: 'slam',
  accordion: 'split',
  layers: 'split',
  scan: 'xray',
  depth: 'xray',
  lamp: 'relight',
  dusk: 'relight',
  lantern: 'relight',
  mask: 'wipe',
  edit: 'wipe',
  lang: 'morph',
  translate: 'morph',
  card: 'fling',
  deck: 'fling',
  swipe: 'fling',
  drop: 'bounce',
  clack: 'bounce',
  thud: 'bounce',
  collide: 'bounce',
  snap: 'recompose',
  close: 'recompose',
  click: 'tick',
  step: 'tick',
};

if (typeof window !== 'undefined') {
  window.addEventListener('sfx', (ev) => {
    const detail = ev?.detail || {};
    if (detail.act) audioEngine.setAct(detail.act);
    if (typeof detail.intensity === 'number') audioEngine.setIntensity(detail.intensity);
    const rawName = String(detail.name || detail.type || '').toLowerCase();
    if (!rawName) return;
    const mapped = SFX_ALIASES[rawName] || rawName;
    audioEngine.playSfx(mapped, {
      velocity: detail.velocity ?? detail.intensity ?? 0.85,
      step: detail.step ?? detail.beat ?? 0,
    });
  });

  window.__audioEngine = audioEngine;

  window.__renderDemoAudioWav = async (durationSec = DEMO_DURATION, sampleRate = 48000) => {
    const wavBuffer = await renderOfflineDemoAudio(durationSec, DEMO_CUES, sampleRate);
    const bytes = new Uint8Array(wavBuffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return {
      bpm: BPM,
      duration: durationSec,
      sampleRate,
      byteLength: bytes.length,
      base64: btoa(binary),
    };
  };
}
