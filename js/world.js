// The stage: renderer, land around the camera, sky, dust, mirror floor, lens.
import * as THREE from 'three';
import { U, landDepth, landMaterial, skyMaterial, dustMaterial } from './ink.js';
import { Post } from './post.js';
import { soil } from './soil.js';
import { LENS, VIEW } from './cloud.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => (t = clamp(t), t * t * (3 - 2 * t));
export const span = (t, a, b) => clamp((t - a) / (b - a)), ease = (t, a, b) => smooth(span(t, a, b)), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export function tier() {
  const small = Math.min(innerWidth, innerHeight) < 600, touch = matchMedia('(pointer:coarse)').matches, cores = navigator.hardwareConcurrency || 4;
  // dpr: how sharp at most; most: how many pixels at most; fog: steps through the mist
  if (small || touch) return { name: 'phone', dpr: 2, most: 1.9e6, msaa: 0, many: true, fog: 14, fogScale: .4, dof: false, mirror: .4, grid: 88, dust: 500, shadow: 1024, dots: 190 };
  if (cores < 6) return { name: 'mid', dpr: 1.5, most: 2.2e6, msaa: 0, many: true, fog: 16, fogScale: .38, dof: false, mirror: .4, grid: 120, dust: 1000, shadow: 1536, dots: 250 };
  return { name: 'high', dpr: 2, most: 3.8e6, msaa: 0, many: true, fog: 22, fogScale: .38, dof: true, taps: 32, mirror: .5, grid: 168, dust: 1600, shadow: 2048, dots: 330 };
}

export class World {
  constructor(canvas, q = tier()) {
    this.q = q; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.setClearColor(0, 1); r.info.autoReset = false; r.setPixelRatio(1);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(35, 1, .15, 2400); this.vcam = new THREE.PerspectiveCamera(); this.time = 0; this.scale = 1; this.focus = 14; this.aperture = 0; this.gloss = 0; this.post = new Post(r, q); U.uSoil.value = soil(r, q.name === 'phone' ? 1024 : 2048); U.uSoil2.value = soil(r, 1024, 0);
    const sky = this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), skyMaterial()); sky.frustumCulled = false; sky.renderOrder = 12; sky.layers.set(1); this.scene.add(sky); this.cam.layers.enable(1); this.vcam.layers.enable(1);
    const z = q.shadow, sd = new THREE.DepthTexture(z, z, THREE.UnsignedIntType); sd.compareFunction = THREE.LessEqualCompare; sd.minFilter = sd.magFilter = THREE.LinearFilter; this.sh = new THREE.WebGLRenderTarget(z, z, { depthTexture: sd }); this.scam = new THREE.PerspectiveCamera(100, 1, 1, 500); this.shAt = new THREE.Vector3(); this.shFov = 100; this.shNear = 1; this.shFar = 400; U.uShadow.value = sd; U.uShK.value.x = 1 / z; r.setRenderTarget(this.sh); r.clear(); r.setRenderTarget(null);   // give the shadow map real storage at once: a page that opens on a scene without shadows would otherwise sample an empty texture and draw nothing
    // land: rings of grid around the camera, coarser with distance
    const n = q.grid, g = new THREE.PlaneGeometry(n, n, n, n).rotateX(-Math.PI / 2); this.land = [.5, 2, 8, 32].map((cell, i) => { const m = new THREE.Mesh(g, landMaterial(new THREE.Vector4(cell, i ? cell / 4 * n / 2 : 0, 0, 0))); m.frustumCulled = false; m.renderOrder = 5 + i; m.layers.set(1); m.layers.enable(0); m.material.userData.depth = landDepth(m.material.uniforms.uLv); this.scene.add(m); return m; });
    const c = q.dust, a = new Float32Array(c * 3), b = new Float32Array(c * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); for (let i = 0; i < b.length; i++) b[i] = Math.random();
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(a, 3)); dg.setAttribute('aR', new THREE.BufferAttribute(b, 4)); this.dust = new THREE.Points(dg, dustMaterial()); this.dust.frustumCulled = false; this.dust.renderOrder = 19; this.dust.layers.set(1); this.scene.add(this.dust);
  }
  size(w, h) {
    const d = Math.min(this.fixed || Math.max(1, Math.min(devicePixelRatio || 1, this.q.dpr)), Math.sqrt(this.q.most / (w * h))) * this.scale, W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d)); this.w = w; this.h = h; U.uLw.value = d; this.r.setSize(W, H, false); this.post.size(W, H); this.cam.aspect = w / h;
