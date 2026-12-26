/**
 * Agentur: a large æ built from pixels, next to the text column.
 * The glyph is rendered once in the name's typeface, sampled into cells and drawn as a mosaic.
 * While the section scrolls in, the cells appear in random order; afterwards the tones keep drifting slightly.
 */

export function initAeMark(host, { reduce = false } = {}) {
  if (!host) return;
  const canvas = host.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const section = host.closest('section');
  let cols = 0;
  let rows = 0;
  let cell = 14;
  let cover = null; // glyph coverage per cell, 0…1
  let order = null; // random threshold per cell for the build-up
  let shown = reduce ? 1 : 0;
  let raf = 0;

  function sample() {
    const w = host.clientWidth;
    // a sticky square-ish field that fits on screen, not the whole column height
    const h = Math.min(host.clientHeight, w * 1.05, window.innerHeight * 0.78);
    if (!w || !h) return;
    cell = w < 500 ? 10 : 14;
    cols = Math.floor(w / cell);
    rows = Math.floor(h / cell);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(cols * cell * dpr);
    canvas.height = Math.round(rows * cell * dpr);
    canvas.style.width = `${cols * cell}px`;
    canvas.style.height = `${rows * cell}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // render the glyph at 4× the cell grid, then average blocks of 4 × 4
    const S = 4;
    const off = document.createElement('canvas');
    off.width = cols * S;
    off.height = rows * S;
    const o = off.getContext('2d');
    const family = getComputedStyle(document.querySelector('.wl__name') || document.body).fontFamily;
    let size = off.height;
    o.font = `900 ${size}px ${family}`;
    let m = o.measureText('æ');
    const gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    size *= Math.min((off.width * 0.98) / gw, (off.height * 0.98) / gh);
    o.font = `900 ${size}px ${family}`;
    m = o.measureText('æ');
    const x = (off.width - (m.actualBoundingBoxLeft + m.actualBoundingBoxRight)) / 2 + m.actualBoundingBoxLeft;
    const y = (off.height - (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)) / 2 + m.actualBoundingBoxAscent;
    o.fillStyle = '#000';
    o.fillText('æ', x, y);
    const d = o.getImageData(0, 0, off.width, off.height).data;
    cover = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let a = 0;
        for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) a += d[((r * S + j) * off.width + c * S + i) * 4 + 3];
        cover[r * cols + c] = a / (S * S * 255);
      }
    }
    order = new Float32Array(cols * rows).map(() => Math.random());
    draw(performance.now());
  }

  function draw(now) {
    if (!cover) return;
    ctx.fillStyle = getComputedStyle(host).color;
    const t = now / 1000;
    ctx.clearRect(0, 0, cols * cell, rows * cell);
    for (let k = 0; k < cover.length; k++) {
      const cv = cover[k];
      if (cv < 0.04) continue;
      // build-up: each cell appears when the progress passes its threshold
      const vis = Math.max(0, Math.min(1, (shown * 1.25 - order[k]) * 6));
      if (!vis) continue;
      // tones in five steps; inner cells drift a little, edge cells keep their partial tone
      // a slow wave runs diagonally through the letter; edge cells keep their partial tone in steps
      const c = k % cols;
      const r = Math.floor(k / cols);
      const wave = reduce ? 0 : Math.sin(t * 1.1 - c * 0.22 - r * 0.14) * 0.09;
      let v = cv > 0.96 ? 0.9 + wave : Math.round(cv * 0.85 * 4) / 4;
      v = Math.max(0, Math.min(1, v));
      v *= vis;
      ctx.globalAlpha = v;
      ctx.fillRect((k % cols) * cell, Math.floor(k / cols) * cell, cell, cell);
    }
    ctx.globalAlpha = 1;
  }

  function progress() {
    const r = section.getBoundingClientRect();
    const vh = window.innerHeight;
    // 0 when the section top enters the bottom of the viewport, 1 when it reaches a third from the top
    return Math.max(0, Math.min(1, (vh - r.top) / (vh * 0.66)));
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (section.hidden || !host.offsetParent) return;
    const r = host.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) return;
    shown = Math.max(shown, progress());
    draw(now);
  }

  const ro = new ResizeObserver(() => sample());
  ro.observe(host);
  document.fonts?.ready.then(sample);
  if (reduce) {
    window.addEventListener('scroll', () => draw(0), { passive: true });
  } else {
    raf = requestAnimationFrame(loop);
  }
  return { reset() { if (!reduce) shown = 0; } };
}
