// Scroll is the clock. It gives one number, T (one unit per chapter), and everything on the page reads it.
import { World, clamp, lerp, smooth, damp } from './world.js';
import { loadPack } from './assets.js';
import { Home } from './home.js';
import { splitter } from './words.js';
import { menu } from './menu.js';
import { Chart } from './chart.js';

const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const PACE = [120, 260, 340, 300, 520, 650, 140, 360, 220], SLOW = [4.86, 250];
// inside a chapter, some moments need more scroll than others: [where it ends, how much scroll]
const SUB = { 5: [[5.15, 100], [5.40, 190], [5.62, 190], [6, 170]] };
// the map of ConForge AI: the film waits at these moments while the scroll draws the map and moves through it
const HOLDS = [[4, 400, 0], [5, 210, 1], [6, 210, 2], [7, 190, 3]], SUM = PACE.reduce((a, b) => a + b, 0) + SLOW[1] + HOLDS.reduce((a, h) => a + h[1], 0);     // scroll per chapter, in hundredths of a screen
const PLACES = { top: 0, ground: 1.5, two: 2.22, way: 3.6, si: 4.12, msl: 5.2, lev: 6.2, work: 7.2, one: 8.72 };
const film = $('#film'), road = $('#road'), chart = new Chart($('#chart'));
let vh = innerHeight, marks, lenis = null, holdY = [];

// scroll position <-> T
const stick = () => { const st = $('#road .stay'); st.style.setProperty('--stick', `${Math.min(0, innerHeight - st.offsetHeight)}px`); };
if (window.ResizeObserver) new ResizeObserver(stick).observe($('#road .stay'));
function measure() {
  stick();
  vh = innerHeight; film.style.height = `${SUM * vh / 100 + vh}px`; const top = road.getBoundingClientRect().top + scrollY;
  marks = [[0, 0]]; let y = 0; // the worked example at the end of chapter five gets extra scroll, so it can be read
  PACE.forEach((p, i) => { const h = HOLDS.find(q => q[0] === i); if (h) { holdY[h[2]] = [y, y + h[1] * vh / 100]; y += h[1] * vh / 100; marks.push([y, i]); } if (i === 4) { marks.push([y + p * (SLOW[0] - 4) * vh / 100, SLOW[0]]); y += SLOW[1] * vh / 100; } if (SUB[i]) { SUB[i].forEach(([t, d]) => { y += d * vh / 100; marks.push([y, t]); }); return; } y += p * vh / 100; marks.push([y, i + 1]); }); marks.push([top - vh * .55, 10], [top + vh * .72, 11]);
}
const between = (v, from, to) => { for (let i = 1; i < marks.length; i++) if (v <= marks[i][from]) return lerp(marks[i - 1][to], marks[i][to], (v - marks[i - 1][from]) / Math.max(1e-6, marks[i][from] - marks[i - 1][from])); return marks[marks.length - 1][to]; };
const toT = y => between(y, 0, 1), toY = T => between(T, 1, 0);
const go = (y, quick) => lenis ? (lenis.resize(), lenis).scrollTo(y, { duration: quick ? .01 : 1.5, force: true, easing: t => 1 - Math.pow(1 - t, 3.2) }) : scrollTo({ top: y, behavior: quick ? 'auto' : 'smooth' });
const place = id => PLACES[id] !== undefined ? toY(PLACES[id]) : ($('#' + CSS.escape(id))?.getBoundingClientRect().top ?? 0) + scrollY;

// the words, and when each group is on the screen
const items = $$('[data-in]').map(el => { const [a, b] = el.dataset.in.split(',').map(Number); return { el, a, b, on: null, name: 'on' }; });
const acts = $$('.act').map(el => { const q = items.filter(i => el.contains(i.el)); return { el, a: Math.min(...q.map(i => i.a)) - .02, b: Math.max(...q.map(i => i.b)) + .10, on: null, name: 'live' }; });
const set = (o, on) => { if (o.on !== on) { o.on = on; o.el.classList.toggle(o.name, on); } };
const split = splitter($$('.act [data-in],#road [data-in]').flatMap(el => el.matches('h1,h2,p') ? [el] : el.matches('.word') ? $$(':scope>h3,:scope>p', el) : []));
const pin = box => ([key, text, at, left]) => { const el = document.createElement('div'); el.className = 'pin'; const s = document.createElement('span'); s.textContent = text; el.append(s); $(box).append(el); return { el, key, at, left, on: null, name: 'on' }; };
const pins = [['paper', 'Paperwork', 0], ['crew', 'Field crews', 1], ['machine', 'Machinery', 2], ['scan', 'Laser scanners', 3], ['cams', 'Cameras', 4], ['drones', 'Drones', 5], ['know', 'Engineering knowledge', 6], ['data', 'Disconnected data', 7]].map(pin('#pins'));
const spots = [['one1', 'ConstructionOS coordinates the plan', 8.42, true], ['one2', 'Cameras and sensors keep the site safe', 8.50, true], ['one3', 'Machines carry out the work', 8.58, true], ['one4', 'People make the decisions', 8.66]].map(pin('#spots'));
const floors = $$('#floors li'), steps = $$('#steps li'), found = $$('#found li'), says = $$('#says li'), kinds = $$('#kinds li'), beats = $$('#beats li'), BEATS = [4.878, 4.902, 4.926, 4.950, 5.1], LAYERS = [4.05, 4.255, 4.405, 4.555, 4.685, 4.80], STEPS = [[5.17, 5.40], [5.40, 5.62], [5.62, 5.88]], P = {};

