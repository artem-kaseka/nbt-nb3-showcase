/**
 * Frame-Locked 120 BPM Demo Director (?demo=1&t=<sec> or /demo)
 *
 * Drives a single paused GSAP master timeline synchronized to src/audio/beatMap.js
 * (36.0 seconds, 120 BPM = 0.5s/beat, 2160 frames at 60fps).
 * window.__show.seek(sec) synchronously renders any exact timestamp with zero drift
 * for Playwright 1080p60 capture + OfflineAudioContext muxing.
 */

import gsap from 'gsap';
import { DEMO_CUES, DEMO_DURATION } from '../audio/beatMap.js';
import { ACT_COPY, CONTRACT, DEMO_PUNCH_CARDS } from '../config/contract.js';
import { getAssetImage, getAssetSrc, isAssetLoadedFromDisk } from '../core/assetLoader.js';
import { createSplitAct } from '../acts/split.js';
import { createRelightAct } from '../acts/relight.js';
import { createEditChainAct } from '../acts/editchain.js';
import { createMojiAct } from '../acts/moji.js';
import { createFinaleAct } from '../acts/finale.js';

export function mountDemoDirector({ root, initialTime = 0 }) {
  document.documentElement.classList.add('is-demo-mode');
  root.innerHTML = `
    <main class="demo-viewport" aria-label="UNFLATTEN 36-second frame-locked showcase">
      <div class="demo-layer demo-layer--cold" data-scene="coldOpen">
        <div class="demo-cold-stage">
          <img class="demo-cold-hole" src="${getAssetSrc('holeFill')}" alt="" />
          <canvas class="demo-cold-hatch"></canvas>
          <canvas class="demo-cold-hero"></canvas>
          <div class="demo-cold-peel">
            <img src="${getAssetSrc('cutout.moji')}" alt="Moji cutout peeling off" />
          </div>
          <div class="demo-cold-cursor" aria-hidden="true">
            <span class="demo-cold-cursor__ring"></span>
            <span class="demo-cold-cursor__dot"></span>
          </div>
          <div class="demo-cold-chip demo-cold-chip--top">1 IMAGE · 1 LAYER</div>
          <div class="demo-cold-chip demo-cold-chip--hole">NEVER IN THE ORIGINAL</div>
        </div>
      </div>

      <div class="demo-layer demo-layer--split" data-scene="split"></div>
      <div class="demo-layer demo-layer--relight" data-scene="relight"></div>
      <div class="demo-layer demo-layer--edits" data-scene="editChain"></div>
      <div class="demo-layer demo-layer--moji" data-scene="sameMoji"></div>
      <div class="demo-layer demo-layer--recompose" data-scene="recompose"></div>

      <div class="demo-layer demo-layer--credits" data-scene="credits">
        <div class="demo-credits-card">
          ${isAssetLoadedFromDisk('finale.backdrop') ? `<img class="demo-credits-bg" src="${getAssetSrc('finale.backdrop')}" alt="" aria-hidden="true" />` : ''}
          <div class="demo-credits-inner">
            ${isAssetLoadedFromDisk('icon.stampMoji') ? `<img class="demo-credits-stamp" src="${getAssetSrc('icon.stampMoji')}" alt="Moji stamp" />` : ''}
            <h1 class="demo-credits-wordmark">UNFLATTEN</h1>
            <p class="demo-credits-thesis">${ACT_COPY.finale.recomposeLine}</p>
            <p class="demo-credits-line">${ACT_COPY.finale.creditLine}</p>
          </div>
        </div>
      </div>

      <div class="demo-punch-card" aria-hidden="true">
        <img class="demo-punch-card__bg" src="${getAssetSrc('title.split')}" alt="" />
        <span class="demo-punch-card__text"></span>
      </div>

      <div class="demo-hud" aria-hidden="true">
        <span class="demo-hud__brand">UNFLATTEN</span>
        <span class="demo-hud__beat tabular">00.00s · BEAT 00</span>
      </div>
    </main>
  `;

  const layers = {
    coldOpen: root.querySelector('[data-scene="coldOpen"]'),
    split: root.querySelector('[data-scene="split"]'),
    relight: root.querySelector('[data-scene="relight"]'),
    editChain: root.querySelector('[data-scene="editChain"]'),
    sameMoji: root.querySelector('[data-scene="sameMoji"]'),
    recompose: root.querySelector('[data-scene="recompose"]'),
    credits: root.querySelector('[data-scene="credits"]'),
  };

  const punchCardEl = root.querySelector('.demo-punch-card');
  const punchBgEl = root.querySelector('.demo-punch-card__bg');
  const punchTextEl = root.querySelector('.demo-punch-card__text');
  const hudBeatEl = root.querySelector('.demo-hud__beat');

  // --- Mount Act instances inside isolated demo containers ---
  const splitAct = createSplitAct({ container: layers.split, isDemo: true });
  const relightAct = createRelightAct({ container: layers.relight, isDemo: true });
  const editAct = createEditChainAct({ container: layers.editChain, isDemo: true });
  const mojiAct = createMojiAct({ container: layers.sameMoji, isDemo: true });
  const finaleAct = createFinaleAct({ container: layers.recompose, isDemo: true });

  // --- Cold Open (0..3s) setup: flat hero -> tap Moji -> peel off -> hatch + NEVER IN THE ORIGINAL ---
  const mojiObj = CONTRACT.segMeta.objects.find((o) => o.id === 'moji') || CONTRACT.segMeta.objects[0];
  const [mx, my, mw, mh] = mojiObj.normBbox;
  const coldHeroCanvas = root.querySelector('.demo-cold-hero');
  const coldHatchCanvas = root.querySelector('.demo-cold-hatch');
  const coldPeelEl = root.querySelector('.demo-cold-peel');
  const coldCursorEl = root.querySelector('.demo-cold-cursor');
  const coldTopChip = root.querySelector('.demo-cold-chip--top');
  const coldHoleChip = root.querySelector('.demo-cold-chip--hole');

  const CW = 1280;
  const CH = 720;
  coldHeroCanvas.width = CW;
  coldHeroCanvas.height = CH;
  coldHatchCanvas.width = CW;
  coldHatchCanvas.height = CH;
  const chCtx = coldHeroCanvas.getContext('2d');
  const hatchCtx = coldHatchCanvas.getContext('2d');

  // Position peel cutout exactly over Moji's bbox
  coldPeelEl.style.left = `${mx * 100}%`;
  coldPeelEl.style.top = `${my * 100}%`;
  coldPeelEl.style.width = `${mw * 100}%`;
  coldPeelEl.style.height = `${mh * 100}%`;

  // Precompute Moji silhouette mask from perception/seg.png for cold open
  const heroImg = getAssetImage('hero');
  const segImg = getAssetImage('perception.seg');
  const mojiMaskCanvas = document.createElement('canvas');
  mojiMaskCanvas.width = CW;
  mojiMaskCanvas.height = CH;
  const mmCtx = mojiMaskCanvas.getContext('2d');
  let maskMatched = 0;

  if (segImg) {
    const tmp = document.createElement('canvas');
    tmp.width = CW;
    tmp.height = CH;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    tctx.imageSmoothingEnabled = false;
    tctx.drawImage(segImg, 0, 0, CW, CH);
    const data = tctx.getImageData(0, 0, CW, CH).data;
    const outImg = mmCtx.createImageData(CW, CH);
    const out = outImg.data;
    const [tr, tg, tb] = mojiObj.rgb;
    for (let i = 0; i < data.length; i += 4) {
      if (Math.abs(data[i] - tr) + Math.abs(data[i + 1] - tg) + Math.abs(data[i + 2] - tb) <= 42) {
        out[i] = 255;
        out[i + 1] = 255;
        out[i + 2] = 255;
        out[i + 3] = 255;
        maskMatched++;
      }
    }
    if (maskMatched > 40) {
      mmCtx.putImageData(outImg, 0, 0);
    }
  }
  if (maskMatched <= 40) {
    mmCtx.fillStyle = '#ffffff';
    mmCtx.beginPath();
    mmCtx.roundRect(mx * CW, my * CH, mw * CW, mh * CH, 18);
    mmCtx.fill();
  }

  // NB3 tactile hatching pattern (surfaces/hole-hatching.webp) — zero procedural strokes
  const coldHatchImg = getAssetImage('surface.holeHatching');
  const coldHatchPattern = coldHatchImg ? hatchCtx.createPattern(coldHatchImg, 'repeat') : null;

  // --- Shared Deterministic Timeline State Object driven by ONE GSAP Master Timeline ---
  const st = {
    // Active scene index: 0=coldOpen, 1=split, 2=relight, 3=editChain, 4=sameMoji, 5=recompose, 6=credits
    scene: 0,
    // Punch card overlay
    punchAlpha: 0,
    punchScale: 1.08,
    punchText: '',
    // Cold open (0..3s)
    cursorX: 0.72,
    cursorY: 0.25,
    cursorTap: 0,
    cursorAlpha: 1,
    coldPeeled: 0, // 0 = flat, 1 = peeled out
    coldHatch: 0,
    coldHoleChip: 0,
    // Split (3..8s)
    splitExplode: 0,
    splitTiltX: 0,
    splitTiltY: 0,
    splitChecker: 0,
    splitZoom: 1,
    // Relight (8..14s)
    relightTod: 0,
    relightLampX: 0.36,
    relightLampY: 0.62,
    relightXrayPos: -0.25,
    relightXrayActive: 0,
    // Edit chain (14..22s)
    editValue: 0,
    editPunchZoom: 1,
    // Same Moji (22..28s)
    mojiFrame: 0,
    mojiFling: 0,
    mojiDir: 1,
    mojiCrosshair: 0.25,
    // Recompose (28..34s)
    recomposeP: 0,
    // Credits (34..36s)
    creditsReveal: 0,
  };

  function showOnlyScene(name) {
    for (const [k, el] of Object.entries(layers)) {
      el.classList.toggle('is-active', k === name);
    }
  }

  function renderColdOpen() {
    chCtx.clearRect(0, 0, CW, CH);
    if (heroImg) chCtx.drawImage(heroImg, 0, 0, CW, CH);

    const peeled = st.coldPeeled > 0.01;
    if (peeled) {
      chCtx.save();
      chCtx.globalCompositeOperation = 'destination-out';
      chCtx.drawImage(mojiMaskCanvas, 0, 0);
      chCtx.restore();
    }

    hatchCtx.clearRect(0, 0, CW, CH);
    if (st.coldHatch > 0.01) {
      hatchCtx.save();
      hatchCtx.globalAlpha = st.coldHatch;
      hatchCtx.drawImage(mojiMaskCanvas, 0, 0);
      hatchCtx.globalCompositeOperation = 'source-in';
      hatchCtx.fillStyle = coldHatchPattern || 'rgba(255, 59, 47, 0.35)';
      hatchCtx.fillRect(0, 0, CW, CH);
      hatchCtx.restore();
    }

    // Peel cutout transform
    coldPeelEl.style.opacity = peeled ? '1' : '0';
    const liftX = st.coldPeeled * 140;
    const liftY = -st.coldPeeled * 85;
    const liftRot = st.coldPeeled * -11;
    const liftScale = 1 + st.coldPeeled * 0.14;
    coldPeelEl.style.transform = `translate3d(${liftX.toFixed(1)}px, ${liftY.toFixed(1)}px, 0) rotate(${liftRot.toFixed(2)}deg) scale(${liftScale.toFixed(3)})`;
    coldPeelEl.style.filter = `drop-shadow(${(st.coldPeeled * 22).toFixed(1)}px ${(st.coldPeeled * 30).toFixed(1)}px ${(st.coldPeeled * 22).toFixed(1)}px rgba(20,21,26,0.38))`;

    // Synthetic cursor
    coldCursorEl.style.left = `${(st.cursorX * 100).toFixed(2)}%`;
    coldCursorEl.style.top = `${(st.cursorY * 100).toFixed(2)}%`;
    coldCursorEl.style.opacity = st.cursorAlpha.toFixed(3);
    coldCursorEl.style.transform = `translate(-50%, -50%) scale(${(1 - st.cursorTap * 0.25).toFixed(3)})`;
    coldCursorEl.classList.toggle('is-tapping', st.cursorTap > 0.2);

    coldTopChip.textContent = peeled ? 'NATIVE RGBA · MOJI LIFTED' : '1 IMAGE · 1 LAYER';
    coldHoleChip.style.opacity = st.coldHoleChip.toFixed(3);
    coldHoleChip.style.left = `${((mx + mw * 0.5) * 100).toFixed(1)}%`;
    coldHoleChip.style.top = `${((my + mh * 0.52) * 100).toFixed(1)}%`;
  }

  function syncFrame(sec) {
    const t = Math.max(0, Math.min(DEMO_DURATION, sec));
    const beat = Math.floor(t / 0.5);
    if (hudBeatEl) {
      hudBeatEl.textContent = `${t.toFixed(2).padStart(5, '0')}s · BEAT ${String(beat).padStart(2, '0')}`;
    }

    // Determine scene purely from deterministic timestamp ranges in beatMap.js
    if (t < 3.0) {
      showOnlyScene('coldOpen');
      renderColdOpen();
    } else if (t < 8.0) {
      showOnlyScene('split');
      layers.split.style.transform = `scale(${st.splitZoom.toFixed(4)})`;
      splitAct.setExplode(st.splitExplode, { silent: true });
      splitAct.setPointer(st.splitTiltX, st.splitTiltY, true);
      splitAct.flashChecker(st.splitChecker);
    } else if (t < 14.0) {
      showOnlyScene('relight');
      relightAct.setTimeOfDay(st.relightTod);
      relightAct.setLamp(st.relightLampX, st.relightLampY);
      relightAct.setXray(st.relightXrayPos, st.relightXrayActive);
    } else if (t < 22.0) {
      showOnlyScene('editChain');
      layers.editChain.style.transform = `scale(${st.editPunchZoom.toFixed(4)})`;
      editAct.setValue(st.editValue);
    } else if (t < 28.0) {
      showOnlyScene('sameMoji');
      mojiAct.setFrame(Math.round(st.mojiFrame), {
        flingProgress: st.mojiFling,
        dir: st.mojiDir,
        crosshair: st.mojiCrosshair,
      });
    } else if (t < 34.0) {
      showOnlyScene('recompose');
      finaleAct.setProgress(st.recomposeP, { silent: true });
    } else {
      showOnlyScene('credits');
      const card = layers.credits.querySelector('.demo-credits-card');
      if (card) {
        const sc = 0.94 + st.creditsReveal * 0.06;
        card.style.transform = `scale(${sc.toFixed(4)})`;
        card.style.opacity = Math.min(1, st.creditsReveal * 1.4).toFixed(3);
      }
    }

    // Punch card kinetic title flashes introducing each INCOMING act, backed by NB3 titles/title-*.webp
    let activePunch = null;
    let punchOpacity = 0;
    const punchWindows = [
      { start: 2.68, end: 2.98, card: DEMO_PUNCH_CARDS.split },
      { start: 7.68, end: 7.98, card: DEMO_PUNCH_CARDS.relight },
      { start: 13.68, end: 13.98, card: DEMO_PUNCH_CARDS.editChain },
      { start: 21.74, end: 21.98, card: DEMO_PUNCH_CARDS.sameMoji },
      { start: 27.68, end: 27.98, card: DEMO_PUNCH_CARDS.recompose },
    ];
    for (const pw of punchWindows) {
      if (t >= pw.start && t < pw.end) {
        activePunch = pw.card;
        punchOpacity = 1;
        break;
      }
    }
    punchCardEl.style.opacity = String(punchOpacity);
    if (activePunch) {
      punchCardEl.dataset.tone = activePunch.tone || 'light';
      if (punchTextEl.textContent !== activePunch.text) {
        punchTextEl.textContent = activePunch.text;
      }
      if (punchBgEl && isAssetLoadedFromDisk(activePunch.titleKey)) {
        const nextSrc = getAssetSrc(activePunch.titleKey);
        if (punchBgEl.src !== nextSrc) punchBgEl.src = nextSrc;
        punchBgEl.style.display = 'block';
      } else if (punchBgEl) {
        punchBgEl.style.display = 'none';
      }
    }
  }

  // --- Build ONE Paused 36s GSAP Master Timeline (120 BPM) ---
  const tl = gsap.timeline({ paused: true });

  // 0.0 - 3.0s: Cold Open
  tl.set(st, { cursorAlpha: 1 }, 0);
  tl.to(st, { cursorX: mx + mw * 0.52, cursorY: my + mh * 0.48, duration: 0.92, ease: 'power3.out' }, 0.05);
  tl.to(st, { cursorTap: 1, duration: 0.08, ease: 'power2.out' }, 0.98);
  tl.to(st, { cursorTap: 0, duration: 0.14, ease: 'power2.in' }, 1.06);
  tl.to(st, { coldPeeled: 1, cursorX: mx + mw * 0.52 + 0.12, cursorY: my + mh * 0.48 - 0.1, duration: 0.55, ease: 'power3.out' }, 1.0);
  tl.to(st, { cursorAlpha: 0, duration: 0.18, ease: 'power2.out' }, 1.32);
  tl.to(st, { coldHatch: 0.78, coldHoleChip: 1, duration: 0.16, ease: 'power2.out' }, 1.5);
  tl.to(st, { coldHatch: 0.22, duration: 0.55, ease: 'power2.out' }, 1.66);

  // 3.0 - 8.0s: UNFLATTEN slam + 5 transparent layers accordion + checker flash + 3D orbit
  tl.set(st, { splitZoom: 1.12, splitExplode: 0, splitTiltX: 0, splitTiltY: 0, splitChecker: 0 }, 3.0);
  tl.to(st, { splitZoom: 1.0, duration: 0.35, ease: 'power4.out' }, 3.0);
  tl.to(st, { splitExplode: 0.96, duration: 0.85, ease: 'power3.out' }, 4.0);
  tl.to(st, { splitChecker: 0.85, duration: 0.12, ease: 'none' }, 5.0);
  tl.to(st, { splitChecker: 0.0, duration: 0.3, ease: 'power2.out' }, 5.28);
  tl.to(st, { splitTiltX: 0.85, splitTiltY: -0.35, duration: 0.9, ease: 'sine.inOut' }, 6.0);
  tl.to(st, { splitTiltX: -0.82, splitTiltY: 0.28, duration: 0.85, ease: 'sine.inOut' }, 6.9);

  // 8.0 - 14.0s: Relight sweep (0.3s X-ray -> Day to Golden to Dusk -> Lantern sweep)
  tl.set(st, { relightTod: 0, relightLampX: 0.34, relightLampY: 0.62, relightXrayPos: -0.18, relightXrayActive: 0 }, 8.0);
  tl.set(st, { relightXrayActive: 1 }, 8.5);
  tl.to(st, { relightXrayPos: 1.18, duration: 0.38, ease: 'power1.inOut' }, 8.5);
  tl.set(st, { relightXrayActive: 0 }, 8.9);
  tl.to(st, { relightTod: 0.55, duration: 1.0, ease: 'power2.inOut' }, 9.0);
  tl.to(st, { relightTod: 1.0, duration: 1.0, ease: 'power2.inOut' }, 10.0);
  tl.to(st, { relightLampX: 0.68, relightLampY: 0.50, duration: 1.15, ease: 'sine.inOut' }, 11.0);
  tl.to(st, { relightLampX: 0.28, relightLampY: 0.66, duration: 1.0, ease: 'sine.inOut' }, 12.15);
  tl.to(st, { relightLampX: 0.54, relightLampY: 0.44, duration: 0.75, ease: 'sine.inOut' }, 13.15);

  // 14.0 - 22.0s: Edit Chain (6 chained wipes + 2 edits/beat rapid flex)
  tl.set(st, { editValue: 0, editPunchZoom: 1.08 }, 14.0);
  tl.to(st, { editPunchZoom: 1.0, duration: 0.32, ease: 'power3.out' }, 14.0);
  tl.to(st, { editValue: 1, duration: 0.42, ease: 'power3.out' }, 14.5);
  tl.to(st, { editValue: 2, duration: 0.42, ease: 'power3.out' }, 15.5);
  tl.to(st, { editValue: 3, duration: 0.42, ease: 'power3.out' }, 16.5);
  tl.to(st, { editValue: 4, duration: 0.42, ease: 'power3.out' }, 17.5);
  tl.to(st, { editValue: 5, duration: 0.42, ease: 'power3.out' }, 18.5);
  tl.to(st, { editValue: 6, duration: 0.42, ease: 'power3.out' }, 19.5);
  // Rapid 2-edits-per-beat flex (20.5 .. 21.75)
  const rapidTimes = [20.5, 20.75, 21.0, 21.25, 21.5, 21.75];
  rapidTimes.forEach((rt, idx) => {
    tl.set(st, { editValue: idx + 1, editPunchZoom: 1.035 }, rt);
    tl.to(st, { editPunchZoom: 1.0, duration: 0.18, ease: 'power2.out' }, rt + 0.01);
  });

  // 22.0 - 28.0s: Same Moji match-cuts (1/beat) + card flings
  tl.set(st, { mojiFrame: 0, mojiFling: 0, mojiDir: 1, mojiCrosshair: 1 }, 22.0);
  [0, 1, 2, 3, 4].forEach((frameIdx, idx) => {
    const cutT = 22.5 + idx * 0.5;
    tl.set(st, { mojiFrame: frameIdx, mojiFling: 0, mojiCrosshair: 1 }, cutT);
    tl.to(st, { mojiCrosshair: 0.25, duration: 0.3, ease: 'power2.out' }, cutT + 0.02);
  });
  // Fling 1 (25.5), Fling 2 (26.5), Fling 3 (27.25)
  const flings = [
    { t: 25.5, from: 4, to: 0, dir: 1 },
    { t: 26.5, from: 0, to: 1, dir: -1 },
    { t: 27.25, from: 1, to: 2, dir: 1 },
  ];
  flings.forEach((f) => {
    tl.set(st, { mojiFrame: f.from, mojiFling: 0, mojiDir: f.dir }, f.t);
    tl.to(st, { mojiFling: 1, duration: 0.26, ease: 'power3.in' }, f.t);
    tl.set(st, { mojiFrame: f.to, mojiFling: 0, mojiCrosshair: 1 }, f.t + 0.27);
    tl.to(st, { mojiCrosshair: 0.22, duration: 0.25, ease: 'power2.out' }, f.t + 0.28);
  });

  // 28.0 - 34.0s: Cutouts fall back & recompose into flat hero
  tl.set(st, { recomposeP: 0 }, 28.0);
  tl.to(st, { recomposeP: 0.72, duration: 2.0, ease: 'power3.out' }, 28.0);
  tl.to(st, { recomposeP: 1.0, duration: 2.0, ease: 'power2.inOut' }, 30.0);

  // 34.0 - 36.0s: Credit card slam
  tl.set(st, { creditsReveal: 0 }, 34.0);
  tl.to(st, { creditsReveal: 1, duration: 0.35, ease: 'power4.out' }, 34.0);

  // Guarantee timeline spans full 36.0s
  tl.set(st, {}, DEMO_DURATION);

  function seek(sec) {
    const clamped = Math.max(0, Math.min(DEMO_DURATION, Number(sec) || 0));
    tl.time(clamped, false);
    syncFrame(clamped);
    return clamped;
  }

  seek(initialTime);

  return {
    duration: DEMO_DURATION,
    cues: DEMO_CUES,
    seek,
    getState: () => {
      const { _gsap, ...plain } = st;
      return { ...plain, time: tl.time() };
    },
    destroy() {
      tl.kill();
      splitAct.destroy();
      relightAct.destroy();
      editAct.destroy();
      mojiAct.destroy();
      finaleAct.destroy();
    },
  };
}
