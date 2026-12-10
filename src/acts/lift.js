/**
 * Act 2: LIFT (Signature Interaction — NEVER CUT)
 *
 * Tap/click ANY object in the flat photograph:
 * 1. Exact RGB pixel hit-test against perception/seg.png
 * 2. Object peels off with live offset drop shadow as a native RGBA cutout
 * 3. Underlying NB3 inpainted hole-fill.webp is revealed in the exact silhouette,
 *    flashed with diagonal Risograph hatching + tethered chip "NEVER IN THE ORIGINAL"
 * 4. Lifted prop drops into an interactive Matter.js physics tray below where you
 *    can grab, throw, and stack cutouts with velocity-mapped bounce SFX.
 */

import gsap from 'gsap';
import Matter from 'matter-js';
import { ACT_COPY, CONTRACT } from '../config/contract.js';
import { getAssetImage, getAssetSrc } from '../core/assetLoader.js';
import { emitSfx } from '../core/sfx.js';
import { createTelemetryChip, updateTelemetryChip } from '../core/telemetry.js';

export function createLiftAct({ container, isDemo = false }) {
  const section = document.createElement('section');
  section.className = 'act act-lift';
  section.id = 'act-lift';

  section.innerHTML = `
    <div class="act-shell">
      <div class="act-header">
        <h2 class="act-heading">${ACT_COPY.lift.title}</h2>
        <div class="act-header__side">
          <p class="act-body">${ACT_COPY.lift.body}</p>
          <div class="lift-toolbar">
            <span class="lift-counter tabular">0 / ${CONTRACT.segMeta.objects.length} lifted</span>
            <button type="button" class="segmented__item lift-reset-btn" aria-label="Reset lifted objects">Reset print</button>
          </div>
        </div>
      </div>

      <div class="lift-stage" data-cursor="lift" data-cursor-label="LIFT">
        <img
          class="lift-hole-fill"
          src="${getAssetSrc('holeFill')}"
          alt="Nano Banana 3 inpainted background revealed behind lifted props"
          draggable="false"
        />
        <canvas class="lift-hatch-canvas" aria-hidden="true"></canvas>
        <canvas class="lift-hero-canvas" aria-label="Interactive flat photo — click any object to lift it off"></canvas>
        <div class="lift-peel-layer" aria-hidden="true"></div>
        <div class="lift-chips-layer"></div>
      </div>

      <div class="lift-tray-wrap">
        <div class="lift-tray-bar">
          <span class="lift-tray-hint"><img class="control-icon" src="${getAssetSrc('icon.peel')}" alt="" aria-hidden="true" />${ACT_COPY.lift.trayHint}</span>
          <div class="lift-quick-pills" role="group" aria-label="Quick lift objects"></div>
        </div>
        <div class="lift-tray" data-cursor="pointer" data-cursor-label="TOSS">
          <canvas class="lift-tray-canvas"></canvas>
        </div>
      </div>
    </div>
  `;

  container.appendChild(section);

  const stageEl = section.querySelector('.lift-stage');
  const heroCanvas = section.querySelector('.lift-hero-canvas');
  const hatchCanvas = section.querySelector('.lift-hatch-canvas');
  const peelLayer = section.querySelector('.lift-peel-layer');
  const chipsLayer = section.querySelector('.lift-chips-layer');
  const counterEl = section.querySelector('.lift-counter');
  const resetBtn = section.querySelector('.lift-reset-btn');
  const quickPillsEl = section.querySelector('.lift-quick-pills');
  const trayEl = section.querySelector('.lift-tray');
  const trayCanvas = section.querySelector('.lift-tray-canvas');

  const objects = CONTRACT.segMeta.objects;
  const liftedSet = new Set();
  const holeChips = new Map();
  let hoveredObj = null;

  // Quick-select segmented buttons for accessibility & mobile ease
  const SHORT_LABELS = {
    moji: 'Moji',
    postbox: 'Postbox',
    'ticket-crate': 'Ticket Crate',
    'soda-can': 'Soda Can',
    'paper-pinwheel': 'Pinwheel',
    'delivery-bike': 'Bike',
    'enamel-sign': 'Shop Sign',
  };
  objects.forEach((obj) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'segmented__item lift-obj-btn';
    btn.dataset.objId = obj.id;
    btn.textContent = SHORT_LABELS[obj.id] || obj.label.split(' ')[0];
    btn.addEventListener('click', () => liftObject(obj.id));
    quickPillsEl.appendChild(btn);
  });

  // Hover chip ("NATIVE RGBA")
  const hoverChip = createTelemetryChip({
    text: ACT_COPY.lift.hoverChip,
    x: 50,
    y: 50,
    align: 'right',
    accent: 'var(--accent)',
  });
  chipsLayer.appendChild(hoverChip);

  // Offscreen segmentation lookup canvas
  const segImg = getAssetImage('perception.seg');
  const heroImg = getAssetImage('hero');
  const segW = segImg?.naturalWidth || 960;
  const segH = segImg?.naturalHeight || 540;

  const segOff = document.createElement('canvas');
  segOff.width = segW;
  segOff.height = segH;
  const segCtx = segOff.getContext('2d', { willReadFrequently: true });
  if (segImg) {
    segCtx.drawImage(segImg, 0, 0, segW, segH);
  }
  let segPixels = null;
  try {
    segPixels = segCtx.getImageData(0, 0, segW, segH).data;
  } catch {
    segPixels = null;
  }

  // Hero & hatch canvases at crisp working resolution (1280x720 for ultra-fast pixel compositing at 60fps)
  const COMP_W = 1280;
  const COMP_H = 720;
  heroCanvas.width = COMP_W;
  heroCanvas.height = COMP_H;
  hatchCanvas.width = COMP_W;
  hatchCanvas.height = COMP_H;
  const heroCtx = heroCanvas.getContext('2d');
  const hatchCtx = hatchCanvas.getContext('2d');

  // Precompute per-object alpha masks at COMP_W x COMP_H from perception/seg.png
  const objMasks = new Map();
  const segScaled = document.createElement('canvas');
  segScaled.width = COMP_W;
  segScaled.height = COMP_H;
  const segScaledCtx = segScaled.getContext('2d', { willReadFrequently: true });
  if (segImg) {
    segScaledCtx.imageSmoothingEnabled = false;
    segScaledCtx.drawImage(segImg, 0, 0, COMP_W, COMP_H);
  }
  const scaledData = segScaledCtx.getImageData(0, 0, COMP_W, COMP_H).data;

  function matchesColor(r, g, b, targetRgb) {
    const dr = Math.abs(r - targetRgb[0]);
    const dg = Math.abs(g - targetRgb[1]);
    const db = Math.abs(b - targetRgb[2]);
    return dr + dg + db <= 42;
  }

  objects.forEach((obj) => {
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = COMP_W;
    maskCanvas.height = COMP_H;
    const mctx = maskCanvas.getContext('2d');
    const imgData = mctx.createImageData(COMP_W, COMP_H);
    const out = imgData.data;
    let matchCount = 0;

    for (let i = 0; i < scaledData.length; i += 4) {
      if (matchesColor(scaledData[i], scaledData[i + 1], scaledData[i + 2], obj.rgb)) {
        out[i] = 255;
        out[i + 1] = 255;
        out[i + 2] = 255;
        out[i + 3] = 255;
        matchCount++;
      }
    }

    if (matchCount > 40) {
      mctx.putImageData(imgData, 0, 0);
    } else {
      // Fallback to crisp rounded bbox mask if seg.png didn't contain this exact RGB
      const [nx, ny, nw, nh] = obj.normBbox;
      mctx.fillStyle = '#ffffff';
      mctx.beginPath();
      mctx.roundRect(nx * COMP_W, ny * COMP_H, nw * COMP_W, nh * COMP_H, 16);
      mctx.fill();
    }
    objMasks.set(obj.id, maskCanvas);
  });

  // Use NB3 tactile hatching texture (surfaces/hole-hatching.webp) — zero procedural stroke patterns
  const hatchImg = getAssetImage('surface.holeHatching');
  const hatchPattern = hatchImg ? hatchCtx.createPattern(hatchImg, 'repeat') : null;

  // Track hatch flash opacity per lifted object
  const hatchFlashAlpha = new Map();

  function renderComposite() {
    heroCtx.clearRect(0, 0, COMP_W, COMP_H);
    if (heroImg) {
      heroCtx.drawImage(heroImg, 0, 0, COMP_W, COMP_H);
    }

    // Punch transparent holes for all lifted objects so hole-fill.webp shows through
    if (liftedSet.size > 0) {
      heroCtx.save();
      heroCtx.globalCompositeOperation = 'destination-out';
      for (const id of liftedSet) {
        const mask = objMasks.get(id);
        if (mask) heroCtx.drawImage(mask, 0, 0);
      }
      heroCtx.restore();
    }

    // Subtle crisp cobalt rim highlight on hovered unlifted object
    if (hoveredObj && !liftedSet.has(hoveredObj.id)) {
      const [nx, ny, nw, nh] = hoveredObj.normBbox;
      heroCtx.save();
      heroCtx.strokeStyle = '#1B4DFF';
      heroCtx.lineWidth = 3;
      heroCtx.setLineDash([8, 6]);
      heroCtx.strokeRect(nx * COMP_W, ny * COMP_H, nw * COMP_W, nh * COMP_H);
      heroCtx.restore();
    }

    // Render NB3 hatching pattern inside active revealed holes
    hatchCtx.clearRect(0, 0, COMP_W, COMP_H);
    for (const [id, alpha] of hatchFlashAlpha.entries()) {
      if (alpha <= 0.01) continue;
      const mask = objMasks.get(id);
      if (!mask) continue;
      hatchCtx.save();
      hatchCtx.globalAlpha = alpha;
      hatchCtx.drawImage(mask, 0, 0);
      hatchCtx.globalCompositeOperation = 'source-in';
      if (hatchPattern) {
        hatchCtx.fillStyle = hatchPattern;
        hatchCtx.fillRect(0, 0, COMP_W, COMP_H);
      } else {
        hatchCtx.fillStyle = 'rgba(255, 59, 47, 0.28)';
        hatchCtx.fillRect(0, 0, COMP_W, COMP_H);
      }
      hatchCtx.restore();
    }
  }

  // Hit-test normalized coordinates (0..1, 0..1) against perception/seg.png
  function hitTestNormalized(nx, ny) {
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return null;
    if (segPixels) {
      const px = Math.min(segW - 1, Math.max(0, Math.floor(nx * segW)));
      const py = Math.min(segH - 1, Math.max(0, Math.floor(ny * segH)));
      const idx = (py * segW + px) * 4;
      const r = segPixels[idx];
      const g = segPixels[idx + 1];
      const b = segPixels[idx + 2];
      if (r + g + b > 12) {
        for (const obj of objects) {
          if (matchesColor(r, g, b, obj.rgb)) {
            return obj;
          }
        }
      }
    }
    // Bbox fallback if pointer is right over an object region
    for (const obj of objects) {
      const [bx, by, bw, bh] = obj.normBbox;
      if (nx >= bx && nx <= bx + bw && ny >= by && ny <= by + bh) {
        return obj;
      }
    }
    return null;
  }

  // --- Matter.js Physics Tray ---
  const trayEngine = Matter.Engine.create({ gravity: { x: 0, y: 1.35 } });
  const trayWorld = trayEngine.world;
  let trayWidth = 960;
  let trayHeight = 200;
  let trayWalls = [];
  const trayBodies = new Map(); // id -> { body, obj, img, w, h }
  let trayRaf = 0;
  let lastBounceAt = 0;

  function resizeTray() {
    const rect = trayEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    trayWidth = Math.max(300, Math.round(rect.width || 960));
    trayHeight = Math.max(150, Math.round(rect.height || 190));
    trayCanvas.width = Math.round(trayWidth * dpr);
    trayCanvas.height = Math.round(trayHeight * dpr);
    trayCanvas.style.width = `${trayWidth}px`;
    trayCanvas.style.height = `${trayHeight}px`;

    // Rebuild boundary walls
    if (trayWalls.length) {
      Matter.Composite.remove(trayWorld, trayWalls);
    }
    const thick = 60;
    trayWalls = [
      Matter.Bodies.rectangle(trayWidth / 2, trayHeight + thick / 2 - 4, trayWidth + 120, thick, { isStatic: true }),
      Matter.Bodies.rectangle(-thick / 2, trayHeight / 2, thick, trayHeight * 3, { isStatic: true }),
      Matter.Bodies.rectangle(trayWidth + thick / 2, trayHeight / 2, thick, trayHeight * 3, { isStatic: true }),
      Matter.Bodies.rectangle(trayWidth / 2, -trayHeight * 1.4, trayWidth + 120, thick, { isStatic: true }),
    ];
    Matter.Composite.add(trayWorld, trayWalls);
  }

  const trayMouse = Matter.Mouse.create(trayCanvas);
  const trayMouseConstraint = Matter.MouseConstraint.create(trayEngine, {
    mouse: trayMouse,
    constraint: { stiffness: 0.22, render: { visible: false } },
  });
  Matter.Composite.add(trayWorld, trayMouseConstraint);

  // Let wheel scroll pass straight through the physics tray
  trayMouse.element.removeEventListener('mousewheel', trayMouse.mousewheel);
  trayMouse.element.removeEventListener('DOMMouseScroll', trayMouse.mousewheel);

  Matter.Events.on(trayEngine, 'collisionStart', (ev) => {
    const now = performance.now();
    if (now - lastBounceAt < 90) return;
    let maxSpeed = 0;
    for (const pair of ev.pairs) {
      const va = pair.bodyA.velocity;
      const vb = pair.bodyB.velocity;
      const spd = Math.hypot(va.x - vb.x, va.y - vb.y);
      if (spd > maxSpeed) maxSpeed = spd;
    }
    if (maxSpeed > 2.2) {
      lastBounceAt = now;
      const vel = Math.min(1, maxSpeed / 14);
      emitSfx('bounce', { act: 'lift', velocity: vel });
    }
  });

  function spawnCutoutInTray(obj, normX = 0.5) {
    if (trayBodies.has(obj.id)) return;
    const img = getAssetImage(`cutout.${obj.id}`);
    const aspect = img && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0.85;
    const h = Math.min(trayHeight * 0.62, 118);
    const w = Math.max(48, Math.min(150, h * aspect));
    const spawnX = Math.max(w * 0.6, Math.min(trayWidth - w * 0.6, normX * trayWidth));

    const body = Matter.Bodies.rectangle(spawnX, -h * 0.35, w * 0.86, h * 0.86, {
      restitution: 0.48,
      friction: 0.42,
      frictionAir: 0.015,
      chamfer: { radius: 8 },
    });
    Matter.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.12);
    Matter.Composite.add(trayWorld, body);
    trayBodies.set(obj.id, { body, obj, img, w, h });
    startTrayLoop();
  }

  const trayBgImg = getAssetImage('surface.physicsTray');

  function renderTray() {
    const ctx = trayCanvas.getContext('2d');
    const dpr = trayCanvas.width / trayWidth;
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, trayWidth, trayHeight);

    // NB3 miniature birch-wood & paper specimen tray backdrop (zero procedural grid)
    if (trayBgImg) {
      ctx.drawImage(trayBgImg, 0, 0, trayWidth, trayHeight);
    }

    for (const item of trayBodies.values()) {
      const { body, img, w, h } = item;
      ctx.save();
      ctx.translate(body.position.x, body.position.y);
      ctx.rotate(body.angle);
      ctx.shadowColor = 'rgba(20, 21, 26, 0.28)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetX = 4;
      ctx.shadowOffsetY = 8;
      if (img) {
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function startTrayLoop() {
    if (isDemo || trayRaf || trayBodies.size === 0) return;
    trayRaf = requestAnimationFrame(stepTray);
  }

  function stopTrayLoop() {
    if (trayRaf) {
      cancelAnimationFrame(trayRaf);
      trayRaf = 0;
    }
  }

  function stepTray() {
    if (isDemo || trayBodies.size === 0) {
      trayRaf = 0;
      renderTray();
      return;
    }
    Matter.Engine.update(trayEngine, 1000 / 60);
    renderTray();
    trayRaf = requestAnimationFrame(stepTray);
  }

  function updateCounter() {
    if (counterEl) {
      counterEl.textContent = `${liftedSet.size} / ${objects.length} lifted`;
    }
    quickPillsEl.querySelectorAll('.lift-obj-btn').forEach((btn) => {
      const isLifted = liftedSet.has(btn.dataset.objId);
      btn.classList.toggle('is-active', isLifted);
      btn.setAttribute('aria-pressed', String(isLifted));
    });
  }

  function liftObject(id, { silent = false, demoProgress = null } = {}) {
    const obj = objects.find((o) => o.id === id);
    if (!obj) return false;
    if (liftedSet.has(id) && demoProgress === null) return false;

    liftedSet.add(id);
    updateCounter();

    const [nx, ny, nw, nh] = obj.normBbox;
    const cx = (nx + nw * 0.5) * 100;
    const cy = (ny + nh * 0.45) * 100;

    // Tether "NEVER IN THE ORIGINAL" chip onto the revealed inpainted hole
    let holeChip = holeChips.get(id);
    if (!holeChip) {
      holeChip = createTelemetryChip({
        text: ACT_COPY.lift.holeChip,
        x: Math.min(72, Math.max(8, cx)),
        y: Math.min(84, Math.max(14, cy)),
        align: cx > 55 ? 'left' : 'right',
        accent: 'var(--secondary)',
      });
      chipsLayer.appendChild(holeChip);
      holeChips.set(id, holeChip);
    }
    holeChip.classList.add('is-visible');

    // Hatching flash
    hatchFlashAlpha.set(id, 0.92);
    renderComposite();

    if (!silent) {
      emitSfx('lift', { act: 'lift' });
      setTimeout(() => emitSfx('hatch', { act: 'lift' }), 110);
    }

    // Spawn peel cutout animation from exact bbox down toward physics tray
    const peelEl = document.createElement('div');
    peelEl.className = 'lift-peel-cutout';
    peelEl.style.left = `${nx * 100}%`;
    peelEl.style.top = `${ny * 100}%`;
    peelEl.style.width = `${nw * 100}%`;
    peelEl.style.height = `${nh * 100}%`;
    peelEl.innerHTML = `<img src="${getAssetSrc(`cutout.${obj.id}`)}" alt="${obj.label}" draggable="false" />`;
    peelLayer.appendChild(peelEl);

    if (demoProgress !== null) {
      // Deterministic single-frame state for demo scrubbing
      peelEl.remove();
      return true;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        peelEl.remove();
        spawnCutoutInTray(obj, nx + nw * 0.5);
      },
    });
    tl.to(peelEl, {
      y: -26,
      scale: 1.09,
      rotation: nx > 0.5 ? 5 : -5,
      filter: 'drop-shadow(14px 26px 18px rgba(20,21,26,0.34))',
      duration: 0.22,
      ease: 'power3.out',
    }).to(peelEl, {
      y: 260,
      scale: 0.72,
      opacity: 0,
      rotation: nx > 0.5 ? 16 : -16,
      duration: 0.34,
      ease: 'power2.in',
    });

    // Settle hatching from flash down to subtle persistent proof overlay
    const hatchProxy = { a: 0.92 };
    gsap.to(hatchProxy, {
      a: 0.28,
      duration: 0.65,
      ease: 'power2.out',
      onUpdate: () => {
        hatchFlashAlpha.set(id, hatchProxy.a);
        renderComposite();
      },
    });

    return true;
  }

  function reset({ silent = false } = {}) {
    liftedSet.clear();
    hatchFlashAlpha.clear();
    peelLayer.innerHTML = '';
    for (const chip of holeChips.values()) {
      chip.remove();
    }
    holeChips.clear();
    for (const { body } of trayBodies.values()) {
      Matter.Composite.remove(trayWorld, body);
    }
    trayBodies.clear();
    stopTrayLoop();
    updateCounter();
    renderComposite();
    renderTray();
    if (!silent) emitSfx('recompose', { act: 'lift' });
  }

  // Interactive pointer handlers
  function getNormCoords(e) {
    const rect = heroCanvas.getBoundingClientRect();
    return {
      nx: (e.clientX - rect.left) / rect.width,
      ny: (e.clientY - rect.top) / rect.height,
    };
  }

  function onStageMove(e) {
    const { nx, ny } = getNormCoords(e);
    const hit = hitTestNormalized(nx, ny);
    if (hit !== hoveredObj) {
      hoveredObj = hit;
      renderComposite();
    }
    if (hit && !liftedSet.has(hit.id)) {
      const [bx, by, bw] = hit.normBbox;
      updateTelemetryChip(hoverChip, {
        text: `${hit.chip} · ${hit.label.toUpperCase()}`,
        x: Math.min(68, Math.max(8, (bx + bw * 0.5) * 100)),
        y: Math.max(10, by * 100 - 3),
        visible: true,
      });
    } else {
      updateTelemetryChip(hoverChip, { visible: false });
    }
  }

  function onStageLeave() {
    hoveredObj = null;
    updateTelemetryChip(hoverChip, { visible: false });
    renderComposite();
  }

  function onStageClick(e) {
    const { nx, ny } = getNormCoords(e);
    const hit = hitTestNormalized(nx, ny);
    if (hit && !liftedSet.has(hit.id)) {
      updateTelemetryChip(hoverChip, { visible: false });
      liftObject(hit.id);
    }
  }

  if (!isDemo) {
    heroCanvas.addEventListener('pointermove', onStageMove, { passive: true });
    heroCanvas.addEventListener('pointerleave', onStageLeave, { passive: true });
    heroCanvas.addEventListener('click', onStageClick);
    resetBtn.addEventListener('click', () => reset());

    const ro = new ResizeObserver(() => {
      resizeTray();
      renderTray();
    });
    ro.observe(trayEl);
    resizeTray();
    renderTray();
  }

  renderComposite();

  return {
    id: 'lift',
    section,
    liftObject,
    reset,
    hitTestNormalized,
    getLiftedIds: () => Array.from(liftedSet),
    destroy() {
      cancelAnimationFrame(trayRaf);
      heroCanvas.removeEventListener('pointermove', onStageMove);
      heroCanvas.removeEventListener('pointerleave', onStageLeave);
      heroCanvas.removeEventListener('click', onStageClick);
    },
  };
}
