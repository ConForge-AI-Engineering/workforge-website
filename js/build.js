// Things made on the spot: concrete frames, rows of racks, a mat of rebar, a paper plan, a drilled core.
import * as THREE from 'three';
import { NAMES, ink, U, COMMON } from './ink.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
export const random = s => () => (s = s * 16807 % 2147483647, (s - 1) / 2147483646);
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
/** a place, a turn and a size, as one matrix */
export const at = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')).clone(), V(sx, sy, sz));
/** gives any geometry the two numbers the surfaces need: how open it is to the light, and what it is made of */
export function made(g, of = 'con', open = 255) { const n = g.attributes.position.count, x = new Uint8Array(n * 4), k = NAMES.indexOf(of); for (let i = 0; i < n; i++) { x[i * 4] = open; x[i * 4 + 1] = k; } g.setAttribute('aX', new THREE.BufferAttribute(x, 4)); return g; }
/** a box with small bevels, one unit in size along y */
export const block = (of, open = 200) => made(new THREE.BoxGeometry(1, 1, 1), of, open);
/** many copies of one thing */
export function many(g, look, list) { const m = new THREE.InstancedMesh(g, look.mat, list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.frustumCulled = false; return m; }
export function group(...a) { const g = new THREE.Group(); g.add(...a.filter(Boolean)); return g; }

/** a concrete building going up: slabs, columns, beams, a core, props under the newest floors, starter bars on top */
export function frame(look, o = {}) {
  const { nx = 5, nz = 3, bx = 7, bz = 7, floors = 12, fh = 3.5, col = .55, slab = .30, props = [], sheet = [], seed = 3, core = [2, 1], bars = true, posts = true } = o, R = random(seed), W = nx * bx, D = nz * bz, con = [], bar = [], wood = [];
  for (let f = 1; f <= floors; f++) { const y = f * fh; con.push(at(W / 2, y - slab / 2, -D / 2, W + 1.3, slab, D + 1.3)); for (const z of [0, -D]) con.push(at(W / 2, y - slab - .24, z, W, .48, .34)); for (const x of [0, W]) con.push(at(x, y - slab - .24, -D / 2, .34, .48, D)); for (let i = 1; i < nx; i++) con.push(at(i * bx, y - slab - .18, -D / 2, .34, .36, D)); }
  for (let f = 0; f < floors; f++) for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) con.push(at(i * bx, (f + .5) * fh, -j * bz, col, fh, col));
  const [ci, cj] = core, cx = (ci + .5) * bx, cz = -(cj + .5) * bz, H = floors * fh + 2.2; for (const s of [-1, 1]) { con.push(at(cx + s * bx * .42, H / 2, cz, .3, H, bz * .84)); if (s < 0) con.push(at(cx, H / 2, cz - bz * .42, bx * .84, H, .3)); }
  // stairs in the core
  for (let f = 0; f < floors; f++) for (const s of [-1, 1]) { const run = bz * .62, rise = fh / 2; con.push(at(cx + s * .9, f * fh + rise * (s < 0 ? .5 : 1.5), cz, 1.5, .2, Math.hypot(run, rise), s * Math.atan2(rise, run), 0, 0)); }
  for (const f of props) for (let i = 0; i < nx * 4; i++) for (let j = 0; j < nz * 3; j++) if (R() > .12) bar.push(at((i + .5) * bx / 4, (f + .5) * fh - .15, -(j + .5) * bz / 3, .06, fh - .3, .06));
  if (bars) for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) for (let q = 0; q < 8; q++) { const a = q % 4, b = q < 4 ? .19 : 0; bar.push(at(i * bx + (a < 2 ? -.19 : .19) * (q < 4 ? 1 : (a % 2 ? 1 : 0)), floors * fh + .8, -j * bz + (a % 2 ? -.19 : .19) * (q < 4 ? 1 : (a % 2 ? 0 : 1)) + b * 0, .028, 1.5 + R() * .25, .028)); }
  // edge protection: thin posts and two cables, only where work is going on
  if (posts) for (let f = 1; f < floors; f++) { if (R() < .3) continue; const y = f * fh; for (const k of [.55, 1.08]) { bar.push(at(W / 2, y + k, .52, W, .022, .022), at(-.52, y + k, -D / 2, .022, .022, D)); } for (let i = 0; i <= nx * 3; i++) bar.push(at(i * bx / 3, y + .55, .52, .04, 1.1, .04)); for (let j = 0; j <= nz * 3; j++) bar.push(at(-.52, y + .55, -j * bz / 3, .04, 1.1, .04)); }
  // what stands about on the floors
  for (let f = 1; f < floors; f++) for (let i = 0; i < 7; i++) { const w = .8 + R() * 1.6, h = .35 + R() * 1.1; wood.push(at(1 + R() * (W - 2), f * fh + h / 2, -1 - R() * (D - 2), w, h, .7 + R() * .8, 0, R() * 3)); }
  const g = group(many(block('con', 190), look, con), bar.length && many(block('steel', 230), look, bar), many(block('wood', 200), look, wood));
  // sheeting tied to the outside, moving a little
  for (const [f, i, n] of sheet) { const s = made(new THREE.PlaneGeometry(bx * n, fh * .98, 24, 8), 'jacket', 235), p = s.attributes.position; for (let q = 0; q < p.count; q++) { const x = p.getX(q), y = p.getY(q); p.setZ(q, Math.sin(x * 1.7 + f) * .10 + Math.sin(x * 4.1) * .04 + Math.max(0, -y) * .05 * Math.sin(x * 2.3 + 1)); } s.computeVertexNormals(); const m = new THREE.Mesh(s, look.mat); m.position.set((i + n / 2) * bx, (f + .5) * fh, .42); g.add(m); }
  g.userData = { W, D, H: floors * fh }; return g;
}

