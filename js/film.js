// The film: a list of shots. Each shot has its own set, light and camera, and depends only on T (the scroll) and the clock.
// Between two shots the lamps go down for a moment while the violet line stays on the screen and moves to its next place.
import { THREE, U, clamp, lerp, smooth, span, ease, damp } from './world.js';
import { SEGS, ink } from './ink.js';
import { Kit } from './kit.js';
import { PI } from './build.js';

export const COLD = [.80, .88, 1.06], WARM = [1.0, .60, .27], VIOLET = [.30, .16, 1];
export const MM = mm => 2 * Math.atan(10.125 / mm) * 180 / PI;      // a lens length, as the height of view on a wide screen

/** the one big lamp. at: where; str: how strong it is 50 metres away; tight: how close its glow stays; aim, wide: where it points and how far it spreads; look: what its shadow map covers [x, y, z, spread] */
export function lamp({ at = [0, 8, -60], str = .1, tight = .65, tint = COLD, aim, wide = 70 }) { U.uLamp.value.set(...at, 50); U.uSun.value.set(tint[0] * str, tint[1] * str, tint[2] * str, tight); if (aim) { const l = Math.hypot(...aim); U.uAim.value.set(aim[0] / l, aim[1] / l, aim[2] / l, Math.cos(wide * PI / 180)); } else U.uAim.value.w = -2; }
/** a bank of haze that closes in behind something: k: how thick, from: how far away it begins, glow: the light it holds */
export function veil(k, from, glow = .055) { U.uFog.value.set(k * .60, from, 0, 0); if (k > 0) { U.uHaze.value.x += COLD[0] * glow * k; U.uHaze.value.y += COLD[1] * glow * k; U.uHaze.value.z += COLD[2] * glow * k; } }
export function mist(d, thin = .02, reach = 400, uneven = .6, holds = 0, floor = 0) { U.uMist.value.set(d, thin, reach, uneven); U.uHaze.value.set(COLD[0] * holds, COLD[1] * holds, COLD[2] * holds, floor); }
/** a small lamp: place, distance at which it has its full strength, colour, strength, and if it is aimed: direction and half angle */
export function spot(i, p, r, col, k, dir, half) { if (!p || k < .001) { U.uSpotC.value[i].w = 0; return; } U.uSpot.value[i].set(p[0], p[1], p[2], r); U.uSpotC.value[i].set(col[0], col[1], col[2], k); if (dir) { const l = Math.hypot(...dir); U.uSpotD.value[i].set(dir[0] / l, dir[1] / l, dir[2] / l, Math.cos(half * PI / 180)); } else U.uSpotD.value[i].w = -2; }
/** one stretch of the violet line: from a to b, drawn up to part q of its length; see: how bright the stroke is, k: how much it lights */
export function line(i, a, b, q = 1, see = 1, k = 1) { const A = U.uSegA.value[i], B = U.uSegB.value[i], C = U.uSegC.value[i]; if (q <= .0005 || see + k <= .002) { C.w = 0; A.w = 0; return; } A.set(a[0], a[1], a[2], see); B.set(lerp(a[0], b[0], q), lerp(a[1], b[1], q), lerp(a[2], b[2], q), 1); C.set(...VIOLET, k); }
/** a sheet of laser light that draws where it touches things */
export function sheet(i, o) { if (!o || o.k < .002) { U.uLC.value[i].w = 0; return; } const { n, at, k = 1, col = COLD, reach = 20, width = 1, glow = .05 } = o, l = Math.hypot(...n); U.uLP.value[i].set(n[0] / l, n[1] / l, n[2] / l, (n[0] * at[0] + n[1] * at[1] + n[2] * at[2]) / l); U.uLC.value[i].set(...col, k); U.uLO.value[i].set(...at, reach); U.uLF.value[i].set(width, glow, .35, 0); U.uLD.value[i].set(0, 0, -1, 0); U.uLS.value[i].set(0, 0, 0, 0); }

/** the camera that finds one person: the same place on the screen in any scene. m: where they stand [x, y, z] */
export const FIND = { d: 20.5, wide: [124, .17, -.12], tall: [54, 0, -.34] };
export const finds = (m, how, asp) => { const [mm, hx, hy] = FIND[how]; return [m[0] - hx * FIND.d * 10.125 / mm * (how === 'wide' ? 1.778 : asp), m[1] + 1.5, m[2] + FIND.d, 0, 0, mm, hx, hy]; };
export const go = (a, b, q) => a.map((v, i) => i === 5 ? v * Math.pow(b[5] / v, q) : lerp(v, b[i], q));

