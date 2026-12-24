// Two abilities. First a drawing on a desk, then the same place on the real floor: same lens, same corner, same line.
import { V, PI, random, at, block, many, bulbs, made, frame } from '../build.js';
import { THREE, U, clamp, lerp, smooth, span, ease, ink, lamp, mist, spot, line, COLD, WARM } from '../film.js';
import { touch } from '../ink.js';
import { SHEET, drawing } from './sheet.js';

// the drawing has its own axes: u runs along the violet line, v runs away from it. Metres, as built
const TURN = 38 * PI / 180, O = [-4.4, -2.0], CU = Math.cos(TURN), SU = Math.sin(TURN);
const W = (u, v) => [O[0] + u * CU - v * SU, O[1] - u * SU - v * CU];
const COLS = [[8, 1.7], [14, 1.7], [20, 1.7], [14, 8.7], [20, 8.7], [26, 8.7], [26, 1.7], [20, 15.7], [26, 15.7]], CAM = q => [lerp(-.5, .35, q), 3.5, 8.0, 0, 0, 50, 0, .48], TALL = q => [lerp(.6, 1.8, q), 4.0, 8.6, 0, 0, 42, 0, .32];
export default function plan(film) {
  // side by side until TURN0; then the floor takes the whole picture, the eye turns to look along the line, and follows it out of the building
  const eye = T => { const q = span(T, 2, 2.72), a = smooth(span(T, 2.73, 2.90)), f = Math.pow(span(T, 2.80, 3), 1.7), drop = film.lineEye ?? .8, mix = (from, y0, len, hy) => { const du = from[0] - O[0], dv = from[2] - O[1], u0 = du * CU - dv * SU, v0 = -du * SU - dv * CU, [x, z] = W(lerp(u0, 3, a) + 31 * f, lerp(v0, y0, a)); return [x, lerp(from[1], .045 + drop, a), z, -52 * a, 0, lerp(from[5], len, a), 0, lerp(from[7], hy, a)]; }; film.camera(mix(CAM(q), .9, 35, -.42), mix(TALL(q), 1.4, 26, -.36)); return a; };
  const small = film.w.q.name === 'phone', set = new THREE.Group(), R = random(3), look = ink({ dirt: .5 }), tex = film.sheet = drawing(small, COLS), [u0, v0, u1, v1] = SHEET;
  // the sheet lies a little uneven and lifts at its far corner
  const paper = ink({ dirt: 0, uniforms: { uDraw: { value: tex } }, head: 'uniform sampler2D uDraw;', skin: `vec2 uv=vec2((vO.x-(${u0.toFixed(2)}))/${(u1 - u0).toFixed(2)},(vO.z-(${v0.toFixed(2)}))/${(v1 - v0).toFixed(2)}); float inkk=1.-texture2D(uDraw,uv).r; float fib=gn(vO.xz*vec2(38.,29.))+gn(vO.zx*vec2(90.,71.))*.6; M=vec4(mix(.62*(1.+fib*.05),.030,inkk*.96),mix(.88,.52,inkk),0.,0.); N=normalize(N+vec3(gn(vO.xz*41.),0.,gn(vO.zx*43.+7.))*.07);` });
  const g = new THREE.PlaneGeometry(u1 - u0, v1 - v0, 90, 64), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) + (u0 + u1) / 2, v = p.getY(i) + (v0 + v1) / 2, far = Math.max(0, (u - 13) / 9) * Math.max(0, (v - 5) / 8.3), y = .10 * Math.sin(u * .31 + .6) * Math.sin(v * .37) * smooth(clamp((v - 2) / 6)) + .55 * far * far + .02; p.setXYZ(i, u, y, v); } g.computeVertexNormals(); { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); }
  const sheet = new THREE.Mesh(made(g, 'paper'), paper.mat), desk = new THREE.Group(); desk.add(sheet); desk.position.set(O[0], 0, O[1]); { const m = new THREE.Matrix4().makeBasis(V(CU, 0, -SU), V(0, 1, 0), V(-SU, 0, -CU)); desk.setRotationFromMatrix(new THREE.Matrix4().makeBasis(V(CU, 0, -SU), V(0, 1, 0), V(SU, 0, CU))); sheet.scale.z = -1; void m; }
  // on the desk: a steel rule and a pencil, big as this scene is built at the size of the real floor
  const steel = many(block('steel', 235), look, [at(9.6, .10, 5.35, 11, .05, 1.05, 0, -.03)]); const pen = new THREE.CylinderGeometry(.115, .115, 4.0, 6).rotateZ(PI / 2), tip = new THREE.CylinderGeometry(.115, .018, .55, 24).rotateZ(PI / 2); const pencil = new THREE.Group(); const m1 = new THREE.Mesh(made(pen, 'dark'), look.mat), m2 = new THREE.Mesh(made(tip, 'wood'), look.mat); m2.position.x = 2.27; m2.rotation.z = PI; m2.position.x = -2.27; pencil.add(m1, m2); pencil.position.set(1.2, .16, -5.6); pencil.rotation.y = .42;
  const top = many(block('wood', 210), look, [at(6, -.35, -4, 90, .6, 70)]); top.position.y = 0; desk.add(steel, pencil); set.add(desk, top);
  const E = W(21.5, 0), S = W(-6, 0), lift = .045;
  const paperShot = { set, play(T, t) {
    const w = film.w, q = span(T, 2, 3); w.noland = true; w.clean = true; eye(T); w.focus = 11.8; w.aperture = .42; w.post.out.u.toe.value = .010;
    mist(.0032, .03, 60, 0); lamp({ at: [9.0, 6.2, -12.5], str: .050, tight: .40, tint: [1, .73, .46], aim: [-.60, -.60, .52], wide: 66 }); film.cast(1, 0, -5, 70, 1, 60); U.uAmb.value = .012;
    line(0, [S[0], lift, S[1]], [E[0], lift, E[1]], film.view ? smooth(span(T, 2.10, 2.46)) : smooth(span(T, 2.08, 2.36)) * .82, .5, 1.6);
  } };

  /* the same place, for real */
  const k = film.k, set2 = new THREE.Group(), lk = ink({}), con = [], bar = [], R2 = random(23);
  for (const [u, v] of COLS) { const [x, z] = W(u, v); con.push(at(x, 2.4, z, .6, 4.8, .6, 0, TURN)); } for (const v of [1.7, 8.7, 15.7]) { const a = W(8, v), b = W(26, v); con.push(at((a[0] + b[0]) / 2, 4.55, (a[1] + b[1]) / 2, 18.6, .55, .4, 0, TURN)); } for (const u of [8, 14, 20, 26]) { const a = W(u, 1.7), b = W(u, 15.7); con.push(at((a[0] + b[0]) / 2, 4.5, (a[1] + b[1]) / 2, .4, .5, 14.5, 0, TURN)); }
  { const c = W(17.4, 8.7); con.push(at(c[0], 5.05, c[1], 21, .28, 16.8, 0, TURN)); }
  // each column stands on a low kicker, a little wider than itself
  const foot = COLS.map(([u, v]) => { const [x, z] = W(u, v); return at(x, .045, z, .74, .09, .74, 0, TURN); });
  // the steel for the next columns: round bars and their hoops
  const hoop = []; for (const [u, v] of [[2, 8.7], [8, 8.7]]) { for (let i = 0; i < 12; i++) { const a = i < 4 ? [-.22 + (i % 2) * .44, i < 2 ? -.22 : .22] : i < 8 ? [(i - 5.5) * .11, i % 2 ? -.22 : .22] : [i % 2 ? -.22 : .22, (i - 9.5) * .11], [x, z] = W(u + a[0], v + a[1]); bar.push(at(x, .62, z, .024, 1.24 + R2() * .14, .024)); } for (let h = .16; h < 1.1; h += .18) for (const d of [-.235, .235]) { const p = W(u, v + d), q = W(u + d, v); hoop.push(at(p[0], h, p[1], .48, .010, .010, 0, TURN), at(q[0], h, q[1], .010, .010, .48, 0, TURN)); } }
  const rust = ink({ dirt: 0, skin: 'M.xyz=vec3(.045,.62,.15);' });
  set2.add(many(block('con', 195), lk, con), many(block('cdark', 225), lk, foot), many(made(new THREE.CylinderGeometry(.5, .5, 1, 12), 'cdark', 60), rust, bar), many(block('cdark', 235), rust, hoop));
  // the machine that sets out the line, small, beside the person who checks it
  const bot = rover(lk); bot.rotation.y = TURN; bot.add(touch([[0, 0, .42, .30, .75], ...[[.20, .205], [-.185, .205], [.20, -.205], [-.185, -.205]].map(([a, b]) => [a, b, .10, .06, .95])], .004)); set2.add(bot);
  const man = (n, u, v, r) => { const [x, z] = W(u, v), m = k.person(n, { look: lk }); m.position.set(x, 0, z); m.rotation.y = r; set2.add(m); return m; }; man('tablet', 16.6, 2.6, -1.1); man('point2', 21.6, 5.2, -.5);
  { const [x, z] = W(23.5, 10); const m = k.mesh('s_pallet', 'body', { look: lk }); m.position.set(x, 0, z); m.rotation.y = .6; set2.add(m); }
  const floorShot = { set: set2, play(T, t) {
    const w = film.w, run = film.view ? lerp(7.2, 14.2, smooth(span(T, 2.44, 2.93))) : lerp(7.2, 13.6, smooth(span(T, 2.32, 2.74))), a = eye(T), out = film.view ? 0 : smooth(span(T, 2.80, 2.97)), far = film.view ? 0 : Math.pow(span(T, 2.78, 2.90), 2.4); w.focus = lerp(14, 60, a); w.aperture = lerp(.22, .03, smooth(span(T, 2.72, 2.80))); U.uRough.value.set(0, 1, 1, 0); U.uSlab.value.set(1, .10, .52, 6); U.uWater.value.set(0, .02, 0, 0); w.gloss = 1;
    mist(lerp(.017, .026, out), lerp(.05, .012, out), lerp(200, 520, out), lerp(.6, .75, out)); { const L = W(36, 20), E2 = W(338, -2), at = [lerp(L[0] + 1.5, E2[0], out), lerp(4.6, 20, out), lerp(L[1], E2[1], out)], d = Math.hypot(at[0] - O[0], at[2] - O[1]); lamp({ at, str: lerp(.036, .029, out) * d * d / 2500, tight: lerp(.66, .72, out), aim: [lerp(-.25, -CU, out), -.10, lerp(1, SU, out)], wide: lerp(74, 60, out) }); const [cx, cz] = W(lerp(17, 45, out), 0); film.cast(cx, 0, cz, lerp(80, 24, out), lerp(1, 90, out), lerp(90, 420, out)); } const [x, z] = W(run, 0); bot.position.set(x, 0, z);
    line(0, [S[0], lift, S[1]], far > 0 ? (([p, r]) => [p, lift, r])(W(run - .3 + 330 * far, 0)) : [x - CU * .3, lift, z + SU * .3], 1, 1, lerp(1.8, 3.6, out)); spot(0, [x + CU * .45, .34, z - SU * .45], .8, [.7, .85, 1.25], .8, [CU, -.35, -SU], 40);
  } };
  // side by side: the drawing on the left, the same corner of the real floor on the right. The line starts in one and goes on in the other
  const both = new THREE.Group(); both.add(set, set2);
  return { a: 2, b: 3, name: 'plan|', melt: ['way|'], set: both, cut: [.10, 0], sway: .06, focus: 11.6, parts: [paperShot, floorShot], at: T => lerp(1, .5, ease(T, 2.05, 2.20)) - .5 * ease(T, 2.66, 2.79), play(T, t) { (T < 2.5 ? paperShot : floorShot).play(T, t); } };
}

