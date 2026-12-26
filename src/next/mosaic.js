/**
 * Header background as a slow pixel mosaic in the station colour.
 * One low-resolution field covers header + intro; each gets its own canvas, scaled up with hard edges.
 * Tones drift slowly (value noise, stretched vertically into streaks), the pointer lifts the cells near it.
 * Frames step at a low rate on purpose: it should feel like pixels, not like a fluid gradient.
 */

const parse = (c) => {
  const m = c.match(/[\d.]+/g);
  return m ? m.slice(0, 3).map(Number) : [230, 233, 229];
};

// value noise 3D, smooth
const P = new Uint8Array(512);
{
  const p = [...Array(256).keys()];
  let s = 7;
  for (let i = 255; i > 0; i--) {
    s = (s * 16807) % 2147483647;
    const j = s % (i + 1);
    [p[i], p[j]] = [p[j], p[i]];
  }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
}
const fade = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const h = (x, y, z) => P[(P[(P[x & 255] + y) & 255] + z) & 255] / 255;
function noise(x, y, z) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);
  const u = fade(x - xi);
  const v = fade(y - yi);
  const w = fade(z - zi);
  const a = lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), u), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v);
  const b = lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v);
  return lerp(a, b, w) * 2 - 1;
}

export function initMosaic(header, intro, { reduce = false } = {}) {
  const parts = [header, intro].map((host) => {
    const c = document.createElement('canvas');
    c.className = 'mosaic';
    c.setAttribute('aria-hidden', 'true');
    host.prepend(c);
    return { host, c, ctx: c.getContext('2d'), y0: 0, rows: 0 };
  });
  let cols = 0;
  let cell = 30;
  let img = null;
  const ptr = { x: -1e4, y: -1e4, k: 0, on: false };
  let last = 0;
  let t = Math.random() * 100;

  function layout() {
    const w = header.offsetWidth;
    cell = w < 761 ? 22 : 30;
    cols = Math.ceil(w / cell);
    let y = 0;
    for (const p of parts) {
      const hgt = p.host.offsetHeight;
      p.rows = Math.ceil(hgt / cell);
      p.y0 = y;
      y += p.rows;
      p.c.width = cols;
      p.c.height = p.rows;
      p.c.style.width = `${cols * cell}px`;
      p.c.style.height = `${p.rows * cell}px`;
    }
    frame(true);
  }

  function frame(force) {
    const base = parse(getComputedStyle(header).backgroundColor);
    const ink = parse(getComputedStyle(header).color);
    // light stations get a softer range than the saturated blue ones
    const lum = (0.299 * base[0] + 0.587 * base[1] + 0.114 * base[2]) / 255;
    const up = lum > 0.8 ? 0.75 : 0.46;
    const down = lum > 0.8 ? 0.13 : 0.24;
    for (const p of parts) {
      if (!p.rows) continue;
      if (!img || img.width !== cols || img.height !== p.rows) img = p.ctx.createImageData(cols, p.rows);
      const d = img.data;
      for (let y = 0; y < p.rows; y++) {
        const gy = y + p.y0;
        for (let x = 0; x < cols; x++) {
          // stretched vertically: streaky columns rather than round blobs
          let n = (noise(x * 0.16, gy * 0.07, t) * 0.75 + noise(x * 0.5, gy * 0.22, t * 1.6) * 0.25) * 1.6;
          if (ptr.k > 0.01) {
            const dx = x - ptr.x;
            const dy = gy - ptr.y;
            const f = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy * 0.6) / 6);
            n += f * f * 0.9 * ptr.k;
          }
          const i = (y * cols + x) * 4;
          if (n >= 0) {
            const m = Math.min(1, n) * up;
            d[i] = base[0] + (255 - base[0]) * m;
            d[i + 1] = base[1] + (255 - base[1]) * m;
            d[i + 2] = base[2] + (255 - base[2]) * m;
          } else {
            const m = Math.min(1, -n) * down;
            d[i] = base[0] + (ink[0] - base[0]) * m;
            d[i + 1] = base[1] + (ink[1] - base[1]) * m;
            d[i + 2] = base[2] + (ink[2] - base[2]) * m;
          }
          d[i + 3] = 255;
        }
      }
      p.ctx.putImageData(img, 0, 0);
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    // about 10 frames per second: stepped like pixels
    if (now - last < 100) return;
    const dt = Math.min(0.3, (now - last) / 1000);
    last = now;
    if (header.getBoundingClientRect().bottom <= 0 && intro.getBoundingClientRect().bottom <= 0) return;
    t += dt * 0.12;
    ptr.k += ((ptr.on ? 1 : 0) - ptr.k) * 0.25;
    frame();
  }

  window.addEventListener('resize', layout);
  if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    for (const p of parts) {
      p.host.addEventListener('pointermove', (e) => {
        const r = p.c.getBoundingClientRect();
        ptr.x = (e.clientX - r.left) / cell;
        ptr.y = (e.clientY - r.top) / cell + p.y0;
        ptr.on = true;
      });
      p.host.addEventListener('pointerleave', () => { ptr.on = false; });
    }
  }
  layout();
  if (reduce) {
    // still: one frame, redrawn while the header colour fades after a station change
    let until = 0;
    const fadeLoop = () => { frame(); if (performance.now() < until) requestAnimationFrame(fadeLoop); };
    return { layout, recolor() { until = performance.now() + 650; requestAnimationFrame(fadeLoop); } };
  }
  requestAnimationFrame(loop);
  return { layout, recolor() {} };
}
