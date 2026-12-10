/**
 * Act 4: EDIT CHAIN (Precision Surgical Edits + Translations + Curved Wrap)
 *
 * Scrubbable & beat-stepped timeline of 6 chained NB3 edits on the exact same
 * kiosk counter. Mask-wipe transitions reveal only the edited region outlined
 * in the target hex, paired with a persistent INPUT thumbnail, "% PIXELS UNTOUCHED"
 * telemetry chip, kinetic typed prompt, and EN/UK/JA/ES sign morph strip.
 */

import gsap from 'gsap';
import { ACT_COPY, CONTRACT } from '../config/contract.js';
import { getAssetImage, getAssetSrc } from '../core/assetLoader.js';
import { emitSfx } from '../core/sfx.js';
import { createTelemetryChip, updateTelemetryChip } from '../core/telemetry.js';

export function createEditChainAct({ container, isDemo = false }) {
  const section = document.createElement('section');
  section.className = 'act act-edits';
  section.id = 'act-editchain';

  const steps = CONTRACT.editsMeta.steps;
  const languages = ACT_COPY.editchain.languages;

  section.innerHTML = `
    <div class="act-shell">
      <div class="act-header">
        <h2 class="act-heading">${ACT_COPY.editchain.title}</h2>
        <div class="act-header__side">
          <p class="act-body">${ACT_COPY.editchain.body}</p>
        </div>
      </div>

      <div class="edits-stage">
        <canvas class="edits-canvas" aria-label="Surgical edit chain viewer with mask wipe reveals"></canvas>

        <div class="edits-input-pip" aria-label="Original input reference thumbnail">
          <img src="${getAssetSrc('edit.edit-0')}" alt="Original base input frame" draggable="false" />
          <span class="edits-input-pip__tag">INPUT</span>
        </div>

        <div class="edits-untouched-chip tabular">100.0% PIXELS UNTOUCHED</div>
        <div class="edits-chips-layer"></div>

        <div class="edits-prompt-bar">
          <span class="edits-prompt-swatch" aria-hidden="true"></span>
          <span class="edits-prompt-text"></span>
          <span class="edits-prompt-caret" aria-hidden="true"></span>
        </div>
      </div>

      <div class="edits-controls">
        <div class="segmented edits-steps" role="tablist" aria-label="Edit chain steps">
          ${steps
            .map(
              (s, i) => `
              <button
                type="button"
                role="tab"
                class="segmented__item edits-step-btn ${i === 0 ? 'is-active' : ''}"
                aria-selected="${i === 0 ? 'true' : 'false'}"
                data-step="${i}"
              >${s.shortLabel || (i === 0 ? 'Original' : `Edit ${i}`)}</button>
            `
            )
            .join('')}
        </div>

        <label class="edits-scrubber-wrap">
          <img class="control-icon" src="${getAssetSrc('icon.swatch')}" alt="" aria-hidden="true" />
          <span class="edits-scrubber-label">Chain scrub</span>
          <input
            type="range"
            class="riso-range edits-scrubber"
            min="0"
            max="${(steps.length - 1) * 100}"
            value="0"
            aria-label="Scrub through chained Nano Banana 3 edits"
          />
          <span class="edits-scrubber-step tabular">0 / ${steps.length - 1}</span>
        </label>
      </div>

      <div class="edits-subpanels">
        <div class="edits-lang-panel">
          <div class="edits-panel-head">
            <span class="edits-panel-title">In-image translation morph</span>
            <div class="segmented edits-lang-tabs" role="tablist" aria-label="In-image sign translation language">
              ${languages
                .map(
                  (lang, i) => `
                  <button
                    type="button"
                    role="tab"
                    class="segmented__item edits-lang-btn ${i === 0 ? 'is-active' : ''}"
                    aria-selected="${i === 0 ? 'true' : 'false'}"
                    data-lang="${lang.code}"
                    data-step-index="${lang.stepIndex}"
                  >${lang.code}</button>
                `
                )
                .join('')}
            </div>
          </div>
          <div class="edits-lang-frame">
            <img class="edits-lang-img" src="${getAssetSrc('sign.EN')}" alt="Translated enamel shop sign" draggable="false" />
            <span class="edits-lang-caption">IN-IMAGE TYPE: English</span>
          </div>
        </div>

        <div class="edits-wrap-panel">
          <div class="edits-panel-head">
            <span class="edits-panel-title">Curved cylindrical surface wrap</span>
            <span class="edits-panel-meta tabular">HEX LOCK #00C2A8</span>
          </div>
          <div class="edits-wrap-frame">
            <img class="edits-wrap-img" src="${getAssetSrc('text.canLabel')}" alt="Curved festival label wrapped around aluminum soda can" draggable="false" />
          </div>
        </div>
      </div>
    </div>
  `;

  container.appendChild(section);

  const canvas = section.querySelector('.edits-canvas');
  const untouchedEl = section.querySelector('.edits-untouched-chip');
  const chipsLayer = section.querySelector('.edits-chips-layer');
  const promptSwatch = section.querySelector('.edits-prompt-swatch');
  const promptTextEl = section.querySelector('.edits-prompt-text');
  const stepBtns = Array.from(section.querySelectorAll('.edits-step-btn'));
  const scrubber = section.querySelector('.edits-scrubber');
  const scrubberStepEl = section.querySelector('.edits-scrubber-step');
  const langBtns = Array.from(section.querySelectorAll('.edits-lang-btn'));
  const langImg = section.querySelector('.edits-lang-img');
  const langCaption = section.querySelector('.edits-lang-caption');

  const W = 1280;
  const H = 720;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Offscreen scratch buffer for clean pixel-exact mask-wipe compositing
  const buf = document.createElement('canvas');
  buf.width = W;
  buf.height = H;
  const bctx = buf.getContext('2d');

  // Precompute real bounding boxes & alpha masks from edits/masks/edit-{1..6}-mask.png
  const parsedMasks = new Map();
  steps.forEach((st) => {
    if (!st.maskFile) return;
    const mImg = getAssetImage(`mask.${st.id}`);
    if (!mImg) return;
    const mc = document.createElement('canvas');
    mc.width = W;
    mc.height = H;
    const mctx = mc.getContext('2d', { willReadFrequently: true });
    mctx.drawImage(mImg, 0, 0, W, H);
    const imgData = mctx.getImageData(0, 0, W, H);
    const d = imgData.data;
    let minX = W;
    let minY = H;
    let maxX = 0;
    let maxY = 0;
    let litCount = 0;

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const lum = (d[i] + d[i + 1] + d[i + 2]) / 3;
        const isEdited = lum > 28 && d[i + 3] > 28;
        if (isEdited) {
          d[i] = 255;
          d[i + 1] = 255;
          d[i + 2] = 255;
          d[i + 3] = 255;
          litCount++;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        } else {
          d[i + 3] = 0;
        }
      }
    }
    if (litCount > 100) {
      mctx.putImageData(imgData, 0, 0);
      parsedMasks.set(st.id, {
        canvas: mc,
        normRegion: [
          minX / W,
          minY / H,
          Math.max(0.06, (maxX - minX) / W),
          Math.max(0.06, (maxY - minY) / H),
        ],
        coverage: litCount / (W * H),
      });
    }
  });

  // Tethered feature chip on active edit region
  const activeChip = createTelemetryChip({
    text: steps[0].chip,
    x: 16,
    y: 16,
    align: 'right',
    accent: steps[0].hex,
  });
  activeChip.classList.add('is-visible');
  chipsLayer.appendChild(activeChip);

  const state = {
    value: 0, // continuous 0 .. (steps.length - 1)
    activeLang: 'EN',
  };

  function getStepImg(idx) {
    const st = steps[Math.max(0, Math.min(steps.length - 1, idx))];
    return getAssetImage(`edit.${st.id}`);
  }

  function render() {
    const maxIdx = steps.length - 1;
    const v = Math.max(0, Math.min(maxIdx, state.value));
    const baseIdx = Math.floor(v);
    const nextIdx = Math.min(maxIdx, baseIdx + 1);
    const t = v - baseIdx; // 0..1 wipe progress between baseIdx and nextIdx

    const displayStepIdx = t > 0.12 ? nextIdx : baseIdx;
    const step = steps[displayStepIdx];
    const fromImg = getStepImg(baseIdx);
    const toImg = getStepImg(nextIdx);
    const parsedMask = nextIdx > baseIdx ? parsedMasks.get(steps[nextIdx].id) : parsedMasks.get(step.id);

    ctx.clearRect(0, 0, W, H);

    // Draw base frame
    if (fromImg) {
      ctx.drawImage(fromImg, 0, 0, W, H);
    }

    // If transitioning to nextIdx, draw pixel-exact masked wipe revealed left-to-right outlined in target hex
    if (nextIdx > baseIdx && t > 0.001 && toImg) {
      const nextStep = steps[nextIdx];
      const region = parsedMask?.normRegion || nextStep.maskRegion || [0.14, 0.14, 0.72, 0.72];
      const bx = region[0] * W;
      const by = region[1] * H;
      const bw = region[2] * W;
      const bh = region[3] * H;
      const wipeX = parsedMask && parsedMask.coverage < 0.75 ? bx + bw * t : W * t;

      if (t >= 0.995) {
        ctx.drawImage(toImg, 0, 0, W, H);
      } else {
        bctx.clearRect(0, 0, W, H);
        bctx.save();
        if (parsedMask && parsedMask.coverage < 0.85) {
          // Reveal ONLY the real NB3 mask pixels inside the wipe window
          bctx.beginPath();
          bctx.rect(0, 0, wipeX, H);
          bctx.clip();
          bctx.drawImage(parsedMask.canvas, 0, 0);
          bctx.globalCompositeOperation = 'source-in';
          bctx.drawImage(toImg, 0, 0, W, H);
        } else {
          bctx.beginPath();
          bctx.rect(0, 0, wipeX, H);
          bctx.clip();
          bctx.drawImage(toImg, 0, 0, W, H);
        }
        bctx.restore();

        ctx.drawImage(buf, 0, 0);

        // Outline edited region & leading wipe laser in target hex
        ctx.save();
        ctx.strokeStyle = nextStep.hex || '#00C2A8';
        ctx.lineWidth = 3.5;
        ctx.strokeRect(bx, by, bw, bh);

        ctx.beginPath();
        ctx.moveTo(wipeX, Math.max(0, by - 24));
        ctx.lineTo(wipeX, Math.min(H, by + bh + 24));
        ctx.lineWidth = 3;
        ctx.stroke();

        // Crisp corner registration brackets around edited mask zone
        const tick = 18;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(bx, by + tick); ctx.lineTo(bx, by); ctx.lineTo(bx + tick, by);
        ctx.moveTo(bx + bw - tick, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + tick);
        ctx.moveTo(bx, by + bh - tick); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + tick, by + bh);
        ctx.moveTo(bx + bw - tick, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - tick);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Update tethered telemetry chip cleanly above active mask region so it never covers edited lettering
    const chipRegion = parsedMask?.normRegion || step.maskRegion || [0.16, 0.16, 0.4];
    const chipX = Math.min(62, Math.max(12, (chipRegion[0] + chipRegion[2] * 0.5) * 100));
    const chipY = Math.min(72, Math.max(7, chipRegion[1] * 100 - 4));
    updateTelemetryChip(activeChip, {
      text: step.chip,
      x: chipX,
      y: chipY,
      accent: step.hex || 'var(--hex-lock)',
      visible: true,
    });

    // Update "% PIXELS UNTOUCHED" badge
    const pct = Number(step.untouchedPct ?? 92);
    const untouchedStr =
      pct < 5
        ? 'GEOMETRY LOCKED · FULL RELIGHT'
        : `${pct.toFixed(1)}% PIXELS UNTOUCHED`;
    if (untouchedEl.textContent !== untouchedStr) {
      untouchedEl.textContent = untouchedStr;
    }

    // Kinetic typed prompt readout (reveals cleanly with wipe progress)
    const fullPrompt = step.prompt || '';
    const revealFrac = t > 0.01 && t < 0.99 ? Math.min(1, t * 1.45) : 1;
    const chars = Math.max(1, Math.round(fullPrompt.length * revealFrac));
    promptTextEl.textContent = fullPrompt.slice(0, chars);
    promptSwatch.style.backgroundColor = step.hex || '#00C2A8';

    // Sync controls
    if (scrubber) {
      const sv = Math.round(v * 100);
      if (Number(scrubber.value) !== sv) scrubber.value = String(sv);
    }
    if (scrubberStepEl) {
      scrubberStepEl.textContent = `${displayStepIdx} / ${maxIdx}`;
    }
    stepBtns.forEach((btn, idx) => {
      const isCurrent = idx === displayStepIdx;
      btn.classList.toggle('is-active', isCurrent);
      btn.setAttribute('aria-selected', String(isCurrent));
    });
  }

  function setValue(val) {
    state.value = Math.max(0, Math.min(steps.length - 1, val));
    render();
  }

  function goToStep(stepIdx, { instant = false, silent = false } = {}) {
    const target = Math.max(0, Math.min(steps.length - 1, stepIdx));
    gsap.killTweensOf(state, 'value');
    if (instant) {
      state.value = target;
      render();
      return;
    }
    if (!silent) {
      const isTranslation = target === 3 || target === 4;
      emitSfx(isTranslation ? 'morph' : 'wipe', { act: 'edits', step: target });
    }
    // Start wipe cleanly from previous step if jumping forward
    if (Math.abs(target - state.value) > 1.1) {
      state.value = Math.max(0, target - 1);
    }
    gsap.to(state, {
      value: target,
      duration: 0.36,
      ease: 'power3.out',
      onUpdate: render,
    });
  }

  function setLanguage(code, { syncMain = true, silent = false } = {}) {
    const lang = languages.find((l) => l.code === code) || languages[0];
    state.activeLang = lang.code;
    langBtns.forEach((btn) => {
      const active = btn.dataset.lang === lang.code;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const nextSrc = getAssetSrc(`sign.${lang.code}`);
    if (langImg) {
      langImg.classList.remove('is-morphing');
      void langImg.offsetWidth;
      langImg.src = nextSrc;
      langImg.classList.add('is-morphing');
    }
    if (langCaption) {
      langCaption.textContent = lang.chip;
    }
    if (!silent) {
      emitSfx('morph', { act: 'edits' });
    }
    if (syncMain && typeof lang.stepIndex === 'number' && lang.stepIndex < steps.length) {
      goToStep(lang.stepIndex, { silent: true });
    }
  }

  if (!isDemo) {
    stepBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        goToStep(Number(btn.dataset.step));
      });
    });

    scrubber.addEventListener('input', (e) => {
      gsap.killTweensOf(state, 'value');
      setValue(Number(e.target.value) / 100);
    });

    langBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        setLanguage(btn.dataset.lang);
      });
    });
  }

  render();

  return {
    id: 'editchain',
    section,
    setValue,
    goToStep,
    setLanguage,
    render,
    getState: () => ({ value: state.value, activeLang: state.activeLang }),
    destroy() {},
  };
}
