/**
 * Custom Precision Reticle / Lantern Cursor
 * Desktop fine-pointer only; hidden on touch and respects prefers-reduced-motion.
 */

export function initCustomCursor() {
  const isFinePointer = window.matchMedia('(pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isFinePointer || reducedMotion) {
    return { setPosition() {}, setMode() {}, destroy() {} };
  }

  const el = document.createElement('div');
  el.className = 'custom-cursor';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <span class="custom-cursor__ring"></span>
    <span class="custom-cursor__dot"></span>
    <span class="custom-cursor__label"></span>
  `;
  document.body.appendChild(el);
  document.documentElement.classList.add('has-custom-cursor');

  let tx = -100;
  let ty = -100;
  let cx = -100;
  let cy = -100;
  let rafId = 0;
  let visible = false;

  const labelEl = el.querySelector('.custom-cursor__label');

  function setPosition(x, y, instant = false) {
    tx = x;
    ty = y;
    if (instant) {
      cx = x;
      cy = y;
      el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    }
    if (!visible) {
      visible = true;
      el.classList.add('is-visible');
    }
  }

  function setMode(mode = 'default', label = '') {
    el.dataset.mode = mode;
    if (labelEl) labelEl.textContent = label;
  }

  function onMove(e) {
    setPosition(e.clientX, e.clientY, false);
    const interactive = e.target?.closest?.('button, a, input, [data-cursor]');
    if (interactive) {
      const customMode = interactive.getAttribute('data-cursor') || 'pointer';
      const customLabel = interactive.getAttribute('data-cursor-label') || '';
      setMode(customMode, customLabel);
    } else {
      setMode('default', '');
    }
  }

  function onLeave() {
    visible = false;
    el.classList.remove('is-visible');
  }

  function tick() {
    cx += (tx - cx) * 0.28;
    cy += (ty - cy) * 0.28;
    el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave, { passive: true });
  rafId = requestAnimationFrame(tick);

  return {
    setPosition,
    setMode,
    destroy() {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      document.documentElement.classList.remove('has-custom-cursor');
      el.remove();
    },
  };
}
