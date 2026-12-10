/**
 * Act 5: SAME MOJI (Silhouette-Locked Match-Cuts + Flingable Card Deck)
 *
 * 5 radically different mediums (35mm macro, woodblock print, architectural blueprint,
 * designer vinyl toy, rainy rooftop) locked to Moji's identical silhouette anchor.
 * Interactive pointer drag & fling physics + keyboard navigation + deterministic demo control.
 */

import gsap from 'gsap';
import { ACT_COPY, CONTRACT } from '../config/contract.js';
import { getAssetSrc, isAssetLoadedFromDisk } from '../core/assetLoader.js';
import { emitSfx } from '../core/sfx.js';

export function createMojiAct({ container, isDemo = false }) {
  const section = document.createElement('section');
  section.className = 'act act-moji';
  section.id = 'act-moji';

  const { frames, anchor } = CONTRACT.characterMeta;

  section.innerHTML = `
    <div class="act-shell">
      <div class="act-header">
        <h2 class="act-heading">${ACT_COPY.moji.title}</h2>
        <div class="act-header__side">
          <p class="act-body">${ACT_COPY.moji.body}</p>
        </div>
      </div>

      <div class="moji-layout">
        <div class="moji-deck-stage" data-cursor="pointer" data-cursor-label="FLING">
          <div class="moji-crosshair" style="--anchor-x: ${(anchor.x * 100).toFixed(1)}%; --anchor-y: ${(anchor.y * 100).toFixed(1)}%;" aria-hidden="true">
            <span class="moji-crosshair__ring"></span>
            <span class="moji-crosshair__tag">SILHOUETTE LOCK</span>
          </div>
          <div class="moji-deck"></div>
        </div>

        <div class="moji-rail">
          <div class="moji-active-info">
            <h3 class="moji-active-title"></h3>
            <p class="moji-active-caption act-body"></p>
          </div>

          <div class="segmented moji-selector" role="tablist" aria-label="Select Moji visual medium">
            ${frames
              .map(
                (f, i) => `
                <button
                  type="button"
                  role="tab"
                  class="segmented__item moji-sel-btn ${i === 0 ? 'is-active' : ''}"
                  aria-selected="${i === 0 ? 'true' : 'false'}"
                  data-idx="${i}"
                >${String(i + 1)}</button>
              `
              )
              .join('')}
          </div>

          <button type="button" class="btn-primary moji-next-btn">Fling next frame</button>
        </div>
      </div>
    </div>
  `;

  container.appendChild(section);

  const deckEl = section.querySelector('.moji-deck');
  const crosshairEl = section.querySelector('.moji-crosshair');
  const activeChipEl = section.querySelector('.moji-active-chip');
  const activeTitleEl = section.querySelector('.moji-active-title');
  const activeCaptionEl = section.querySelector('.moji-active-caption');
  const selBtns = Array.from(section.querySelectorAll('.moji-sel-btn'));
  const nextBtn = section.querySelector('.moji-next-btn');

  // Build stacked cards with NB3 perforated ticket frame (cards/card-frame.png) & card-back.webp
  const hasCardFrame = isAssetLoadedFromDisk('card.frame');
  const hasCardBack = isAssetLoadedFromDisk('card.back');

  const cardEls = frames.map((frame, i) => {
    const card = document.createElement('article');
    card.className = 'moji-card';
    card.dataset.idx = String(i);
    if (hasCardBack) {
      card.style.backgroundImage = `url("${getAssetSrc('card.back')}")`;
    }
    card.innerHTML = `
      <img class="moji-card__art" src="${getAssetSrc(`moji.${frame.id}`)}" alt="Moji in ${frame.title}" draggable="false" />
      ${hasCardFrame ? `<img class="moji-card__frame" src="${getAssetSrc('card.frame')}" alt="" aria-hidden="true" draggable="false" />` : ''}
      <div class="moji-card__footer">
        <span class="moji-card__chip" style="border-left-color: ${frame.accentHex}">${frame.chip}</span>
      </div>
    `;
    deckEl.appendChild(card);
    return card;
  });

  const state = {
    activeIdx: 0,
    flingOffset: 0, // 0 = centered, >0 = flinging out top card
    flingDir: 1,
    crosshairFlash: 0,
  };

  function layoutDeck() {
    const n = frames.length;
    const active = ((state.activeIdx % n) + n) % n;

    cardEls.forEach((card, i) => {
      const rel = (i - active + n) % n;
      const zIndex = n - rel;
      card.style.zIndex = String(zIndex);

      if (rel === 0) {
        const dx = state.flingOffset * state.flingDir * 560;
        const dy = -Math.sin(state.flingOffset * Math.PI) * 32;
        const rot = state.flingOffset * state.flingDir * 18;
        const opacity = Math.max(0, 1 - state.flingOffset * 1.15);
        card.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(1)`;
        card.style.opacity = opacity.toFixed(3);
      } else {
        // Fan neatly behind the top card so every frame peeks cleanly
        const step = Math.max(0, rel - state.flingOffset);
        const shiftX = step * 18 * (rel % 2 === 0 ? -1 : 1);
        const shiftY = step * 10;
        const scale = Math.max(0.84, 1 - step * 0.045);
        const rot = step * 2.2 * (rel % 2 === 0 ? -1 : 1);
        const opacity = rel >= 4 ? 0.5 : 1;
        card.style.transform = `translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        card.style.opacity = opacity.toFixed(3);
      }
    });

    const f = frames[active];
    if (activeChipEl) {
      activeChipEl.textContent = f.chip;
      activeChipEl.style.borderLeftColor = f.accentHex;
    }
    if (activeTitleEl) activeTitleEl.textContent = f.title;
    if (activeCaptionEl) activeCaptionEl.textContent = f.caption;

    selBtns.forEach((btn, i) => {
      const isAct = i === active;
      btn.classList.toggle('is-active', isAct);
      btn.setAttribute('aria-selected', String(isAct));
    });

    if (crosshairEl) {
      crosshairEl.style.opacity = Math.max(0.22, state.crosshairFlash).toFixed(3);
    }
  }

  function flashCrosshair() {
    state.crosshairFlash = 1;
    layoutDeck();
    gsap.to(state, {
      crosshairFlash: 0.22,
      duration: 0.32,
      ease: 'power2.out',
      onUpdate: layoutDeck,
    });
  }

  function setFrame(idx, { flingProgress = 0, dir = 1, crosshair = 0.25 } = {}) {
    state.activeIdx = ((idx % frames.length) + frames.length) % frames.length;
    state.flingOffset = Math.max(0, Math.min(1, flingProgress));
    state.flingDir = dir;
    state.crosshairFlash = crosshair;
    layoutDeck();
  }

  function flingNext(dir = 1, { silent = false } = {}) {
    if (!silent) emitSfx('fling', { act: 'moji' });
    gsap.killTweensOf(state, 'flingOffset');
    state.flingDir = dir;
    gsap.to(state, {
      flingOffset: 1,
      duration: 0.24,
      ease: 'power3.in',
      onUpdate: layoutDeck,
      onComplete: () => {
        state.activeIdx = (state.activeIdx + 1) % frames.length;
        state.flingOffset = 0;
        flashCrosshair();
      },
    });
  }

  // Drag / fling pointer interaction
  let dragging = false;
  let startX = 0;
  let lastX = 0;
  let lastTime = 0;
  let velocityX = 0;

  function onPointerDown(e) {
    dragging = true;
    startX = e.clientX;
    lastX = e.clientX;
    lastTime = performance.now();
    velocityX = 0;
    gsap.killTweensOf(state, 'flingOffset');
    deckEl.setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const now = performance.now();
    const dt = Math.max(8, now - lastTime);
    velocityX = (e.clientX - lastX) / dt;
    lastX = e.clientX;
    lastTime = now;

    const dx = e.clientX - startX;
    state.flingDir = dx >= 0 ? 1 : -1;
    state.flingOffset = Math.min(0.95, Math.abs(dx) / 280);
    layoutDeck();
  }

  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 75 || Math.abs(velocityX) > 0.45) {
      flingNext(dx >= 0 ? 1 : -1);
    } else {
      gsap.to(state, {
        flingOffset: 0,
        duration: 0.22,
        ease: 'back.out(1.8)',
        onUpdate: layoutDeck,
      });
    }
  }

  if (!isDemo) {
    deckEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);

    nextBtn.addEventListener('click', () => flingNext(1));

    selBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.idx);
        if (target === state.activeIdx) return;
        emitSfx('fling', { act: 'moji' });
        state.activeIdx = target;
        state.flingOffset = 0;
        flashCrosshair();
      });
    });
  }

  layoutDeck();

  return {
    id: 'moji',
    section,
    setFrame,
    flingNext,
    getState: () => ({
      activeIdx: state.activeIdx,
      flingOffset: state.flingOffset,
      flingDir: state.flingDir,
      crosshairFlash: state.crosshairFlash,
    }),
    destroy() {
      deckEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    },
  };
}
