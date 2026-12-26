/**
 * Station icon in the header: on a change the pixels flip one by one, in random order,
 * from the old motif to the new one. Drawn in the header ink, so it follows the station colour.
 */
import { ICONS, parseIcon } from './icons.js';

const N = 16;

export function initPixelIcon(canvas, { reduce = false } = {}) {
  const ctx = canvas.getContext('2d');
  const shapes = Object.fromEntries(Object.entries(ICONS).map(([k, v]) => [k, parseIcon(v)]));
  const cur = new Float32Array(N * N);
  let queue = [];
  let target = null;
  let raf = 0;
  let until = 0;
  let size = 0;

  const resize = () => {
    const css = canvas.clientWidth;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    // whole device pixels per cell keep the edges crisp
    const cell = Math.max(1, Math.floor((css * dpr) / N));
    size = cell * N;
    canvas.width = size;
    canvas.height = size;
    draw();
  };

  function draw() {
    if (!size) return;
    const c = size / N;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = getComputedStyle(canvas).color;
    for (let i = 0; i < N * N; i++) {
      if (!cur[i]) continue;
      ctx.globalAlpha = cur[i];
      ctx.fillRect((i % N) * c, Math.floor(i / N) * c, c, c);
    }
    ctx.globalAlpha = 1;
  }

  function tick() {
    raf = 0;
    // flip a batch of pixels per frame: about 0.45 s for a full change
    const per = Math.max(4, Math.ceil(queue.length / 14));
    for (let k = 0; k < per && queue.length; k++) {
      const i = queue.pop();
      cur[i] = target[i];
    }
    draw();
    // keep redrawing while the header colour fades
    if (queue.length || performance.now() < until) raf = requestAnimationFrame(tick);
  }

  return {
    set(id) {
      const next = shapes[id];
      if (!next) return;
      target = next;
      if (reduce || !size) {
        cur.set(next);
        queue = [];
        draw();
        until = performance.now() + 650;
        if (size && !raf) raf = requestAnimationFrame(tick);
        return;
      }
      queue = [];
      for (let i = 0; i < N * N; i++) if (cur[i] !== next[i]) queue.push(i);
      for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
      until = performance.now() + 650;
      if (!raf) raf = requestAnimationFrame(tick);
    },
    resize,
  };
}