// the same land as in the shader, so things can stand on it
const fr = x => x - Math.floor(x), h22 = (x, y) => { let a = fr(x * .1031), b = fr(y * .1030), c = fr(x * .0973); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return [fr((a + b) * c) * 2 - 1, fr((a + c) * b) * 2 - 1]; };
const gn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10), D = (a, b) => { const q = h22(i + a, j + b); return q[0] * (f - a) + q[1] * (g - b); }; return lerp(lerp(D(0, 0), D(1, 0), u), lerp(D(0, 1), D(1, 1), u), v); };
export function ground(x, z, r) { const a = x + gn(x * .017 + 3.1, z * .017 + 3.1) * 10, b = z + gn(x * .017 - 7.3, z * .017 - 7.3) * 10; return (gn(a * .0125, b * .0125) * 9.5 + gn(a * .034 + 11, b * .034 + 11) * 3.6 + gn(a * .09 + 5, b * .09 + 5) * 1.1 * r[1] + gn(a * .31, b * .31) * .26 * r[2]) * r[0] + (r[3] || 0); }
/** the height at which a straight run from a to b clears the ground everywhere by at least `gap` */
export function above(a, b, rough, gap = .14) { let up = -9; for (let i = 0; i <= 60; i++) { const q = i / 60; up = Math.max(up, ground(lerp(a[0], b[0], q), lerp(a[2], b[2], q), rough) - lerp(a[1], b[1], q)); } return up + gap; }

export class Film {
  constructor(world, core) { this.w = world; this.k = new Kit(() => 0, core, ink({})); this.shots = []; this.intro = 1; this.px = this.py = 0; this.pins = {}; this.tall = 0; }
  /** a shot: { a, b: when it is on, set: its things, play(T, t): light and camera, cut: how long its lamps take to go up and down } */
  add(s) { s.name ??= 'shot' + this.shots.length + '|'; s.set.visible = false; this.w.scene.add(s.set); this.shots.push(s); this.shots.sort((p, q) => p.a - q.a); return s; }
  at(T) { return this.shots.find(s => T >= s.a && T < s.b) || (T < this.shots[0].a ? this.shots[0] : null); }

  /** everything back to nothing, before a shot sets what it needs */
  clear() {
    const w = this.w; for (let i = 0; i < 10; i++) spot(i); for (let i = 0; i < SEGS; i++) line(i, 0, 0, 0); for (let i = 0; i < 2; i++) sheet(i); lamp({ str: 0 }); mist(0); U.uRoad.value.set(60, 8, 7, 0); U.uWater.value.set(-9, 0, 0, 0); U.uClear.value.set(0, 1, 1, 0); U.uAmb.value = .02; U.uFill.value = .95; U.uFace.value = .20; U.uShK.value.w = 1; U.uRough.value.set(0, 1, 1, 0); U.uWet.value.set(.6, 1, 1, .62); U.uFog.value.set(0, 0, 0, 0); U.uSlab.value.set(0, .1, .5, 0); U.uTone.value.set(1, 1, 1, 0); w.gloss = 1; w.aperture = 0; w.focus = 20; w.clean = false; w.noland = false; w.shNear = 1; w.shFar = 400; w.cam.near = .15; w.post.out.u.expo.value = 1; w.post.scan.u.k.value = 0; w.post.out.u.toe.value = .016; w.post.out.u.bloom.value = .11;
  }
  /** wide / tall: [x, y, z, turn, tip, lens mm, horizon x, horizon y (-1 bottom .. 1 top)]; tall is for screens higher than they are wide. this.view, when set, takes the place of both; it can also carry a focus distance and an aperture */
  camera(wide, tall = wide) {
    if (this.view) wide = tall = this.view; const c = this.w.cam, asp = this.w.w / this.w.h, q = this.tall = clamp((1.25 - asp) / .6), K = wide.map((v, i) => lerp(v, tall[i], q)), s = this.sway ?? .10, low = this.view ? 0 : clamp((47 - this.w.h / clamp(this.w.w * .0118, 16, 22)) / 12); if (K[7] < 0) K[7] -= low * .12;   // in a low window the words need more of the sky
    if (!this.view && asp < 1.6) K[5] *= lerp(Math.max(.8, asp / 1.6), 1, q);   // a squarer window sees as much from side to side as a wide one
    K[0] += this.px * s; K[1] -= this.py * s * .4;
    c.position.set(K[0], K[1], K[2]); c.rotation.set(K[4] * PI / 180 - this.py * .0025, K[3] * PI / 180 - this.px * .006, 0, 'YXZ'); c.fov = MM(K[5]); c.aspect = asp; c.clearViewOffset(); c.updateProjectionMatrix(); const e = c.projectionMatrix.elements; e[8] = -K[6]; e[9] = -K[7]; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
  }
  /** what the shadow map covers: a point to look at, and how wide */
  cast(x, y, z, spread, near = 1, far = 400) { const w = this.w; w.shAt.set(x, y, z); w.shFov = spread; w.shNear = near; w.shFar = far; }

