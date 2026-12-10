/**
 * UNFLATTEN — Entry Point
 *
 * Bundles Fontsource typography locally (zero runtime CDN requests),
 * hydrates the v2 asset contract, preloads + decodes every image,
 * and mounts either:
 *   1. Frame-locked 120 BPM Demo Mode (?demo=1 or /demo)
 *   2. Interactive 5-Act Scroll Showcase + Finale
 *
 * Exposes window.__show = { ready, duration, seek, scrollTo, chapter, pointer, action, getState }
 */

import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';

import './styles/tokens.css';
import './styles/base.css';
import './styles/acts.css';

import gsap from 'gsap';
import { DEMO_DURATION } from './audio/beatMap.js';
import { ACT_COPY, BRAND } from './config/contract.js';
import { getAssetSrc, isAssetLoadedFromDisk, preloadAllAssets } from './core/assetLoader.js';
import { initCustomCursor } from './core/cursor.js';
import { mountGrainOverlay } from './core/grain.js';
import { createScrollEngine } from './core/scrollEngine.js';
import {
  emitSfx,
  isAudioMuted,
  onAudioStateChange,
  setAudioAct,
  toggleAudioMute,
} from './core/sfx.js';

import { createSplitAct } from './acts/split.js';
import { createLiftAct } from './acts/lift.js';
import { createRelightAct } from './acts/relight.js';
import { createEditChainAct } from './acts/editchain.js';
import { createMojiAct } from './acts/moji.js';
import { createFinaleAct } from './acts/finale.js';
import { mountDemoDirector } from './demo/demoDirector.js';

const params = new URLSearchParams(window.location.search);
const isDemoMode =
  params.get('demo') === '1' ||
  params.get('demo') === 'true' ||
  window.location.pathname.replace(/\/+$/, '') === '/demo';

const initialDemoTime = Number(params.get('t') || 0);

// Alternate cut: /?demo=opus&t=<sec>. Fully separate module, loaded only on that route.
const isOpusMode = params.get('demo') === 'opus';

// Create a deferred ready promise exposed immediately on window.__show
let resolveReady;
const readyPromise = new Promise((resolve) => {
  resolveReady = resolve;
});

const showApi = {
  ready: readyPromise,
  duration: DEMO_DURATION,
  isDemo: isDemoMode,
  seek: () => 0,
  scrollTo: (y) => window.scrollTo(0, y),
  chapter: () => {},
  pointer: () => {},
  action: () => false,
  getState: () => ({}),
};

window.__show = showApi;

function buildHeader(navItems, onJump) {
  const hasSoundIcon = isAssetLoadedFromDisk('icon.sound');
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `
    <a href="#act-split" class="site-header__brand">${BRAND.name}</a>
    <nav class="site-header__nav" aria-label="Showcase acts">
      ${navItems
        .map(
          (item, i) => `
          <button
            type="button"
            class="site-header__link ${i === 0 ? 'is-active' : ''}"
            data-act="${item.id}"
            data-idx="${i}"
          >${item.navLabel}</button>
        `
        )
        .join('')}
    </nav>
    <div class="site-header__actions">
      <button type="button" class="audio-toggle" aria-pressed="false" aria-label="Toggle synthesized audio">
        ${hasSoundIcon ? `<img class="audio-toggle__icon" src="${getAssetSrc('icon.sound')}" alt="" aria-hidden="true" />` : ''}
        <span class="audio-toggle__label">Sound off</span>
      </button>
    </div>
  `;

  const brandLink = header.querySelector('.site-header__brand');
  brandLink.addEventListener('click', (e) => {
    e.preventDefault();
    onJump(0);
  });

  const navBtns = Array.from(header.querySelectorAll('.site-header__link'));
  navBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      emitSfx('tick');
      onJump(Number(btn.dataset.idx));
    });
  });

  const audioBtn = header.querySelector('.audio-toggle');
  const audioLabel = header.querySelector('.audio-toggle__label');

  function syncAudioUi(muted) {
    audioBtn.setAttribute('aria-pressed', String(!muted));
    audioLabel.textContent = muted ? 'Sound off' : 'Sound on';
  }

  audioBtn.addEventListener('click', async () => {
    const nextMuted = await toggleAudioMute();
    syncAudioUi(nextMuted);
    if (!nextMuted) emitSfx('tick');
  });

  onAudioStateChange(({ muted }) => syncAudioUi(muted));
  syncAudioUi(isAudioMuted());

  function setActiveAct(actId) {
    navBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.act === actId);
    });
  }

  return { header, setActiveAct };
}

function runQuickIntro() {
  // Opening frame must land immediately in sunlit daylight with zero opaque curtain blocking y = 0.
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion || isDemoMode) return;
  const wordmark = document.querySelector('.split-wordmark');
  if (wordmark) {
    gsap.fromTo(
      wordmark,
      { y: 14, scale: 0.97 },
      { y: 0, scale: 1, duration: 0.42, ease: 'power3.out', clearProps: 'transform' }
    );
  }
}

