/**
 * Telemetry Chips & Raw-Artifact Flashes
 *
 * Tethered region callouts (anchor dot + hairline leader + crisp tabular label)
 * and brief beat-synced raw-artifact flashes (alpha checkerboard, depth/normal X-ray,
 * binary mask outline).
 */

export function createTelemetryChip({ text, x = 50, y = 50, align = 'right', accent = 'var(--ink)' }) {
  const el = document.createElement('div');
  el.className = `telemetry-chip telemetry-chip--${align}`;
  el.style.left = `${x}%`;
  el.style.top = `${y}%`;
  el.style.setProperty('--chip-accent', accent);
  el.innerHTML = `
    <span class="telemetry-chip__dot" aria-hidden="true"></span>
    <span class="telemetry-chip__line" aria-hidden="true"></span>
    <span class="telemetry-chip__box">${escapeHtml(text)}</span>
  `;
  return el;
}

export function updateTelemetryChip(el, { text, x, y, accent, visible } = {}) {
  if (!el) return;
  if (typeof text === 'string') {
    const box = el.querySelector('.telemetry-chip__box');
    if (box && box.textContent !== text) box.textContent = text;
  }
  if (typeof x === 'number') el.style.left = `${x}%`;
  if (typeof y === 'number') el.style.top = `${y}%`;
  if (typeof accent === 'string') el.style.setProperty('--chip-accent', accent);
  if (typeof visible === 'boolean') {
    el.classList.toggle('is-visible', visible);
  }
}

/**
 * Triggers a crisp, short raw-artifact flash overlay inside a stage element.
 * mode: 'checker' | 'xray' | 'mask' | 'hatch'
 */
export function triggerArtifactFlash(container, mode = 'checker', durationMs = 260) {
  if (!container) return;
  let flash = container.querySelector('.artifact-flash');
  if (!flash) {
    flash = document.createElement('div');
    flash.className = 'artifact-flash';
    flash.setAttribute('aria-hidden', 'true');
    container.appendChild(flash);
  }
  flash.dataset.mode = mode;
  flash.classList.remove('is-active');
  // Force reflow only on discrete trigger, never in rAF
  void flash.offsetWidth;
  flash.classList.add('is-active');
  clearTimeout(flash._timer);
  flash._timer = setTimeout(() => {
    flash.classList.remove('is-active');
  }, durationMs);
}

export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
