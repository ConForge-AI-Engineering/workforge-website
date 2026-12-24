// Things that stand, fly and dig. Each function returns an object with a small set() to move it.
import * as THREE from 'three';
import { cloud, dots, fit } from './cloud.js';
import { ink, touch, U } from './ink.js';
import { weld, bucket, at as put, PI } from './build.js';
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// distance between points, between rows, and along edges, in metres
export const FINE = { tower: [.135, .20, .085], crane: [.075, .09, .05], excavator: [.030, .034, .016], rod: [.05, .06, 0], drone: [.0085, .010, .006], robot: [.0095, .013, 0], p: [.0105, .014, 0], scanner: [.010, .012, .007], s_laptop: [.0045, .005, .003], s_radio: [.0028, .003, .002], s_sheet: [.008, .010, .005], s_hat: [.004, .005, 0], s_mast: [.018, .02, .01], s_rack: [.022, .025, .012], bridge: [.42, .55, .20], datacenter: [.40, .5, .18], plant: [.34, .42, .16], interchange: [.55, .7, .25], hat: [.0034, .0042, 0], slab: [.008, .009, .005], box: [.045, .055, .03] };
export function scan(g, name, look) { const f = FINE[name] || FINE[name.split('_')[0]] || [.03, .035, .02], c = (g.userData.cloud ??= cloud(g, f[0], f[1], f[2])), m = (look.pts ??= new Map()); let d = m.get(g); if (!d) { d = dots(look.u, look.o); d.u.uDot.value = c.userData.gap * .78; m.set(g, d); } return fit(new THREE.Points(c, d), c); }
const Y = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
/** a model without the triangles around one point */
function without(g, x, y, z, r) { const p = g.attributes.position, old = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i), keep = []; for (let i = 0; i < old.length; i += 3) { const [a, b, c] = [old[i], old[i + 1], old[i + 2]], m = f => (p[f](a) + p[f](b) + p[f](c)) / 3; if (Math.hypot(m('getX') - x, m('getY') - y, m('getZ') - z) > r) keep.push(a, b, c); } g.setIndex(keep); }
export class Kit {
  /** world: gives ground height; pack: the models; look: { mat, edge } from ink() */
  constructor(ground, pack, look) { this.ground = ground; this.p = pack; this.look = look; }
  mesh(name, part = 'body', o = {}) { if (name === 's_cone') o = { ...o, look: this.orange ??= ink({ dirt: .5, skin: 'float bd=smoothstep(.268,.272,vO.y)*smoothstep(.372,.368,vO.y), ft=step(vO.y,.037), gr=vn(vO*30.)*vn(vO*9.); M=mix(vec4(.36,.62,0.,0.),vec4(.62,.45,0.,0.),bd); M=mix(M,vec4(.03,.8,0.,0.),ft); hue=mix(mix(vec3(1.9,.62,.18),vec3(1.),bd),vec3(1.),ft); M.x*=1.-.6*gr;' }) }; const g = this.p[name].parts[part], k = o.look || this.look, m = new THREE.Mesh(g, k.mat); if (g.userData.lines && k.edge) { const l = new THREE.LineSegments(g.userData.lines, k.edge); l.renderOrder = 30; l.layers.set(1); m.add(l); } if (k.mat && k.o.pts) m.add(scan(g, name, k)); return m; }
  many(name, mats, o = {}) { const g = this.p[name].parts[o.part || 'body'], k = o.look || this.look, m = new THREE.InstancedMesh(g, k.mat, mats.length); mats.forEach((q, i) => m.setMatrixAt(i, q)); m.frustumCulled = false; if (g.userData.lines) { const e = new THREE.InstancedBufferGeometry(); e.setAttribute('position', g.userData.lines.attributes.position); e.setAttribute('normal', g.userData.lines.attributes.normal); e.setAttribute('aX', g.userData.lines.attributes.aX); e.setAttribute('instanceMatrix', m.instanceMatrix); e.instanceCount = mats.length; m.userData.lines = e; } return m; }
  at(o, x, z, r = 0, s = 1, y) { o.position.set(x, y ?? this.ground(x, z), z); o.rotation.y = r; o.scale.setScalar(s); return o; }

