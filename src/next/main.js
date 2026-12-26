import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PROJECTS } from '../js/utils.js';
import outlines from './country-outlines.json';
import { initFx } from './fx.js';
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
  { cc: 'IT', when: '[Jahr]', place: '[Land, z. B. Italien]', text: '[Ein Satz zur Reise]' },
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
      <span class="timeline__when">${esc(t.when)}</span>
      <svg class="trip__shape" viewBox="0 0 100 100" aria-hidden="true"><path d="${outlines[t.cc] || ''}" /></svg>
      <div class="trip__body">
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

function fitName(el) {
  // Giant name: exactly 85 % of the viewport width, whatever the font metrics
  const target = document.documentElement.clientWidth * 0.85;
  el.style.fontSize = '100px';
  const w = el.scrollWidth;
  if (w) el.style.fontSize = `${(100 * target) / w}px`;
}

function main() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  renderProjects();
  renderTrips();

  const root = document.documentElement;
  const header = $('[data-wl]');
  const strip = $('.wl__strip');
  const range = $('[data-wl-range]');
  const title = $('[data-wl-title]');
  const line = $('[data-wl-line]');
  const mini = $('[data-wl-mini]');
  const count = $('[data-wl-count]');
  const name = $('[data-fit]');
  const panels = STATIONS.map((s) => $(`[data-station-panel="${s.id}"]`));

  const lenis = reduce.matches ? null : new Lenis({ lerp: 0.12 });
  if (lenis) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollY = () => (lenis ? lenis.scroll : window.scrollY);
  const scrollTo = (y) => (lenis ? lenis.scrollTo(y, { immediate: true }) : window.scrollTo(0, y));

  // The hero is sticky with a negative top: it scrolls away until only the slider strip is left (docked)
  const fx = initFx({ reduce: reduce.matches });
  const intro = $('.intro');
  let dockAt = 0;
  const layout = () => {
    fitName(name);
    const stripH = strip.offsetHeight;
    root.style.setProperty('--strip-h', `${stripH}px`);
    dockAt = header.offsetHeight - stripH;
    fx.resize(header.offsetHeight + intro.offsetHeight);
  };
  layout();
  window.addEventListener('resize', layout);
  document.fonts?.ready.then(() => { layout(); ScrollTrigger.refresh(); });
  const onScroll = () => header.classList.toggle('is-docked', scrollY() >= dockAt - 2);
  if (lenis) lenis.on('scroll', onScroll);
  else window.addEventListener('scroll', onScroll, { passive: true });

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
    $$('[data-menu-go]').forEach((b, k) => b.setAttribute('aria-current', k === i ? 'true' : 'false'));
    range.setAttribute('aria-valuetext', s.title);
  }

  function animatePanel(panel) {
    triggers.forEach((t) => t.kill());
    triggers = [];
    if (reduce.matches) return;
    $$('[data-in]', panel).forEach((el) => {
      gsap.fromTo(el, { y: 24, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.7, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 94%', once: true },
      });
    });
    $$('[data-reveal]', panel).forEach((el) => {
      gsap.fromTo(el, { clipPath: 'inset(14% 0% 14% 0%)', scale: 1.05 }, {
        clipPath: 'inset(0% 0% 0% 0%)', scale: 1, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 45%', scrub: true },
      });
    });
    // Projects: image wipes up from the bottom, then drifts while scrolling; meta slides in from the left
    $$('.project', panel).forEach((row) => {
      const media = $('.project__media', row);
      const img = $('img', row);
      const meta = $('.project__meta', row);
      const tl = gsap.timeline({ scrollTrigger: { trigger: row, start: 'top 88%', once: true } });
      tl.fromTo(media, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.out' })
        .fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.4, ease: 'expo.out' }, 0)
        .fromTo(meta.children, { x: -20, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out' }, 0.2);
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
        scrollTrigger: { trigger: p.closest('.trip'), start: 'top 88%', once: true },
      });
    });
    triggers = ScrollTrigger.getAll();
  }

  function show(i, { instant = false } = {}) {
    i = Math.max(0, Math.min(6, i));
    range.value = i;
    root.style.setProperty('--v', i);
    fx.setV(i);
    if (i === current) return;
    const prev = panels[current];
    current = i;
    setLabels(i);
    if (history.replaceState) history.replaceState(null, '', `#${STATIONS[i].id}`);
    const swap = () => {
      panels.forEach((p, k) => { p.hidden = k !== current; });
      // Already reading content? Stay docked at the start of the new station instead of jumping back to the hero
      if (scrollY() > dockAt) scrollTo(dockAt);
      animatePanel(panels[current]);
      ScrollTrigger.refresh();
    };
    if (instant || reduce.matches || !prev || prev.hidden) return swap();
    gsap.to(prev, { opacity: 0, y: -10, duration: 0.2, ease: 'power2.in', overwrite: true, onComplete: () => { gsap.set(prev, { clearProps: 'opacity,transform' }); swap(); } });
  }

  renderTicks((i) => show(i));

  range.addEventListener('input', () => {
    const v = Number(range.value);
    root.style.setProperty('--v', v);
    fx.setV(v);
    const i = Math.round(v);
    if (i !== current) show(i);
  });
  const snap = () => show(Math.round(Number(range.value)));
  range.addEventListener('change', snap);
  range.addEventListener('pointerup', snap);
  $$('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); show(Number(a.dataset.go)); scrollTo(0); }));

  // Burger menu: every station once more as a list
  const burger = $('[data-burger]');
  const menu = $('[data-menu]');
  const menuList = $('[data-menu-list]');
  menuList.innerHTML = STATIONS.map(
    (s, i) => `<li><button type="button" data-menu-go="${i}"><span class="menu__no">${String(i + 1).padStart(2, '0')}</span><span class="menu__t">${esc(s.title)}</span><span class="menu__l">${esc(s.line)}</span></button></li>`,
  ).join('');
  const setMenu = (open) => {
    menu.hidden = !open;
    burger.setAttribute('aria-expanded', String(open));
    $('[data-burger-label]').textContent = open ? 'Menü schließen' : 'Menü öffnen';
    root.classList.toggle('menu-open', open);
    if (lenis) (open ? lenis.stop() : lenis.start());
    if (open) $('[data-menu-go]', menu)?.focus();
    else burger.focus();
  };
  burger.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  burger.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
  menuList.addEventListener('click', (e) => {
    const b = e.target.closest('[data-menu-go]');
    if (!b) return;
    setMenu(false);
    show(Number(b.dataset.menuGo));
    scrollTo(dockAt);
  });

  const fromHash = STATIONS.findIndex((s) => `#${s.id}` === location.hash);
  show(fromHash >= 0 ? fromHash : 0, { instant: true });
  requestAnimationFrame(() => scrollTo(0));
  window.addEventListener('hashchange', () => {
    const k = STATIONS.findIndex((s) => `#${s.id}` === location.hash);
    if (k >= 0) show(k);
  });
}

main();