const k = this.q.mirror, T = (o = {}) => new THREE.WebGLRenderTarget(Math.round(W * k * (o.s || 1)), Math.round(H * k * (o.s || 1)), { type: THREE.HalfFloatType, depthBuffer: false, ...o }); if (this.mir) for (const t of Object.values(this.mir)) { t.depthTexture?.dispose(); t.dispose(); } this.mir = null; if (k) { this.mir = { raw: T({ depthBuffer: true }), haze: T({ s: .5, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), out: T({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }) }; this.mir.raw.depthTexture = new THREE.DepthTexture(this.mir.raw.width, this.mir.raw.height, THREE.UnsignedIntType); }
  }
  /** keep it smooth on every machine: lower the resolution, never the motion. raw: seconds since the last frame. True when the machine cannot do it at all */
  /** when the page rests, draw it at full sharpness; when it moves again, go back to the size that keeps it smooth */
  crisp(on) { if (on === !!this.sharp) return; if (on) { if (this.scale >= .99) return; this.sharp = this.scale; this.scale = 1; } else { this.scale = this.sharp; this.sharp = 0; } this.size(this.w, this.h); }
  keepUp(raw) {
    if (this.sharp) { if (this.paces) this.paces.length = 0; return false; }
    if (this.pin || raw > 4) return false; const l = this.paces ??= [], tried = this.tried ??= []; l.push(raw * 1000);
    if (l.length < 45 && (l.length < 5 || l.reduce((a, b) => a + b, 0) < 1200)) return false;
    const ms = l.sort((a, b) => a - b)[l.length >> 1]; l.length = 0; if (ms > 300 || this.scale <= .5 && ms > 75) return true;
    // some browsers save power by drawing 30 pictures a second, whatever their size: then keep them sharp
    if (tried.length > 1 && ms > 30 && ms < 37 && Math.abs(ms - tried[0]) < 2) { this.pin = true; this.scale = 1; this.size(this.w, this.h); return false; }
    if (ms <= 21 || this.scale <= .5) return false;
    tried.push(ms); this.scale = Math.max(.5, this.scale * (ms > 32 ? .74 : .87)); if (this.scale < .55) this.q.dof = false; this.size(this.w, this.h); return false;
  }
  /** one shadow map, seen from the lamp */
  shadow() {
    const c = this.scam, l = U.uLamp.value, k = U.uShK.value; if (k.w < .01) return; c.position.set(l.x, l.y, l.z); c.up.set(0, 1, 0); c.lookAt(this.shAt); c.fov = this.shFov; c.near = this.shNear; c.far = this.shFar; c.updateProjectionMatrix(); c.updateMatrixWorld();
    U.uShM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse); k.y = 2 * Math.tan(c.fov * Math.PI / 360); k.z = c.far * c.near / (c.far - c.near);
    const list = []; this.scene.traverseVisible(o => { if (!o.isMesh || !o.layers.test(c.layers)) return; const d = o.material.userData.depth; if (d) { list.push(o, o.material); o.material = d; } }); U.uShadow.value = null; this.r.setRenderTarget(this.sh); this.r.clear(); this.r.render(this.scene, c); for (let i = 0; i < list.length; i += 2) list[i].material = list[i + 1]; U.uShadow.value = this.sh.depthTexture;
  }
  /** what still water at this height would show, mist included */
  mirror() {
    const c = this.cam, v = this.vcam, y = U.uWater.value.x, f = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), u = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion), m = this.mir;
    v.position.set(c.position.x, 2 * y - c.position.y, c.position.z); v.up.set(-u.x, u.y, -u.z); v.lookAt(v.position.x + f.x, v.position.y - f.y, v.position.z + f.z); v.updateMatrixWorld(); v.near = c.near; v.far = c.far; const e = v.projectionMatrix.copy(c.projectionMatrix).elements; e[9] = -e[9]; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();   // the lens shift turns over with the picture
    U.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const lw = U.uLw.value; U.uLw.value = lw * this.q.mirror; U.uRefl.value = null; this.land.forEach(o => o.visible = false); this.dust.visible = false; VIEW.mirror = 2.4; this.r.setRenderTarget(m.raw); this.r.clear(); this.r.render(this.scene, v); VIEW.mirror = 1; this.land.forEach(o => o.visible = true); U.uLw.value = lw; this.post.haziness(m.raw, m.haze, m.out, v, false); U.uRefl.value = m.out.texture;
  }
  project(p, out = {}) { const q = (this._p ??= new THREE.Vector3()).copy(p).project(this.cam); out.x = q.x * .5 + .5; out.y = .5 - q.y * .5; out.on = q.z < 1 && q.z > -1; return out; }
  render(dt) {
    this.time += dt; U.uTime.value = this.time; this.dust.visible = !this.clean; this.r.info.reset(); const c = this.cam; c.updateMatrixWorld();
    this.land.forEach(m => { const l = m.material.uniforms.uLv.value, s = l.x * 2; l.z = Math.round(c.position.x / s) * s; l.w = Math.round(c.position.z / s) * s; m.visible = !this.noland; });
    const P = this.post, steady = (P.steady ??= new THREE.Matrix4()).copy(c.projectionMatrix), jit = (P.jit ??= new THREE.Vector2()); if (this.shown !== this.shot) { this.shown = this.shot; P.fresh = true; } this.n = (this.n || 0) % 16 + 1; const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = i / b | 0; } return r - .5; };
    if (P.past) { jit.set(halton(this.n, 2), halton(this.n, 3)); c.projectionMatrix.elements[8] += 2 * jit.x / P.w; c.projectionMatrix.elements[9] += 2 * jit.y / P.h; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); U.uTick.value = (U.uTick.value + .61803399) % 1; }
    const lens = this.post.h / 2 * c.projectionMatrix.elements[5]; U.uLens.value = this.h / 2 * c.projectionMatrix.elements[5]; LENS.uLens.value.set(lens, this.focus, this.blur ?? .0035, 1.15 * Math.max(1, U.uLw.value * .9)); VIEW.eye.copy(c.position); VIEW.count = 0; const d = this.dust.material.uniforms; d.uPxl.value = lens; d.uFocus.value = this.focus;
    // two places in one picture: each is set up, lit and drawn in its own part of the screen, through the same lens
    if (this.parts) { const P1 = this.post, M = P1.main, cutAt = Math.round(M.width * this.parts.cut), view = (this._pj ??= new THREE.Matrix4()).copy(c.projectionMatrix), clip = (t, i) => { const k = t.width / M.width, x = Math.round(cutAt * k); t.scissorTest = true; i ? t.scissor.set(x, 0, t.width - x, t.height) : t.scissor.set(0, 0, x, t.height); }, lens1 = this.focus, open1 = this.aperture;
      for (let i = 0; i < 2; i++) { if (i ? cutAt >= M.width - 1 : cutAt <= 1) continue; this.parts.set(i); c.projectionMatrix.copy(view); c.projectionMatrixInverse.copy(view).invert(); this.land.forEach(m => { m.visible = !this.noland; }); this.dust.visible = !this.clean; this.shadow(); U.uGloss.value = this.mir && U.uWater.value.y > .01 ? this.gloss : 0; if (U.uGloss.value > .01) { this.mirror(); this.land.forEach(m => { m.visible = !this.noland; }); this.dust.visible = !this.clean; } for (const t of [M, P1.haze, P1.mixed]) clip(t, i); this.r.setRenderTarget(M); this.r.clear(); this.r.render(this.scene, c); P1.haziness(M, P1.haze, P1.mixed, c, true); }
      for (const t of [M, P1.haze, P1.mixed]) t.scissorTest = false; P1.halves = true; this.parts.done?.(); P1.run(this.time, c, lens1, open1); P1.halves = false; c.projectionMatrix.copy(steady); c.projectionMatrixInverse.copy(steady).invert(); return; }
    this.shadow(); U.uGloss.value = this.mir && U.uWater.value.y > .01 ? this.gloss : 0; if (U.uGloss.value > .01) this.mirror(); this.dust.visible = !this.clean; this.r.setRenderTarget(this.post.main); this.r.clear(); this.r.render(this.scene, c); this.post.run(this.time, c, this.focus, this.aperture); c.projectionMatrix.copy(steady); c.projectionMatrixInverse.copy(steady).invert();
  }
}
export { THREE, U };
