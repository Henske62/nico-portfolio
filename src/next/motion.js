import gsap from 'gsap';

/*
 * Header motion, made from type rather than decoration.
 * 1. The name: its weight follows the Work/Life slider (900 → 300) and letters near the
 *    pointer swing towards the opposite weight, like a wave running through the name.
 * 2. Labels roll out upwards and the new ones roll in from below when the station changes.
 */

const W_WORK = 900;
const W_LIFE = 300;

/** Splits the name into letters, keeps it at 85 % of the viewport width and drives the weights */
export function initName(el, { reduce }) {
  const text = el.textContent.trim();
  el.setAttribute('aria-label', text);
  el.innerHTML = [...text].map((c) => `<span class="nl" aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  const letters = [...el.children];
  const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce;

  let base = W_WORK;
  const cur = letters.map(() => W_WORK);
  let centers = [];
  let pointer = null;
  let raf = 0;

  // The font only has a weight axis: lighter means narrower. The size is fixed by the heaviest
  // cut (so the name is always exactly as tall), the missing width goes into the letter spacing.
  function fit() {
    const target = document.documentElement.clientWidth * 0.85;
    el.style.letterSpacing = '0px';
    letters.forEach((l) => { l.style.fontWeight = String(W_WORK); });
    el.style.fontSize = '100px';
    const w0 = el.scrollWidth;
    if (!w0) return;
    el.style.fontSize = `${(100 * target) / w0}px`;
    letters.forEach((l) => { l.style.fontWeight = String(Math.round(base)); });
    const gap = (target - el.scrollWidth) / (letters.length - 1);
    el.style.letterSpacing = `${Math.max(0, gap)}px`;
    letters[letters.length - 1].style.letterSpacing = '0px';
    const er = el.getBoundingClientRect();
    centers = letters.map((l) => {
      const r = l.getBoundingClientRect();
      return { x: r.left - er.left + r.width / 2, y: r.top - er.top + r.height / 2 };
    });
    letters.forEach((l, k) => { l.style.fontWeight = String(Math.round(cur[k])); });
    measure();
  }

  // Cap height, its offset in the line and the stem width at both ends of the weight range:
  // the burger draws its bars from these so they look like strokes of the name.
  function measure() {
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize);
    const ctx = document.createElement('canvas').getContext('2d');
    const stem = (w) => {
      ctx.font = `${w} ${size}px ${cs.fontFamily}`;
      const m = ctx.measureText('I');
      return m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    };
    ctx.font = `${W_WORK} ${size}px ${cs.fontFamily}`;
    const h = ctx.measureText('H');
    const cap = h.actualBoundingBoxAscent;
    const lh = parseFloat(cs.lineHeight) || size * 1.2;
    const half = (lh - (h.fontBoundingBoxAscent + h.fontBoundingBoxDescent)) / 2;
    const top = el.getBoundingClientRect().top + window.scrollY + half + h.fontBoundingBoxAscent - cap;
    const r = document.documentElement.style;
    r.setProperty('--cap', `${cap}px`);
    r.setProperty('--cap-top', `${top}px`);
    r.setProperty('--stem-work', `${stem(W_WORK)}px`);
    r.setProperty('--stem-life', `${stem(W_LIFE)}px`);
  }

  function targets() {
    if (!pointer) return letters.map(() => base);
    const radius = Math.max(120, window.innerWidth * 0.16);
    // Heavy name → nearby letters get lighter; light name → nearby letters get heavier
    const swing = base > 600 ? -(base - 250) * 0.75 : (W_WORK - base) * 0.85;
    const er = el.getBoundingClientRect();
    return centers.map((c) => {
      const dx = pointer.x - (er.left + c.x);
      const dy = pointer.y - (er.top + c.y);
      const fall = Math.exp(-(dx * dx + dy * dy * 0.6) / (radius * radius));
      return base + swing * fall;
    });
  }

  function tick() {
    raf = 0;
    const t = targets();
    let moving = false;
    letters.forEach((l, k) => {
      cur[k] += (t[k] - cur[k]) * 0.16;
      if (Math.abs(t[k] - cur[k]) > 0.5) moving = true;
      else cur[k] = t[k];
      l.style.fontWeight = String(Math.round(cur[k]));
    });
    if (moving) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };

  if (hover) {
    const header = el.closest('header');
    header.addEventListener('pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY }; wake(); });
    header.addEventListener('pointerleave', () => { pointer = null; wake(); });
  }

  let fitRaf = 0;
  return {
    /** v: slider position 0 (Work) … 6 (Life) */
    setV(v) {
      base = W_WORK + (W_LIFE - W_WORK) * (Number(v) / 6);
      document.documentElement.style.setProperty('--nw', String(1 - Number(v) / 6));
      if (!pointer) cur.fill(base);
      if (!fitRaf) fitRaf = requestAnimationFrame(() => { fitRaf = 0; fit(); });
      wake();
    },
    fit,
  };
}

/** Rolls the old text up and out, the new text in from below */
export function makeRoller(el, { reduce }) {
  el.classList.add('roll');
  const inner = document.createElement('span');
  inner.className = 'roll__in';
  inner.textContent = el.textContent;
  el.replaceChildren(inner);
  let tl = null;
  return (text) => {
    if (inner.textContent === text && !tl) return;
    if (reduce) { inner.textContent = text; return; }
    tl?.kill();
    tl = gsap.timeline({ onComplete: () => { tl = null; } })
      .to(inner, { yPercent: -110, duration: 0.2, ease: 'power2.in' })
      .add(() => { inner.textContent = text; })
      .fromTo(inner, { yPercent: 110 }, { yPercent: 0, duration: 0.55, ease: 'expo.out' });
  };
}
