// crt_phosphor_fx — main.js
// WebGL2 setup, the 4-stage CRT pipeline, render loop, and the parameter UI.
//
// Pipeline per frame:
//   source ─▶ [mask] ─▶ [persistence (FBO ping-pong)] ─▶ [bloom (separable)] ─▶ [geometry] ─▶ screen
//
// Shaders are fetched from src/shaders/*. Because of that fetch, this must be served over
// http (e.g. `python3 -m http.server`) — opening index.html via file:// will be blocked by
// the browser. See README.

import { Source } from './source.js';
import { FBO, FBOPingPong } from './fbo-pingpong.js';
import { MASK_TYPES, REGIMES } from './masks.js';

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);
const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: false });
if (!gl) {
  document.body.innerHTML = '<p style="color:#ff9500;font-family:monospace;padding:2rem">' +
    'WebGL2 is required and is not available in this browser.</p>';
  throw new Error('no webgl2');
}

// --- shared fullscreen-triangle vertex shader -----------------------------------------
const VERT = `#version 300 es
in vec2 a_position;
out vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

// --- GL helpers ------------------------------------------------------------------------
function compile(type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error('shader compile error:\n' + gl.getShaderInfoLog(sh) + '\n---\n' + src);
  }
  return sh;
}

function program(fragSrc) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fragSrc));
  gl.bindAttribLocation(p, 0, 'a_position');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error('link error: ' + gl.getProgramInfoLog(p));
  }
  return p;
}

async function fetchText(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('failed to fetch ' + url);
  return r.text();
}

// Fullscreen triangle.
const quad = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quad);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

function drawFullscreen(prog, target, uniformFn) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fbo : null);
  gl.viewport(0, 0, target ? target.w : canvas.width, target ? target.h : canvas.height);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  uniformFn(prog);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function bindTex(prog, name, tex, unit) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.uniform1i(gl.getUniformLocation(prog, name), unit);
}

// --- parameters ------------------------------------------------------------------------
const params = { ...REGIMES.trinitron_aperture };

// --- boot ------------------------------------------------------------------------------
let maskPrograms = {}; // id -> program
let persistProg, bloomProg, geomProg;
let source, maskFBO, persist, bloom;

async function boot() {
  const [maskFrag, persistFrag, bloomFrag, geomFrag] = await Promise.all([
    fetchText('src/shaders/mask.frag'),
    fetchText('src/shaders/persistence.frag'),
    fetchText('src/shaders/bloom.frag'),
    fetchText('src/shaders/geometry.frag'),
  ]);

  // Compile one mask program per engine by splicing the engine GLSL into mask.frag.
  const engines = await Promise.all(
    MASK_TYPES.map(m => fetchText('src/shaders/masks/' + m.file))
  );
  MASK_TYPES.forEach((m, i) => {
    maskPrograms[m.id] = program(maskFrag.replace('//__MASK_ENGINE__', engines[i]));
  });

  persistProg = program(persistFrag);
  bloomProg = program(bloomFrag);
  geomProg = program(geomFrag);

  resize();
  source = new Source(gl, canvas.width, canvas.height);
  buildUI();
  requestAnimationFrame(loop);
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w;
  canvas.height = h;
  if (!maskFBO) {
    maskFBO = new FBO(gl, w, h);
    persist = new FBOPingPong(gl, w, h);
    bloom = new FBOPingPong(gl, w, h);
  } else {
    maskFBO.resize(w, h);
    persist.resize(w, h);
    bloom.resize(w, h);
    if (source) source.resize(w, h);
  }
}
window.addEventListener('resize', resize);

// --- render loop -----------------------------------------------------------------------
const start = performance.now();
function loop() {
  const t = (performance.now() - start) / 1000;
  const W = canvas.width, H = canvas.height;
  const res = [W, H];

  const srcTex = source.update(t);

  // 1) MASK — multiply by the phosphor triad at full device resolution.
  drawFullscreen(maskPrograms[params.mask_type], maskFBO, (p) => {
    bindTex(p, 'u_source', srcTex, 0);
    gl.uniform2fv(gl.getUniformLocation(p, 'u_resolution'), res);
    gl.uniform1f(gl.getUniformLocation(p, 'u_maskStrength'), params.mask_strength);
    gl.uniform1f(gl.getUniformLocation(p, 'u_time'), t);
  });

  // 2) PERSISTENCE — temporal FBO decay (afterglow).
  drawFullscreen(persistProg, persist.write, (p) => {
    bindTex(p, 'u_source', maskFBO.tex, 0);
    bindTex(p, 'u_previous', persist.read.tex, 1);
    gl.uniform1f(gl.getUniformLocation(p, 'u_decay'), params.persistence_decay);
  });
  persist.swap(); // persist.read now holds the current scene + afterglow

  // 3) BLOOM — separable gaussian over the bright-pass.
  drawFullscreen(bloomProg, bloom.write, (p) => {
    bindTex(p, 'u_source', persist.read.tex, 0);
    gl.uniform2fv(gl.getUniformLocation(p, 'u_resolution'), res);
    gl.uniform2f(gl.getUniformLocation(p, 'u_direction'), 1, 0);
    gl.uniform1f(gl.getUniformLocation(p, 'u_threshold'), 0.7);
    gl.uniform1f(gl.getUniformLocation(p, 'u_brightpass'), 1);
  });
  bloom.swap();
  drawFullscreen(bloomProg, bloom.write, (p) => {
    bindTex(p, 'u_source', bloom.read.tex, 0);
    gl.uniform2fv(gl.getUniformLocation(p, 'u_resolution'), res);
    gl.uniform2f(gl.getUniformLocation(p, 'u_direction'), 0, 1);
    gl.uniform1f(gl.getUniformLocation(p, 'u_threshold'), 0.7);
    gl.uniform1f(gl.getUniformLocation(p, 'u_brightpass'), 0);
  });
  bloom.swap();

  // 4) GEOMETRY — barrel, convergence, scanlines, rolling bar, bloom composite → screen.
  drawFullscreen(geomProg, null, (p) => {
    bindTex(p, 'u_source', persist.read.tex, 0);
    bindTex(p, 'u_bloom', bloom.read.tex, 1);
    gl.uniform2fv(gl.getUniformLocation(p, 'u_resolution'), res);
    gl.uniform1f(gl.getUniformLocation(p, 'u_time'), t);
    gl.uniform1f(gl.getUniformLocation(p, 'u_barrel'), params.barrel_amount);
    gl.uniform1f(gl.getUniformLocation(p, 'u_convergence'), params.convergence);
    gl.uniform1f(gl.getUniformLocation(p, 'u_scanline'), params.scanline_strength);
    gl.uniform1f(gl.getUniformLocation(p, 'u_bloomAmount'), params.bloom_amount);
    gl.uniform1f(gl.getUniformLocation(p, 'u_rollingBar'), params.rolling_bar);
  });

  requestAnimationFrame(loop);
}

// --- UI --------------------------------------------------------------------------------
function buildUI() {
  const panel = document.createElement('div');
  panel.className = 'panel';
  panel.innerHTML = `<h1>crt_phosphor_fx</h1>`;

  // Regime presets.
  const regimeRow = document.createElement('div');
  regimeRow.className = 'regimes';
  Object.keys(REGIMES).forEach((key) => {
    const b = document.createElement('button');
    b.textContent = REGIMES[key].label;
    b.onclick = () => { Object.assign(params, REGIMES[key]); syncUI(); };
    regimeRow.appendChild(b);
  });
  panel.appendChild(regimeRow);

  // Mask type select.
  const sel = document.createElement('select');
  sel.id = 'mask_type';
  MASK_TYPES.forEach((m) => {
    const o = document.createElement('option');
    o.value = m.id; o.textContent = m.label;
    sel.appendChild(o);
  });
  sel.onchange = () => { params.mask_type = sel.value; };
  const selLabel = document.createElement('label');
  selLabel.textContent = 'mask_type';
  selLabel.appendChild(sel);
  panel.appendChild(selLabel);

  // Sliders.
  const sliders = [
    ['scanline_strength', 0, 1, 0.01],
    ['persistence_decay', 0, 0.98, 0.01],
    ['bloom_amount', 0, 1, 0.01],
    ['barrel_amount', 0, 0.3, 0.005],
    ['convergence', 0, 0.1, 0.001],
    ['rolling_bar', 0, 0.5, 0.01],
    ['mask_strength', 0, 1, 0.01],
  ];
  sliders.forEach(([key, min, max, step]) => {
    const wrap = document.createElement('label');
    const val = document.createElement('span');
    const input = document.createElement('input');
    input.type = 'range';
    input.id = key; input.min = min; input.max = max; input.step = step;
    input.oninput = () => { params[key] = parseFloat(input.value); val.textContent = (+input.value).toFixed(3); };
    wrap.append(`${key}`, input, val);
    panel.appendChild(wrap);
  });

  // Source controls.
  const srcRow = document.createElement('div');
  srcRow.className = 'src';
  const pat = document.createElement('button'); pat.textContent = 'test pattern'; pat.onclick = () => source.usePattern();
  const cam = document.createElement('button'); cam.textContent = 'webcam'; cam.onclick = () => source.fromWebcam();
  const up = document.createElement('input'); up.type = 'file'; up.accept = 'image/*';
  up.onchange = (e) => { if (e.target.files[0]) source.fromImage(e.target.files[0]); };
  srcRow.append(pat, cam, up);
  panel.appendChild(srcRow);

  // Collapse toggle.
  const hide = document.createElement('button');
  hide.className = 'hide';
  hide.textContent = 'hide ▸';
  hide.onclick = () => {
    panel.classList.toggle('collapsed');
    hide.textContent = panel.classList.contains('collapsed') ? 'show ◂' : 'hide ▸';
  };
  panel.appendChild(hide);

  document.body.appendChild(panel);
  syncUI();
}

function syncUI() {
  document.getElementById('mask_type').value = params.mask_type;
  ['scanline_strength', 'persistence_decay', 'bloom_amount', 'barrel_amount',
   'convergence', 'rolling_bar', 'mask_strength'].forEach((key) => {
    const el = document.getElementById(key);
    if (el) {
      el.value = params[key];
      const span = el.parentElement.querySelector('span');
      if (span) span.textContent = (+params[key]).toFixed(3);
    }
  });
}

boot().catch((e) => {
  console.error(e);
  document.body.innerHTML = '<pre style="color:#ff9500;font-family:monospace;padding:2rem;white-space:pre-wrap">' +
    e.message + '</pre>';
});
