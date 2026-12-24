// Rough ground, seen from where a person stands: eight things that each know something, each in its own small pool of light.
import { glowLine } from '../ink.js';
import { V, PI, random, at, block, many, stones, bulbs, woods, heap } from '../build.js';
import { THREE, U, clamp, lerp, smooth, span, ease, ink, lamp, mist, spot, line, sheet, ground, finds, go, veil, COLD, WARM } from '../film.js';

const ROUGH = [.070, 3.8, 9.0, 0], y = (x, z) => ground(x, z, ROUGH), ICE = [.62, .80, 1.25];
// where they are: x, z, and when each lights up
export const SITE = { paper: [-3.7, -10.2, 0], crew: [-.9, -16.5, 1], machine: [12.4, -23, 2], scan: [1.55, -12.2, 3], cams: [-2.7, -42, 4], drones: [3.4, -27, 5], know: [5.3, -15.2, 6], data: [-10.6, -27, 7] };
export default function rough(film) {
  const k = film.k, look = ink(), set = new THREE.Group(), R = random(11), P = film.pins, o = { look };
  const own = Array.from({ length: 8 }, () => []), bulb = (i, ...a) => { const m = bulbs(...a); own[i].push(m); set.add(m); return m; };
  const on = (m, x, z, r = 0, s = 1, dy = 0) => { m.position.set(x, y(x, z) + dy, z); m.rotation.y = r; m.scale.setScalar(s); set.add(m); return m; }, put = (n, x, z, r, s, dy) => on(k.mesh(n, 'body', o), x, z, r, s, dy), box = (of, x, h, z, w, t, d, r = 0) => set.add(many(block(of, 220), look, [at(x, h, z, w, t, d, 0, r)])), pin = (n, h) => { const [x, z] = SITE[n]; P[n] = V(x, y(x, z) + h, z); return [x, z]; };
  // paperwork: a site plan desk, its drawings under a clip lamp, and a hard hat on the box beside it
  let [x, z] = pin('paper', 1.62); { const h = y(x, z), T0 = .56, A0 = .30, ca = Math.cos(A0), sa = Math.sin(A0), ct = Math.cos(T0), st = Math.sin(T0), top = (u, n, v, w, t, d, r = 0) => { const Y1 = n * ct - v * st, Z1 = n * st + v * ct; return at(x + u * ca + Z1 * sa, h + 1.02 + Y1, z - u * sa + Z1 * ca, w, t, d, T0, A0, 0); };
    set.add(many(block('wood', 210), look, [top(0, 0, 0, 1.36, .030, .92), top(0, .035, .455, 1.36, .05, .02)])); set.add(many(block('steel', 220), look, [[-.60, -.30, 1.16], [.60, -.30, 1.16], [-.60, .30, .84], [.60, .30, .84]].map(([u, v, H]) => at(x + u * ca + v * sa, h + H / 2, z - u * sa + v * ca, .035, H, .035, 0, A0)).concat([top(-.42, .30, -.40, .022, .56, .022), top(-.42, .58, -.26, .022, .022, .30)])));
    set.add(many(block('paper', 255), look, [top(-.24, .022, .02, .74, .004, .56), top(-.16, .027, .05, .74, .004, .56), top(.40, .024, -.02, .42, .004, .60), top(.44, .030, .02, .42, .004, .60)])); set.add(many(block('dark', 255), look, Array.from({ length: 13 }, (_, i) => top(-.16 + (i % 4 - 1.5) * .15, .0305, .05 + (Math.floor(i / 4) - 1.4) * .14, i % 3 ? .11 : .004, .001, i % 3 ? .004 : .11)))); set.add(many(block('dark', 220), look, [top(-.42, .575, -.10, .20, .035, .085)])); const lampM = bulbs([[0, 0, 0]], 1); lampM.setMatrixAt(0, top(-.42, .553, -.10, .16, .012, .055)); set.add(lampM); own[0].push(lampM);
    put('s_pallet', x + 1.55, z - .55, -.2, .8); box('wood', x + 1.55, h + .36, z - .55, .72, .44, .60, -.2); put('s_hat', x + 1.55, z - .55, .7, 1, .60); }
  // field crews
  [x, z] = pin('crew', 2.12); on(k.person('point', { ...o, tone: 0 }), x, z, -.75); on(k.person('stand2', { ...o, tone: 0 }), x - 1.15, z - .5, 1.0); on(k.person('walk', o), -4.7, -21.5, 1.3);
  // machinery: close, and cut off by the picture
  [x, z] = pin('machine', 4.9); P.machine.x -= 5.2; const e = k.excavator(o); on(e.g, x, z, PI + .30, 1.1); e.set(.05, .70, -.66, -1.35); { const h = y(x, z); bulb(2, [[x - 1.6, h + 3.45, z + .95], [x - 1.45, h + 3.45, z + .2]], .11, [.85, .92, 1.1], 1.2); }
  // a laser scanner at work
  [x, z] = pin('scan', 1.95); const sc = k.scanner(o); on(sc.g, x, z, .4); bulb(3, [[x, y(x, z) + 1.80, z + .07]], .028, [.7, .85, 1.3], 1.4);
  // cameras on a mast
  [x, z] = pin('cams', 7.2); const mast = put('s_mast', x, z, .4, 1.4); bulb(4, [[x, y(x, z) + 6.9, z + .3]], .12, [.85, .92, 1.1], 1.2);
  [x, z] = pin('drones', 6.6); const d = k.drone(o); d.g.scale.setScalar(1.5); set.add(d.g); const dl = bulb(5, [[0, 0, 0]], .07, [.85, .92, 1.1], 1.4); const top = y(x, z) + 6.3; P.drones = V(x, top + .3, z);
  // engineering knowledge: one person, a lamp and a tablet
  [x, z] = pin('know', 2.14); { const h = y(x, z); on(k.person('tablet2', o), x, z, -.55); put('s_pipes', x + 5.4, z - 4.2, .25, .8); }
  [x, z] = pin('data', 2.62); { const h = y(x, z); put('s_rack', x, z, .45, 1.1, -.04); put('s_rack', x - .82, z - .40, .45, 1.1, -.04); put('s_pallet', x + 1.5, z + .5, .3); put('s_laptop', x + 1.5, z + .5, -.2, 1.5, .16); bulb(7, [[x + .30, h + 2.18, z + .52, .38, .035]], .035, [.7, .85, 1.3], 1.5); }
  set.add(heap(look, -13.5, y(-13.5, -39) - .3, -39, 7, 2.4, 4.5, 3), heap(look, 7.4, y(7.4, -36) - .3, -36, 5.4, 1.9, 3.6, 5), heap(look, 27, y(27, -58) - .4, -58, 12, 4.4, 7, 8), woods(look, -240, 240, -140, 12, 6), woods(look, -340, 340, -230, 19, 2)); for (const [n, a, b, r] of [['s_barrier', -5.8, -23, .5], ['s_beams', 1.0, -31, .2], ['s_cone', .4, -19.6, 0], ['s_rebar', -17, -33, .5]]) put(n, a, b, r);
  const st = []; for (let i = 0; i < 1100; i++) { const b = -1.5 - Math.pow(R(), 1.5) * 44, a = (R() - .5) * -b * 1.3 + (R() - .5) * 3, r = .012 + .07 * Math.pow(R(), 5); st.push(at(a, y(a, b) + r * .2, b, r * 1.25, r * .8, r, 0, R() * 6)); } set.add(stones(k, look, st));
  // then one line goes over the ground from each to the next, and they are one site
  const ORDER = ['paper', 'data', 'cams', 'drones', 'crew', 'scan', 'know', 'machine'], KEYS = ['paper', 'crew', 'machine', 'scan', 'cams', 'drones', 'know', 'data'], feet = ORDER.map(n => { const [a, b] = SITE[n], c = n === 'machine' ? -3.2 : n === 'paper' ? .1 : 0; return V(a + c, 0, b + (n === 'machine' ? 2.6 : n === 'paper' ? 1.0 : .55)); });
  const plan2 = new THREE.CatmullRomCurve3([V(-9.5, 0, -7.2), ...feet, V(17, 0, -13)], false, 'centripetal'), pts = plan2.getSpacedPoints(420).map(p => V(p.x, Math.max(y(p.x, p.z), -.05) + .06, p.z)), tie = glowLine(new THREE.CatmullRomCurve3(pts), .016, 1400, false, [.36, .20, 1]); tie.u.uHot.value = .5; tie.u.uMin.value = .0013; set.add(tie);
  const reach = ORDER.map((_, i) => { let best = 0, d = 1e9; pts.forEach((p, j) => { const q = Math.hypot(p.x - feet[i].x, p.z - feet[i].z); if (q < d) { d = q; best = j; } }); return best / 420; }), T0 = 1.38, T1 = 1.60, tieAt = i => lerp(T0, T1, reach[ORDER.indexOf(KEYS[i])]); film.tied = i => tieAt(i); tie.visible = false;
  // each comes on in turn and then steps back, so there is one thing to look at
  const TURN = [2, 1, 4, 3, 6, 5, 0, 7], from = i => TURN[i] ? 1.14 + TURN[i] * .026 : 1.09, up = i => T => ease(T, from(i) - .012, from(i) + .022) * lerp(1, .42, TURN[i] < 7 ? ease(T, from(i) + .04, from(i) + .08) : 0); film.lit = i => from(i);
  return { a: 1, b: 2, set, cut: [0, .10], melt: ['shot0|'], play(T, t) {
    const w = film.w, q = span(T, 1, 2); U.uRough.value.set(...ROUGH); U.uWater.value.set(-.055, 1, 0, 0); w.focus = 16; w.aperture = .05; w.post.out.u.toe.value = .011;
    // it opens on the person of the first scene, alone; then the view opens, and the rest of the site is there around them
    const M = [SITE.know[0], y(...SITE.know), SITE.know[1]], asp = w.w / w.h, f = ease(T, 1.07, 1.48); film.camera(go(finds(M, 'wide'), [lerp(-.22, .22, q), 1.62, lerp(.6, -.8, q), 0, 0, 35, 0, -.30], f), go(finds(M, 'tall', asp), [lerp(-2.2, 2.4, smooth(span(T, 1.12, 1.6))), 1.62, lerp(6, 4.6, q), 0, 0, 27, 0, -.16], f)); const him = 1 - ease(T, 1.20, 1.40), off = film.view ? 1 : ease(T, 1.02, 1.40);
    U.uFace.value = lerp(.34, .75, him); mist(.0074, .020, 420, .7); veil(1 - off, w.cam.position.z - M[2] + 2.2 + 46 * Math.pow(off, 2.2)); lamp({ at: [-30, 21, -250], str: lerp(.80, 1.9, him), tight: .62, aim: [.1, -.04, 1], wide: 80 }); film.cast(0, 1, -30, 34, 60, 400);
    const s = SITE, h = n => y(s[n][0], s[n][1]), L = (i, n, dx, dy, dz, r, col, v, dir, half) => spot(i, [s[n][0] + dx, h(n) + dy, s[n][1] + dz], r, col, v * up(s[n][2])(T), dir, half);
    L(0, 'paper', -.30, 1.62, .22, 1.0, WARM, 2.3, [.12, -1, .05], 62); L(1, 'machine', -1.7, 3.4, 1.0, 5.2, COLD, 3.4, [-1, -.40, .42], 46); L(2, 'cams', 0, 6.7, .5, 6.5, COLD, 2.4, [.10, -1, .45], 46); L(3, 'scan', 0, 1.78, .45, .9, ICE, 1.7); L(6, 'know', .46, .98, .40, .85, WARM, .95); if (him > 0) spot(6, [s.know[0] + .46, h('know') + .98, s.know[1] + .40], .85, WARM, .95 * Math.max(him, up(6)(T))); L(7, 'data', .55, 1.6, 1.3, 1.5, ICE, 1.9);
    const a = .35 + Math.sin(t * .5) * .22; L(4, 'crew', -.35, 1.35, .35, 3.0, WARM, 2.6, [Math.sin(a), -.26, Math.cos(a) * .55], 30);
    const dx = s.drones[0] + Math.sin(t * .31) * .6, dz = s.drones[1] + Math.cos(t * .27) * .5, dy = top + Math.sin(t * .7) * .10; d.g.position.set(dx, dy, dz); d.g.rotation.set(Math.cos(t * .31) * .05, .5 + t * .06, -Math.sin(t * .27) * .05); dl.position.set(dx, dy - .20, dz); spot(5, [dx, dy - .25, dz], 6.4, COLD, 2.8 * up(5)(T), [.02, -1, .06], 24);
    const sa = t * .8; sc.head.rotation.y = sa; sheet(0, { n: [Math.cos(sa), 0, -Math.sin(sa)], at: [s.scan[0], h('scan') + 1.72, s.scan[1]], k: .34 * up(3)(T), col: [.45, .70, 1.3], reach: 2.4, glow: .03 });
    const run = film.view ? 0 : span(T, T0, T1); tie.visible = run > .002; tie.u.uB.value = run; tie.u.uK.value = 1.15 * smooth((2 - T) / .10); if (run > 0) { const at2 = q => { const p = pts[Math.round(clamp(q) * 420)]; return [p.x, p.y + .05, p.z]; }; [[.02, .14], [.60, .72], [.72, .80], [.80, .94]].forEach(([a, b], i) => line(i, at2(a), at2(b), clamp((run - a) / (b - a)), 0, 1.5)); }
    own.forEach((l, i) => l.forEach(m => m.glow(up(i)(T) * smooth((2 - T) / .10))));
  } };
}