/** a far row of trees: a dark, uneven edge against the light. from, to: along x; z: how far away; h: how high */
export function woods(look, from, to, z, h, seed = 1, y = -1) {
  const R = random(seed * 7919 + 13), w = to - from, n = Math.min(4200, Math.ceil(w / (h * .010))), top = new Float32Array(n + 1), at = i => from + i / n * w;
  for (let x = from - h; x < to + h;) { const H = h * (.52 + .34 * noise(x / h * .22 + seed, 3, seed) + .15 * noise(x / h * .8, 7, seed) + .055 * R()), r = h * (.045 + .10 * R()), a = Math.max(0, Math.ceil((x - r - from) / w * n)), b = Math.min(n, Math.floor((x + r - from) / w * n)); for (let i = a; i <= b; i++) { const d = Math.abs(at(i) - x) / r, e = H - r * 1.5 * (1 - Math.sqrt(Math.max(0, 1 - d * d))); if (e > top[i]) top[i] = e; } x += r * (.25 + R() * .55); }
  const P = new Float32Array((n + 1) * 6), N = new Float32Array((n + 1) * 6), I = []; for (let i = 0; i <= n; i++) { const x = at(i), end = Math.min(1, Math.min(i, n - i) / n * w / (h * 3.2)), t = Math.pow(end, .55) * (.75 + .25 * end) * Math.max(h * .4, top[i]) + (lumps(x / h * 9, seed, 1, 5) * .10 + (R() - .5) * .022) * h, dz = Math.sin(x * .02 + seed) * h * .5; P.set([x, y, z + dz, x, y + t, z + dz], i * 6); N.set([0, 0, 1, 0, .2, 1], i * 6); if (i) I.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); const m = new THREE.Mesh(made(g, 'pants', 60), look.mat); m.frustumCulled = false; return m;
}
/** a heap of dug-out earth */
export function heap(look, x, y, z, w, h, d, seed = 1) {
  const m = made(new THREE.SphereGeometry(1, 150, 60, 0, PI * 2, 0, PI * .56), 'dark'), p = m.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), n = 1 + .55 * lumps(a * 1.9 + seed * 3.7, b * 1.9, c * 1.9 + seed, 7), e = Math.pow(Math.max(b, 0), 1.25); p.setXYZ(i, a * n, (b < 0 ? b : e) * n, c * n); } m.computeVertexNormals();
  const o = new THREE.Mesh(m, look.mat); o.position.set(x, y, z); o.scale.set(w, h, d); return o;
}
/** stones: a few shapes, many sizes */
export function stones(kit, look, list) { const g = new THREE.Group(); for (let s = 0; s < 5; s++) { const q = list.filter((_, i) => i % 5 === s); if (q.length) g.add(many(kit.p['r' + s].parts.body, look, q)); } return g; }