async function boot() {
  const root = document.getElementById('app');
  if (!root) return;

  if (isOpusMode) {
    const [{ mountOpusDirector }] = await Promise.all([
      import('./demo/demoDirectorOpus.js'),
      import('./audio/opusTrack.js'),
    ]);
    const director = await mountOpusDirector({ root, initialTime: initialDemoTime });
    Object.assign(showApi, {
      isDemo: true,
      seek: director.seek,
      duration: director.duration,
      getState: director.getState,
      setSamples: director.setSamples,
      play: director.play,
    });
    resolveReady({ mode: 'demo-opus' });
    return;
  }

  // Explicitly preload ALL bundled Fontsource faces (including hidden /demo faces + Cyrillic) + decode every NB3 asset
  const loadFonts = document.fonts
    ? Promise.all([
        document.fonts.load('400 16px "Space Grotesk"'),
        document.fonts.load('500 16px "Space Grotesk"'),
        document.fonts.load('700 48px "Space Grotesk"'),
        document.fonts.load('500 16px "JetBrains Mono"'),
        document.fonts.load('700 16px "JetBrains Mono"'),
        document.fonts.load('700 16px "JetBrains Mono"', 'Українська'),
      ]).then(() => document.fonts.ready)
    : Promise.resolve();

  const [, assetReport] = await Promise.all([loadFonts, preloadAllAssets()]);

  // Bind decoded NB3 paper & grain textures after preload
  mountGrainOverlay();

  if (isDemoMode) {
    const director = mountDemoDirector({ root, initialTime: initialDemoTime });
    showApi.seek = (sec) => director.seek(sec);
    showApi.duration = director.duration;
    showApi.getState = () => ({ ...director.getState(), assets: assetReport });
    showApi.chapter = (idx) => {
      const starts = [0, 3, 8, 14, 22, 28, 34];
      director.seek(starts[Math.max(0, Math.min(starts.length - 1, idx))] ?? 0);
    };
    resolveReady({ mode: 'demo', assets: assetReport });
    return;
  }

  // --- Interactive 5-Act Scroll Experience ---
  const navOrder = [
    ACT_COPY.split,
    ACT_COPY.lift,
    ACT_COPY.relight,
    ACT_COPY.editchain,
    ACT_COPY.moji,
    ACT_COPY.finale,
  ];

  root.innerHTML = '';
  const main = document.createElement('main');
  main.className = 'showcase-main';

  let scrollEngine = null;
  let acts = [];

  const { header, setActiveAct } = buildHeader(navOrder, (idx) => {
    const target = acts[idx];
    if (target && scrollEngine) {
      scrollEngine.scrollToElement(target.section, false);
    }
  });

  document.body.prepend(header);
  root.appendChild(main);

  const splitAct = createSplitAct({
    container: main,
    onExploreClick: () => {
      if (acts[1] && scrollEngine) {
        scrollEngine.scrollToElement(acts[1].section, false);
      }
    },
  });
  const liftAct = createLiftAct({ container: main });
  const relightAct = createRelightAct({ container: main });
  const editAct = createEditChainAct({ container: main });
  const mojiAct = createMojiAct({ container: main });
  const finaleAct = createFinaleAct({
    container: main,
    onBackToTop: () => scrollEngine?.scrollToY(0, false),
  });

  acts = [splitAct, liftAct, relightAct, editAct, mojiAct, finaleAct];

  const cursor = initCustomCursor();

  scrollEngine = createScrollEngine({
    onActChange: (actId, idx) => {
      setActiveAct(actId);
      const audioAct = navOrder[idx]?.audioAct || 'split';
      setAudioAct(audioAct);
    },
    onScroll: (scrollY) => {
      document.body.classList.toggle('is-scrolled', scrollY > 36);
    },
  });

  scrollEngine.registerActTriggers(acts);

  // Wire programmatic window.__show control surface for interactive QA & scripting
  showApi.scrollTo = (y) => scrollEngine.scrollToY(y, true);
  showApi.chapter = (i) => {
    const target = acts[Math.max(0, Math.min(acts.length - 1, Number(i) || 0))];
    if (target) scrollEngine.scrollToElement(target.section, true);
  };
  showApi.pointer = (x, y) => {
    const nx = x <= 1 && x >= -1 ? x : (x / window.innerWidth) * 2 - 1;
    const ny = y <= 1 && y >= -1 ? y : (y / window.innerHeight) * 2 - 1;
    splitAct.setPointer(nx, ny, true);
    relightAct.setLamp((nx + 1) * 0.5, (ny + 1) * 0.5);
    cursor.setPosition((nx + 1) * 0.5 * window.innerWidth, (ny + 1) * 0.5 * window.innerHeight, true);
  };
  showApi.seek = (t) => {
    // Allow seeking interactive timeline smoothly across total page height
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const frac = Math.max(0, Math.min(1, Number(t) / DEMO_DURATION));
    scrollEngine.scrollToY(frac * maxScroll, true);
    return frac;
  };
  showApi.action = (name, ...args) => {
    switch (name) {
      case 'split':
        splitAct.setExplode(Number(args[0] ?? 1));
        return true;
      case 'lift':
        return liftAct.liftObject(args[0] || 'moji');
      case 'resetLift':
        liftAct.reset();
        return true;
      case 'relight':
        relightAct.setTimeOfDay(Number(args[0] ?? 1));
        return true;
      case 'xray':
        relightAct.triggerXraySweep();
        return true;
      case 'edit':
        editAct.goToStep(Number(args[0] ?? 1), { instant: Boolean(args[1]) });
        return true;
      case 'lang':
        editAct.setLanguage(args[0] || 'UK');
        return true;
      case 'fling':
        mojiAct.flingNext(Number(args[0] ?? 1));
        return true;
      case 'recompose':
        finaleAct.setProgress(Number(args[0] ?? 1));
        return true;
      default:
        return false;
    }
  };
  showApi.getState = () => ({
    assets: assetReport,
    split: splitAct.getState(),
    lifted: liftAct.getLiftedIds(),
    relight: relightAct.getState(),
    edit: editAct.getState(),
    moji: mojiAct.getState(),
  });

  runQuickIntro();
  resolveReady({ mode: 'interactive', assets: assetReport });
}

boot().catch((err) => {
  console.error('UNFLATTEN boot failed:', err);
  resolveReady({ mode: isDemoMode ? 'demo' : 'interactive', error: String(err) });
});
