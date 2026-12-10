/**
 * FINALE — Cutouts Fall Back In & Recompose the Flat Hero + Verbatim Credits
 *
 * Every lifted cutout and layer arcs back into exact alignment over hole-fill.webp,
 * snapping flat into the unified hero postcard, followed by the final lockup:
 * "ONE IMAGE. NO LONGER FLAT."
 * "Every image: Nano Banana 3. Every motion: Gemini 4 Neon."
 */

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ACT_COPY, CONTRACT } from '../config/contract.js';
import { getAssetSrc, isAssetLoadedFromDisk } from '../core/assetLoader.js';
import { emitSfx } from '../core/sfx.js';

gsap.registerPlugin(ScrollTrigger);

export function createFinaleAct({ container, onBackToTop, isDemo = false }) {
  const section = document.createElement('section');
  section.className = 'act act-finale';
  section.id = 'act-finale';

  const objects = CONTRACT.segMeta.objects;

  const hasStamp = isAssetLoadedFromDisk('icon.stampMoji');
  const hasFinaleBg = isAssetLoadedFromDisk('finale.backdrop');

  section.innerHTML = `
    <div class="act-shell finale-shell">
      <div class="finale-stage">
        <img
          class="finale-hole-bg"
          src="${getAssetSrc('holeFill')}"
          alt="Inpainted background awaiting recomposed props"
          draggable="false"
        />
        <div class="finale-cutouts"></div>
        <img
          class="finale-hero-flat"
          src="${getAssetSrc('hero')}"
          alt="The Folded City fully recomposed flat master photograph"
          draggable="false"
        />
        <div class="finale-stamp">RECOMPOSED · 1 IMAGE</div>
      </div>

      <div class="finale-lockup ${hasFinaleBg ? 'has-nb3-backdrop' : ''}">
        ${hasStamp ? `<img class="finale-passport-stamp" src="${getAssetSrc('icon.stampMoji')}" alt="Moji passport stamp" draggable="false" />` : ''}
        <h2 class="finale-thesis">${ACT_COPY.finale.recomposeLine}</h2>
        <p class="finale-credits">${ACT_COPY.finale.creditLine}</p>
        <div class="finale-actions">
          <button type="button" class="btn-primary finale-top-btn">Replay from top</button>
        </div>
      </div>
    </div>
  `;

  container.appendChild(section);

  const cutoutsWrap = section.querySelector('.finale-cutouts');
  const heroFlatEl = section.querySelector('.finale-hero-flat');
  const stampEl = section.querySelector('.finale-stamp');
  const lockupEl = section.querySelector('.finale-lockup');
  const topBtn = section.querySelector('.finale-top-btn');

  // Create positioned cutout elements with deterministic scattered starting offsets
  const scatterOffsets = [
    { dx: -160, dy: -220, rot: -18 },
    { dx: 180, dy: -190, rot: 14 },
    { dx: 110, dy: -250, rot: -11 },
    { dx: -210, dy: -130, rot: 22 },
    { dx: 40, dy: -260, rot: -15 },
    { dx: 220, dy: -150, rot: 19 },
    { dx: -90, dy: -210, rot: -9 },
  ];

  const cutoutItems = objects.map((obj, i) => {
    const [nx, ny, nw, nh] = obj.normBbox;
    const el = document.createElement('div');
    el.className = 'finale-cutout';
    el.style.left = `${nx * 100}%`;
    el.style.top = `${ny * 100}%`;
    el.style.width = `${nw * 100}%`;
    el.style.height = `${nh * 100}%`;
    el.innerHTML = `<img src="${getAssetSrc(`cutout.${obj.id}`)}" alt="${obj.label}" draggable="false" />`;
    cutoutsWrap.appendChild(el);
    return { el, scatter: scatterOffsets[i % scatterOffsets.length], idx: i };
  });

  let recomposedPlayed = false;

  /**
   * progress: 0.0 = cutouts hovering/scattered, 0.7 = all snapped into place, 1.0 = flat hero + lockup
   */
  function setProgress(p, { silent = false } = {}) {
    const clamped = Math.max(0, Math.min(1, p));

    cutoutItems.forEach(({ el, scatter, idx }) => {
      const start = idx * 0.065;
      const span = 0.34;
      const local = Math.max(0, Math.min(1, (clamped - start) / span));
      // Fast snap ease-out
      const ease = 1 - Math.pow(1 - local, 3);
      const inv = 1 - ease;
      const tx = scatter.dx * inv;
      const ty = scatter.dy * inv;
      const rot = scatter.rot * inv;
      const scale = 1 + 0.16 * inv;
      el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      el.style.opacity = clamped > 0.86 ? '0' : '1';
    });

    const flatAlpha = Math.max(0, Math.min(1, (clamped - 0.72) / 0.16));
    heroFlatEl.style.opacity = flatAlpha.toFixed(3);

    const locked = clamped >= 0.84;
    stampEl.classList.toggle('is-visible', locked);
    lockupEl.classList.toggle('is-visible', clamped >= 0.78);

    if (locked && !recomposedPlayed) {
      recomposedPlayed = true;
      if (!silent) emitSfx('recompose', { act: 'finale' });
    } else if (clamped < 0.4) {
      recomposedPlayed = false;
    }
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!isDemo) {
    topBtn.addEventListener('click', () => {
      emitSfx('tick', { act: 'finale' });
      onBackToTop?.();
    });

    if (reducedMotion) {
      setProgress(1, { silent: true });
    } else {
      setProgress(0.15, { silent: true });
      ScrollTrigger.create({
        trigger: section,
        start: 'top 78%',
        end: 'center 42%',
        scrub: 0.35,
        onUpdate: (self) => setProgress(self.progress),
      });
    }
  } else {
    setProgress(0, { silent: true });
  }

  return {
    id: 'finale',
    section,
    setProgress,
    destroy() {},
  };
}
