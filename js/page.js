// Inside pages: the same world as the homepage, seen from other places. A full-screen picture opens the page; beside the text the picture becomes a panel; the last one leads on to the next page.
import { World, clamp, lerp, smooth, ease, damp } from './world.js';
import { loadPack } from './assets.js';
import { Home } from './home.js';
import { menu } from './menu.js';

const root = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];

// t: the moment of the film, from and to. v, w: the camera beside the text or across the whole screen, from and to [x, y, z, turn, tip, lens mm, horizon x, horizon y]; without it the shot keeps its own. p: the camera on a tall screen
export const SCENES = {
  // whole screen
  how: { t: [2.34, 2.46], v: [[2.6, 1.6, 3.4, 4, 3, 34, 0, 0], [3.2, 1.65, 2.6, 6, 2, 34, 0, 0]], p: [[2.6, 1.7, 3.8, 6, 2, 25, 0, -.22], [3.0, 1.75, 3.0, 8, 1, 25, 0, -.22]] },
  mind: { t: [4.60, 4.645], next: [4.70, 4.735], v: [[0, .46, 5.6, 0, 0, 60, .52, 0], [0, .46, 5.2, 0, 0, 60, .52, 0]], p: [[0, .9, 6.8, 0, -4, 46, 0, -.50], [0, .9, 6.4, 0, -4, 46, 0, -.50]] },
  labs: { t: [5.10, 5.34], v: [[-2.2, 1.5, 3.5, -8, 0, 30, .12, -.4], [-1.8, 1.45, 2.8, -8, 0, 30, .12, -.4]], p: [[-1.0, 1.5, 8.6, -5, 0, 27, 0, -.60], [-.8, 1.5, 7.8, -5, 0, 27, 0, -.60]] },
  // across the whole screen: w, and p on a tall one
  crew: { t: [.45, .62], w: [[-1.6, 1.5, -20, 0, 0, 40, .10, -.36], [-1.6, 1.5, -24, 0, 0, 40, .10, -.36]], p: [[-2.0, 1.5, -20, 0, 0, 34, 0, -.44], [-2.0, 1.5, -24, 0, 0, 34, 0, -.44]] },
  cut: { t: [1.10, 1.30], w: [[-1.9, 1.55, -4.8, 12, 0, 35, -.24, -.26], [-1.9, 1.55, -5.6, 12, 0, 35, -.24, -.26]], p: [[-3.0, 1.55, -3.4, 0, 0, 28, 0, -.42], [-3.0, 1.55, -4.0, 0, 0, 28, 0, -.42]] },
  hat: { t: [6.30, 6.62], w: [[-.03, 1.42, .10, 14, -4, 50, .24, -.04], [-.05, 1.42, -.10, 14, -4, 50, .24, -.04]], p: [[-.30, 1.44, .30, 0, 0, 50, .62, -.10], [-.36, 1.44, .16, 0, 0, 50, .62, -.10]] },
  learn: { t: [4.60, 4.64], w: [[0, -.25, 3.9, 0, 12, 70, .34, 0], [0, -.25, 3.6, 0, 12, 70, .34, 0]], p: [[0, 0, 6.8, 0, 0, 60, 0, -.68], [0, 0, 6.2, 0, 0, 60, 0, -.68]] },
  tower: { t: [4.905, 4.94], w: [[0, .40, 15.5, 0, 0, 70, .52, -.06], [0, .40, 16.5, 0, 0, 70, .52, -.06]], p: [[0, .45, 30, 0, 0, 92, 0, -.02], [0, .45, 33, 0, 0, 92, 0, -.02]] },
  machines: { t: [5.68, 5.87], w: [[-1, 1.6, 9, -15, 0, 30, -.4, -.62, 18, .1], [-1, 1.6, 8.4, -15, 0, 30, -.4, -.62, 18, .1]], p: [[-1, 1.6, 9, -17, 0, 19, -.05, -.64], [-1, 1.6, 8.5, -17, 0, 19, -.05, -.64]] },
  table: { office: 1, t: [6.30, 6.70], w: [[.34, 1.58, 1.35, 0, 0, 31, -.02, .06], [.50, 1.54, .85, 0, 0, 31, -.02, .06]], p: [[1.45, 1.55, 2.4, 0, 0, 34, 0, -.30], [1.70, 1.55, 1.9, 0, 0, 34, 0, -.30]] },
  bridge: { t: [8.86, 8.96], w: [[1.6, 1.6, -24.6, -14, 11, 27, .20, -.36], [2.0, 1.6, -26.2, -14, 11, 27, .20, -.36]], p: [[2.6, 1.6, -17.5, -14, 9, 22, .10, -.56], [3.0, 1.6, -19.0, -14, 9, 22, .10, -.56]] },
  look: { t: [2.26, 2.48], w: [[-1.8, 2.4, 3.8, -20, -14, 35, .16, -.46], [-1.6, 2.4, 3.0, -20, -14, 35, .16, -.46]], p: [[-1.2, 2.4, 4.8, -14, -12, 28, 0, -.62], [-1.1, 2.4, 4.2, -14, -12, 28, 0, -.62]] },
  decide: { people: 2, t: [8.46, 8.54], w: [[-2.0, 1.55, -9.4, -15, 0, 38, .10, -.42], [-2.0, 1.55, -10.1, -15, 0, 38, .10, -.42]], p: [[-1.85, 1.55, -7.2, -6, 0, 30, 0, -.42], [-1.85, 1.55, -7.8, -6, 0, 30, 0, -.42]] },
  hand: { t: [5.03, 5.09] },
  sense: { t: [5.22, 5.30] },
  under: { t: [1.36, 1.50], w: [[1.2, 1.35, -7.0, 0, 0, 38, .22, -.36], [1.2, 1.35, -7.6, 0, 0, 38, .22, -.36]], p: [[2.0, 1.4, -5.3, 0, 0, 30, 0, -.22], [2.0, 1.4, -5.9, 0, 0, 30, 0, -.22]] },
  path: { t: [5.46, 5.52] },
  act: { t: [5.83, 5.90] },
  check: { t: [5.80, 5.86], stage: 'act', w: [[-1.2, 6.6, -1.6, -8, -60, 30, .26, -.06], [-1.4, 6.2, -1.9, -8, -58, 30, .26, -.06]], p: [[-1.3, 8.4, -.4, -4, -60, 26, 0, -.40], [-1.3, 8.0, -.8, -4, -58, 26, 0, -.40]] },
  watch: { people: 1, t: [8.70, 8.80], w: [[-1.9, 1.55, -7.8, 0, 0, 35, .10, -.36], [-1.9, 1.55, -8.6, 0, 0, 35, .10, -.36]], p: [[-1.2, 1.55, -6.2, 0, 0, 27, 0, -.44], [-1.2, 1.55, -6.8, 0, 0, 27, 0, -.44]] },
  // beside the text: v
  data: { t: [4.12, 4.21], v: [[0, .39, 9.6, 0, 0, 100, 0, 0], [0, .39, 9.0, 0, 0, 100, 0, 0]] },
  compute: { t: [4.30, 4.36], v: [[0, .32, 9.6, 0, 0, 100, 0, 0], [0, .32, 9.0, 0, 0, 100, 0, 0]] },
  model: { t: [4.45, 4.49], v: [[0, .40, 9.6, 0, 0, 100, 0, 0], [0, .40, 9.0, 0, 0, 100, 0, 0]] },
  brain: { t: [4.60, 4.64], v: [[0, .40, 9.6, 0, 0, 100, 0, 0], [0, .40, 9.0, 0, 0, 100, 0, 0]] },
  agents: { t: [4.80, 4.86], v: [[0, .42, 9.6, 0, 0, 100, 0, 0], [0, .42, 9.0, 0, 0, 100, 0, 0]] }
};
// what the machine makes of the picture: a name and a place
const SEEN = [['Soil', [-1.4, .62, -8.6]], ['Rock', [2.42, .30, -8.7]], ['Person', [-.9, 2.35, -21.5]], ['Machine', [2.28, 5.40, -8.34]]];

