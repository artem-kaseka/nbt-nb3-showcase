/**
 * Audio & SFX Bridge
 *
 * Imports lead's src/audio/index.js (which attaches its own window 'sfx' listener
 * and exposes window.__renderDemoAudioWav) and provides thin typed helpers.
 */

import {
  audioEngine,
  isMuted,
  setAct,
  setIntensity,
  toggleMute,
  unlockAudio as engineUnlock,
} from '../audio/index.js';

export function unlockAudio() {
  return engineUnlock();
}

export function toggleAudioMute() {
  return toggleMute();
}

export function isAudioMuted() {
  return isMuted();
}

export function onAudioStateChange(fn) {
  return audioEngine.onChange(fn);
}

export function setAudioAct(actName) {
  setAct(actName);
}

export function setAudioIntensity(value) {
  setIntensity(value);
}

/**
 * Emits a standardized CustomEvent('sfx', ...) consumed by lead's audio engine.
 * Pass { silent: true } during deterministic headless demo scrubbing so live audio doesn't fire.
 */
export function emitSfx(name, opts = {}) {
  if (opts.silent) return;
  window.dispatchEvent(new CustomEvent('sfx', { detail: { name, ...opts } }));
}