  /** one hydraulic ram: a barrel that never changes its length, a gland, a feed line, and a bright rod that slides in it */
  ram(r, len, o) {
    const key = r + '_' + len, H = this.rams ??= {}, C = (a, b, h, n = 28) => new THREE.CylinderGeometry(a, b, h, n), eye = y => [C(r * 1.05, r * 1.05, r * 1.9, 24).rotateX(PI / 2), 'dark', put(0, y, 0)];
    const g = H[key] ??= { tube: weld([[C(r, r, len - r * 1.2), 'accent', put(0, len / 2 + r * .3, 0), 235], [C(r * 1.16, r * 1.16, r * 1.5), 'dark', put(0, len - r * .3, 0)], [C(r * .95, r * 1.08, r * .5), 'steel', put(0, len + r * .6, 0)], [C(r * 1.08, r * 1.08, r * .5), 'dark', put(0, r * 1.5, 0)], eye(0), [C(r * .17, r * .17, len * .74, 10), 'steel', put(r * 1.25, len * .55, 0)], [new THREE.BoxGeometry(r * .8, r * .7, r * .7), 'dark', put(r * 1.1, len * .92, 0)], [new THREE.BoxGeometry(r * .8, r * .7, r * .7), 'dark', put(r * 1.1, len * .17, 0)], ...[.35, .7].map(q => [C(r * 1.05, r * 1.05, r * .3), 'dark', put(0, len * q, 0)])]), rod: weld([[C(r * .56, r * .56, len, 24), 'steel', put(0, -len / 2, 0)], eye(0)]) };
    const k = (o.look || this.look).mat; return [new THREE.Mesh(g.tube, k), new THREE.Mesh(g.rod, k)];
  }
  excavator(o = {}) {
    const g = new THREE.Group(), e = this.p.digger.extra, m = k => this.mesh('digger', k, o), G3 = () => new THREE.Group(), up = G3(), bo = G3(), st = G3(), bk = G3(), look = (o.look || this.look).mat;
    g.add(m('base'), up, touch([[0, 1.2, 2.35, .50, 1], [0, -1.2, 2.35, .50, 1], [0, 1.2, 2.9, .95, .7], [0, -1.2, 2.9, .95, .7], [-.4, 0, 3.7, 2.6, .55]], .09)); up.position.set(...e.slew); up.add(m('upper'), bo); bo.position.set(...e.piv); bo.add(m('boom'), st); st.position.set(e.tip, 0, 0); st.add(m('stick'), bk); bk.position.set(e.end, 0, 0); bk.add(new THREE.Mesh(this.bucket ??= bucket(), o.look?.site ? look : (this.used ??= ink({ dirt: .7, skin: `float lip=smoothstep(.62,.05,distance(vO.xy,vec2(.78,-1.02))), low=smoothstep(.2,-.9,vO.y), a=vO.x*.8-vO.y*.6, b=vO.x*.6+vO.y*.8; float scr=smoothstep(.60,.78,vn(vec3(a*7.,b*150.,vO.z*3.))*.6+vn(vec3(a*3.,b*60.,vO.z*3.+4.))*.4); float mud=smoothstep(.44,.66,vn(vO*4.5)*.55+vn(vO*15.)*.25+vn(vO*46.)*.2+low*.10-lip*.30); float bare=clamp(lip*.85+scr*(.30+.5*low),0.,1.)*(1.-mud); M=mix(vec4(.070,.62,.35,0.),vec4(.40,.30,.95,0.),bare); hue=mix(vec3(1.10,1.,.90),vec3(1.),bare); M=mix(M,vec4(.060+.05*vn(vO*60.),.96,0.,0.),mud); hue=mix(hue,vec3(1.28,1.,.72),mud); N=normalize(N+(vec3(vn(vO*24.),vn(vO*24.+5.),vn(vO*24.+11.))-.5)*mix(.05,.9,mud)); ao*=mix(1.,.80,mud);` })).mat));
    const v = (x, y, z) => new THREE.Vector3(x, y, z), rams = [], ram = (from, a, to, b, r, len) => { const [x, y] = this.ram(r, len, o); up.add(x, y); rams.push({ from, a, to, b, x, y }); return b; };
    const Z = e.piv[2]; for (const z of [-.30, .30]) ram(up, v(1.17, .14, Z + z), bo, v(2.55, .92, z), .088, 1.72); ram(bo, v(2.75, 1.32, 0), st, v(-.70, .10, 0), .094, 1.90);
    // the bucket's linkage: two rockers on the stick, one link to the bucket. Their lengths never change; only the ram does
    const P1 = [2.28, .03], R1 = .56, R2 = .50, H = ram(st, v(.15, .40, 0), st, v(2.2, .5, 0), .078, 1.22), bar = (len, z, w) => new THREE.Mesh(weld([].concat(...z.map(q => [[new THREE.BoxGeometry(w, len, .035), 'accent', put(0, len / 2, q)], [new THREE.CylinderGeometry(w * .72, w * .72, .045, 24).rotateX(PI / 2), 'accent', put(0, 0, q)], [new THREE.CylinderGeometry(w * .72, w * .72, .045, 24).rotateX(PI / 2), 'accent', put(0, len, q)]]), [[new THREE.CylinderGeometry(.036, .036, Math.abs(z[0]) * 2 + .10, 18).rotateX(PI / 2), 'steel', put(0, len, 0)]])), look), rock = bar(R1, [-.185, .185], .085), link = bar(R2, [-.085, .085], .10); st.add(rock, link); rock.position.set(P1[0], P1[1], 0);
    const chain = (n, v) => { while (n !== up) { v.applyMatrix4(n.matrix); n = n.parent; } return v; };
    const set = (swing, boom, stick, buck) => { up.rotation.y = swing; bo.rotation.z = boom; st.rotation.z = stick - boom; bk.rotation.z = buck - stick; for (const n of [bo, st, bk]) n.updateMatrix();
      { const a = buck - stick, bx = e.end + .34 * Math.cos(a) - .37 * Math.sin(a), by = .34 * Math.sin(a) + .37 * Math.cos(a), dx = bx - P1[0], dy = by - P1[1], d = Math.min(Math.hypot(dx, dy), R1 + R2 - .004), q = Math.atan2(dy, dx) + Math.acos(clamp((R1 * R1 + d * d - R2 * R2) / (2 * R1 * d), -1, 1)); H.set(P1[0] + R1 * Math.cos(q), P1[1] + R1 * Math.sin(q), 0); rock.rotation.z = q - PI / 2; link.position.set(bx, by, 0); link.rotation.z = Math.atan2(H.y - by, H.x - bx) - PI / 2; }
      for (const q of rams) { chain(q.from, A.copy(q.a)); chain(q.to, B.copy(q.b)); D.subVectors(B, A).normalize(); q.x.position.copy(A); q.x.quaternion.setFromUnitVectors(Y, D); q.y.position.copy(B); q.y.quaternion.copy(q.x.quaternion); } };
    for (const c of g.children) if (!c.userData.touch) c.position.y -= .065; set(0, .75, -1, -2); return { g, set, up, bo, st, bk };
  }
  crane(o = {}) { const g = new THREE.Group(), t = new THREE.Group(); g.add(this.mesh('crane', 'tower', o), t); t.position.y = this.p.crane.extra.H; t.add(this.mesh('crane', 'top', o)); return { g, set: a => { t.rotation.y = a; } }; }
  drone(o = {}) {
    const g = new THREE.Group(), d = []; g.add(this.mesh('drone', 'body', o)); const m = this.disc ??= new THREE.MeshBasicMaterial({ color: 0x8f8fb0, transparent: true, opacity: .07, depthWrite: false, side: 2 }), c = this.discG ??= new THREE.CircleGeometry(.23, 28).rotateX(-Math.PI / 2);
    for (const x of [-.3, .3]) for (const z of [-.32, .32]) { const k = new THREE.Mesh(c, m); k.position.set(x, .097, z); g.add(k); d.push(k); }
    return { g, fly: (t, x, y, z, a = .3) => { g.position.set(x + Math.sin(t * .7 + x) * a, y + Math.sin(t * 1.1 + z) * a * .5, z + Math.cos(t * .6 + y) * a); g.rotation.set(Math.sin(t * .6 + z) * .07, g.rotation.y, Math.cos(t * .7 + x) * .07); } };
  }
  person(pose, o) { const m = this.mesh('p_' + pose, 'body', o); { const TONES = [0, 2, 1, 3], cyc = TONES[(this.nt = (this.nt ?? -1) + 1) % TONES.length], tone = o && o.tone !== undefined ? o.tone : cyc, g = m.geometry.clone(), x = g.attributes.aX.array.slice(); for (let i = 2; i < x.length; i += 4) x[i] = tone; g.setAttribute('aX', new THREE.BufferAttribute(x, 4)); m.geometry = g; } m.add(touch(/walk/.test(pose) ? [[0, 0, .34, .52, .55]] : [[.10, .05, .13, .22, .8], [-.12, .08, .13, .22, .8], [0, .03, .42, .40, .5]])); const a = (this.n1 = (this.n1 || 0) + 1) * 2.4; m.onBeforeRender = () => { const t = U.uTime.value; m.rotation.x = Math.sin(t * .83 + a) * .0045; m.rotation.z = Math.sin(t * .47 + a * 1.7) * .0055; }; return m; }
  /** the same light, on something that is kept clean */
  clean(o = {}) { return { ...o, look: this.tidy ??= ink({ dirt: .28 }) }; }
  /** the humanoid. The legs reach for the ground and the arms reach for the load, so feet stay planted and hands stay on what they carry */
  robot(o = {}) {
    o = { ...o, look: this.tidy ??= ink({ dirt: .10 }) }; const e = this.p.robot.extra.piv, g = new THREE.Group(), n = {}, P = { torso: null, head: 'torso', lua: 'torso', rua: 'torso', lfa: 'lua', rfa: 'rua', lhd: 'lfa', rhd: 'rfa', lth: null, rth: null, lsh: 'lth', rsh: 'rth', lft: 'lsh', rft: 'rsh' }, root = new THREE.Group(); g.add(root); root.rotation.y = Math.PI;      // it faces the same way as the people: +z
    for (const [k, up] of Object.entries(P)) { const q = n[k] = new THREE.Group(), b = up ? e[up] : [0, 0, 0]; q.position.set(e[k][0] - b[0], e[k][1] - b[1], e[k][2] - b[2]); q.add(this.mesh('robot', k, o)); (up ? n[up] : root).add(q); }
    const sh = touch([[0, 0, .30, .36, .8]]); g.add(sh);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z), L1 = Math.hypot(e.lth[1] - e.lsh[1], e.lth[2] - e.lsh[2]), L2 = Math.hypot(e.lsh[1] - e.lft[1], e.lsh[2] - e.lft[2]), t0 = Math.atan2(e.lth[2] - e.lsh[2], e.lth[1] - e.lsh[1]), s0 = Math.atan2(e.lsh[2] - e.lft[2], e.lsh[1] - e.lft[1]);
    /** f: how far in front of the hip the ankle is; h: how far below; p: how much the foot tips, toes down */
    const leg = (s, f, h, p = 0) => { const D = Math.min(Math.hypot(f, h), L1 + L2 - .002), a = Math.atan2(f, h), th = a + Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1)), kn = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - D * D) / (2 * L1 * L2), -1, 1)); const T = th - t0, S = th - kn - s0; n[s + 'th'].rotation.x = T; n[s + 'sh'].rotation.x = S - T; n[s + 'ft'].rotation.x = -S - p; };
    // arms: two links reach for a point given in the space of the body; the elbow goes towards the pole
    const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), basis = (d, p, m) => { const y = d.clone().normalize(), x = p.clone().addScaledVector(y, -p.dot(y)).normalize(), z = x.clone().cross(y); return m.makeBasis(x, y, z); }, turn = (d0, p0, d1, p1, out) => { basis(d0, p0, M1).invert(); basis(d1, p1, M2); return out.setFromRotationMatrix(M2.multiply(M1)); };
    const reach = (s, to, pole = [s === 'l' ? -.75 : .75, -.7, .35], hand = null) => { const A = n[s + 'ua'].position, d1 = n[s + 'fa'].position, d2 = n[s + 'hd'].position, a = d1.length(), b = d2.length(), t = V3(...to).sub(A), D = Math.min(t.length(), a + b - .003), u = t.normalize(), p = V3(...pole); p.addScaledVector(u, -p.dot(u)).normalize(); const x = (a * a - b * b + D * D) / (2 * D), h = Math.sqrt(Math.max(a * a - x * x, 0)), E = u.clone().multiplyScalar(x).addScaledVector(p, h), W = u.clone().multiplyScalar(D).sub(E), back = V3(0, 0, 1), side = V3(1, 0, 0); turn(d1, side, E, V3(p.x * 0 + 1, 0, 0), Q1); n[s + 'ua'].quaternion.copy(Q1); turn(d2, side, W, side, Q2); n[s + 'fa'].quaternion.copy(Q1.clone().invert().multiply(Q2)); if (hand) n[s + 'hd'].quaternion.copy(Q2.clone().invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...hand)))); else n[s + 'hd'].quaternion.identity(); };
    const free = () => { for (const s of ['l', 'r']) for (const k of ['ua', 'fa', 'hd']) n[s + k].quaternion.identity(); };
    const STEP = .56, state = { lean: 0, low: 0 };
    /** walking by distance: d in metres, k: how much it walks (0 stands), low: how far the hips go down, lean: how far the body bends */
    const stride = (d, k = 1, low = 0, lean = 0) => {
      const half = STEP * k / 2, one = (s, o) => { const q = ((d / (2 * STEP) + o) % 1 + 1) % 1, st = .60; let f, up = 0, tip = 0; if (q < st) { const v = q / st; f = lerp(half * 1.2, -half * 1.2, v); tip = -.20 * k * Math.max(0, 1 - v * 7) + .42 * k * Math.pow(Math.max(0, (v - .72) / .28), 1.6); up = .035 * k * Math.pow(Math.max(0, (v - .72) / .28), 1.6); } else { const v = (q - st) / (1 - st), w = v * v * (3 - 2 * v); f = lerp(-half * 1.2, half * 1.2, w); up = k * (.035 * (1 - v) + .085 * Math.sin(v * Math.PI)); tip = k * lerp(.42, -.20, w); } return { s, f, up, tip }; };
      const c = Math.cos(d / STEP * Math.PI * 2), sway = Math.sin(d / STEP * Math.PI + .9), y = -.030 - .012 * k * c - low; root.position.y = y; root.position.x = .018 * k * sway;
      for (const { s, f, up, tip } of [one('l', 0), one('r', .5)]) leg(s, f + low * .10, e.lth[1] + y - e.lft[1] - up, tip);
      state.k = k; n.torso.rotation.set(-lean - .035 * k, sway * .05 * k, -sway * .020 * k); n.head.rotation.x = lean * .45; if (!state.held) { free(); n.lua.rotation.x = sway * .34 * k + .05; n.rua.rotation.x = -sway * .34 * k + .05; n.lfa.rotation.x = .30 + .10 * k; n.rfa.rotation.x = .30 + .10 * k; }
    };
    /** both hands on a load: x half its width, y its height above the feet when it stands, z how far in front */
    const hold = (x, y, z, on = 1) => { state.held = on > 0; if (!state.held) return; Q3.copy(n.torso.quaternion).invert(); for (const s of ['l', 'r']) { const q = s === 'l' ? -1 : 1, v = V3(q * x, y, -z).sub(root.position).sub(n.torso.position).applyQuaternion(Q3); reach(s, [v.x, v.y, v.z], [q * .55, -.6, .9]); } };
    const walk = (p, k = 1) => { state.held = false; stride(p / Math.PI * STEP, k); }, carry = a => { if (a > .02) hold(.235, lerp(.95, 1.10, a), lerp(.22, .36, a)); };
    stride(0, .12); return { g, n, root, walk, carry, stride, hold, leg, reach, free, state, STEP, look: (y, x = 0) => { n.head.rotation.y = y; n.head.rotation.x = x; } };
  }
  scanner(o = {}) { const g = new THREE.Group(), h = new THREE.Group(); g.add(this.mesh('scanner', 'tripod', o), h); h.position.y = this.p.scanner.extra.top; h.add(this.mesh('scanner', 'head', o)); return { g, head: h }; }
}

