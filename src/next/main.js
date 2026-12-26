import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { PROJECTS } from '../js/utils.js';
import countries from './countries-54.json';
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
          <span class="project__title">${esc(p.title)}</span>
          <span class="project__tag">${esc(p.tag)} · ${esc(p.year)}</span>
          <span class="project__sum">${esc(p.summary || '')}</span>
        </span>
      </a>
    </li>`,
    )
    .join('');
}

/** Placeholder: which countries count as visited, until the real list (or the travel atlas) feeds this */
const BEEN = new Set([
  'Deutschland', 'Niederlande', 'Belgien', 'Luxemburg', 'Frankreich', 'Spanien', 'Portugal', 'Italien', 'Schweiz',
  'Österreich', 'Tschechien', 'Polen', 'Ungarn', 'Kroatien', 'Griechenland', 'Dänemark', 'Schweden', 'Norwegen',
  'Island', 'Irland', 'Vereinigtes Königreich', 'Türkei', 'Israel',
]);

function renderTrips() {
  $('[data-trips]').innerHTML = TRIPS.map(
    (t) => `
    <li><span>${esc(t.when)}</span><strong>${esc(t.place)}</strong><span>${esc(t.text)}</span></li>`,
  ).join('');
  // Collector's album: every country as a sticker, the visited ones filled in
  const list = [...countries].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  $('[data-album]').innerHTML = list
    .map((c) => {
      const been = BEEN.has(c.name);
      return `<li class="stamp${been ? ' is-been' : ''}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="${c.d}" /></svg><span>${esc(c.name)}</span><span class="sr-only">${been ? ' (schon da)' : ' (noch offen)'}</span></li>`;
    })
    .join('');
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
    const album = $('[data-album]', panel);
    if (album) {
      gsap.fromTo($$('.stamp', album), { opacity: 0, scale: 0.6 }, {
        opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)', stagger: { each: 0.018, from: 'random' },
        scrollTrigger: { trigger: album, start: 'top 85%', once: true },
      });
    }
    const n = $('[data-count]', panel);
    if (n) {
      const to = Number(n.dataset.count || n.textContent) || 0;
      n.dataset.count = to;
      const o = { v: 0 };
      gsap.to(o, { v: to, duration: 1.4, ease: 'power3.out', onUpdate: () => { n.textContent = Math.round(o.v); } });
    }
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
  // Scroll cue on the start screen: glides down to where the content begins
  $('[data-down]').addEventListener('click', (e) => {
    e.preventDefault();
    const y = $('#inhalt').offsetTop - strip.offsetHeight;
    if (lenis && !reduce.matches) lenis.scrollTo(y, { duration: 1.1 });
    else window.scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
  });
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
