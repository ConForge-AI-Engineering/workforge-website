// One site. The place from the first picture again, at first light: every floor is lit, and one line joins the building, the machines and the people.
import { V, PI, random, at, block, many, bulbs, frame, lights, stones, woods, heap } from '../build.js';
import { THREE, U, clamp, lerp, smooth, span, ease, ink, lamp, mist, spot, line, ground, above, COLD, WARM } from '../film.js';

const ROUGH = [.050, 4.2, 13, 0], WATER = -.045, X = 14.6, Z = -48.4, W1 = [1, .68, .38], W2 = [.86, .93, 1.08];
export default function city(film) {
  const k = film.k, look = ink(), wire = ink(), set = new THREE.Group(), R = random(41), P = film.pins, y = (x, z) => ground(x, z, ROUGH);
  const put = (n, x, z, r = 0, s = 1) => { const m = k.mesh(n, 'body', { look }); m.position.set(x, y(x, z), z); m.rotation.y = r; m.scale.setScalar(s); set.add(m); return m; }; look.u.uThin.value.set(3, .011); wire.u.uThin.value.set(3, .06);
  // the building, and a second one further back
  const fh = 3.4, nx = 5, b = frame(look, { nx, nz: 3, floors: 15, fh, seed: 6, props: [13], core: [3, 1] }); b.position.set(13.6, -.2, -49); const b2 = frame(look, { nx: 6, nz: 3, floors: 9, fh: 3.6, seed: 9, bars: false, posts: false, core: [3, 1] }); b2.position.set(30, -.6, -150); set.add(b, b2);
  // its lights: whole floors at a time, in straight rows
  const L = []; for (let f = 0; f < 14; f++) { const from = f % 5 === 3 ? 2 : 0, to = f % 4 === 1 ? 4 : nx, c = f === 2 || f === 7 ? W1 : W2; for (let i = from * 3; i < to * 3; i++) for (const d of [1.6, 8.6]) L.push([13.6 + (i + .5) * 7 / 3, -.2 + (f + 1) * fh - .86, -49 - d, .075, c, d < 2 ? 1.5 : .8]); }
  for (let f = 0; f < 8; f++) for (let i = 0; i < 18; i += f % 3 === 2 ? 2 : 1) L.push([30 + (i + .5) * 7 / 3, -.6 + (f + 1) * 3.6 - .9, -151.6, .10, W2, 1.1]);
  const lit = lights(L), up = lit.geometry.attributes.position; lit.u.uFrom.value.set(X, 0, Z); set.add(lit); void up;
  const c1 = k.crane({ look }); c1.g.position.set(31, 0, -74); c1.g.scale.setScalar(1.25); set.add(c1.g); const c2 = k.crane({ look }); c2.g.position.set(-96, 0, -250); c2.g.scale.setScalar(1.35); set.add(c2.g);
  // machines and people at work beside it
  const ex = k.excavator({ look }); ex.g.position.set(-14.6, y(-14.6, -38) - .05, -38); ex.g.rotation.y = -.42; ex.set(.3, .74, -.62, -.9); set.add(ex.g); set.add(heap(look, -6.4, y(-6.4, -42) - .25, -42, 3.6, 1.5, 2.6, 3), heap(look, -30, y(-30, -64) - .3, -64, 9, 3.4, 6, 9)); put('s_pipes', -25, -52, .25); put('s_pallet', 10.6, -40, .4); put('s_pallet', 12.0, -40.6, .1); put('s_rebar', 7.4, -44, 1.4);
  const man = (n, x, z, r) => { const m = k.person(n, { look }); m.position.set(x, y(x, z), z); m.rotation.y = r; set.add(m); return m; }; man('tablet', -1.75, -15.2, 2.35); man('stand2', -.75, -15.9, 2.95); const rb = k.robot({ look }); rb.g.position.set(-3.0, y(-3.0, -17.4), -17.4); rb.g.rotation.y = 1.9; rb.walk(1.0, .5); set.add(rb.g);
  const dr = k.drone({ look }); dr.g.scale.setScalar(1.5); set.add(dr.g); const dl = bulbs([[0, 0, 0]], .055, [.85, .92, 1.1], 1.3); set.add(dl);
  set.add(woods(look, -420, 120, -246, 16, 3), woods(look, -520, 420, -350, 25, 8)); const st = []; for (let i = 0; i < 900; i++) { const z = 2 - Math.pow(R(), 1.7) * 46, x = (R() + R() + R() - 1.5) * 15, r = .012 + .05 * Math.pow(R(), 4); st.push(at(x, y(x, z) + r * .25, z, r * 1.25, r * .8, r, 0, R() * 6)); } set.add(stones(k, look, st));
  (film.build ||= []).push(() => { const m = k.mesh('bridge', 'body', { look: wire }); m.position.set(-150, -2, -300); m.rotation.y = .95; set.add(m); });
  P.one1 = V(12.6, 7.3, -48.6); P.one3 = V(-11.05, 6.25, -38.8); P.one4 = V(-.75, 2.12, -15.9); const D = P.one2 = V(0, 0, 0), g = above([1.2, 0, 8], [X, 0, Z], ROUGH, .16);
  return { a: 8, b: 9, set, cut: [.08, .14], play(T, t) {
    const w = film.w, q = span(T, 8, 9), dawn = lerp(.22, 1, ease(T, 8.02, 8.62)); U.uRough.value.set(...ROUGH); U.uWater.value.set(WATER, 1, 0, 0); w.focus = 40; w.post.out.u.toe.value = .011;
    film.camera([lerp(-.5, .5, q), 1.7, lerp(1.2, -1.6, smooth(q)), 0, 0, 28, 0, -.40], [lerp(-1.5, -1.1, q), 1.7, lerp(4.5, 3, smooth(q)), 0, 0, 20, -.37, -.44]);
    U.uFace.value = 0.28; mist(.0036, .012, 1000, .5); U.uHaze.value.set(lerp(.004, .040, dawn), lerp(.006, .056, dawn), lerp(.013, .098, dawn), 0); lamp({ at: [-120, 30, -900], str: lerp(.6, 17, dawn), tight: .70, tint: [1.02, .90, .86] }); film.cast(0, 6, -50, 20, 600, 1000); U.uWet.value.z = .8;
    rb.g.visible = !film.people; ex.g.visible = film.people !== 2 && film.tall < .8; const run = ease(T, 8.05, 8.22), side = ease(T, 8.21, 8.46), rise = ease(T, 8.20, 8.48); line(0, [1.2, g, 8], [X, g, Z], run, 1, 1.5); line(1, [X, g, Z], [X, 62, Z], rise, 1, 5); line(2, [X, g, Z], [-12.4, g, -39.4], side, 1, 1.1);
    lit.u.uReach.value = 1e5; lit.u.uK.value = ease(T, 8.24, 8.50); lit.visible = T > 8.23; dl.glow(ease(T, 8.1, 8.2)); const asp = w.w / w.h, lens = clamp(asp / 1.6, .8, 1); D.set(-Math.min(17.9, 10.7 * asp / lens) + Math.sin(t * .4) * .2, 1.7 + lerp(11.6, 10.7, clamp((asp - 1.36) / .1)) / lens + Math.sin(t * .8) * .10, -33); dr.g.position.copy(D); dr.g.rotation.set(.05, .5 + t * .04, Math.sin(t * .5) * .05); dl.position.set(D.x, D.y - .2, D.z);
    spot(0, [-9.6, 4.6, -36], 4.5, WARM, .9 * ease(T, 8.16, 8.26)); spot(1, [27, 5.6, -58], 14, COLD, 1.1 * ease(T, 8.24, 8.5)); spot(2, [27, 19, -58], 14, COLD, .9 * ease(T, 8.28, 8.5)); c1.set(.9 + Math.sin(t * .05) * .05); c2.set(2.4 + t * .008);
  } };
}
