import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PROJECTS } from '../js/utils.js';
import outlines from './country-outlines.json';
import { initName, makeRoller } from './motion.js';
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

/** Placeholder: countries of Europe and the Middle East. Visited ones are in BEEN until the real list exists. */
const COUNTRIES = [
  'Deutschland', 'Niederlande', 'Belgien', 'Luxemburg', 'Frankreich', 'Spanien', 'Portugal', 'Andorra', 'Monaco',
  'Italien', 'San Marino', 'Vatikanstadt', 'Malta', 'Schweiz', 'Liechtenstein', 'Österreich', 'Tschechien', 'Polen',
  'Slowakei', 'Ungarn', 'Slowenien', 'Kroatien', 'Bosnien und Herzegowina', 'Serbien', 'Montenegro', 'Kosovo',
  'Albanien', 'Nordmazedonien', 'Griechenland', 'Bulgarien', 'Rumänien', 'Moldau', 'Ukraine', 'Belarus', 'Litauen',
  'Lettland', 'Estland', 'Finnland', 'Schweden', 'Norwegen', 'Dänemark', 'Island', 'Irland', 'Vereinigtes Königreich',
  'Zypern', 'Türkei', 'Georgien', 'Armenien', 'Aserbaidschan', 'Israel', 'Jordanien', 'Libanon', 'Ägypten', 'Russland',
];
const BEEN = new Set(['Deutschland', 'Niederlande', 'Belgien', 'Frankreich', 'Spanien', 'Italien', 'Österreich', 'Griechenland', 'Island', 'Israel', 'Dänemark', 'Schweiz']);

function renderProjects() {
  const list = $('[data-projects]');
  const items = PROJECTS.filter((p) => p.slug !== 'padeldesk' && p.slug !== 'colletro');
  list.innerHTML = items
    .map(
      (p, i) => `
    <li class="ix" data-in>
      <a href="/projects/${esc(p.slug)}.html" data-img="${esc(p.image)}">
        <span class="ix__no">${String(i + 1).padStart(2, '0')}</span>
        <span class="ix__name">${esc(p.title)}</span>
        <span class="ix__meta">${esc(p.tag)} · ${esc(p.year)}</span>
        <img class="ix__img" src="${esc(p.image)}" alt="" loading="lazy" />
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
      <p class="tag">${esc(t.when)}</p>
      <h2>${esc(t.place)}</h2>
      <p>${esc(t.text)}</p>
    </li>`,
  ).join('');
  $('[data-cloud]').innerHTML = COUNTRIES.map((c) => `<span class="${BEEN.has(c) ? 'is-been' : ''}">${esc(c)}</span>`).join(' ');
}

/** Projects index: the image of the hovered name follows the pointer, a little behind */
function initPeek() {
  const peek = $('[data-peek]');
  if (!peek || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const img = $('img', peek);
  const pos = { x: 0, y: 0, tx: 0, ty: 0 };
  let raf = 0;
  const move = () => {
    raf = 0;
    const k = reduce.matches ? 1 : 0.14;
    pos.x += (pos.tx - pos.x) * k;
    pos.y += (pos.ty - pos.y) * k;
    peek.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
    if (Math.abs(pos.tx - pos.x) > 0.5 || Math.abs(pos.ty - pos.y) > 0.5) raf = requestAnimationFrame(move);
  };
  const list = $('[data-projects]');
  list.addEventListener('pointermove', (e) => {
    const w = peek.offsetWidth;
    const h = peek.offsetHeight;
    // Keep it inside the viewport: right of the pointer, flipped to the left near the right edge
    pos.tx = e.clientX + 32 + w > window.innerWidth ? e.clientX - 32 - w : e.clientX + 32;
    pos.ty = Math.min(window.innerHeight - h - 16, Math.max(16, e.clientY - h / 2));
    if (!peek.classList.contains('is-on')) { pos.x = pos.tx; pos.y = pos.ty; }
    if (!raf) raf = requestAnimationFrame(move);
  });
  list.addEventListener('pointerover', (e) => {
    const a = e.target.closest('[data-img]');
    if (!a) return;
    if (img.getAttribute('src') !== a.dataset.img) img.src = a.dataset.img;
    peek.classList.add('is-on');
  });
  list.addEventListener('pointerleave', () => peek.classList.remove('is-on'));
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
  initPeek();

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
  let dockAt = 0;
  const nameFx = initName(name, { reduce: reduce.matches });
  const rollTitle = makeRoller(title, { reduce: reduce.matches });
  const rollLine = makeRoller(line, { reduce: reduce.matches });
  const rollCount = makeRoller(count, { reduce: reduce.matches });
  const rollMini = makeRoller(mini, { reduce: reduce.matches });
  const layout = () => {
    nameFx.fit();
    const stripH = strip.offsetHeight;
    root.style.setProperty('--strip-h', `${stripH}px`);
    dockAt = header.offsetHeight - stripH;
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
    rollTitle(s.title);
    rollLine(s.line);
    rollMini(s.title);
    rollCount(`${String(i + 1).padStart(2, '0')} / 07`);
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

  // Slider value: drives the CSS var, the name weight and the handle position
  const knob = { v: 0 };
  let dragging = false;
  function setV(v) {
    knob.v = v;
    range.value = v;
    root.style.setProperty('--v', v);
    nameFx.setV(v);
  }
  // Released or clicked: the handle glides to the station and settles with a small overshoot
  function glide(i, instant) {
    gsap.killTweensOf(knob);
    if (instant || reduce.matches) return setV(i);
    gsap.to(knob, { v: i, duration: 0.7, ease: 'back.out(1.7)', onUpdate: () => setV(Math.max(0, Math.min(6, knob.v))) });
  }

  function show(i, { instant = false } = {}) {
    i = Math.max(0, Math.min(6, i));
    if (!dragging) glide(i, instant);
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

  range.addEventListener('pointerdown', () => { dragging = true; gsap.killTweensOf(knob); });
  range.addEventListener('input', () => {
    if (!dragging) return;
    const v = Number(range.value);
    setV(v);
    const i = Math.round(v);
    if (i !== current) show(i);
  });
  const snap = () => { dragging = false; show(Math.round(Number(range.value))); };
  window.addEventListener('pointerup', () => { if (dragging) snap(); });
  window.addEventListener('pointercancel', () => { if (dragging) snap(); });
  // Keyboard: one station per key press
  range.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 }[e.key];
    if (step) { e.preventDefault(); show(current + step); }
    else if (e.key === 'Home') { e.preventDefault(); show(0); }
    else if (e.key === 'End') { e.preventDefault(); show(6); }
  });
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
