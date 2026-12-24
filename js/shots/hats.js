// Leveraige: the people. A row of hard hats on a shelf by the door, each one worn by someone.
import { V, PI, random, at, block, many, bulbs, made } from '../build.js';
import { THREE, U, clamp, lerp, smooth, span, ease, ink, lamp, mist, spot, line, COLD, WARM } from '../film.js';
import office from './office.js';

/** a hard hat, 24 cm wide and 30 cm long: a round shell with a raised crown, a gutter all round and a peak at the front (+z) */
export function hardHat(nu = 256, nv = 120) {
  const P = [], ix = [], hump = (x, w, e) => 1 - smooth((Math.abs(x) - w + e) / (2 * e)); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const th = i / nu * PI * 2, v = j / nv, s = Math.min(1, v / .80), a = s * PI / 2, sn = Math.sin(th), cs = Math.cos(th), r = Math.pow(Math.sin(a), .80) * (1 + .045 * s * s); let x = sn * r * .108, z = cs * r * .132, y = Math.pow(Math.max(0, Math.cos(a)), .84) * .130 + .012; const fade = 1 - smooth((s - .60) / .28);
    y += fade * (.0110 * hump(x, .017, .005) + .0080 * (hump(x - .052, .008, .004) + hump(x + .052, .008, .004)) * hump(z, .085, .02)); const f = Math.max(0, (v - .80) / .20); if (f > 0) { const k = smooth((cs - .30) / .62), o = f * (.0045 + .050 * k); x += sn * o; z += cs * o; y -= f * f * (.002 + .013 * k) + .0045 * Math.sin(Math.min(1, f * 2.4) * PI) * (1 - .6 * k); } P.push(x, y, z); }
  // a rolled lip gives the edge a thickness
  const lip = P.length / 3 - nu - 1; for (let m = 1; m <= 8; m++) for (let i = 0; i <= nu; i++) { const q = (lip + i) * 3, a = m / 8 * PI * 1.2, l = Math.hypot(P[q], P[q + 2]); P.push(P[q] + P[q] / l * .0026 * Math.sin(a), P[q + 1] - .0026 * (1 - Math.cos(a)), P[q + 2] + P[q + 2] / l * .0026 * Math.sin(a)); }
  const rows = P.length / 3 / (nu + 1) - 1; for (let j = 0; j < rows; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; ix.push(a, c, b, b, c, d); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal, A = V(0, 0, 0), B = V(0, 0, 0); for (let j = 0; j <= rows; j++) { const p = j * (nu + 1), q = p + nu; A.fromBufferAttribute(n, p).add(B.fromBufferAttribute(n, q)).normalize(); n.setXYZ(p, A.x, A.y, A.z); n.setXYZ(q, A.x, A.y, A.z); } return made(g, 'hat', 255);
}
/** the chapter: the office in the film; the shelf of hats stays for the inner pages */
export default function lev(film) {
  const h = hats(film), o = office(film), set = new THREE.Group(); set.add(h.set, o.set);
  return { a: 6, b: 7, set, cut: [.10, .08], sway: .015, play(T, t) { const v = !!film.view && !film.office; h.set.visible = v; o.set.visible = !v; (v ? h : o).play(T, t); } };
}
function hats(film) {
  const k = film.k, set = new THREE.Group(), look = ink({ dirt: .6 }), geo = hardHat(), SH = 1.18, WX = -.70, Z = [-1.45, -2.03, -2.62, -3.20, -3.80, -4.40, -5.0], tone = [.62, .62, .055, .62, .42, .62, .62];
  const inner = made(new THREE.LatheGeometry([[.086, .034], [.089, .006], [.087, .004], [.083, .006], [.081, .034]].map(([a, b]) => new THREE.Vector2(a, b)), 72).scale(1, 1, 1.20), 'pants', 235);
  // each hat has had its own years: scratches, scuffs, dried mud, a worn sticker
  Z.forEach((z, i) => { const L = ink({ dirt: 0, uniforms: { uSeed: { value: i * 4.7 + 1.3 } }, head: 'uniform float uSeed;', skin: `vec3 p=vO+uSeed; float big=vn(p*16.), fine=vn(p*90.), scr=0.; for(int i=0;i<6;i++){ float f=float(i), a=h12(vec2(f,uSeed))*3.14; vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*(vO.xz+vO.y*.6)*vec2(11.,330.); scr=max(scr,smoothstep(.965,1.,vn(vec3(q,f*7.+uSeed)))*smoothstep(.50,.80,vn(p*11.+f*5.))); }
      float mud=smoothstep(.022,.013,vO.y)*smoothstep(.45,.75,fine)*.22, rub=smoothstep(.5,.85,vn(p*26.+3.)); M=vec4(${tone[i].toFixed(3)}*(1.-.10*rub),mix(.15,.30,rub),0.,0.); M.x=mix(M.x,.060+.03*fine,mud*.92); M.y=mix(M.y,.92,mud); M.x*=1.-.45*scr; M.y=mix(M.y,.65,scr); N=normalize(N+(vec3(vn(p*340.),vn(p*340.+5.),vn(p*340.+11.))-.5)*mix(.012,.40,mud)); float slot=smoothstep(.0125,.0115,abs(vO.z+.004))*smoothstep(.0022,.0016,abs(vO.y-.0265))*step(.09,abs(vO.x)), lipS=smoothstep(.0045,.0030,abs(abs(vO.z+.004)-.0165))*smoothstep(.0085,.0065,abs(vO.y-.0265))*step(.09,abs(vO.x)); M.x*=1.-.55*slot; M.x*=1.-.18*lipS; float dust=smoothstep(.35,.8,vn(p*34.)*.6+fine*.4)*smoothstep(.2,.95,N.y); M.y=mix(M.y,.46,dust*.55); M.x*=1.-.10*dust; vec2 lb=vec2(atan(vO.x,vO.z),vO.y); float pl=0.*smoothstep(.150,.144,abs(abs(lb.x)-.72))*smoothstep(.0125,.0120,abs(vO.y-.064)), tx=step(.5,fract(lb.x*46.+floor(vO.y*420.)*.37))*step(abs(vO.y-.064),.0065)*step(abs(abs(lb.x)-.72),.115); M.x=mix(M.x,mix(.50,.10,tx),pl*.85); M.y=mix(M.y,.38,pl); ao=mix(.55,1.,smoothstep(.0,.03,vO.y))*(1.-.6*slot);` }), m = new THREE.Mesh(geo, L.mat); m.position.set(WX + .24 + (i % 3) * .012, SH, z); m.rotation.y = [1.05, 1.35, .80, 1.2, .95, 1.4, 1.1][i]; set.add(m);
    // inside it: the band and the webbing, seen under the edge
    if (i < 4) { const band = new THREE.Mesh(inner, look.mat); band.position.copy(m.position); band.rotation.y = m.rotation.y; set.add(band); } });
  // the cabin wall, the shelf with its hooks, the door at the end
  const wall = []; for (let i = 0; i < 8; i++) wall.push(at(WX - .015, 1.5, 1.3 - i * 1.22, .03, 3.4, 1.212)); set.add(many(block('cdark', 235), look, [at(WX - .06, 1.5, -3.4, .03, 3.4, 10), ...wall])); set.add(many(block('wood', 235), look, [at(WX + .22, SH - .018, -2.8, .40, .036, 8.4)])); set.add(many(block('steel', 235), look, [-.2, -1.75, -2.9, -4.1, -5.3].flatMap(z => [at(WX + .20, SH - .05, z, .34, .028, .03), at(WX + .025, SH - .16, z, .02, .26, .03)])));
  const p = k.person('stand', { look }); p.position.set(-.36, 0, -8.3); p.rotation.y = -.35; set.add(p);
  const door = many(block('dark', 235), look, [at(-.66, 1.1, -6.6, .06, 2.4, .12), at(.46, 1.1, -6.6, .09, 2.4, .12), at(-.1, 2.32, -6.6, 1.2, .09, .12), at(1.7, 1.5, -6.66, 2.4, 3.6, .06), at(-.1, 2.9, -6.66, 1.3, 1.1, .06)]); set.add(door);
  // the crew at the open door, ready to go out: three people, lit from the yard behind them and by one lamp inside
  const crew = new THREE.Group(), lk2 = ink({ dirt: .5 }); [['tablet', .30, -6.35, -.55], ['stand2', 1.02, -6.75, -1.05], ['point2', 1.75, -7.4, -.75]].forEach(([n, x, z, r]) => { const m = k.person(n, { look: lk2 }); m.position.set(x, 0, z); m.rotation.y = r; crew.add(m); });
  crew.add(many(block('con', 225), look, [at(1.4, -.05, -8, 5, .1, 22)]), many(block('cdark', 215), look, [at(1.4, 2.78, -3.4, 5, .12, 9.6), at(3.30, 1.4, -3.4, .10, 2.9, 9.6)]), many(block('steel', 225), look, [at(-.62, 1.32, -8.1, .10, 2.8, .10), at(3.2, 1.32, -8.1, .10, 2.8, .10), at(1.3, 2.66, -8.1, 3.9, .16, .12)])); set.add(crew); const old = set.children.filter(m => m === p || m === door);
  return { a: 6, b: 7, set, cut: [.10, .08], sway: .015, play(T, t) {
    const w = film.w, q = smooth(span(T, 6.0, 6.95)), s = film.view ? 0 : smooth(span(T, 6.24, 6.62)); crew.visible = !film.view; old.forEach(m => { m.visible = !!film.view; }); w.noland = true; w.clean = true; w.cam.near = .2; const mix = (a, b) => a.map((v, i) => lerp(v, b[i], s)); film.camera(mix([lerp(.02, -.05, q), 1.42, lerp(.05, -.10, q), 0, 0, 66, 1.12, .24], [.02, 1.52, lerp(.0, -.35, q), 0, 0, 40, .34, .02]), mix([lerp(-.30, -.36, q), 1.44, lerp(.30, .16, q), 0, 0, 50, .62, -.10], [-.10, 1.52, lerp(.3, 0, q), 0, 0, 38, -.35, -.16]));
    w.focus = film.view ? lerp(1.44, 3.1, smooth(span(T, 6.40, 6.94))) : lerp(1.44, 6.7, s); w.aperture = lerp(2.0, 1.0, s); w.post.out.u.toe.value = .010; mist(film.view ? .022 : lerp(.022, .009, s), .0, 16, .2);
    lamp({ at: [.05, 2.45, -9.6], str: .0085, tight: .50, tint: WARM, aim: [-.05, -.16, 1], wide: 80 }); film.cast(-.3, 1.3, -3, 64, .5, 20); U.uAmb.value = .012;
    spot(0, [.55, 2.5, -.9], 1.2, COLD, .75); spot(1, [.10, 2.0, -5.4], 1.0, WARM, 1.2); if (!film.view) { spot(2, [.2, 2.5, -4.6], 1.6, WARM, 1.5 * s); spot(3, [2.6, 2.4, -5.0], 1.6, COLD, 1.0 * s); }
    line(0, [WX + .43, SH - .018, 1.2], [WX + .43, SH - .018, -6.5], 1, 1, .10);
  } };
}
