/**
 * NB3 Tactile Paper & Grain Surface Binder (NANO BANANA MAXIMUM)
 *
 * Binds worker-art's NB3 tileable cotton paper (surfaces/paper-bg.webp) and
 * letterpress grain (surfaces/paper-grain.webp) to CSS custom properties —
 * zero inline SVG or procedural noise textures.
 */

import { getAssetSrc, isAssetLoadedFromDisk } from './assetLoader.js';

export function mountGrainOverlay() {
  const rootStyle = document.documentElement.style;

  if (isAssetLoadedFromDisk('surface.paperBg')) {
    rootStyle.setProperty('--nb3-paper-bg', `url("${getAssetSrc('surface.paperBg')}")`);
  }
  if (isAssetLoadedFromDisk('surface.paperGrain')) {
    rootStyle.setProperty('--nb3-paper-grain', `url("${getAssetSrc('surface.paperGrain')}")`);
  }
  if (isAssetLoadedFromDisk('surface.holeHatching')) {
    rootStyle.setProperty('--nb3-hole-hatch', `url("${getAssetSrc('surface.holeHatching')}")`);
  }
  if (isAssetLoadedFromDisk('finale.backdrop')) {
    rootStyle.setProperty('--nb3-finale-bg', `url("${getAssetSrc('finale.backdrop')}")`);
  }

  if (document.querySelector('.riso-grain')) return;
  const el = document.createElement('div');
  el.className = 'riso-grain';
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);
}