  /** run one shot; its lamps are down at both ends */
  run(s, T, t) {
    this.clear(); this.sway = s.sway; s.play(T, t); if (this.view?.[8]) { this.w.focus = this.view[8]; this.w.aperture = this.view[9] ?? this.w.aperture; } const c = s.cut ?? [.08, .08], d = Math.min(c[0] ? smooth((T - s.a) / c[0]) : 1, c[1] ? smooth((s.b - T) / c[1]) : 1); this.dim = d; if (d >= .9999) return;
    const g = v => { v.x *= d; v.y *= d; v.z *= d; }; g(U.uSun.value); g(U.uHaze.value); U.uAmb.value *= d; U.uFace.value *= d; for (const q of U.uSpotC.value) q.w *= d; for (const q of U.uLC.value) q.w *= d;
  }
  update(T, dt, ptr) {
    const t = this.w.time, s = this.at(T), post = this.w.post; this.px = damp(this.px, ptr.x, 3, dt); this.py = damp(this.py, ptr.y, 3, dt); for (const q of this.shots) q.set.visible = q === s; post.held = null; this.now = s; const look = s ? s.name + (s.scene?.(T, this) ?? '') : ''; if (look !== this.look) { const soft = this.look && s && !this.view && (s.scene && this.look.startsWith(s.name) || s.melt?.includes(this.look)); post.melt = soft ? 1.0001 : 0; this.look = look; } else post.melt = Math.max(0, post.melt - dt / .95); this.w.shot = look; this.w.parts = null; post.out.u.fade.value = s ? 1 : 0; if (!s) return;
    // near a cut, the line is on its way from one place on the screen to the next
    const i = this.shots.indexOf(s), H = .07; let other, w = 0; if (T > s.b - H && this.shots[i + 1]?.a === s.b) { other = this.shots[i + 1]; w = .5 - (s.b - T) / H * .5; } else if (T < s.a + H && this.shots[i - 1]?.b === s.a) { other = this.shots[i - 1]; w = .5 - (T - s.a) / H * .5; }
    if (other && !this.view && !(s.hard || other.hard)) { this.run(other, other.a >= s.b ? other.a : other.b - 1e-4, t); const B = post.ends(this.w.cam); this.run(s, T, t); const A = post.ends(this.w.cam), k = smooth(w); post.held = A.map((a, j) => { const b = B[j]; if (!a && !b) return null; if (!a) return b.map((v, n) => n % 4 === 3 ? v * k : n % 4 === 2 ? .2 : v); if (!b) return a.map((v, n) => n % 4 === 3 ? v * (1 - k) : v); return a.map((v, n) => n % 4 === 2 ? (k > .02 ? .2 : v) : lerp(v, b[n], k)); }); }
    else this.run(s, T, t);
    if (s?.parts) { const cut = this.view ? (T < 2.5 ? 1 : 0) : s.at(T), one = s.parts.map(p => ({ ...p, a: s.a, b: s.b, cut: s.cut, sway: s.sway })); if (cut < .9995 && cut > .0005) { this.w.parts = { cut, set: i => { one.forEach((p, j) => { p.set.visible = i === j; }); this.run(one[i], T, t); }, done: () => { this.w.focus = s.focus; } }; } else one.forEach((p, j) => { p.set.visible = j === (cut > .5 ? 0 : 1); }); }
    this.after?.(T, t);
  }
  /** draw every shot once, very small, so nothing has to be prepared while the visitor scrolls: one material at a time, each in a frame of its own. only: moments of the film that will be needed */
  async warm(only) {
    const w = this.w, r = w.r, to = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType }), next = () => new Promise(requestAnimationFrame);
    for (const s of this.shots.filter(s => !only || only.some(T => T >= s.a && T < s.b))) {
      r.setRenderTarget(to); const ready = r.compileAsync(s.set, w.cam, w.scene).catch(() => {}); r.setRenderTarget(null); await ready; await next();
      const all = []; s.set.traverse(o => { if (o.material) all.push([o, o.layers.mask, o.frustumCulled]); });
      const seen = new Set(), one = all.filter(([o]) => !seen.has(o.material) && seen.add(o.material));
      for (const pick of [...one, null]) {
        if (w.gone) return; if (this.now === s) break;
        const keep = this.view, eye = w.cam.layers.mask; this.view = null; for (const q of this.shots) q.set.visible = q === s; this.run(s, (s.a + s.b) / 2, 0); this.view = keep; if (!pick) w.shadow();
        w.cam.layers.mask = 3; if (pick) for (const [o] of all) { o.layers.mask = o === pick[0] ? 1 : 0; o.frustumCulled = false; }
        r.setRenderTarget(to); r.render(w.scene, w.cam); r.setRenderTarget(null); w.cam.layers.mask = eye; for (const [o, m, f] of all) { o.layers.mask = m; o.frustumCulled = f; }
        await next();
      }
    }
    to.dispose();
  }
  anchor(n) { return this.pins[n]; }
}
export { THREE, U, clamp, lerp, smooth, span, ease, damp, ink };