function words(T, home, world, lit) {
  items.forEach(i => set(i, lit && T >= i.a && T < i.b)); acts.forEach(a => set(a, T >= a.a && T < a.b));
  if (T > 3.9 && T < 5) $('#floors').classList.toggle('all', T >= 4.80); if (T > 3.9 && T < 5) floors.forEach((li, i) => { const a = LAYERS[i], b = LAYERS[i + 1]; li.classList.toggle('on', (i === 0 || T >= a) && (i === 4 || T < b)); li.style.setProperty('--p', clamp((T - a) / (b - a)).toFixed(3)); });
  if (T > 4.84 && T < 5.02) { beats.forEach((li, i) => { li.classList.toggle('on', T >= (i ? BEATS[i] : 0) && T < BEATS[i + 1]); li.classList.toggle('was', T >= BEATS[i + 1]); }); $('#draft').classList.toggle('ask', T >= BEATS[3]); }
  if (T > 4.95 && T < 6) STEPS.forEach(([a, b], i) => { steps[i].classList.toggle('on', (i === 0 || T >= a) && (i === 2 || T < b)); steps[i].style.setProperty('--p', clamp((T - a) / (b - a)).toFixed(3)); });
  if (T > 6.9 && T < 8.1) kinds.forEach((b, i) => b.classList.toggle('on', i === home.kindAt));
  if (T > .9 && T < 2) found.forEach((li, i) => li.classList.toggle('on', T > home.lit(i))); if (T > 8.2 && T < 9.1) says.forEach((li, i) => li.classList.toggle('on', T > spots[i].at));
  names(pins, 1, 1.86, T, home, world, p => home.lit(p.at)); pins.forEach(p => { const v = T > home.tied(p.at) && T < 2; if (p.tied !== v) { p.tied = v; p.el.classList.toggle('tied', v); } }); names(spots, 8.36, 8.97, T, home, world, p => p.at);
}
/** names beside the lights: each comes on with its light, and stays */
function names(list, a, b, T, home, world, from) {
  if (T < a || T > b + .1) return list.forEach(p => set(p, false)); const w = innerWidth, taken = []; let last = null;
  for (const p of list) {
    const at = home.anchor(p.key); if (!at) continue; world.project(at, P); const x = P.x * w, y = P.y * vh, on = P.on && T > from(p) && T < b && x > 12 && x < w - 12 && y > 60 && y < vh - 16;
    p.wide ??= p.el.firstChild.offsetWidth; const left = x + p.wide + 15 > w - Math.min(72, w * .05) || !!p.left && x - p.wide > 40, from0 = left ? x - p.wide - 15 : x - 3, to0 = from0 + p.wide + 18; p.el.classList.toggle('left', left); set(p, on); if (T > from(p)) last = p;
    // two names never share a place: the later one stands a line higher
    const hit = on && taken.find(q => from0 < q[1] + 10 && to0 > q[0] - 10 && Math.abs(y - q[2]) < 20); p.up = lerp(p.up ?? 0, hit ? hit[2] - 22 - y : 0, .14); if (on) taken.push([from0, to0, y + p.up]);
    p.el.style.transform = `translate3d(${x.toFixed(1)}px,${(y + p.up).toFixed(1)}px,0)`;
  }
  for (const p of list) p.el.classList.toggle('now', p === last);
}

