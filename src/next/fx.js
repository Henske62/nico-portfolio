/*
 * Header background: a fluid, grainy gradient rendered in a small WebGL shader.
 * It follows the pointer and changes colour *and behaviour* with the Work/Life slider:
 * Work flows slowly in one direction, tight and orderly; Life is looser, faster, more swirly.
 */

// Three colours per station, close to the header colour so the type stays readable
const PALETTES = [
  ['#e6e9e5', '#c8d6cc', '#9fbfa9'], // Agentur
  ['#d9e2dc', '#bdd0c4', '#8fb3a0'], // Erfahrung
  ['#cdd8d6', '#b1c6c6', '#86a8b0'], // Projekte
  ['#c7cde4', '#aab6de', '#8b9be0'], // Side Projects
  ['#8fa6ec', '#aabcf3', '#6d8ae6'], // Gedichte
  ['#3a60d3', '#2849bd', '#6283e3'], // Reisen
  ['#1c4ed8', '#123cae', '#4772ea'], // Köln
];

const VERT = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_life;
uniform vec3 u_c1, u_c2, u_c3;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m; m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}
float fbm(vec2 p) {
  float f = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { f += a * snoise(p); p = p * 2.02 + 17.0; a *= 0.5; }
  return f;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / u_res.y;
  vec2 p = vec2(uv.x * aspect, uv.y);

  // Behaviour along the slider
  float L = u_life;
  float speed = mix(0.035, 0.11, L);
  float warp = mix(0.55, 2.1, L);
  float scale = mix(1.5, 0.85, L);
  float rad = mix(0.14, 0.34, L);
  // Work: stretched into horizontal currents with a steady drift; Life: round, free
  vec2 sp = p * scale * vec2(mix(0.32, 1.0, L), 1.0);
  float t = u_time * speed;
  vec2 drift = vec2(-t * mix(1.6, 0.2, L), 0.0);

  // Pointer: a soft blob that pushes the field away
  vec2 m = vec2(u_mouse.x * aspect, u_mouse.y);
  vec2 d = p - m;
  float blob = exp(-dot(d, d) / (rad * rad));

  vec2 q = vec2(fbm(sp + drift + vec2(0.0, t)), fbm(sp + drift + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(sp + warp * q + vec2(1.7, 9.2) + 0.15 * t), fbm(sp + warp * q + vec2(8.3, 2.8) - 0.12 * t));
  float n = fbm(sp + warp * r - normalize(d + 1e-4) * blob * mix(0.5, 1.4, L)) * 0.5 + 0.5;

  vec3 col = mix(u_c1, u_c2, smoothstep(0.25, 0.75, n));
  col = mix(col, u_c3, smoothstep(0.58, 0.95, n) * 0.75);
  col = mix(col, u_c3, blob * mix(0.45, 0.6, L));
  gl_FragColor = vec4(col, 1.0);
}`;

const hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255);
const PAL = PALETTES.map((p) => p.map(hex));
const lerp = (a, b, t) => a + (b - a) * t;

/** Film grain as a tiny tiled noise image (full resolution, independent of the shader) */
function grainUrl() {
  const c = document.createElement('canvas');
  c.width = c.height = 160;
  const g = c.getContext('2d');
  const img = g.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.random() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

export function initFx({ reduce }) {
  const layer = document.createElement('div');
  layer.className = 'fx';
  layer.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  const grain = document.createElement('div');
  grain.className = 'fx__grain';
  layer.append(canvas, grain);

  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return { setV() {}, resize() {} };

  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = sh(gl.VERTEX_SHADER, VERT);
  const fs = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return { setV() {}, resize() {} };
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return { setV() {}, resize() {} };
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['u_res', 'u_time', 'u_mouse', 'u_life', 'u_c1', 'u_c2', 'u_c3'].map((n) => [n, gl.getUniformLocation(prog, n)]));

  grain.style.backgroundImage = `url(${grainUrl()})`;
  document.body.prepend(layer);
  document.documentElement.classList.add('has-fx');

  // Render at half resolution: the shapes are soft, the grain sits on top at full resolution
  const SCALE = 0.5;
  let w = 0, h = 0;
  function resize(height) {
    h = Math.max(1, Math.round(height || window.innerHeight));
    w = window.innerWidth;
    layer.style.height = `${h}px`;
    canvas.width = Math.max(1, Math.round(w * SCALE));
    canvas.height = Math.max(1, Math.round(h * SCALE));
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (reduce) draw(0);
  }

  let vTarget = 0, v = 0;
  const mouse = { x: 0.72, y: 0.55, tx: 0.72, ty: 0.55, last: 0 };
  window.addEventListener('pointermove', (e) => {
    if (e.clientY > h) return;
    mouse.tx = e.clientX / w;
    mouse.ty = 1 - e.clientY / h;
    mouse.last = performance.now();
  }, { passive: true });

  function draw(time) {
    const i = Math.min(5, Math.floor(v));
    const f = Math.min(1, v - i);
    const c = [0, 1, 2].map((k) => PAL[i][k].map((x, j) => lerp(x, PAL[i + 1][k][j], f)));
    gl.uniform2f(U.u_res, canvas.width, canvas.height);
    gl.uniform1f(U.u_time, time / 1000);
    gl.uniform2f(U.u_mouse, mouse.x, mouse.y);
    gl.uniform1f(U.u_life, v / 6);
    gl.uniform3fv(U.u_c1, c[0]);
    gl.uniform3fv(U.u_c2, c[1]);
    gl.uniform3fv(U.u_c3, c[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  let raf = 0;
  const visible = () => !document.hidden && window.scrollY < h;
  function frame(now) {
    raf = 0;
    // No pointer for a while (or a phone): the blob drifts on its own
    if (now - mouse.last > 3000) {
      mouse.tx = 0.5 + Math.cos(now / 5200) * 0.3;
      mouse.ty = 0.5 + Math.sin(now / 3900) * 0.25;
    }
    const k = now - mouse.last > 3000 ? 0.01 : 0.06;
    mouse.x += (mouse.tx - mouse.x) * k;
    mouse.y += (mouse.ty - mouse.y) * k;
    v += (vTarget - v) * 0.08;
    draw(now);
    if (visible()) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!reduce && !raf && visible()) raf = requestAnimationFrame(frame); };
  window.addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', wake);

  resize();
  if (reduce) draw(0);
  else wake();

  return {
    setV(next) {
      vTarget = Number(next);
      if (reduce) { v = vTarget; draw(0); }
    },
    resize,
  };
}