/** a plain box, ready for the ink material */
export function solid(w, h, d, ao = 235) { return wear(new THREE.BoxGeometry(w, h, d), ao); }
export function wear(g, ao = 255) { const n = g.attributes.position.count, x = new Uint8Array(n * 4); for (let i = 0; i < n; i++) x[i * 4] = ao; g.setAttribute('aX', new THREE.BufferAttribute(x, 4)); const e = new THREE.EdgesGeometry(g, 30), k = e.attributes.position.count, N = new Int8Array(k * 4), X = new Uint8Array(k * 4); for (let i = 0; i < k; i++) { N[i * 4 + 1] = 90; N[i * 4 + 2] = 90; X[i * 4] = ao; } e.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); e.setAttribute('aX', new THREE.BufferAttribute(X, 4)); g.userData.lines = e; return g; }
/** smooth curve through keys [t, [values], hold]; it never overshoots a key, and hold means arrive and leave at rest */
export class Track {
  constructor(keys) {
    this.k = keys.map(k => ({ t: k[0], v: k[1], hold: k[2] })); const K = this.k, n = K.length;
    K.forEach((q, i) => { q.m = q.v.map((v, c) => { if (q.hold || !i || i === n - 1) return 0; const a = K[i - 1], b = K[i + 1], h1 = q.t - a.t, h2 = b.t - q.t, d1 = (v - a.v[c]) / h1, d2 = (b.v[c] - v) / h2; if (d1 * d2 <= 0) return 0; const w1 = 2 * h2 + h1, w2 = h2 + 2 * h1; return (w1 + w2) / (w1 / d1 + w2 / d2); }); });
  }
  at(t) { const k = this.k; if (t <= k[0].t) return k[0].v.slice(); if (t >= k[k.length - 1].t) return k[k.length - 1].v.slice(); let i = 0; while (t > k[i + 1].t) i++; const a = k[i], b = k[i + 1], h = b.t - a.t, s = (t - a.t) / h, s2 = s * s, s3 = s2 * s; return a.v.map((v, c) => v * (2 * s3 - 3 * s2 + 1) + a.m[c] * h * (s3 - 2 * s2 + s) + b.v[c] * (3 * s2 - 2 * s3) + b.m[c] * h * (s3 - s2)); }
}
export { clamp };