/** bare bulbs: small things that shine. list: [x, y, z, width, height], r: size, tint: colour, k: how strong. glow(v) dims them */
export function bulbs(list, r = .12, tint = [1, .62, .30], k = 1) { const look = ink(); look.u.uTint.value.setRGB(tint[0] * k, tint[1] * k, tint[2] * k); const m = many(block('lamp', 255), look, list.map(q => at(q[0], q[1], q[2], q[3] || r, q[4] || r, r))); m.glow = v => { look.u.uAmt.value = v; m.visible = v > .01; }; return m; }

/** far lights: small sharp points that never get thinner than a pixel and a half. list: [x, y, z, radius in metres, [r, g, b], strength]. Set u.uReach to let them come on outwards from the middle */
export function lights(list) {
  const n = list.length, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), c = new Float32Array(n * 3), r = new Float32Array(n * 2); list.forEach((q, i) => { p.set(q.slice(0, 3), i * 3); c.set(q[4].map(v => v * (q[5] ?? 1)), i * 3); r.set([q[3], (i * .6180339) % 1], i * 2); }); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.BufferAttribute(c, 3)); g.setAttribute('aR', new THREE.BufferAttribute(r, 2));
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, uK: { value: 1 }, uReach: { value: 1e5 }, uFrom: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: COMMON + `attribute vec3 aC; attribute vec2 aR; varying vec3 vC; uniform float uLens,uK,uReach; uniform vec3 uFrom; void main(){ vec4 w=modelMatrix*vec4(position,1.), v=viewMatrix*w; float d=max(-v.z,.1), s=aR.x*2.*uLens*uLw/d, S=max(s,1.5*uLw); vec3 e=w.xyz-cameraPosition; float l=length(e), on=smoothstep(0.,14.,uReach*(1.+.12*aR.y)-length(w.xz-uFrom.xz)); vC=aC*uK*on*min(1.,s*s/(S*S)+.10)*clear(cameraPosition,e/l,l)*(.92+.08*sin(uTime*(1.+aR.y*2.)+aR.y*40.)); gl_PointSize=S*3.2; gl_Position=projectionMatrix*v; }`,
    fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*(smoothstep(.40,.22,d)*9.+.35*pow(max(1.-d,0.),2.5)),1.); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.layers.set(1); o.renderOrder = 30; o.u = m.uniforms; return o;
}