function start() {
  let world; try { world = new World($('#gl')); } catch (e) { chart.off(); root.classList.remove('film'); return; }
  const fine = matchMedia('(pointer:fine)').matches, ptr = { x: 0, y: 0 }, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  if (fine && window.Lenis && !still) lenis = new window.Lenis({ lerp: .11, wheelMultiplier: .95 });
  measure(); if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!still) addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  document.fonts.ready.then(split);
  const TOTAL = 4.1e6; let bytes = 0; const got = n => { bytes += n; $('#load').style.setProperty('--l', clamp(bytes / TOTAL * .96, 0, .96)); };
  // never leave a visitor on an empty screen: if the film is not ready in time, the plain page takes its place
  const giveUp = setTimeout(() => { if (window.ready) return; gaveUp = true; chart.off(); lenis?.destroy(); lenis = null; root.classList.remove('film'); film.style.height = ''; quiet(); }, 22000);
  loadPack('data/core.json', TOTAL, got).then(core => {
    if (gaveUp) return; clearTimeout(giveUp);
    const home = new Home(world, core), head = $('header'); let T = toT(scrollY), last = performance.now(), begun = 0, wide = innerWidth, first = true, was = 0, wait, over = false, pace = 0;
    // a machine that cannot run the film gets the plain page, at the same place
    const plain = () => { over = true; chart.off(); const here = acts.find(a => a.on)?.el; lenis?.destroy(); lenis = null; root.classList.remove('film', 'ready'); head.classList.remove('away'); film.style.height = ''; split.undo(); quiet(); world.gone = true; world.r.dispose(); here?.scrollIntoView(); };
    const size = () => world.size(innerWidth, innerHeight); size(); const rest = loadPack('data/kinds.json', 1.55e6).then(k => home.kinds(k)).catch(() => {});
    addEventListener('resize', () => { if (over || !fine && innerWidth === wide && Math.abs(innerHeight - vh) < 140) return; wide = innerWidth; clearTimeout(wait); wait = setTimeout(() => { const t = T; chart.sized = ''; split(); [...pins, ...spots].forEach(p => { p.wide = undefined; }); measure(); size(); if (t < 9) go(toY(t), true); }, 120); });
    if (location.hash) requestAnimationFrame(() => { const id = location.hash.slice(1); if (document.getElementById(id)) go(place(id), true); });
    const frame = now => {
      if (over) return; requestAnimationFrame(frame); const raw = pace = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (document.hidden) return; lenis?.raf(now);
      const sy = scrollY; if (Math.abs(sy - was) > 4) { head.classList.toggle('away', sy > was && toT(sy) > 9.03 && toT(sy) < 9.97); was = sy; }
      if (sy > road.offsetTop + road.offsetHeight + vh * .4) { chart.run(sy, holdY); return; }        // the film is out of sight
      const goal = window.jump ?? toT(sy); T = window.jump !== undefined || Math.abs(goal - T) > 1.2 ? goal : damp(T, goal, fine ? 16 : 11, dt);
      home.intro = begun ? still ? 1 : Math.max(smooth((now - begun) / 3600), clamp(T * 2.5)) : 0; if (begun && now - begun > 1500 && world.keepUp(raw)) return plain();
      if (Math.abs(goal - T) > 2e-4 || window.jump !== undefined) rested = now; world.crisp(now - rested > 450); home.update(T, dt, ptr); world.render(still ? 0 : dt); words(T, home, world, begun && now - begun > 420); chart.run(sy, holdY);
      if (first) { first = false; $('#load').style.setProperty('--l', 1); setTimeout(() => { begun = performance.now(); root.classList.add('ready'); window.ready = true; const t = performance.now(); rest.then(() => requestAnimationFrame(() => { if (!over && performance.now() - t < 9e3 && pace < .2) home.warm(); })); }, 260); }
    };
    requestAnimationFrame(frame); window.H = home; window.W = world; window.toY = toY; window.holds = () => holdY;
  }).catch(e => { console.error(e); chart.off(); root.classList.remove('film'); film.style.height = ''; });
  // the keyboard moves the film to whatever has the focus
  addEventListener('focusin', e => { if (!root.classList.contains('film')) return; const a = e.target.closest?.('.act'); if (a && !a.classList.contains('live')) { const i = items.find(q => q.el.contains(e.target)); go(toY(i ? (i.a + i.b) / 2 : 0), true); } });
}

let gaveUp = false, rested = 0;
function quiet() { $$('[data-to]').forEach(b => { b.tabIndex = -1; }); }                                 // without the film these names lead nowhere
const shut = menu(on => on ? lenis?.stop() : lenis?.start());
// links and buttons that move the film
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'), b = e.target.closest('[data-to]'); if (a) shut();
  if (!root.classList.contains('film')) return; if (b) return go(toY(+b.dataset.to)); if (a) { e.preventDefault(); go(place(a.getAttribute('href').slice(1))); }
});
$('#approve').addEventListener('click', () => { const s = $('#draft'); if (s.classList.contains('done')) return; s.classList.add('done'); $('#approve').textContent = 'Approved'; $('#said').textContent = 'Approved. Both crews get the new dates today.'; window.H?.approve?.(); });
if (root.classList.contains('film')) start(); else quiet();
