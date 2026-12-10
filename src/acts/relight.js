/**
 * Act 3: RELIGHT (NANO BANANA MAXIMUM — NB3 Master Plates + WebGL Depth/Sobel Lantern)
 *
 * Blends three pixel-aligned NB3 relighting plates of the master scene:
 *   - relight/day.webp (morning daylight)
 *   - relight/golden.webp (raking amber golden hour)
 *   - relight/dusk.webp (twilight cobalt with warm glowing kiosk)
 * Shader handles ONLY lighting math driven by perception/depth.webp:
 *   - 3x3 Sobel normal derivation from depth
 *   - Moji's cursor lantern 3D point light + warm specular + rim catch
 *   - Moving cast shadow from layer-4 onto deeper background planes
 *   - 0.3s X-Ray scanline sweep revealing metric depth + Sobel normals
 */

import gsap from 'gsap';
import { ACT_COPY } from '../config/contract.js';
import { getAssetImage, getAssetSrc, isAssetLoadedFromDisk } from '../core/assetLoader.js';
import { emitSfx } from '../core/sfx.js';
import { createTelemetryChip, updateTelemetryChip } from '../core/telemetry.js';

const VERT_SRC = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    vUv.y = 1.0 - vUv.y;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uPlateDay;
  uniform sampler2D uPlateGolden;
  uniform sampler2D uPlateDusk;
  uniform sampler2D uDepth;
  uniform sampler2D uForeLayer;
  uniform vec2 uTexel;
  uniform float uTimeOfDay;      // 0.0 = Daylight, 0.5 = Golden Hour, 1.0 = Dusk
  uniform vec2 uLampPos;         // normalized [0..1, 0..1]
  uniform float uLampStrength;
  uniform float uXrayPos;
  uniform float uXrayActive;
  uniform float uHasForeLayer;
  uniform float uHasSeparatePlates; // 1.0 when real NB3 golden/dusk plates are loaded

  float sampleDepth(vec2 uv) {
    vec2 c = clamp(uv, vec2(0.002), vec2(0.998));
    return texture2D(uDepth, c).r;
  }

  void main() {
    vec3 colDay = texture2D(uPlateDay, vUv).rgb;
    vec3 colGolden = texture2D(uPlateGolden, vUv).rgb;
    vec3 colDusk = texture2D(uPlateDusk, vUv).rgb;
    float d = sampleDepth(vUv);

    // 3x3 Sobel filter on NB3 depth map for calibrated surface normals
    vec2 stepUv = uTexel * 2.6;
    float tl = sampleDepth(vUv + vec2(-stepUv.x, -stepUv.y));
    float tc = sampleDepth(vUv + vec2( 0.0,      -stepUv.y));
    float tr = sampleDepth(vUv + vec2( stepUv.x, -stepUv.y));
    float ml = sampleDepth(vUv + vec2(-stepUv.x,  0.0));
    float mr = sampleDepth(vUv + vec2( stepUv.x,  0.0));
    float bl = sampleDepth(vUv + vec2(-stepUv.x,  stepUv.y));
    float bc = sampleDepth(vUv + vec2( 0.0,       stepUv.y));
    float br = sampleDepth(vUv + vec2( stepUv.x,  stepUv.y));

    float gx = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
    float gy = (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr);
    float edgeMag = clamp(length(vec2(gx, gy)) * 2.8, 0.0, 1.0);

    vec3 N = normalize(vec3(-gx * 4.4, gy * 4.4, 1.0));

    // Depth-staggered plate cross-blend (far sky shifts slightly ahead of foreground)
    float depthShift = (1.0 - d) * 0.09;
    float tShift = clamp(uTimeOfDay + depthShift * smoothstep(0.02, 0.2, uTimeOfDay) * (1.0 - smoothstep(0.85, 1.0, uTimeOfDay)), 0.0, 1.0);
    float wGold = smoothstep(0.0, 0.5, tShift);
    float wDusk = smoothstep(0.5, 1.0, tShift);

    vec3 basePlate;
    if (uHasSeparatePlates > 0.5) {
      vec3 dayToGold = mix(colDay, colGolden, wGold);
      basePlate = mix(dayToGold, colDusk, wDusk);
    } else {
      // Minimal temporary attenuation only while golden/dusk NB3 plates are still pending
      vec3 tempGold = colDay * vec3(1.06, 0.86, 0.66);
      vec3 tempDusk = colDay * vec3(0.28, 0.35, 0.56);
      basePlate = mix(mix(colDay, tempGold, wGold), tempDusk, wDusk);
    }

    float goldenBand = smoothstep(0.0, 0.55, uTimeOfDay) * (1.0 - smoothstep(0.55, 1.0, uTimeOfDay));
    float duskT = smoothstep(0.42, 1.0, uTimeOfDay);

    // Exclude distant sky pixels (d -> 0) from physical lantern glow, rim light, and cast shadows
    float surfaceMask = smoothstep(0.05, 0.16, d);

    // Interactive 3D point light from Moji's amber seed-lantern driven by depth + Sobel normals
    float lanternPower = uLampStrength * (0.10 + 0.34 * goldenBand + 0.86 * duskT) * surfaceMask;
    vec3 fragPos = vec3(vUv.x, vUv.y * 0.5625, d * 0.52);
    vec3 lampPos3 = vec3(uLampPos.x, uLampPos.y * 0.5625, 0.68);
    vec3 toLamp = lampPos3 - fragPos;
    float dist = length(toLamp);
    vec3 L = normalize(toLamp);

    float lampDiff = max(dot(N, L), 0.0);
    float lampWrap = clamp((dot(N, L) + 0.35) / 1.35, 0.0, 1.0);
    float atten = 1.0 / (1.0 + dist * dist * 15.0);

    // Moving cast shadow from foreground layer-4 onto deeper physical background planes (never onto open sky)
    float shadowFactor = 1.0;
    if (uHasForeLayer > 0.5 && d > 0.08 && d < 0.72) {
      vec2 shadowShift = (vUv - uLampPos) * (0.12 * (0.78 - d));
      vec2 shadowUv = vUv - shadowShift;
      if (shadowUv.x > 0.0 && shadowUv.x < 1.0 && shadowUv.y > 0.0 && shadowUv.y < 1.0) {
        float occluderAlpha = texture2D(uForeLayer, shadowUv).a;
        shadowFactor = 1.0 - occluderAlpha * 0.65 * duskT * surfaceMask;
      }
    }

    vec3 lanternColor = vec3(1.0, 0.67, 0.14); // Moji seed-lantern #FFAA1D
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 lampHalf = normalize(L + viewDir);
    float lampSpec = pow(max(dot(N, lampHalf), 0.0), 22.0) * atten * lanternPower * 0.24 * shadowFactor;

    vec3 lit = basePlate
      + colDay * lanternColor * (0.20 + 0.72 * lampDiff + 0.30 * lampWrap) * atten * lanternPower * shadowFactor
      + lanternColor * lampSpec;

    // Silhouette rim light along depth discontinuities (physical surfaces only)
    float rimIntensity = edgeMag * surfaceMask * (0.14 * goldenBand + 0.44 * duskT * (0.35 + 0.85 * atten));
    lit += lanternColor * rimIntensity;

    // Subtle depth-based atmospheric fog
    float fogFactor = pow(1.0 - d, 1.75) * (0.20 * goldenBand + 0.34 * duskT);
    vec3 fogColor = mix(vec3(0.94, 0.68, 0.38), vec3(0.08, 0.10, 0.18), duskT);
    lit = mix(lit, fogColor, clamp(fogFactor, 0.0, 0.62));

    // 0.3s Diagnostic X-Ray Scanline Sweep (Metric Depth + Sobel Normals)
    if (uXrayActive > 0.01) {
      float band = abs(vUv.x - uXrayPos);
      float inBand = 1.0 - smoothstep(0.11, 0.15, band);
      float scanLine = exp(-band * band * 2600.0);

      vec3 normalVis = N * 0.5 + 0.5;
      vec3 depthVis = vec3(d);
      vec3 xrayVis = mix(depthVis, normalVis, smoothstep(0.47, 0.53, 1.0 - vUv.y));
      lit = mix(lit, xrayVis, inBand * uXrayActive * 0.94);
      lit += vec3(0.11, 0.38, 1.0) * scanLine * uXrayActive * 1.25;
    }

    gl_FragColor = vec4(clamp(lit, 0.0, 1.0), 1.0);
  }
