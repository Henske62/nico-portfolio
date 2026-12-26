import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PROJECTS } from '../js/utils.js';
import outlines from './country-outlines.json';
import './next.scss';

gsap.registerPlugin(ScrollTrigger);

const STATIONS = [
  { id: 'agentur', title: 'Meine Agentur', line: 'hier arbeite ich', tick: 'Agentur' },
  { id: 'erfahrung', title: 'Meine Erfahrung', line: 'wo ich gelernt habe', tick: 'Erfahrung' },
  { id: 'projekte', title: 'Meine Projekte', line: 'was ich für andere mache', tick: 'Projekte' },
  { id: 'side-projects', title: 'Meine Side Projects', line: 'wo beides zusammenkommt', tick: 'Side Projects' },
  { id: 'gedichte', title: 'Meine Gedichte', line: 'was ich für mich mache', tick: 'Gedichte' },
  { id: 'reisen', title: 'Meine Reisen', line: 'wo ich gewesen bin', tick: 'Reisen' },
  { id: 'koeln', title: 'Mein Köln', line: 'hier lebe ich', tick: 'Köln' },
];

/** Placeholder trips until the real list (or the travel atlas) feeds this. Outline = example country. */
const TRIPS = [
  { cc: 'IL', when: '[Jahr]', place: '[Land, z. B. Israel]', text: '[Ein Satz zur Reise]' },
  { cc: 'NL', when: '[Jahr]', place: '[Land, z. B. Niederlande]', text: '[Ein Satz zur Reise]' },
  { cc: 'IS', when: '[Jahr]', place: '[Land, z. B. Island]', text: '[Ein Satz zur Reise]' },
  { cc: 'AT', when: '[Jahr]', place: '[Land, z. B. Österreich]', text: '[Ein Satz zur Reise]' },
  { cc: 'GR', when: '[Jahr]', place: '[Land, z. B. Griechenland]', text: '[Ein Satz zur Reise]' },
  { cc: 'PT', when: '[Jahr]', place: '[Land, z. B. Portugal]', text: '[Ein Satz zur Reise]' },
];

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function renderProjects() {
  const list = $('[data-projects]');
  const items = PROJECTS.filter((p) => p.slug !== 'padeldesk' && p.slug !== 'colletro');
  list.innerHTML = items
    .map(
      (p, i) => `
    <li class="project">
      <a href="/projects/${esc(p.slug)}.html">
        <span class="project__media"><img src="${esc(p.image)}" alt="${esc(p.title)}" loading="${i < 2 ? 'eager' : 'lazy'}" /></span>
        <span class="project__meta">
          <span class="project__no">${String(i + 1).padStart(2, '0')}</span>
          <span class="project__title">${esc(p.title)}</span>
          <span class="project__tag">${esc(p.tag)} · ${esc(p.year)}</span>
          <span class="project__sum">${esc(p.summary || '')}</span>
        </span>
      </a>
    </li>`,
    )
    .join('');
}

function renderTrips() {
  $('[data-trips]').innerHTML = TRIPS.map(
    (t) => `
    <li class="trip" data-in>
      <svg class="trip__shape" viewBox="0 0 100 100" aria-hidden="true"><path d="${outlines[t.cc] || ''}" /></svg>
      <div>
        <span class="timeline__when">${esc(t.when)}</span>
        <h2 class="timeline__role">${esc(t.place)}</h2>
        <p class="text">${esc(t.text)}</p>
      </div>
    </li>`,
  ).join('');
}

function renderTicks(go) {
  const ol = $('[data-wl-ticks]');
  ol.innerHTML = STATIONS.map(
    (s, i) => `<li style="--i:${i}"><button type="button" data-tick="${i}" aria-label="${esc(s.title)}"><span class="dot"></span><span class="lbl">${esc(s.tick)}</span></button></li>`,
  ).join('');
  ol.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tick]');
    if (b) go(Number(b.dataset.tick));
  });
}

