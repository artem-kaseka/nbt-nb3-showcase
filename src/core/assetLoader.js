/**
 * Asset Preloader & Decoder (NANO BANANA MAXIMUM compliant)
 *
 * Hydrates CONTRACT from public/assets/*.json and preloads/decodes every NB3 image.
 * Contains ZERO procedural artwork: if a requested NB3 asset file is not yet on disk,
 * produces only a flat, clearly-marked temporary stub so layouts never break while
 * worker-art generates the real NB3 image.
 */

import { getAllAssetSpecs, hydrateContractFromManifests } from '../config/contract.js';

const imageCache = new Map();
const missingAssets = new Set();

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        // Safe fallback if decode rejects on data URI
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Missing asset ${src}`));
    img.src = src;
  });
}

function buildFlatStub(spec) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(spec.w || 512, 640);
  canvas.height = Math.min(spec.h || 512, 360);
  const ctx = canvas.getContext('2d');

  if (spec.tint === 'transparent') {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  }

  ctx.fillStyle = spec.tint || '#EBE4D3';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = spec.tint === '#14151A' ? 'rgba(246, 241, 228, 0.45)' : 'rgba(20, 21, 26, 0.45)';
  ctx.font = '700 14px monospace';
  ctx.fillText(`TEMP NB3 PLACEHOLDER: ${spec.src}`, 16, canvas.height - 16);
  return canvas.toDataURL('image/png');
}

export async function preloadAllAssets() {
  await hydrateContractFromManifests();
  const specs = getAllAssetSpecs();

  // First pass: load all assets directly from disk
  await Promise.all(
    specs.map(async (spec) => {
      try {
        const img = await loadImageElement(spec.src);
        imageCache.set(spec.key, img);
      } catch {
        missingAssets.add(spec.key);
      }
    })
  );

  // Second pass: resolve missing assets (use fallbackKey if present, else flat stub)
  await Promise.all(
    specs.map(async (spec) => {
      if (!missingAssets.has(spec.key)) return;
      if (spec.fallbackKey && imageCache.has(spec.fallbackKey)) {
        imageCache.set(spec.key, imageCache.get(spec.fallbackKey));
        return;
      }
      const stubUrl = buildFlatStub(spec);
      const stubImg = await loadImageElement(stubUrl);
      imageCache.set(spec.key, stubImg);
    })
  );

  return {
    total: specs.length,
    loadedFromDisk: specs.length - missingAssets.size,
    missingFromDisk: Array.from(missingAssets),
  };
}

export function getAssetImage(key) {
  return imageCache.get(key) || null;
}

export function getAssetSrc(key) {
  const img = imageCache.get(key);
  return img ? img.src : '';
}

export function isAssetLoadedFromDisk(key) {
  return imageCache.has(key) && !missingAssets.has(key);
}
