// The way is cleared: a wall of fog, the line goes through it to the horizon, the fog opens, the mud becomes a road.
import { V, PI, random, at, block, many, bulbs, frame, stones } from '../build.js';
import { THREE, U, clamp, lerp, smooth, span, ease, ink, lamp, mist, spot, line, ground, above, COLD, WARM } from '../film.js';

const ROUGH = [.13, 3.0, 6.0, 0], y = (x, z) => ground(x, z, ROUGH);
export default function way(film) {
  const k = film.k, set = new THREE.Group(), R = random(21), rise = [], base = ink();
  // each building has its own height limit, so it can grow
  const add = (m, x, z, h, from) => { m.position.set(x, -.3, z); set.add(m); rise.push({ look: m.userData.look, h, from, m }); };
  const tower = (x, z, nx, floors, from, seed, o = {}) => { const look = ink(), f = frame(look, { nx, nz: 3, floors, fh: 3.6, seed, core: [Math.floor(nx / 2), 1], props: [floors - 2], posts: false, ...o }); look.u.uThin.value.set(3, .011); f.userData.look = look; add(f, x, z, floors * 3.6 + 2, from); return f; };
  tower(12, -34, 4, 9, 3.36, 4, { posts: true }); tower(-42, -52, 4, 7, 3.40, 7, { posts: true }); tower(16, -92, 5, 13, 3.44, 12); tower(-56, -112, 6, 11, 3.48, 5); tower(20, -168, 6, 15, 3.52, 8, { bars: false }); tower(-66, -188, 7, 16, 3.55, 9, { bars: false });
  const cr = [[-19, -74, 1, .5, 3.46], [44, -84, 1.1, 2.6, 3.50], [-24, -150, 1.3, 4.0, 3.55], [52, -150, 1.5, 1.2, 3.58]].map(([x, z, s, a, from]) => { const look = ink(), c = k.crane({ look }); c.g.scale.setScalar(s); c.g.userData.look = look; add(c.g, x, z, 62 * s, from); return [c, a]; });
  const poles = [], lights = []; for (let i = 0; i < 14; i++) for (const s of [-1, 1]) { const z = -10 - i * 15; poles.push(at(s * 8.4, 3.2, z, .10, 6.4, .10), at(s * 7.7, 6.35, z, 1.5, .07, .09)); lights.push([s * 7.1, 6.30, z, .5, .05, i]); }
  const post = many(block('steel', 235), base, poles), lamps = lights.map(q => { const b = bulbs([q.slice(0, 5)], .16, [.85, .92, 1.1], 1.5); set.add(b); return b; }); set.add(post);
  const kerb = many(block('con', 220), base, [-1, 1].flatMap(s => Array.from({ length: 70 }, (_, i) => at(s * 6.6, .06, -3.1 * i + 4, .24, .22, 3.0)))); set.add(kerb);
  const man = (n, x, z, r) => { const m = k.person(n, { look: base }); m.position.set(x, 0, z); m.rotation.y = r; set.add(m); }; man('stand', -3.6, -30, 2.9); man('point', -4.7, -30.6, 2.4); man('walk2', 4.4, -58, .2);
  const st = []; for (let i = 0; i < 500; i++) { const z = 2 - Math.pow(R(), 1.5) * 50, x = (R() - .5) * 34, r = .02 + .09 * Math.pow(R(), 4); if (Math.abs(x) < 7.2) continue; st.push(at(x, y(x, z) + r * .2, z, r * 1.25, r * .8, r, 0, R() * 6)); } set.add(stones(k, base, st));
  const g = above([0, 0, 6], [0, 0, -330], ROUGH, .2);
  film.lineEye = 1.45 - g; return { a: 3, b: 4, name: 'way|', melt: ['plan|'], set, cut: [0, .06], play(T, t) {
    const w = film.w, q = span(T, 3, 4), open = ease(T, 3.24, 3.62), graded = ease(T, 3.20, 3.55), fire = 1; U.uRough.value.set(...ROUGH); U.uWater.value.set(lerp(-.30, -.02, graded), 1, 0, 0); w.focus = 60;
    film.camera([lerp(-.9, -.5, q), 1.45, lerp(3, -9, smooth(q)), 0, 0, 35, 0, -.42], [lerp(-1.4, -1.0, q), 1.5, lerp(3, -9, smooth(q)), 0, 0, 26, 0, -.36]);
    U.uRoad.value.set(lerp(12, -360, Math.pow(graded, 1.6)), 12, 6.2, 1); U.uSlab.value.set(0, .1, .5, 0); U.uClear.value.set(lerp(30, -420, Math.pow(open, 1.3)), lerp(5, 22, open), .10, ease(T, 3.2, 3.3));
    mist(lerp(.026, .0085, open), lerp(.012, .022, open), 520, .75); lamp({ at: [2, 20, -300], str: lerp(1.5, 2.6, open), tight: lerp(.72, .82, open), aim: [0, -.10, 1], wide: 60 }); film.cast(0, 4, -34, 22, 90, 420);
    line(0, [0, lerp(g, .14, graded), 6], [0, lerp(g, .14, graded), -330], fire, 1, 3.6);
    rise.forEach(r => { r.look.u.uClip.value.set(0, 1, 0, r.h * ease(T, r.from - .06, r.from + .22) - .4); r.m.visible = T > r.from - .06; }); cr.forEach(([c, a]) => c.set(a + Math.sin(t * .05 + a) * .08));
    const lit = i => ease(T, 3.50 + i * .016, 3.53 + i * .016); post.visible = kerb.visible = T > 3.46; lamps.forEach((b, i) => b.glow(lit(lights[i][5]))); for (let i = 0; i < 6; i++) { const z = -10 - (i >> 1) * 15, s = i % 2 ? 1 : -1; spot(i, [s * 7.0, 6.2, z], 4.6, COLD, 1.1 * lit(i >> 1), [-s * .15, -1, 0], 60); }
  } };
}