function main() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  renderProjects();
  renderTrips();

  const root = document.documentElement;
  const header = $('[data-wl]');
  const range = $('[data-wl-range]');
  const title = $('[data-wl-title]');
  const line = $('[data-wl-line]');
  const mini = $('[data-wl-mini]');
  const count = $('[data-wl-count]');
  const panels = STATIONS.map((s) => $(`[data-station-panel="${s.id}"]`));

  const lenis = reduce.matches ? null : new Lenis({ lerp: 0.12 });
  if (lenis) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  let current = -1;
  let triggers = [];

  function setLabels(i) {
    const s = STATIONS[i];
    title.textContent = s.title;
    line.textContent = s.line;
    mini.textContent = s.title;
    count.textContent = `${String(i + 1).padStart(2, '0')} / 07`;
    root.dataset.station = s.id;
    $$('[data-tick]').forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false'));
    range.setAttribute('aria-valuetext', s.title);
  }

  function animatePanel(panel) {
    triggers.forEach((t) => t.kill());
    triggers = [];
    if (reduce.matches) return;
    $$('[data-in]', panel).forEach((el, k) => {
      gsap.fromTo(el, { y: 28, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', delay: k < 3 ? k * 0.06 : 0,
        scrollTrigger: k < 3 ? undefined : { trigger: el, start: 'top 92%', once: true },
      });
    });
    $$('[data-reveal]', panel).forEach((el) => {
      gsap.fromTo(el, { clipPath: 'inset(18% 0% 18% 0% round 20px)', scale: 1.06 }, {
        clipPath: 'inset(0% 0% 0% 0% round 20px)', scale: 1, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 45%', scrub: true },
      });
    });
    // Projects: image wipes up from the bottom, then drifts slightly while scrolling; meta slides in from the left
    $$('.project', panel).forEach((row) => {
      const media = $('.project__media', row);
      const img = $('img', row);
      const meta = $('.project__meta', row);
      const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%', once: true } });
      tl.fromTo(media, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'expo.out' })
        .fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.4, ease: 'expo.out' }, 0)
        .fromTo(meta.children, { x: -24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, stagger: 0.06, ease: 'power3.out' }, 0.2);
      gsap.fromTo(img, { yPercent: -6 }, {
        yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: row, start: 'top bottom', end: 'bottom top', scrub: true },
      });
    });
    $$('.trip__shape path', panel).forEach((p) => {
      const len = p.getTotalLength ? p.getTotalLength() : 0;
      if (!len) return;
      gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, {
        strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut',
        scrollTrigger: { trigger: p.closest('.trip'), start: 'top 85%', once: true },
      });
    });
    triggers = ScrollTrigger.getAll();
  }

  function show(i, { instant = false } = {}) {
    i = Math.max(0, Math.min(6, i));
    range.value = i;
    root.style.setProperty('--v', i);
    if (i === current) return;
    const prev = panels[current];
    current = i;
    setLabels(i);
    if (history.replaceState) history.replaceState(null, '', `#${STATIONS[i].id}`);
    const swap = () => {
      panels.forEach((p, k) => { p.hidden = k !== current; });
      const next = panels[current];
      if (lenis) lenis.scrollTo(0, { immediate: true });
      else window.scrollTo(0, 0);
      header.classList.remove('is-docked');
      animatePanel(next);
      ScrollTrigger.refresh();
    };
    if (instant || reduce.matches || !prev || prev.hidden) return swap();
    gsap.to(prev, { opacity: 0, y: -12, duration: 0.22, ease: 'power2.in', overwrite: true, onComplete: () => { gsap.set(prev, { clearProps: 'opacity,transform' }); swap(); } });
  }

  renderTicks((i) => show(i));

  // Slider: live title + colour while dragging, switch content on every whole step, snap on release
  range.addEventListener('input', () => {
    const v = Number(range.value);
    root.style.setProperty('--v', v);
    const i = Math.round(v);
    if (i !== current) show(i);
  });
  const snap = () => show(Math.round(Number(range.value)));
  range.addEventListener('change', snap);
  range.addEventListener('pointerup', snap);
  $$('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); show(Number(a.dataset.go)); }));

  // Reserve the header's full height so docking never shifts the content
  const measure = () => {
    if (header.classList.contains('is-docked')) return;
    root.style.setProperty('--wl-h', `${header.offsetHeight}px`);
  };
  measure();
  window.addEventListener('resize', measure);
  document.fonts?.ready.then(measure);

  // Header docks (compact) while scrolling down, returns to full size when scrolling up
  let lastY = 0;
  const onScroll = (y) => {
    const down = y > lastY;
    if (y > 120 && down) header.classList.add('is-docked');
    else if (!down || y < 40) header.classList.remove('is-docked');
    lastY = y;
  };
  if (lenis) lenis.on('scroll', ({ scroll }) => onScroll(scroll));
  else window.addEventListener('scroll', () => onScroll(window.scrollY), { passive: true });

  const fromHash = STATIONS.findIndex((s) => `#${s.id}` === location.hash);
  show(fromHash >= 0 ? fromHash : 0, { instant: true });
  requestAnimationFrame(() => (lenis ? lenis.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0)));
  window.addEventListener('hashchange', () => {
    const k = STATIONS.findIndex((s) => `#${s.id}` === location.hash);
    if (k >= 0) show(k);
  });
}

main();
