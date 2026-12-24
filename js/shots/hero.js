// The road meets the building, and the violet line goes straight up.
import { V, PI, random, at, frame, stones, bulbs, woods, heap } from '../build.js';
import { THREE, U, clamp, lerp, smooth, span, ease, ink, lamp, mist, spot, line, ground, above, finds, go, veil, COLD, WARM } from '../film.js';

const ROUGH = [.052, 4.2, 13, 0], WATER = -.045, X = 5, Z = -48;
export default function hero(film) {
  const k = film.k, look = ink(), set = new THREE.Group(), R = random(5), y = (x, z) => ground(x, z, ROUGH), put = (n, x, z, ry = 0, sc = 1) => { const m = k.mesh(n, 'body', { look }); look.u.uThin.value.set(3, .011); m.position.set(x, y(x, z), z); m.rotation.y = ry; m.scale.setScalar(sc); set.add(m); return m; };
  const b = frame(look, { nx: 5, nz: 3, floors: 13, fh: 3.4, props: [5, 9], sheet: [[3, 2, 2], [7, 1, 1]], core: [3, 1] }); b.position.set(2, -.2, -49); const far = frame(look, { nx: 7, nz: 3, floors: 5, fh: 3.6, seed: 9, bars: false, posts: false, core: [4, 1] }); far.position.set(-74, -1, -206); set.add(b, far);
  const c = k.crane({ look }), c2 = k.crane({ look }); c.g.position.set(-1.2, 0, -60); c2.g.position.set(52, 0, -150); c2.g.scale.setScalar(1.3); set.add(c.g, c2.g);
  put('s_lighttower', -3.6, -65.6); put('s_pipes', -15, -52, .3); put('s_beams', -21, -60, .1); put('s_rebar', 9, -45.6, 1.45); put('s_pallet', 13, -45.4, .4); put('s_pallet', 14.6, -45.9, .1);
  const ex = k.excavator({ look }); ex.g.position.set(-24, y(-24, -58) - .05, -58); ex.g.rotation.y = -.5; ex.set(.5, .62, -.5, .4); set.add(ex.g);
  set.add(woods(look, -330, 60, -232, 15, 3), woods(look, -420, 300, -330, 24, 8), heap(look, -11.5, y(-11.5, -74) - .2, -74, 6.5, 2.6, 4.5, 2), heap(look, -40, y(-40, -96) - .3, -96, 13, 4.6, 7, 5));
  const st = []; for (let i = 0; i < 900; i++) { const z = 2 - Math.pow(R(), 1.7) * 46, x = (R() + R() + R() - 1.5) * 14, r = .012 + .055 * Math.pow(R(), 4); st.push(at(x, y(x, z) + r * .25, z, r * 1.25, r * .8, r, 0, R() * 6)); } set.add(stones(k, look, st));
  // a few lamps where people are still at work
  set.add(bulbs([[10.2, 9.6, -51], [12.8, 9.6, -51], [24.2, 6.2, -51.4], [31, 16.4, -51], [-60, 8.4, -205], [-52, 12.0, -205], [-49.6, 12.0, -205]], .16));
  // the one person of this film: the next scene finds the same one, at the same place on the screen
  const M = [-2.4, y(-2.4, -40), -40]; { const m = k.person('tablet2', { look }); m.position.set(...M); m.rotation.y = -.55; set.add(m); }
  const g = above([1, 0, 8], [X, 0, Z], ROUGH, .16);
  return { a: 0, b: 1, set, cut: [0, 0], melt: ['shot1|'], play(T, t) {
    const q = ease(T, 0, 1), born = film.intro, w = film.w, up = span(born, .12, 1); U.uRough.value.set(...ROUGH); U.uWater.value.set(WATER, 1, 0, 0); w.focus = 40;
    const asp = w.w / w.h, f = ease(T, .26, .985), z = lerp(0, -4, ease(T, 0, .5)); film.camera(go([0, 1.55, z, 0, 0, 28, .15, -.37], finds(M, 'wide'), f), go([1.9, 1.55, z, 0, 0, 27, .40 + .10 * clamp((asp - .48) / .10), -.34], finds(M, 'tall', asp), f)); U.uFace.value = lerp(.20, .34, f); spot(5, [M[0] + .46, M[1] + .98, M[2] + .40], .85, WARM, .95 * f);
    const v = ease(T, .62, .90); mist(.0062, .012, 420, .55); veil(v, w.cam.position.z - M[2] + 2.2); lamp({ at: [-3.6, 7.6, -65], str: .15 * smooth(born * 1.4) * lerp(1, .22, ease(T, .40, .97)), tight: .76, aim: [.12, -.10, 1], wide: 74 }); film.cast(5, 6, -30, 118);
    spot(0, [25, 3.2, -78], 16, COLD, 1.6 * smooth(born * 2 - .8)); spot(1, [-58, 4, -222], 40, COLD, .5 * born); spot(2, [11.5, 9.4, -51.4], 2.2, WARM, 2.4 * smooth(born * 3 - 1.6)); spot(3, [34, 3, -76], 12, COLD, .9 * smooth(born * 2 - .8)); spot(4, [24.2, 6.0, -52], 2, WARM, 1.6 * smooth(born * 3 - 1.8));
    line(0, [1, g, 8], [X, g, Z], smooth(up * 1.9), 1 - v, 5 * (1 - v)); line(1, [X, g, Z], [X, 60, Z], up > .5 ? smooth(up * 2 - 1) * lerp(.62, 1, q) : 0, 1 - v, 10 * (1 - v));
    c.set(2.2 + Math.sin(t * .05) * .06); c2.set(.6 + t * .01);
  } };
}