/** the layout robot: a low moulded shell on four treaded tyres, a scanner on a mast, a print head at the back */
function rover(look) {
  const g = new THREE.Group(), add = (geo, of, open = 235, ...p) => { const m = new THREE.Mesh(made(geo, of, open), look.mat); m.position.set(...(p.length ? p : [0, 0, 0])); g.add(m); return m; };
  const side = (pts, wide, round) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => { const [px, py] = pts[(i + pts.length - 1) % pts.length], [nx, ny] = pts[(i + 1) % pts.length], c = .032, a = Math.hypot(px - x, py - y), b = Math.hypot(nx - x, ny - y), k = Math.min(c, a / 2.2), l = Math.min(c, b / 2.2); s[i ? 'lineTo' : 'moveTo'](x + (px - x) / a * k, y + (py - y) / a * k); s.quadraticCurveTo(x, y, x + (nx - x) / b * l, y + (ny - y) / b * l); }); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: wide - round * 2, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: 5, curveSegments: 6 }).translate(0, 0, -wide / 2 + round); };
  add(side([[-.33, .175], [-.335, .27], [-.25, .345], [.07, .36], [.27, .275], [.325, .21], [.30, .165]], .36, .03), 'shell');
  add(side([[-.29, .11], [-.29, .19], [.27, .19], [.27, .11]], .27, .012), 'dark', 200);
  add(side([[-.215, .34], [-.205, .385], [.02, .392], [.06, .352]], .235, .010), 'dark');                       // the lid over the battery
  add(side([[-.385, .045], [-.385, .19], [-.32, .21], [-.32, .045]], .15, .010), 'dark', 210);                   // the print head
  add(side([[.318, .135], [.318, .195], [.352, .185], [.352, .145]], .40, .012), 'boot');                        // the bumper
  // tyres: a rounded tread with a dished hub, and blocks around it
  const R = .125, tyre = new THREE.LatheGeometry([[.062, -.040], [.098, -.046], [.116, -.040], [R - .004, -.026], [R - .003, 0], [R - .004, .026], [.116, .040], [.098, .046], [.062, .040]].map(([r, y]) => new THREE.Vector2(r, y)), 40).rotateX(PI / 2), hub = new THREE.LatheGeometry([[0, .024], [.018, .026], [.022, .018], [.050, .022], [.060, .036], [.066, .040]].map(([r, y]) => new THREE.Vector2(r, y)), 32).rotateX(PI / 2), lug = [], spots = [[.20, R, .205], [-.185, R, .205], [.20, R, -.205], [-.185, R, -.205]];
  for (const [x, y, z] of spots) { add(tyre.clone(), 'boot', 225, x, y, z); const h = add(hub.clone(), 'steel', 235, x, y, z); if (z < 0) h.rotation.y = PI; for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; for (const d of [-1, 1]) lug.push(at(x + Math.sin(a + d * .07) * (R - .001), y + Math.cos(a + d * .07) * (R - .001), z + d * .021, .017, .012, .032, 0, 0, -a - d * .07)); } }
  g.add(many(block('boot', 225), look, lug));
  // mast, scanner and a survey prism, all turned parts
  const turn = pts => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 36); add(turn([[.026, 0], [.026, .014], [.012, .024], [.010, .40], [.022, .408], [.022, .42]]), 'steel', 240, -.10, .385, 0);
  add(turn([[0, 0], [.040, 0], [.046, .006], [.046, .022]]), 'dark', 240, -.10, .805, 0); add(turn([[.043, 0], [.043, .034]]), 'glass', 240, -.10, .827, 0); add(turn([[.046, 0], [.046, .010], [.038, .020], [0, .022]]), 'dark', 240, -.10, .861, 0);
  g.add(bulbs([[.327, .222, .10, .010, .012], [.327, .222, -.10, .010, .012]], .16, [.7, .85, 1.3], 1.1)); return g;
}
