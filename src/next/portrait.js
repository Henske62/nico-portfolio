/**
 * Header portrait as a square halftone in the header ink.
 * Work: fine, strict grid. Towards Life: coarser and looser.
 * Under the pointer the dots move aside and settle back.
 */
const lerp = (a, b, t) => a + (b - a) * t;

export function initPortrait(canvas, { src, reduce = false } = {}) {
  const ctx = canvas.getContext('2d');
  const host = canvas.parentElement;
  let data = null; // { w, h, lum: Float32Array, alpha: Float32Array }
  let v = 0;
  let cell = 0;
  let dots = [];
  let W = 0;
  let H = 0;
  let dpr = 1;
  const ptr = { x: -9999, y: -9999, sx: -9999, sy: -9999, k: 0, on: false };
  let raf = 0;

  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  img.onload = () => {
    const off = document.createElement('canvas');
    off.width = img.naturalWidth;
    off.height = img.naturalHeight;
    const o = off.getContext('2d', { willReadFrequently: true });
    o.drawImage(img, 0, 0);
    const px = o.getImageData(0, 0, off.width, off.height).data;
    const n = off.width * off.height;
    const lum = new Float32Array(n);
    const alpha = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      lum[i] = px[i * 4] / 255;
      alpha[i] = px[i * 4 + 3] / 255;
    }
    data = { w: off.width, h: off.height, lum, alpha };
    resize();
  };

  function sample(x0, y0, x1, y1) {
    // average darkness and coverage over a cell, in source pixels
    const { w, lum, alpha } = data;
    let d = 0;
    let a = 0;
    let c = 0;
    const step = Math.max(1, Math.floor((x1 - x0) / 3));
    for (let y = Math.floor(y0); y < y1; y += step) {
      for (let x = Math.floor(x0); x < x1; x += step) {
        const i = y * w + x;
        a += alpha[i];
        d += (1 - lum[i]) * alpha[i];
        c++;
      }
    }
    return c ? [a ? d / a : 0, a / c] : [0, 0];
  }

  function build() {
    if (!data || !W) return;
    const t = v / 6;
    cell = Math.round(lerp(6, 12, t));
    const scale = data.w / W; // source px per css px (square image, square canvas)
    dots = [];
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let y = cell / 2; y < H; y += cell) {
      for (let x = cell / 2; x < W; x += cell) {
        const sx0 = Math.max(0, (x - cell / 2) * scale);
        const sy0 = Math.max(0, (y - cell / 2) * scale);
        const sx1 = Math.min(data.w, (x + cell / 2) * scale);
        const sy1 = Math.min(data.h, (y + cell / 2) * scale);
        const [dark, cover] = sample(sx0, sy0, sx1, sy1);
        if (cover < 0.35) continue;
        // a floor keeps light areas (face) readable as a shape
        const s = cell * lerp(0.14, 1, Math.pow(dark, 1.15)) * Math.min(1, cover * 1.3);
        dots.push({ x, y, s, jx: rnd() * 2 - 1, jy: rnd() * 2 - 1 });
      }
    }
  }

  function resize() {
    const r = host.getBoundingClientRect();
    const size = Math.floor(Math.min(r.width, r.height));
    if (!size) return;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = H = size;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    build();
    draw();
  }

  function draw() {
    if (!dots.length) return;
    const t = v / 6;
    const loose = t * t * cell * 0.4; // Life: dots drift off the grid
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = getComputedStyle(canvas).color;
    const R = Math.max(70, W * 0.2);
    const push = 26 * ptr.k;
    for (const d of dots) {
      let x = d.x + d.jx * loose;
      let y = d.y + d.jy * loose;
      if (push > 0.05) {
        const dx = x - ptr.sx;
        const dy = y - ptr.sy;
        const dist = Math.hypot(dx, dy);
        if (dist < R && dist > 0.01) {
          const f = (1 - dist / R) ** 2 * push;
          x += (dx / dist) * f;
          y += (dy / dist) * f;
        }
      }
      ctx.fillRect(x - d.s / 2, y - d.s / 2, d.s, d.s);
    }
  }

  function tick() {
    raf = 0;
    const ease = reduce ? 1 : 0.18;
    ptr.sx += (ptr.x - ptr.sx) * ease;
    ptr.sy += (ptr.y - ptr.sy) * ease;
    ptr.k += ((ptr.on ? 1 : 0) - ptr.k) * (reduce ? 1 : 0.08);
    draw();
    const moving = Math.abs(ptr.x - ptr.sx) > 0.3 || Math.abs(ptr.y - ptr.sy) > 0.3;
    const fading = Math.abs((ptr.on ? 1 : 0) - ptr.k) > 0.004;
    if (moving || fading) raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    // listen on the whole header, so the dots react before the pointer is on the face
    const zone = canvas.closest('header') || host;
    zone.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      ptr.x = e.clientX - r.left;
      ptr.y = e.clientY - r.top;
      if (!ptr.on) { ptr.sx = ptr.x; ptr.sy = ptr.y; }
      ptr.on = true;
      kick();
    });
    zone.addEventListener('pointerleave', () => { ptr.on = false; kick(); });
  }
  window.addEventListener('resize', resize);
  // header colour fades for 0.5 s when the station changes: redraw during the fade
  let fadeUntil = 0;
  const fade = () => {
    draw();
    if (performance.now() < fadeUntil) requestAnimationFrame(fade);
  };

  return {
    setV(next) {
      v = next;
      const c = Math.round(lerp(6, 12, v / 6));
      if (c !== cell) build();
      draw();
    },
    recolor() {
      const run = performance.now() >= fadeUntil;
      fadeUntil = performance.now() + 650;
      if (run) requestAnimationFrame(fade);
    },
    resize,
  };
}
