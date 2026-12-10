/**
 * Act 1: SPLIT (Hero)
 *
 * A flat daylight postcard ("1 IMAGE · 1 LAYER") accordions on scroll/beat into
 * 5 transparent RGBA layers in CSS 3D space. Giant UNFLATTEN wordmark is Z-sandwiched
 * between layers so foreground architecture occludes the typography.
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ACT_COPY, CONTRACT } from '../config/contract.js';
import { getAssetSrc } from '../core/assetLoader.js';
import { emitSfx } from '../core/sfx.js';
import { createTelemetryChip, triggerArtifactFlash, updateTelemetryChip } from '../core/telemetry.js';

gsap.registerPlugin(ScrollTrigger);

export function createSplitAct({ container, onExploreClick, isDemo = false }) {
  const section = document.createElement('section');
  section.className = 'act act-split';
  section.id = 'act-split';

  const { layers, zSandwichedAfterOrder } = CONTRACT.layersMeta;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  section.innerHTML = `
    <div class="split-pin">
      <div class="split-stage-wrap">
        <div class="split-stage" data-cursor="pointer" data-cursor-label="TILT">
          <div class="split-checker-bg" aria-hidden="true"></div>
          <div class="split-scene3d"></div>
          <div class="split-chips-layer"></div>
        </div>
      </div>

      <div class="split-footer">
        <div class="split-copy">
          <p class="split-lead">${ACT_COPY.split.lead}</p>
        </div>
        <div class="split-controls">
          <label class="split-slider-label">
            <img class="control-icon" src="${getAssetSrc('icon.layers')}" alt="" aria-hidden="true" />
            <span class="split-slider-title">Layer depth</span>
            <input
              type="range"
              class="riso-range split-slider"
              min="0"
              max="100"
              value="0"
              aria-label="Explode image layers along Z depth"
            />
            <span class="split-slider-readout tabular">0%</span>
          </label>
          <button type="button" class="btn-primary split-cta">Peel an object</button>
        </div>
      </div>
    </div>
  `;

  container.appendChild(section);

  const stage = section.querySelector('.split-stage');
  const checkerBg = section.querySelector('.split-checker-bg');
  const scene3d = section.querySelector('.split-scene3d');
  const chipsLayer = section.querySelector('.split-chips-layer');
  const slider = section.querySelector('.split-slider');
  const sliderReadout = section.querySelector('.split-slider-readout');
  const ctaBtn = section.querySelector('.split-cta');

  // Build 3D plane stack with Z-sandwiched giant UNFLATTEN wordmark visible even at rest (explode = 0)
  const planeEls = [];
  const layerChips = [];
  let wordmarkEl = null;

  const chipCoords = [
    { x: 5, y: 27, align: 'right' },
    { x: 84, y: 40, align: 'left' },
    { x: 14, y: 58, align: 'right' },
    { x: 74, y: 66, align: 'left' },
    { x: 22, y: 86, align: 'right' },
  ];

  layers.forEach((layer, idx) => {
    const plane = document.createElement('div');
    plane.className = 'split-plane';
    plane.dataset.layerId = layer.id;
    plane.innerHTML = `
      <img src="${getAssetSrc(`layer.${layer.id}`)}" alt="${layer.label}" draggable="false" />
    `;
    scene3d.appendChild(plane);
    planeEls.push({ el: plane, meta: layer, idx });

    const cc = chipCoords[idx % chipCoords.length];
    const chip = createTelemetryChip({
      text: layer.chip,
      x: cc.x,
      y: cc.y,
      align: cc.align,
      accent: idx === 3 ? 'var(--accent)' : idx === 4 ? 'var(--secondary)' : 'var(--gold)',
    });
    chipsLayer.appendChild(chip);
    layerChips.push(chip);

    // Insert giant UNFLATTEN H1 right after zSandwichedAfterOrder
    if (layer.order === zSandwichedAfterOrder) {
      wordmarkEl = document.createElement('div');
      wordmarkEl.className = 'split-wordmark-plane';
      wordmarkEl.innerHTML = `<h1 class="split-wordmark">${ACT_COPY.split.wordmark}</h1>`;
      scene3d.appendChild(wordmarkEl);
    }
  });

  if (!wordmarkEl) {
    wordmarkEl = document.createElement('div');
    wordmarkEl.className = 'split-wordmark-plane';
    wordmarkEl.innerHTML = `<h1 class="split-wordmark">${ACT_COPY.split.wordmark}</h1>`;
    scene3d.appendChild(wordmarkEl);
  }

  // Primary status telemetry chip ("1 IMAGE · 1 LAYER" -> "1 IMAGE -> 5 LAYERS")
  const masterChip = createTelemetryChip({
    text: ACT_COPY.split.flatChip,
    x: 6,
    y: 11,
    align: 'right',
    accent: 'var(--accent)',
  });
  masterChip.classList.add('is-visible');
  chipsLayer.appendChild(masterChip);

  // State
  const state = {
    explode: 0, // 0 = flat postcard, 1 = full 5-layer accordion
    tiltX: 0,   // -1..1
    tiltY: 0,   // -1..1
    targetTiltX: 0,
    targetTiltY: 0,
    manualOverride: false,
    wasSplit: false,
    checkerAlpha: 0,
  };

  function renderPlanes() {
    const e = Math.max(0, Math.min(1, state.explode));
    const tx = state.tiltX;
    const ty = state.tiltY;

    // Subtle 3D diorama tilt amplified as layers separate
    const rotY = tx * (5 + e * 14) + e * -12;
    const rotX = -ty * (4 + e * 9) + e * 6;
    const sceneScale = 1 - e * 0.12;
    scene3d.style.transform = `perspective(1500px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${sceneScale.toFixed(4)})`;

    // Show subtle NB3 tactile backing behind separated RGBA planes
    const cAlpha = Math.max(state.checkerAlpha, e * 0.65);
    checkerBg.style.opacity = cAlpha.toFixed(3);

    planeEls.forEach(({ el, meta, idx }) => {
      // Spread planes across Z (-220px .. +220px) + subtle fan shift along X so all 5 layers read unmistakably
      const zPx = meta.z * 110 * e;
      const xShift = (idx - 2) * 26 * e + tx * meta.parallax * (14 + e * 18);
      const yShift = ty * meta.parallax * (9 + e * 12);
      el.style.transform = `translate3d(${xShift.toFixed(2)}px, ${yShift.toFixed(2)}px, ${zPx.toFixed(2)}px)`;
      el.style.opacity = '1';
      el.classList.toggle('is-exploded', e > 0.12);
    });

    // Z-sandwiched giant UNFLATTEN wordmark sits cleanly below foreground plane border & behind SOLAR SODA
    if (wordmarkEl) {
      const wz = -18 * e;
      const wx = tx * 12;
      const wy = ty * 8 + e * 14;
      const wScale = 1 + e * 0.02;
      wordmarkEl.style.transform = `translate3d(${wx.toFixed(2)}px, ${wy.toFixed(2)}px, ${wz.toFixed(2)}px) scale(${wScale.toFixed(4)})`;
    }

    // Update master chip & per-layer chips
    const isSplitNow = e >= 0.18;
    updateTelemetryChip(masterChip, {
      text: isSplitNow ? ACT_COPY.split.splitChip : ACT_COPY.split.flatChip,
      accent: isSplitNow ? 'var(--secondary)' : 'var(--accent)',
      visible: true,
    });

    layerChips.forEach((chip, i) => {
      const threshold = 0.25 + i * 0.1;
      chip.classList.toggle('is-visible', e >= threshold);
    });

    if (slider) {
      const pct = Math.round(e * 100);
      if (Number(slider.value) !== pct) slider.value = String(pct);
      if (sliderReadout) sliderReadout.textContent = `${pct}%`;
    }
  }

  function setExplode(val, { silent = false } = {}) {
    const clamped = Math.max(0, Math.min(1, val));
    const crossed = !state.wasSplit && clamped >= 0.18;
    state.explode = clamped;
    if (crossed) {
      state.wasSplit = true;
      if (!silent) {
        emitSfx('split', { act: 'split' });
        triggerArtifactFlash(stage, 'checker', 240);
      }
    } else if (clamped < 0.08) {
      state.wasSplit = false;
    }
    renderPlanes();
  }

  function setPointer(nx, ny, instant = false) {
    state.targetTiltX = Math.max(-1, Math.min(1, nx));
    state.targetTiltY = Math.max(-1, Math.min(1, ny));
    if (instant) {
      state.tiltX = state.targetTiltX;
      state.tiltY = state.targetTiltY;
      renderPlanes();
    }
  }

  function flashChecker(alpha = 0) {
    state.checkerAlpha = alpha;
    renderPlanes();
  }

  // Interactive pointer parallax
  function onPointerMove(e) {
    const rect = stage.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    setPointer(nx, ny, false);
  }

  function onPointerLeave() {
    setPointer(0, 0, false);
  }

  let rafId = 0;
  function animateTilt() {
    if (!isDemo) {
      const dx = state.targetTiltX - state.tiltX;
      const dy = state.targetTiltY - state.tiltY;
      if (Math.abs(dx) > 0.001 || Math.abs(dy) > 0.001) {
        state.tiltX += dx * 0.14;
        state.tiltY += dy * 0.14;
        renderPlanes();
      }
      rafId = requestAnimationFrame(animateTilt);
    }
  }

  if (!isDemo) {
    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave, { passive: true });
    rafId = requestAnimationFrame(animateTilt);

    slider.addEventListener('input', (e) => {
      state.manualOverride = true;
      setExplode(Number(e.target.value) / 100);
    });

    ctaBtn.addEventListener('click', () => {
      emitSfx('tick', { act: 'split' });
      onExploreClick?.();
    });

    // Scroll-driven accordion on desktop/mobile (unless reduced motion)
    if (!reducedMotion) {
      ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: '+=130%',
        pin: '.split-pin',
        scrub: 0.4,
        onUpdate: (self) => {
          if (!state.manualOverride || self.progress > 0.05) {
            state.manualOverride = false;
            setExplode(self.progress);
          }
        },
      });
    } else {
      setExplode(0.55, { silent: true });
    }
  }

  renderPlanes();

  return {
    id: 'split',
    section,
    setExplode,
    setPointer,
    flashChecker,
    triggerCheckerFlash: () => triggerArtifactFlash(stage, 'checker', 260),
    getState: () => ({ ...state }),
    destroy() {
      cancelAnimationFrame(rafId);
      stage.removeEventListener('pointermove', onPointerMove);
      stage.removeEventListener('pointerleave', onPointerLeave);
    },
  };
}