// the schedule on the Super Intelligence page
const SAY = ['As planned', 'Steel will arrive two days late', 'Four activities wait for that steel', 'Work that does not need it moves forward', 'A new look-ahead is ready for review', 'Changed and approved by the project manager', 'With every crew, the same day'];
const narrow = matchMedia('(max-width:900px)'), steps = $$('.split .b'), parts = $$('.plan .b'), board = $('.board'), first = $('.open .in'), head = $('header'), place = {}; let vh = innerHeight, was = 0;

/** where things are on the page */
function measure() { vh = innerHeight; const y = scrollY, box = s => { const r = $(s)?.getBoundingClientRect(); return r ? [r.top + y, r.bottom + y] : [1e9, 1e9]; }; { const q = $$('.split'); place.split = q.length ? [q[0].getBoundingClientRect().top + y, q[q.length - 1].getBoundingClientRect().bottom + y] : [1e9, 1e9]; } place.next = box('.next'); if (board) root.style.setProperty('--bd', board.offsetHeight + 'px'); place.steps = steps.map(e => { const r = e.getBoundingClientRect(); return [r.top + y, r.height]; }); }
/** the last one whose words have come far enough up the screen */
const reached = list => { let k = 0; list.forEach((e, i) => { if (e.getBoundingClientRect().top < vh * (narrow.matches ? .74 : .5)) k = i; }); return k; };
function reading() {
  const y = scrollY; if (y < vh * 1.4 && root.classList.contains('film')) first.style.opacity = 1 - clamp((y / vh - .10) / .24); if (Math.abs(y - was) > 5) { head.classList.toggle('away', y > was && y > vh * .7); was = y; }
  if (steps.length) { const k = reached(steps); steps.forEach((b, i) => { if (!b.closest('.wide')) b.classList.toggle('on', i === k); }); }
  if (board) { const k = parts[0].getBoundingClientRect().top < vh * (narrow.matches ? .74 : .5) ? reached(parts) + 1 : 0; if (board.dataset.k !== String(k)) { board.dataset.k = k; board.className = 'board s' + k; $('.state', board).textContent = SAY[k]; } parts.forEach((b, i) => b.classList.toggle('on', i === Math.max(0, k - 1))); }
}

