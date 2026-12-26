/**
 * Small interaction layer with a light pixel touch:
 * - initPeek: the image of a hovered project follows the pointer and resolves from coarse pixels to sharp
 * - initCursor: a square cursor that grows in steps over links and shows a label over projects
 * - revealLines: headlines slide up line by line out of a mask
 */
import gsap from 'gsap';

const fine = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Draw an image into a canvas at a given pixel block size (cover fit). 0 = sharp. */
function drawPixelated(ctx, img, w, h, block) {
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = w / h;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (ir > cr) sw = sh * cr;
  else sh = sw / cr;
  const sx = (img.naturalWidth - sw) / 2;
  const sy = (img.naturalHeight - sh) / 2;
  if (!block) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    return;
  }
  const tw = Math.max(1, Math.round(w / block));
  const th = Math.max(1, Math.round(h / block));
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, tw, th);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(ctx.canvas, 0, 0, tw, th, 0, 0, w, h);
}

export function initPeek(list, peek, { reduce = false } = {}) {
  if (!list || !peek || !fine()) return;
  const canvas = peek.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const cache = new Map();
  const pos = { x: 0, y: 0, tx: 0, ty: 0 };
  let raf = 0;
  let current = '';
  let steps = null;

  const size = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = peek.offsetWidth;
    const h = peek.offsetHeight;
    if (canvas.width !== Math.round(w * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    return [canvas.width, canvas.height];
  };
  const load = (src) => {
    if (!cache.has(src)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      cache.set(src, img.decode().then(() => img).catch(() => img));
    }
    return cache.get(src);
  };
  const show = async (src) => {
    current = src;
    const img = await load(src);
    if (current !== src) return;
    const [w, h] = size();
    steps?.kill();
    if (reduce) return drawPixelated(ctx, img, w, h, 0);
    // coarse blocks → sharp, in visible steps
    const seq = [Math.round(w / 6), Math.round(w / 14), Math.round(w / 32), Math.round(w / 72), 0];
    const st = { i: 0 };
    drawPixelated(ctx, img, w, h, seq[0]);
    steps = gsap.to(st, {
      i: seq.length - 1, duration: 0.42, ease: `steps(${seq.length - 1})`,
      onUpdate: () => drawPixelated(ctx, img, w, h, seq[Math.round(st.i)]),
    });
  };
  const move = () => {
    raf = 0;
    const k = reduce ? 1 : 0.16;
    pos.x += (pos.tx - pos.x) * k;
    pos.y += (pos.ty - pos.y) * k;
    peek.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    if (Math.abs(pos.tx - pos.x) > 0.5 || Math.abs(pos.ty - pos.y) > 0.5) raf = requestAnimationFrame(move);
  };

  list.addEventListener('pointermove', (e) => {
    const w = peek.offsetWidth;
    const h = peek.offsetHeight;
    // right of the pointer, flipped to the left near the edge, always inside the viewport
    pos.tx = e.clientX + 28 + w > window.innerWidth ? e.clientX - 28 - w : e.clientX + 28;
    pos.ty = Math.min(window.innerHeight - h - 16, Math.max(16, e.clientY - h / 2));
    if (!peek.classList.contains('is-on')) { pos.x = pos.tx; pos.y = pos.ty; }
    if (!raf) raf = requestAnimationFrame(move);
  });
  list.addEventListener('pointerover', (e) => {
    const a = e.target.closest('[data-img]');
    if (!a) return;
    if (a.dataset.img !== current) show(a.dataset.img);
    peek.classList.add('is-on');
  });
  list.addEventListener('pointerleave', () => peek.classList.remove('is-on'));
}

export function initCursor({ reduce = false } = {}) {
  if (!fine()) return;
  const el = document.createElement('div');
  el.className = 'cur';
  el.setAttribute('aria-hidden', 'true');
  const label = document.createElement('div');
  label.className = 'cur__label';
  label.setAttribute('aria-hidden', 'true');
  document.body.append(el, label);
  document.documentElement.classList.add('has-cur');
  const p = { x: -100, y: -100, tx: -100, ty: -100 };
  let raf = 0;
  const tick = () => {
    raf = 0;
    const k = reduce ? 1 : 0.32;
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    // snap to a 2 px grid: a hint of pixels in the motion
    const t = `translate3d(${Math.round(p.x / 2) * 2}px, ${Math.round(p.y / 2) * 2}px, 0)`;
    el.style.transform = t;
    label.style.transform = t;
    if (Math.abs(p.tx - p.x) > 0.3 || Math.abs(p.ty - p.y) > 0.3) raf = requestAnimationFrame(tick);
  };
  window.addEventListener('pointermove', (e) => {
    p.tx = e.clientX;
    p.ty = e.clientY;
    el.classList.add('is-on');
    label.classList.add('is-on');
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { el.classList.remove('is-on'); label.classList.remove('is-on'); });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-cur], a, button, input, label');
    const text = t?.dataset.cur || '';
    el.classList.toggle('is-link', !!t && !text);
    el.classList.toggle('is-label', !!text);
    label.classList.toggle('is-label', !!text);
    if (text) label.textContent = text;
  });
  window.addEventListener('pointerdown', () => el.classList.add('is-down'));
  window.addEventListener('pointerup', () => el.classList.remove('is-down'));
}

/** Split a headline into lines and slide each line up out of a mask. Restores the markup afterwards. */
export function revealLines(el, { delay = 0 } = {}) {
  const original = el.innerHTML;
  const words = [];
  const nodes = [...el.childNodes];
  el.innerHTML = '';
  for (const n of nodes) {
    if (n.nodeType === 3) {
      n.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { el.append(' '); return; }
        const w = document.createElement('span');
        w.className = 'wd';
        w.textContent = part;
        el.append(w);
        words.push(w);
      });
    } else if (n.nodeType === 1) {
      const w = document.createElement('span');
      w.className = 'wd';
      w.append(n);
      el.append(w);
      words.push(w);
    }
  }
  const lines = [];
  let top = null;
  for (const w of words) {
    const t = w.offsetTop;
    if (top === null || Math.abs(t - top) > 4) { lines.push([]); top = t; }
    lines[lines.length - 1].push(w);
  }
  el.innerHTML = '';
  const inners = lines.map((ws) => {
    const ln = document.createElement('span');
    ln.className = 'ln';
    const inner = document.createElement('span');
    inner.className = 'ln__in';
    ws.forEach((w, i) => { if (i) inner.append(' '); inner.append(...w.childNodes); });
    ln.append(inner);
    el.append(ln);
    return inner;
  });
  return gsap.fromTo(inners, { yPercent: 110 }, {
    yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay,
    onComplete: () => { el.innerHTML = original; },
  });
}