/** several shapes as one: [[geometry, material, matrix], ...] */
export function weld(list) { const P = [], N = [], X = [], v = V(0, 0, 0), m3 = new THREE.Matrix3(); for (const [g0, of, m, open = 255] of list) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal, id = NAMES.indexOf(of); if (m) m3.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i); if (m) v.applyMatrix3(m3).normalize(); N.push(v.x, v.y, v.z); X.push(open, id, 0, 0); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aX', new THREE.BufferAttribute(new Uint8Array(X), 4)); return g; }
/** an excavator bucket, 1.2 m wide: rolled back plate, side plates, wear strips, five teeth, ears and pins. The pin it hangs on is at 0,0; the teeth end at .61,-1.29 */
export function bucket() {
  const c = new THREE.CatmullRomCurve3([[-.13, .06], [.02, .30], [.34, .37], [.70, .28], [.98, .02], [1.10, -.34], [1.06, -.70], [.88, -.96], [.66, -1.09]].map(q => V(q[0], q[1], 0)), false, 'centripetal'), n = 96, out = c.getSpacedPoints(n), nor = out.map((_, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.y - a.y); return [-(b.y - a.y) / l, (b.x - a.x) / l]; });
  const band = (d0, d1, a = 0, b = n) => { const s = new THREE.Shape(), Q = []; for (let i = a; i <= b; i++) Q.push([out[i].x + nor[i][0] * d1, out[i].y + nor[i][1] * d1]); for (let i = b; i >= a; i--) Q.push([out[i].x + nor[i][0] * d0, out[i].y + nor[i][1] * d0]); Q.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); return s; }, ex = (s, d, bev = .006) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 24 }).translate(0, 0, -d / 2), poly = q => { const s = new THREE.Shape(); q.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return s; }, W = 1.18, L = [];
  L.push([ex(band(-.032, 0), W), 'track']); for (const z of [-.42, -.14, .14, .42]) L.push([ex(band(0, .020, 40, n - 3), .07, .005), 'track', at(0, 0, z)]); L.push([ex(band(-.05, .022, n - 9, n), W + .05, .005), 'steel']);
  const side = new THREE.Shape(); out.forEach((p, i) => i ? side.lineTo(p.x - nor[i][0] * .004, p.y - nor[i][1] * .004) : side.moveTo(p.x, p.y)); side.quadraticCurveTo(.16, -.62, -.13, .06); for (const z of [-W / 2, W / 2]) { L.push([ex(side, .034), 'track', at(0, 0, z)]); L.push([ex(poly([[.60, -1.05], [.70, -1.06], [.42, -.66], [.20, -.36], [.10, -.36], [.34, -.72]]), .045), 'steel', at(0, 0, z + Math.sign(z) * .02)]); }
  const tooth = poly([[.80, -.955], [.71, -.99], [.585, -1.275], [.61, -1.29], [.83, -1.05]]), hold = poly([[.86, -.90], [.72, -.94], [.665, -1.07], [.80, -1.12], [.90, -1.0]]); for (let i = 0; i < 5; i++) { const z = (i - 2) * (W - .10) / 4; L.push([ex(tooth, .075, .010), 'steel', at(0, 0, z)], [ex(hold, .115, .010), 'track', at(0, 0, z)]); }
  const ear = new THREE.Shape(); ear.moveTo(-.09, 0); ear.absarc(0, 0, .11, Math.PI, Math.PI * .45, true); ear.lineTo(.25, .47); ear.absarc(.34, .40, .10, Math.PI * .75, -.2, true); ear.lineTo(.60, .28); ear.lineTo(.30, .20); ear.lineTo(.05, -.10); ear.lineTo(-.06, -.09); for (const z of [-.19, .19]) L.push([ex(ear, .05), 'track', at(0, 0, z)]);
  for (const [x, y] of [[0, 0], [.34, .37]]) L.push([new THREE.CylinderGeometry(.045, .045, .52, 32).rotateX(PI / 2), 'steel', at(x, y, 0)], [new THREE.CylinderGeometry(.075, .075, .03, 32).rotateX(PI / 2), 'steel', at(x, y, .25)], [new THREE.CylinderGeometry(.075, .075, .03, 32).rotateX(PI / 2), 'steel', at(x, y, -.25)]);
  return weld(L);
}
/** lights sitting on a model: every so often one of its corners carries one */
export function studded(g, m, n, R, tint, r = .16, k = 1) { const p = g.attributes.position, v = V(0, 0, 0), o = []; for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, Math.floor(R() * p.count)).applyMatrix4(m); o.push([v.x, v.y + .2, v.z, r, typeof tint === 'function' ? tint(v, R) : tint, k * (.4 + R())]); } return o; }

/** smooth noise in space, 0..1, and several sizes of it on top of each other: for heaps and rock */
const hash = (x, y, z) => { const q = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return q - Math.floor(q); };
export function noise(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k), m = (p, q, t) => p + (q - p) * t; return m(m(m(hash(i, j, k), hash(i + 1, j, k), a), m(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b), m(m(hash(i, j, k + 1), hash(i + 1, j, k + 1), a), m(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), a), b), c); }
export const lumps = (x, y, z, n = 6) => { let v = 0, a = .5, f = 1; for (let i = 0; i < n; i++) { v += a * (noise(x * f, y * f, z * f) - .5); a *= .52; f *= 2.03; x += 7.3; z -= 3.1; } return v; };