function start(hold) {
  const gl = $('#gl'); let world; try { world = new World(gl); } catch (e) { root.classList.remove('film'); return; }
  const fine = matchMedia('(pointer:fine)').matches, ptr = { x: 0, y: 0 }; if (fine && window.Lenis) hold.lenis = new window.Lenis({ lerp: .11, wheelMultiplier: .95 }); window.__lenis = hold.lenis;
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  const list = [$('.open'), ...steps, $('.next')].filter(Boolean).map(el => ({ el, scene: el.dataset.scene, full: !el.matches('.b'), panel: el.matches('.b') && !el.closest('.wide') }));
  let bytes = 0; loadPack('data/core.json', 4.1e6, n => { bytes += n; $('#load').style.setProperty('--l', clamp(bytes / 4.1e6 * .96, 0, .96)); }).then(core => {
    const home = new Home(world, core); home.intro = 1;
    const pins = SEEN.map(([name, at, left]) => { const el = document.createElement('div'), s = document.createElement('span'); el.className = left ? 'pin left' : 'pin'; s.textContent = name; el.append(s); document.body.append(el); return { el, at: world.cam.position.clone().set(...at) }; }), P = {};
    let cur = 0, k = 0, p = 0, panel = false, last = performance.now(), begun = 0, wide = innerWidth, wait, over = false, pace = 0;
    // a machine that cannot run the film gets the plain page, at the same place
    const plain = () => { over = true; const here = list[cur].el; hold.lenis?.destroy(); hold.lenis = null; root.classList.remove('film', 'ready', 'panel'); head.classList.remove('away'); first.style.opacity = ''; pins.forEach(o => o.el.remove()); world.gone = true; world.r.dispose(); measure(); here.scrollIntoView(); };
    const size = () => { measure(); const on = list[cur].panel; if (on !== panel) { panel = on; root.classList.toggle('panel', on); } world.size(gl.clientWidth, gl.clientHeight); };
    size(); document.fonts.ready.then(measure); addEventListener('resize', () => { if (over || !fine && innerWidth === wide && Math.abs(innerHeight - vh) < 140) return; wide = innerWidth; clearTimeout(wait); wait = setTimeout(size, 120); });
    const frame = now => {
      if (over) return; requestAnimationFrame(frame); const raw = pace = (now - last) / 1000, dt = Math.min(.05, raw); last = now; if (document.hidden) return; hold.lenis?.raf(now);
      const y = scrollY, J = window.jump, [s0, s1] = place.split, [n0, n1] = place.next, turn = vh * (narrow.matches ? .74 : .5);
      if (!J && (y > s1 && y + vh < n0 || y > n1)) return;                                                  // the picture is out of sight
      let n = 0; if (y > s1) n = list.length - 1; else if (y > s0 - vh * .62) { n = 1; place.steps.forEach(([top], i) => { if (y + turn > top) n = i + 1; }); }
      // the words of a whole-screen scene come and go with its picture
      steps.forEach((e, i) => { if (!list[i + 1].panel) e.classList.toggle('on', !!begun && n === cur && cur === i + 1 && k > .3 && y < s1 - vh * .42); });
      // one picture goes dark, the next one lights up
      if (n !== cur && !J) { k = list[n].scene === list[cur].scene && !list[n].full && !list[cur].full ? k : k - dt / .16; if (k <= 0 || list[n].scene === list[cur].scene || !begun) { const f = list[n].panel !== list[cur].panel; cur = n; p = NaN; if (f) size(); } } else k = begun ? Math.min(1, k + dt / .55) : 1;
      const b = list[cur], S = SCENES[J?.scene || b.scene], q = b.full ? cur ? clamp((y + vh - n0) / vh) : clamp(y / vh) : clamp((y + turn - place.steps[cur - 1][0]) / place.steps[cur - 1][1]); p = J ? J.p ?? .5 : isNaN(p) ? q : damp(p, q, 9, dt);
      const V = b.panel ? S.v : world.w / world.h < 1 && S.p || S.w || S.v; home.people = S.people || 0; home.stage = S.stage || ''; home.office = S.office; home.view = V ? V[0].map((v, i) => lerp(v, V[1][i], smooth(p))) : null; if (V === S.p && S.low) home.view[7] -= S.low * clamp((world.w / world.h - .48) / .1); if (begun && now - begun > 1500 && world.keepUp(raw)) return plain();
      const [t0, t1] = b.full && cur && S.next || S.t; home.update(lerp(t0, t1, p), dt, ptr); world.post.out.u.fade.value *= J ? 1 : smooth(k) * (b.full ? cur ? ease(y + vh, n0 + vh * .10, n0 + vh * .8) : 1 - ease(y, vh * .12, s0 - vh * .62) : 1); world.render(dt);
      const seen = !J && b.scene === 'under' && k > .7, r = seen && gl.getBoundingClientRect(), low = seen && narrow.matches ? b.el.querySelector('.in').lastElementChild.getBoundingClientRect().bottom + 16 : 0; pins.forEach((o, i) => { if (seen) { world.project(o.at, P); o.el.style.transform = `translate3d(${(r.left + P.x * r.width).toFixed(1)}px,${(r.top + P.y * r.height).toFixed(1)}px,0)`; o.el.style.setProperty('--d', i * .14 + 's'); } o.el.classList.toggle('on', seen && P.x > .08 && P.x < .84 && r.top + P.y * r.height > low); });
      if (!begun) { begun = now; $('#load').style.setProperty('--l', 1); setTimeout(() => { root.classList.add('ready'); window.ready = true; measure(); }, 160); }
    };
    requestAnimationFrame(frame); window.H = home; window.W = world; loadPack('data/kinds.json', 1.55e6).then(q => home.kinds(q)).catch(() => {}).then(() => { if (pace < .2 && !over) home.warm(list.map(b => SCENES[b.scene].t).flat()); });
  }).catch(e => { console.error(e); root.classList.remove('film', 'panel'); });
}

if ($('.open')) {
  const hold = {}; menu(on => on ? hold.lenis?.stop() : hold.lenis?.start());
  addEventListener('scroll', reading, { passive: true }); addEventListener('resize', () => { measure(); reading(); }); measure(); reading();
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); $$('.rise').forEach(e => io.observe(e)); } else $$('.rise').forEach(e => e.classList.add('on'));
  if (root.classList.contains('film')) start(hold);
}