`;

export function createRelightAct({ container, isDemo = false }) {
  const section = document.createElement('section');
  section.className = 'act act-relight';
  section.id = 'act-relight';

  const hasLanternIcon = isAssetLoadedFromDisk('icon.lantern');

  section.innerHTML = `
    <div class="act-shell">
      <div class="act-header">
        <h2 class="act-heading">${ACT_COPY.relight.title}</h2>
        <div class="act-header__side">
          <p class="act-body">${ACT_COPY.relight.body}</p>
        </div>
      </div>

      <div class="relight-stage" data-cursor="lantern" data-cursor-label="LANTERN">
        <canvas class="relight-canvas" aria-label="Interactive WebGL depth relighting stage"></canvas>
        <div class="relight-lantern-token" aria-hidden="true">
          ${hasLanternIcon ? `<img src="${getAssetSrc('icon.lantern')}" alt="" draggable="false" />` : ''}
        </div>
        <div class="relight-chips-layer"></div>
      </div>

      <div class="relight-controls">
        <div class="segmented relight-modes" role="tablist" aria-label="Lighting time of day">
          ${ACT_COPY.relight.modes
            .map(
              (m, idx) => `
              <button
                type="button"
                role="tab"
                class="segmented__item relight-mode-btn ${idx === 0 ? 'is-active' : ''}"
                aria-selected="${idx === 0 ? 'true' : 'false'}"
                data-tod="${m.value}"
                data-mode="${m.id}"
              >${m.label}</button>
            `
            )
            .join('')}
        </div>

        <label class="relight-slider-wrap">
          <span class="relight-slider-label">Sun cycle</span>
          <input
            type="range"
            class="riso-range relight-slider"
            min="0"
            max="100"
            value="0"
            aria-label="Sweep lighting from daylight to golden hour to dusk"
          />
          <span class="relight-slider-val tabular">Day</span>
        </label>

        <button type="button" class="segmented__item relight-xray-btn">Depth X-Ray</button>
      </div>
    </div>
  `;

  container.appendChild(section);

  const stageEl = section.querySelector('.relight-stage');
  const canvas = section.querySelector('.relight-canvas');
  const lanternToken = section.querySelector('.relight-lantern-token');
  const chipsLayer = section.querySelector('.relight-chips-layer');
  const modeBtns = Array.from(section.querySelectorAll('.relight-mode-btn'));
  const slider = section.querySelector('.relight-slider');
  const sliderVal = section.querySelector('.relight-slider-val');
  const xrayBtn = section.querySelector('.relight-xray-btn');

  const xrayChip = createTelemetryChip({
    text: ACT_COPY.relight.xrayChip,
    x: 10,
    y: 16,
    align: 'right',
    accent: 'var(--accent)',
  });
  const duskChip = createTelemetryChip({
    text: ACT_COPY.relight.duskChip,
    x: 64,
    y: 66,
    align: 'left',
    accent: 'var(--gold)',
  });
  chipsLayer.appendChild(xrayChip);
  chipsLayer.appendChild(duskChip);

  const state = {
    timeOfDay: 0.0,
    lampX: 0.36,
    lampY: 0.62,
    lampStrength: 1.0,
    xrayPos: -0.3,
    xrayActive: 0.0,
  };

  const plateDayImg = getAssetImage('relight.day') || getAssetImage('hero');
  const plateGoldenImg = getAssetImage('relight.golden') || plateDayImg;
  const plateDuskImg = getAssetImage('relight.dusk') || plateDayImg;
  const depthImg = getAssetImage('perception.depth');
  const foreImg = getAssetImage('layer.layer-4');
  const hasSeparatePlates =
    isAssetLoadedFromDisk('relight.golden') && isAssetLoadedFromDisk('relight.dusk') ? 1.0 : 0.0;

  const W = 1280;
  const H = 720;
  canvas.width = W;
  canvas.height = H;

  const gl =
    canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true }) ||
    canvas.getContext('experimental-webgl', { alpha: false, preserveDrawingBuffer: true });

  let program = null;
  let uniforms = null;

  function compileShader(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('Relight shader compile error:', gl.getShaderInfoLog(sh));
      return null;
    }
    return sh;
  }

  function createTextureFromImage(img, unit) {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (img) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    } else {
      const px = new Uint8Array([128, 128, 128, 255]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    }
    return tex;
  }

  if (gl) {
    const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (vs && fs) {
      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);

      if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.useProgram(program);

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const aPos = gl.getAttribLocation(program, 'aPos');
        gl.enableVertexAttribArray(aPos);
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

        createTextureFromImage(plateDayImg, 0);
        createTextureFromImage(plateGoldenImg, 1);
        createTextureFromImage(plateDuskImg, 2);
        createTextureFromImage(depthImg, 3);
        createTextureFromImage(foreImg, 4);

        uniforms = {
          uPlateDay: gl.getUniformLocation(program, 'uPlateDay'),
          uPlateGolden: gl.getUniformLocation(program, 'uPlateGolden'),
          uPlateDusk: gl.getUniformLocation(program, 'uPlateDusk'),
          uDepth: gl.getUniformLocation(program, 'uDepth'),
          uForeLayer: gl.getUniformLocation(program, 'uForeLayer'),
          uTexel: gl.getUniformLocation(program, 'uTexel'),
          uTimeOfDay: gl.getUniformLocation(program, 'uTimeOfDay'),
          uLampPos: gl.getUniformLocation(program, 'uLampPos'),
          uLampStrength: gl.getUniformLocation(program, 'uLampStrength'),
          uXrayPos: gl.getUniformLocation(program, 'uXrayPos'),
          uXrayActive: gl.getUniformLocation(program, 'uXrayActive'),
          uHasForeLayer: gl.getUniformLocation(program, 'uHasForeLayer'),
          uHasSeparatePlates: gl.getUniformLocation(program, 'uHasSeparatePlates'),
        };

        gl.uniform1i(uniforms.uPlateDay, 0);
        gl.uniform1i(uniforms.uPlateGolden, 1);
        gl.uniform1i(uniforms.uPlateDusk, 2);
        gl.uniform1i(uniforms.uDepth, 3);
        gl.uniform1i(uniforms.uForeLayer, 4);
        gl.uniform2f(uniforms.uTexel, 1 / W, 1 / H);
        gl.uniform1f(uniforms.uHasForeLayer, foreImg ? 1.0 : 0.0);
        gl.uniform1f(uniforms.uHasSeparatePlates, hasSeparatePlates);
      }
    }
  }

  function renderFallback2D() {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    const activePlate =
      state.timeOfDay < 0.35 ? plateDayImg : state.timeOfDay < 0.75 ? plateGoldenImg : plateDuskImg;
    if (activePlate) ctx.drawImage(activePlate, 0, 0, W, H);
  }

  function render() {
    if (gl && program && uniforms) {
      gl.viewport(0, 0, W, H);
      gl.useProgram(program);
      gl.uniform1f(uniforms.uTimeOfDay, state.timeOfDay);
      gl.uniform2f(uniforms.uLampPos, state.lampX, state.lampY);
      gl.uniform1f(uniforms.uLampStrength, state.lampStrength);
      gl.uniform1f(uniforms.uXrayPos, state.xrayPos);
      gl.uniform1f(uniforms.uXrayActive, state.xrayActive);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else {
      renderFallback2D();
    }

    const tokenAlpha = Math.max(0, (state.timeOfDay - 0.3) / 0.7);
    lanternToken.style.opacity = tokenAlpha.toFixed(3);
    lanternToken.style.left = `${(state.lampX * 100).toFixed(2)}%`;
    lanternToken.style.top = `${(state.lampY * 100).toFixed(2)}%`;

    updateTelemetryChip(xrayChip, {
      x: Math.min(62, Math.max(6, state.xrayPos * 100)),
      visible: state.xrayActive > 0.08 && state.xrayPos > -0.05 && state.xrayPos < 1.05,
    });

    updateTelemetryChip(duskChip, {
      x: Math.min(72, Math.max(8, state.lampX * 100)),
      y: Math.min(82, Math.max(16, state.lampY * 100 - 8)),
      visible: state.timeOfDay > 0.55 && state.xrayActive < 0.2,
    });

    if (slider) {
      const pct = Math.round(state.timeOfDay * 100);
      if (Number(slider.value) !== pct) slider.value = String(pct);
    }
    if (sliderVal) {
      sliderVal.textContent = state.timeOfDay < 0.28 ? 'Day' : state.timeOfDay < 0.72 ? 'Golden' : 'Dusk';
    }
    modeBtns.forEach((btn) => {
      const target = Number(btn.dataset.tod);
      const isClose = Math.abs(target - state.timeOfDay) < 0.24;
      btn.classList.toggle('is-active', isClose);
      btn.setAttribute('aria-selected', String(isClose));
    });
  }

  function setTimeOfDay(val) {
    state.timeOfDay = Math.max(0, Math.min(1, val));
    render();
  }

  function setLamp(nx, ny) {
    state.lampX = Math.max(0.02, Math.min(0.98, nx));
    state.lampY = Math.max(0.02, Math.min(0.98, ny));
    render();
  }

  function setXray(pos, active) {
    state.xrayPos = pos;
    state.xrayActive = active;
    render();
  }

  function triggerXraySweep({ silent = false } = {}) {
    if (!silent) emitSfx('xray', { act: 'relight' });
    gsap.killTweensOf(state, 'xrayPos,xrayActive');
    state.xrayPos = -0.15;
    state.xrayActive = 1.0;
    gsap.to(state, {
      xrayPos: 1.18,
      duration: 0.42,
      ease: 'power2.inOut',
      onUpdate: render,
      onComplete: () => {
        state.xrayActive = 0;
        render();
      },
    });
  }

  function onPointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setLamp(nx, ny);
  }

  if (!isDemo) {
    stageEl.addEventListener('pointermove', onPointerMove, { passive: true });

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.tod);
        emitSfx('relight', { act: 'relight' });
        gsap.to(state, {
          timeOfDay: target,
          duration: 0.45,
          ease: 'power3.out',
          onUpdate: render,
        });
      });
    });

    slider.addEventListener('input', (e) => {
      gsap.killTweensOf(state, 'timeOfDay');
      setTimeOfDay(Number(e.target.value) / 100);
    });

    xrayBtn.addEventListener('click', () => triggerXraySweep());
  }

  render();

  return {
    id: 'relight',
    section,
    setTimeOfDay,
    setLamp,
    setXray,
    triggerXraySweep,
    render,
    getState: () => ({
      timeOfDay: state.timeOfDay,
      lampX: state.lampX,
      lampY: state.lampY,
      lampStrength: state.lampStrength,
      xrayPos: state.xrayPos,
      xrayActive: state.xrayActive,
    }),
    destroy() {
      stageEl.removeEventListener('pointermove', onPointerMove);
    },
  };
}
