// Unpacks the code-made models (see build/export.py and build/pack.mjs).
import * as THREE from 'three';

async function inflate(b64) {
  const s = atob(b64), z = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) z[i] = s.charCodeAt(i);
  return new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
}
const slice = (b, [at, n]) => b.subarray(at, at + n);
function planes(b, n, k) { const o = new Uint16Array(n * k); let r = 0; for (let c = 0; c < k; c++) { const lo = r, hi = r + n; let p = 0; for (let i = 0; i < n; i++) { const z = b[lo + i] | b[hi + i] << 8; p = (p + (z >> 1 ^ -(z & 1))) & 65535; o[i * k + c] = p; } r += 2 * n; } return o; }
function bytes(b, n, k) { const o = new Uint8Array(n * k); let r = 0; for (let c = 0; c < k; c++) { let p = 0; for (let i = 0; i < n; i++) { p = (p + b[r++]) & 255; o[i * k + c] = p; } } return o; }
function index(b, n) { const o = new Uint32Array(n); let hi = 0, r = 0; for (let i = 0; i < n; i++) { let v = 0, s = 0, x; do { x = b[r++]; v |= (x & 127) << s; s += 7; } while (x & 128); o[i] = hi - v; if (!v) hi++; } return o; }

function geometry(b, p) {
  const g = new THREE.BufferGeometry(), n = p.v, q = planes(slice(b, p.p), n, 3), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) pos[i * 3 + c] = p.min[c] + q[i * 3 + c] / 65535 * p.size[c];
  const nn = bytes(slice(b, p.n), n, 3), nr = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) nr[i * 4 + c] = nn[i * 3 + c] << 24 >> 24;
  const ao = bytes(slice(b, p.a), n, 1), m = bytes(slice(b, p.m), n, 1), x = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { x[i * 4] = ao[i]; x[i * 4 + 1] = m[i]; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('aX', new THREE.BufferAttribute(x, 4));
  const f = index(slice(b, p.f), p.t * 3); g.setIndex(new THREE.BufferAttribute(n > 65535 ? f : new Uint16Array(f), 1)); g.computeBoundingSphere();
  if (p.ne) g.userData.lines = lines(b, p, pos, ao); return g;
}

/** the drawn edges of a part, as line segments that know which way they face */
function lines(b, p, pos, ao) {
  const n = p.ne, s = slice(b, p.e), en = bytes(slice(b, p.en), n, 3), P = new Float32Array(n * 6), N = new Int8Array(n * 8), X = new Uint8Array(n * 8); let r = 0, a = 0;
  const get = () => { let v = 0, k = 0, x; do { x = s[r++]; v |= (x & 127) << k; k += 7; } while (x & 128); return v; };
  for (let i = 0; i < n; i++) { a += get(); const e = [a, a + get()]; for (let j = 0; j < 2; j++) { for (let c = 0; c < 3; c++) { P[i * 6 + j * 3 + c] = pos[e[j] * 3 + c]; N[i * 8 + j * 4 + c] = en[i * 3 + c] << 24 >> 24; } X[i * 8 + j * 4] = ao[e[j]]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('aX', new THREE.BufferAttribute(X, 4)); g.computeBoundingSphere(); return g;
}

/** fetches one pack and returns { name: { extra, parts: { part: BufferGeometry } } } */
export async function loadPack(url, size, onBytes) {
  const res = await fetch(url), rd = res.body.getReader(), dec = new TextDecoder(); let got = 0, text = '';
  for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; text += dec.decode(value, { stream: true }); onBytes && onBytes(Math.min(1, got / size)); }
  const j = JSON.parse(text), b = await inflate(j.data), out = {};
  for (const [name, h] of Object.entries(j.head)) { const a = out[name] = { extra: h.extra, parts: {} }; for (const [k, p] of Object.entries(h.parts)) { let g; Object.defineProperty(a.parts, k, { enumerable: true, get: () => g || (g = geometry(b, p)) }); } }
  return out;
}
