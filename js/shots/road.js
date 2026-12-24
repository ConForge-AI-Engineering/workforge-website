// The road goes on: the approach to a bridge at first light. The line runs out over the deck and on into the sun; the crew walks after it.
import { V, PI, random, at, block, many, bulbs, woods, heap } from '../build.js';
import { THREE, U, clamp, lerp, smooth, span, ease, ink, lamp, mist, spot, line, COLD, WARM } from '../film.js';

const LOW = -15, ROUGH = [.16, 2.2, 4.0, LOW], Z0 = -48;      // the land and the river lie far under the road; the bridge begins at Z0
export default function road(film) {
  const k = film.k, look = ink({ dirt: .4 }), steel = ink({ dirt: .2 }), set = new THREE.Group(), lights = [];
  steel.u.uThin.value.set(3, .05);
  film.build = film.build || []; film.build.push(() => { const m = k.mesh('bridge', 'body', { look: steel }); m.rotation.y = PI / 2; m.position.set(0, DECK, Z0 - 105); set.add(m); });
  const DECK = -15.22;
  // the approach: a deck with kerbs, a rail on each side, joints, and a painted edge
  const con = [at(0, -.25, -18, 13, .5, 62), at(0, -1.2, -18, 9.6, 1.4, 62)], rail = [], post = [];
  for (const s of [-1, 1]) { con.push(at(s * 6.3, .12, -18, .36, .42, 62)); for (const h of [.62, .92, 1.22]) rail.push(at(s * 6.3, h, -18, .05, .05, 62)); for (let i = 0; i < 32; i++) post.push(at(s * 6.3, .78, 12 - i * 2, .07, .95, .10)); }
  set.add(many(block('con', 225), look, con), many(block('steel', 235), steel, [...rail, ...post]), many(block('dark', 200), look, Array.from({ length: 7 }, (_, i) => at(0, .004, 6 - i * 9, 12.2, .012, .07))));
  // a low lamp on every few posts, coming on one after another as the line goes out
  for (let i = 0; i < 26; i++) { const z = 4 - i * 9, b = bulbs([[-6.08, .34, z, .05, .10], [6.08, .34, z, .05, .10]], .05, [1, .72, .42], 1.3); lights.push([b, z]); set.add(b); }
  const man = (n, x, z, r) => { const m = k.person(n, { look }); m.position.set(x, .01, z); m.rotation.y = r; set.add(m); return m; }; man('walk', -1.75, -17.6, 3.05); man('walk2', -3.05, -18.5, 3.2); const rb = k.robot({ look }); rb.g.position.set(-.45, .01, -18.8); rb.g.rotation.y = 3.12; set.add(rb.g);
  set.add(woods(look, -640, -30, -430, 30, 4, LOW), woods(look, 40, 640, -430, 28, 9, LOW), woods(look, -900, 900, -640, 46, 6, LOW), heap(look, -70, LOW - 1, -240, 60, 13, 30, 7), heap(look, 90, LOW - 1, -300, 70, 15, 30, 3));
  return { a: 9.86, b: 11.01, name: 'road|', set, cut: [.10, 0], play(T, t) {
    const w = film.w, q = smooth(span(T, 9.86, 11)), go = smooth(span(T, 9.96, 10.62)), dawn = smooth(span(T, 9.95, 10.9)); U.uRough.value.set(...ROUGH); U.uWater.value.set(LOW + .4, 1, 0, 0); w.focus = 40; w.aperture = .03;
    film.camera([-2.6, lerp(1.35, 2.5, q), lerp(2, -5, q), 0, 0, 33, .36, -.36], [-1.4, lerp(1.4, 2.6, q), lerp(2, -5, q), 0, 0, 25, .10, -.56]);
    rb.walk(1.45 + t * 0, .95);
    mist(.0030, .018, 1200, .6); lamp({ at: [8, lerp(10, 40, dawn), -900], str: lerp(8, 34, dawn), tight: lerp(.80, .845, dawn), tint: [lerp(.95, 1.30, dawn), lerp(.80, .74, dawn), lerp(1.0, .42, dawn)] }); { const v = lerp(.35, 1, dawn); U.uHaze.value.set(.046 * v, .046 * v, .092 * v, 0); } film.cast(0, 4, -60, 20, 400, 1000); U.uFill.value = 1.6;
    // the deck rises a little to the middle of the bridge: the line goes up with it, over the top and out of sight
    const out = Math.pow(go, 1.6) * .97 + .03, L = 162 * out, S = [[0, 54, .05, .05], [54, 106, .05, 1.54], [106, 162, 1.54, 2.0]]; S.forEach(([a, b, y0, y1], i) => line(i, [.9, y0, 6 - a], [.9, y1, 6 - b], clamp((L - a) / (b - a)), 1, 2.6)); const far = 6 - L; lights.forEach(([b, z]) => b.glow(clamp((z - far) / 10)));
  } };
}
