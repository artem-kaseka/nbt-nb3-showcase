/**
 * Immediate-mode WebGL2 compositor for the Opus cut.
 *
 * Every picture on screen is an NB3 file (or bundled Fontsource type rasterised to a texture)
 * drawn as a textured quad in one perspective space. A frame is the linear-light average of N
 * sub-frames across the shutter, which gives real motion blur and sub-pixel anti-aliasing.
 *
 * Units are pixels of a 1920x1080 frame, y down. At z = 0 with zoom 1 the world maps 1:1.
 */

export const W = 1920;
export const H = 1080;
export const D = 1600; // camera distance for 1:1 scale

// ---------------------------------------------------------------- mat4 (column major)
const I = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function tr(x, y, z) { const m = I(); m[12] = x; m[13] = y; m[14] = z; return m; }
function sc(x, y, z) { const m = I(); m[0] = x; m[5] = y; m[10] = z; return m; }
function rx(a) { const m = I(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; }
function ry(a) { const m = I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; }
function rz(a) { const m = I(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; }

// ---------------------------------------------------------------- shaders
const QUAD_VS = `#version 300 es
in vec2 aPos;
uniform mat4 uMVP; uniform vec4 uUV; uniform vec2 uSize;
// sticker curl
uniform vec4 uCurl;  // dir.xy, front position, radius (radius 0 = flat)
uniform mat4 uVP;
out vec2 vUV; out vec2 vLocal; out float vBend; out float vFront;
void main(){
  vFront = -1e4;
  vUV = mix(uUV.xy, uUV.zw, vec2(aPos.x + .5, .5 - aPos.y));
  vLocal = aPos * uSize;
  vec3 p = vec3(vLocal, 0.);
  vBend = 0.;
  if (uCurl.w > 0.) {
    float s = dot(p.xy, uCurl.xy) - uCurl.z;
    vFront = s;
    if (s > 0.) {
      float a = min(s / uCurl.w, 3.14159);
      float over = max(0., s - 3.14159 * uCurl.w);
      float along = uCurl.z + uCurl.w * sin(a) - over;
      p.xy += uCurl.xy * (along - (s + uCurl.z));
      p.z = uCurl.w * (1. - cos(a));
      vBend = a / 3.14159;
    }
  }
  gl_Position = uMVP * vec4(p, 1.);
}`;

const QUAD_FS = `#version 300 es
precision highp float;
in vec2 vUV; in vec2 vLocal; in float vBend; in float vFront;
uniform sampler2D uTex, uMask, uPat;
uniform int uMode;        // 0 image, 1 shadow, 2 silhouette outline (from tex alpha), 3 outline (from mask), 4 pattern-through-alpha
uniform vec2 uTexel;      // 1/texture size
uniform float uAlpha, uBlur, uSharp, uStick, uGain, uRadius, uFeather, uSeed, uCurlOn;
uniform vec4 uTint; uniform vec3 uMul; uniform vec2 uSize;
uniform bool uUseMask, uTile;
uniform vec3 uPlanes[6]; uniform int uNP;
uniform vec3 uInk;
out vec4 o;

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uSeed * 7.13) * 43758.5453); }
vec4 tx(vec2 uv){
  vec4 c = texture(uTex, uv);
  if (!uTile) {
    vec2 e = fwidth(uv) * .5 + 1e-6;
    vec2 a = smoothstep(-e, e, uv) * smoothstep(-e, e, 1. - uv);
    c *= a.x * a.y;
  }
  return c;
}
vec4 txl(vec2 uv, float l){
  vec4 c = textureLod(uTex, uv, l);
  vec2 a = step(vec2(0.), uv) * step(uv, vec2(1.));
  return c * a.x * a.y;
}
vec4 blurred(vec2 uv, float r){
  float l = max(0., log2(r * .55));
  vec4 s = vec4(0.); float rot = hash(gl_FragCoord.xy) * 6.2832;
  for (int i = 0; i < 14; i++) {
    float f = (float(i) + .5) / 14.;
    float a = float(i) * 2.39996 + rot;
    s += txl(uv + vec2(cos(a), sin(a)) * sqrt(f) * r * uTexel, l);
  }
  return s / 14.;
}
float dil(vec2 uv, float r){
  float m = 0.;
  for (int i = 0; i < 20; i++) { float a = float(i) * .314159; m = max(m, txl(uv + vec2(cos(a), sin(a)) * r * uTexel, 0.).a); }
  for (int i = 0; i < 10; i++) { float a = float(i) * .628318; m = max(m, txl(uv + vec2(cos(a), sin(a)) * r * .55 * uTexel, 0.).a); }
  return m;
}
void main(){
  float cov = 1.;
  vec2 fc = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y);
  for (int i = 0; i < uNP; i++) cov *= smoothstep(-.7, .7, dot(uPlanes[i].xy, fc) + uPlanes[i].z);
  if (uRadius > 0.) {
    vec2 q = abs(vLocal) - uSize * .5 + uRadius;
    float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uRadius;
    cov *= 1. - smoothstep(-.8, .8, d);
  }
  if (uFeather > 0.) {
    vec2 q = uSize * .5 - abs(vLocal);
    vec2 f = smoothstep(vec2(0.), vec2(uFeather), q);
    cov *= f.x * f.y;
  }
  if (cov <= 0.001) discard;
  vec4 c;
  if (uMode == 1) {
    float a = blurred(vUV, max(1., uBlur)).a;
    o = vec4(uInk * a, a) * uAlpha * cov; return;
  }
  if (uMode == 2) {
    float a0 = txl(vUV, 0.).a; float a = max(0., dil(vUV, uStick) - a0 * .0) ;
    float ring = a * (1. - smoothstep(.4, .9, a0));
    o = vec4(uTint.rgb * ring, ring) * uAlpha * cov; return;
  }
  if (uMode == 3) {
    float m = 0., n = 1.;
    for (int i = 0; i < 24; i++) { float a = float(i) * .2618; float v = texture(uMask, vUV + vec2(cos(a), sin(a)) * uStick * uTexel).r; m = max(m, v); n = min(n, v); }
    float ring = smoothstep(.25, .6, m) * (1. - smoothstep(.25, .6, n));
    o = vec4(uTint.rgb * ring, ring) * uAlpha * cov; return;
  }
  if (uMode == 4) {
    float a = txl(vUV, 0.).a * uAlpha * cov;
    vec3 p = texture(uPat, fc / 620.).rgb;
    o = vec4(p * a, a); return;
  }
  if (uBlur > .5) c = blurred(vUV, uBlur);
  else {
    c = tx(vUV);
    if (uSharp > 0.) {
      vec4 n = tx(vUV + vec2(uTexel.x, 0.)) + tx(vUV - vec2(uTexel.x, 0.)) + tx(vUV + vec2(0., uTexel.y)) + tx(vUV - vec2(0., uTexel.y));
      c.rgb = clamp(c.rgb + (c.rgb - n.rgb * .25) * uSharp, vec3(0.), vec3(c.a));
    }
  }
  if (uStick > 0.) {
    float b = dil(vUV, uStick);
    vec3 border = vec3(.984, .972, .945);
    c = c + vec4(border, 1.) * max(0., b - c.a);
  }
  if (uCurlOn > .5) {
    if (c.a < .35) discard;
    if (c.a > .5) c /= c.a; // crisp die-cut edge
    if (!gl_FrontFacing) {
      // paper back: ink shows through, cylinder shading towards the fold
      vec3 ghost = mix(vec3(1.), c.rgb, .20);
      c.rgb = vec3(.97, .955, .915) * ghost * mix(.70, 1., smoothstep(.45, 1., vBend)) * (1. - .10 * smoothstep(120., 420., vFront));
    } else {
      c.rgb *= 1. - .5 * smoothstep(.0, .55, vBend);              // rolling away
      c.rgb *= 1. - .34 * smoothstep(-150., -8., vFront) * step(vFront, 0.); // shade under the flap
    }
  }
  c.rgb *= uMul * uGain;
  c.rgb = mix(c.rgb, uTint.rgb * c.a, uTint.a);
  if (uUseMask) c *= texture(uMask, vUV).r;
  o = c * uAlpha * cov;
}`;

const RELIGHT_FS = `#version 300 es
precision highp float;
in vec2 vUV; in vec2 vLocal; in float vBend;
uniform sampler2D uDay, uGold, uDusk, uDepth, uNormal;
uniform float uTod, uLamp, uExpo, uSeed, uXray, uXw;
uniform vec3 uLampPos; uniform vec2 uPar;
uniform vec3 uPlanes[6]; uniform int uNP;
out vec4 o;
float dep(vec2 uv){ return textureLod(uDepth, clamp(uv, .002, .998), 1.).r; }
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uSeed * 5.77) * 43758.5453); }
void main(){
  float cov = 1.;
  vec2 fc = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y);
  for (int i = 0; i < uNP; i++) cov *= smoothstep(-.7, .7, dot(uPlanes[i].xy, fc) + uPlanes[i].z);
  if (cov <= .001) discard;
  vec2 uv = vUV;
  // depth parallax (2.5D camera move on the flat NB3 plate)
  for (int i = 0; i < 3; i++) uv = vUV + uPar * (dep(uv) - .45);
  vec3 day = texture(uDay, uv).rgb, gold = texture(uGold, uv).rgb, dusk = texture(uDusk, uv).rgb;
  float d = dep(uv);
  vec3 base = mix(mix(day, gold, smoothstep(0., .5, uTod)), dusk, smoothstep(.5, 1., uTod));
  base *= uExpo;
  float surf = smoothstep(.06, .17, d);
  vec2 px = vec2(1./1920., 1./1080.);
  if (uLamp > 0.) {
    vec2 s = px * 3.;
    float l = dep(uv - vec2(s.x,0.)), r = dep(uv + vec2(s.x,0.)), u = dep(uv - vec2(0.,s.y)), b = dep(uv + vec2(0.,s.y));
    vec3 N = normalize(vec3((l - r) * 6., (u - b) * 6., 1.));
    vec3 P = vec3(uv.x * 1.7778, uv.y, d * .62);
    vec3 Lp = vec3(uLampPos.x * 1.7778, uLampPos.y, uLampPos.z);
    vec3 L = Lp - P; float dist = length(L); L /= dist;
    float nl = max(dot(N, L), 0.);
    float att = 1. / (1. + dist * dist * 9.); att *= smoothstep(1.25, .25, dist);
    // height-field shadow march through the NB3 depth map
    float occ = 0.; float j = hash(gl_FragCoord.xy);
    for (int i = 0; i < 26; i++) {
      float f = (float(i) + j) / 26. * .92 + .03;
      vec3 q = mix(P, Lp, f);
      float h = dep(vec2(q.x / 1.7778, q.y)) * .62;
      occ = max(occ, smoothstep(.012, .05, h - q.z) * smoothstep(0., .06, f));
    }
    float sh = 1. - occ * .92;
    vec3 warm = vec3(1., .66, .20);
    vec3 H_ = normalize(L + vec3(0.,0.,1.));
    float spec = pow(max(dot(N, H_), 0.), 40.) * .10;
    base *= mix(1., mix(.55, 1., sh), uLamp * att * surf * 1.4 > 1. ? 1. : clamp(uLamp * att * surf * 1.4, 0., 1.));
    base += (day * warm * (.12 + 1.25 * nl) + warm * spec) * att * sh * surf * uLamp;
    float e = clamp(length(vec2(l - r, u - b)) * 3., 0., 1.);
    base += warm * e * att * surf * uLamp * .35 * sh;
  }
  if (uXw > 0.) {
    // hard-edged slanted X-ray slab: NB3 normals | NB3 depth
    float x = fc.x + (fc.y - 540.) * -.22;
    float a = x - (uXray - uXw), b2 = uXray - x;
    float inside = step(0., a) * step(0., b2);
    vec3 nrm = texture(uNormal, uv).rgb;
    vec3 dv = vec3(texture(uDepth, uv).r); dv = mix(vec3(.04,.05,.10), vec3(1.), dv);
    vec3 v = mix(nrm, dv, step(uXray - uXw * .5, x));
    base = mix(base, v, inside);
    float ln = smoothstep(7., 3., abs(b2)) + smoothstep(5., 2., abs(a)) + smoothstep(3.5, 1.5, abs(x - (uXray - uXw * .5)));
    base = mix(base, vec3(1., .231, .184), clamp(ln, 0., 1.));
  }
  o = vec4(clamp(base, 0., 1.), 1.) * cov;
}`;

const FS_VS = `#version 300 es
in vec2 aPos; out vec2 vUV; void main(){ vUV = aPos + .5; gl_Position = vec4(aPos * 2., 0., 1.); }`;
const ACC_FS = `#version 300 es
precision highp float; in vec2 vUV; uniform sampler2D uTex; uniform float uWt; out vec4 o;
void main(){ vec3 c = texture(uTex, vUV).rgb; o = vec4(pow(c, vec3(2.2)) * uWt, uWt); }`;
const POST_FS = `#version 300 es
precision highp float; in vec2 vUV; uniform sampler2D uTex, uGrain; uniform float uMis, uGrainAmt, uSeed; uniform vec4 uFlash; uniform vec2 uGOff; out vec4 o;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uSeed) * 43758.5453); }
void main(){
  vec2 m = vec2(uMis, -uMis * .55) / vec2(${W}., ${H}.);
  vec3 c = texture(uTex, vUV).rgb;
  if (uMis > .05) { c.r = texture(uTex, vUV + m).r; c.b = texture(uTex, vUV - m).b; }
  c = pow(max(c, 0.), vec3(1. / 2.2));
  float g = texture(uGrain, gl_FragCoord.xy / 1024. + uGOff).r - .517;
  c *= 1. + g * uGrainAmt;
  c = mix(c, uFlash.rgb, uFlash.a);
  c += (hash(gl_FragCoord.xy) - .5) / 255. * 1.6;
  o = vec4(clamp(c, 0., 1.), 1.);
}`;

export function createCompositor(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
  if (!gl) throw new Error('WebGL2 unavailable');
  gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_color_buffer_half_float');
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  canvas.width = W;
  canvas.height = H;

  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const nm = gl.getActiveUniform(p, i).name.replace('[0]', '');
      u[nm] = gl.getUniformLocation(p, nm);
    }
    return { p, u };
  }
  const P = {
    quad: program(QUAD_VS, QUAD_FS),
    relight: program(QUAD_VS, RELIGHT_FS),
    acc: program(FS_VS, ACC_FS),
    post: program(FS_VS, POST_FS),
  };

  // geometry: unit quad + dense grid for the sticker curl
  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  const GX = 60;
  const GY = 100;
  const tri = [];
  for (let y = 0; y < GY; y++)
    for (let x = 0; x < GX; x++) {
      const a = [x / GX - 0.5, y / GY - 0.5], b = [(x + 1) / GX - 0.5, (y + 1) / GY - 0.5];
      tri.push(a[0], a[1], b[0], a[1], a[0], b[1], b[0], a[1], b[0], b[1], a[0], b[1]);
    }
  const gridBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tri), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);

  function target(internal, fmt, type, depth) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, W, H, 0, fmt, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (depth) {
      const rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('FBO incomplete');
    return { tex, fb };
  }
  const scene = target(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, true);
  const accum = target(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, false);

  function texture(src, { repeat = false } = {}) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return { tex, w: src.naturalWidth || src.width, h: src.naturalHeight || src.height, repeat };
  }

  // ---------------------------------------------------------------- camera
  let VP = I();
  let jitter = [0, 0];
  let seed = 0;
  /**
   * fx, fy: focus point in world pixels, s: zoom, rx/ry/rz: orbit in degrees, z: focus depth.
   */
  function cam({ fx = W / 2, fy = H / 2, s = 1, rx: ax = 0, ry: ay = 0, rz: az = 0, z = 0 } = {}) {
    const f = D / (H / 2);
    const near = 8, far = 30000;
    const proj = new Float32Array(16);
    proj[0] = f / (W / H);
    proj[5] = f;
    proj[8] = (jitter[0] * 2) / W;
    proj[9] = (jitter[1] * 2) / H;
    proj[10] = (far + near) / (near - far);
    proj[11] = -1;
    proj[14] = (2 * far * near) / (near - far);
    const k = Math.PI / 180;
    let v = tr(0, 0, -D / s);
    v = mul(v, rz(-az * k));
    v = mul(v, rx(ax * k));
    v = mul(v, ry(ay * k));
    v = mul(v, tr(-(fx - W / 2), fy - H / 2, -z));
    VP = mul(proj, v);
  }
  const hud = () => cam();

  function project(x, y, z = 0) {
    const X = x - W / 2, Y = H / 2 - y;
    const cw = VP[3] * X + VP[7] * Y + VP[11] * z + VP[15];
    const cx = VP[0] * X + VP[4] * Y + VP[8] * z + VP[12];
    const cy = VP[1] * X + VP[5] * Y + VP[9] * z + VP[13];
    return [((cx / cw) * 0.5 + 0.5) * W, (0.5 - (cy / cw) * 0.5) * H];
  }

  function bindTex(unit, t) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
  }
  function blend(mode) {
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    if (mode === 'mul') gl.blendFunc(gl.DST_COLOR, gl.ONE_MINUS_SRC_ALPHA);
    else if (mode === 'add') gl.blendFunc(gl.ONE, gl.ONE);
    else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  function model(o, w, h) {
    const k = Math.PI / 180;
    let m = tr(o.x - W / 2, H / 2 - o.y, o.z || 0);
    if (o.ry) m = mul(m, ry(o.ry * k));
    if (o.rx) m = mul(m, rx(o.rx * k));
    if (o.rz) m = mul(m, rz(-o.rz * k));
    if (o.px || o.py) m = mul(m, tr(-(o.px || 0), o.py || 0, 0));
    const sx = (o.s ?? 1) * (o.sx ?? 1), sy = (o.s ?? 1) * (o.sy ?? 1);
    return mul(m, sc(sx, sy, 1));
  }
  const planeBuf = new Float32Array(18);
  function setPlanes(u, planes) {
    const n = planes ? planes.length : 0;
    gl.uniform1i(u.uNP, n);
    if (n) {
      for (let i = 0; i < n; i++) planeBuf.set(planes[i], i * 3);
      gl.uniform3fv(u.uPlanes, planeBuf);
    }
  }
  const WHITE = texture((() => { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 4, 4); return c; })());

  const MODES = { img: 0, shadow: 1, outline: 2, maskOutline: 3, pattern: 4 };
  /**
   * Draw a textured quad. o: { x, y (centre), w, h, z, s, sx, sy, rx, ry, rz, uv:[u0,v0,u1,v1], a, tint:[r,g,b,k],
   * mul:[r,g,b], blur, sharp, stick, gain, radius, feather, planes, mask, mode, blend, pad, curl, px, py }
   */
  function q(t, o) {
    if (!t || (o.a ?? 1) <= 0.002) return;
    const u = P.quad.u;
    gl.useProgram(P.quad.p);
    let w = o.w ?? t.w, h = o.h ?? (o.w ? (o.w * t.h) / t.w : t.h);
    let uv = o.uv || [0, 0, 1, 1];
    if (o.tile) uv = [0, 0, w / (o.tile === true ? t.w : o.tile), h / (o.tile === true ? t.h : o.tile)];
    if (o.pad) {
      const fx = (o.pad / w) * (uv[2] - uv[0]), fy = (o.pad / h) * (uv[3] - uv[1]);
      uv = [uv[0] - fx, uv[1] - fy, uv[2] + fx, uv[3] + fy];
      w += o.pad * 2;
      h += o.pad * 2;
    }
    const m = model(o, w, h);
    gl.uniformMatrix4fv(u.uMVP, false, mul(VP, m));
    gl.uniform4fv(u.uUV, uv);
    gl.uniform2f(u.uSize, w, h);
    gl.uniform2f(u.uTexel, 1 / t.w, 1 / t.h);
    gl.uniform1i(u.uMode, MODES[o.mode || 'img']);
    gl.uniform1f(u.uAlpha, o.a ?? 1);
    gl.uniform1f(u.uBlur, o.blur || 0);
    gl.uniform1f(u.uSharp, o.sharp || 0);
    gl.uniform1f(u.uStick, o.stick || 0);
    gl.uniform1f(u.uGain, o.gain ?? 1);
    gl.uniform1f(u.uRadius, o.radius || 0);
    gl.uniform1f(u.uFeather, o.feather || 0);
    gl.uniform1f(u.uSeed, seed);
    gl.uniform4fv(u.uTint, o.tint || [0, 0, 0, 0]);
    gl.uniform3fv(u.uMul, o.mul || [1, 1, 1]);
    gl.uniform3fv(u.uInk, o.ink || [0.09, 0.08, 0.08]);
    gl.uniform1i(u.uUseMask, o.mask && (o.mode || 'img') === 'img' ? 1 : 0);
    gl.uniform1i(u.uTile, t.repeat || o.tile ? 1 : 0);
    gl.uniform4fv(u.uCurl, o.curl || [0, 0, 0, 0]);
    gl.uniform1f(u.uCurlOn, o.curl ? 1 : 0);
    setPlanes(u, o.planes);
    bindTex(0, t);
    bindTex(1, o.mask || WHITE);
    bindTex(2, o.pat || WHITE);
    gl.uniform1i(u.uTex, 0);
    gl.uniform1i(u.uMask, 1);
    gl.uniform1i(u.uPat, 2);
    blend(o.blend);
    if (o.curl) {
      gl.enable(gl.DEPTH_TEST);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, GX * GY * 6);
      gl.disable(gl.DEPTH_TEST);
    } else {
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  /** Full NB3 relight plate at (x,y,w,h) lit by the seed-lantern. */
  function relight(tx, o) {
    const u = P.relight.u;
    gl.useProgram(P.relight.p);
    const w = o.w ?? W, h = o.h ?? H;
    gl.uniformMatrix4fv(u.uMVP, false, mul(VP, model({ x: W / 2, y: H / 2, ...o }, w, h)));
    gl.uniform4f(u.uUV, 0, 0, 1, 1);
    gl.uniform2f(u.uSize, w, h);
    gl.uniform4f(u.uCurl, 0, 0, 0, 0);
    gl.uniform1f(u.uTod, o.tod ?? 0);
    gl.uniform1f(u.uLamp, o.lamp ?? 0);
    gl.uniform1f(u.uExpo, o.expo ?? 1);
    gl.uniform1f(u.uSeed, seed);
    gl.uniform1f(u.uXray, o.xray ?? 0);
    gl.uniform1f(u.uXw, o.xw ?? 0);
    gl.uniform3fv(u.uLampPos, o.lampPos || [0.5, 0.5, 0.7]);
    gl.uniform2fv(u.uPar, o.par || [0, 0]);
    setPlanes(u, o.planes);
    [tx.day, tx.golden, tx.dusk, tx.depth, tx.normal].forEach((t, i) => bindTex(i, t));
    ['uDay', 'uGold', 'uDusk', 'uDepth', 'uNormal'].forEach((n, i) => u[n] && gl.uniform1i(u[n], i));
    blend();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function pass(prog, fb, set) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.viewport(0, 0, W, H);
    gl.useProgram(prog.p);
    set(prog.u);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  const radical = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

  /** Render one finished frame: draw(tSub) is called `samples` times across the shutter. */
  function frame(t, draw, { samples = 12, shutter = 0.6, post = {}, grain } = {}) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, accum.fb);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (let i = 0; i < samples; i++) {
      jitter = samples > 1 ? [radical(i + 1, 2) - 0.5, radical(i + 1, 3) - 0.5] : [0, 0];
      seed = i + 1;
      gl.bindFramebuffer(gl.FRAMEBUFFER, scene.fb);
      gl.viewport(0, 0, W, H);
      gl.clearColor(0.965, 0.945, 0.894, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      hud();
      draw(t + (i / samples) * (shutter / 60));
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      pass(P.acc, accum.fb, (u) => { bindTex(0, scene); gl.uniform1i(u.uTex, 0); gl.uniform1f(u.uWt, 1 / samples); });
    }
    gl.disable(gl.BLEND);
    pass(P.post, null, (u) => {
      bindTex(0, accum);
      bindTex(1, grain || WHITE);
      gl.uniform1i(u.uTex, 0);
      gl.uniform1i(u.uGrain, 1);
      gl.uniform1f(u.uMis, post.mis || 0);
      gl.uniform1f(u.uGrainAmt, grain ? post.grain ?? 0.55 : 0);
      gl.uniform1f(u.uSeed, (t * 60) % 64);
      gl.uniform4fv(u.uFlash, post.flash || [1, 1, 1, 0]);
      gl.uniform2f(u.uGOff, 0, 0);
    });
    gl.finish();
  }

  return { gl, canvas, texture, cam, hud, project, q, relight, frame, WHITE };
}
