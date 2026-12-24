// Leveraige at work: an office at night, high above the site it is helping. People over a drawing, at a screen, at their desks. No hard hats: this is a service, done with heads and screens.
import { V, PI, random, at, block, many, bulbs, frame, lights, made } from '../build.js';
import { THREE, U, clamp, lerp, smooth, span, ease, ink, lamp, mist, veil, spot, line, COLD, WARM } from '../film.js';

const F = 'Nunito, sans-serif', VIO = '#8C6BFF', PALE = '#C9CEDF', DIM = '#596079';
function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#070910'; g.fillRect(0, 0, w, h); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
/** a steel frame drawn in lines, seen from a corner. done: how many floors stand */
function building(g, x, y, s, nx, nz, nf, done) {
  const P = (i, j, f) => [x + (i - j) * s * .87, y + (i + j) * s * .42 - f * s * .72], L = (a, b) => { g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
  for (let f = 0; f <= nf; f++) { const now = f === done, on = f <= done; g.strokeStyle = now ? VIO : on ? PALE : DIM; g.globalAlpha = on ? 1 : .6; g.lineWidth = now ? 3.2 : 1.6; if (now || f < done) { g.fillStyle = now ? 'rgba(120,80,255,.34)' : 'rgba(150,165,210,.10)'; g.beginPath(); [[0, 0], [nx, 0], [nx, nz], [0, nz]].forEach(([i, j], q) => q ? g.lineTo(...P(i, j, f)) : g.moveTo(...P(i, j, f))); g.closePath(); g.fill(); }
    for (let i = 0; i <= nx; i++) L(P(i, 0, f), P(i, nz, f)); for (let j = 0; j <= nz; j++) L(P(0, j, f), P(nx, j, f)); if (f < nf) { g.lineWidth = 1.6; g.strokeStyle = f < done ? PALE : DIM; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) L(P(i, j, f), P(i, j, f + 1)); } } g.globalAlpha = 1;
}
function gantt(g, x, y, w, rows, h, seed) { const R = random(seed); g.strokeStyle = 'rgba(140,155,200,.20)'; g.lineWidth = 1; for (let i = 0; i <= 15; i++) { g.beginPath(); g.moveTo(x + w * i / 15, y - 8); g.lineTo(x + w * i / 15, y + rows * h); g.stroke(); } let a = 0; for (let i = 0; i < rows; i++) { const n = 1.5 + R() * 3.4, hot = i % 4 === 1 || i % 4 === 2; g.fillStyle = hot ? VIO : 'rgba(170,182,215,.62)'; g.fillRect(x + w * a / 15, y + i * h + h * .22, w * Math.min(n, 15 - a) / 15, h * .54); a = Math.min(12, a + (hot ? n * .72 : R() * 1.1)); } g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w * .33, y - 14); g.lineTo(x + w * .33, y + rows * h); g.stroke(); }
const text = (g, s, x, y, size, col = PALE, wt = 600) => { g.font = `${wt} ${size}px ${F}`; g.fillStyle = col; g.fillText(s, x, y); };
/** an isometric frame drawn with its glow: the same building() lines, lit */
function glowing(g, f) { g.save(); g.shadowColor = 'rgba(140,107,255,.85)'; g.shadowBlur = 14; f(); g.restore(); f(); }
/** a tower crane in lines, standing at the corner of the frame */
function crane(g, x, y, s) { g.strokeStyle = PALE; g.lineWidth = 2; const L = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }; L(x, y, x, y - 11 * s); L(x + s * .5, y, x + s * .5, y - 11 * s); for (let k = 0; k < 11; k++) L(x, y - k * s, x + s * .5, y - (k + 1) * s); L(x - 3.5 * s, y - 11 * s, x + 7 * s, y - 11.8 * s); L(x - 3.5 * s, y - 11 * s + 10, x + 7 * s, y - 11.8 * s + 10); for (let k = 0; k < 10; k++) L(x - 3.5 * s + k * 1.05 * s, y - 11 * s - k * .08 * s, x - 3.5 * s + (k + 1) * 1.05 * s, y - 11 * s + 10 - (k + 1) * .08 * s); g.strokeStyle = VIO; L(x + 5.2 * s, y - 11.6 * s + 10, x + 5.2 * s, y - 6.4 * s); g.fillStyle = VIO; g.fillRect(x + 5.2 * s - 9, y - 6.4 * s, 18, 12); }
/** ground under the frame: contour lines of the site, drawn in perspective */
function contours(g, x, y, w, h) { g.lineWidth = 1.2; for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(140,107,255,${(.10 + .30 * (1 - k / 14)).toFixed(2)})`; g.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60, px = x + t * w, py = y + k * h / 14 + Math.sin(t * 6.2 + k * .7) * 7 + Math.sin(t * 15 + k) * 2.5; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } }
/** a scan of the deck, as points, densest where the work is */
function cloud(g, x, y, w, h, seed) { const R = random(seed); for (let i = 0; i < 2600; i++) { const u = R(), v = R(), d = Math.exp(-((u - .55) ** 2 + (v - .45) ** 2) * 9), px = x + (u - v) * w * .5 + w * .5, py = y + (u + v) * h * .5 - Math.sin(u * 9) * 6 * d; g.fillStyle = `rgba(${d > .7 ? '201,185,255' : '140,155,220'},${(.18 + .7 * d * R()).toFixed(2)})`; g.fillRect(px, py, 2.2, 2.2); } }
/** rings that show how far along each trade is */
function rings(g, x, y, list) { list.forEach(([name, p], i) => { const r = 86 - i * 18; g.lineWidth = 10; g.strokeStyle = 'rgba(140,155,200,.16)'; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.stroke(); g.strokeStyle = i ? PALE : VIO; g.beginPath(); g.arc(x, y, r, -PI / 2, -PI / 2 + PI * 2 * p); g.stroke(); text(g, name, x + 112, y - 78 + i * 36, 22, i ? PALE : '#fff'); }); }
const big = () => canvas(2560, 1440, (g, w, h) => {
  // a deep blue-black panel with a fine grid, like a drawing table at night
  g.strokeStyle = 'rgba(120,130,190,.07)'; g.lineWidth = 1; for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  text(g, 'Level 3 deck', 84, 120, 60, '#fff', 700); text(g, 'Digital twin, three-week look-ahead', 84, 176, 34, DIM); g.fillStyle = VIO; g.beginPath(); g.arc(w - 120, 104, 12, 0, PI * 2); g.fill(); text(g, 'Live', w - 220, 116, 32, '#fff', 700); g.fillStyle = 'rgba(140,155,200,.25)'; g.fillRect(84, 214, w - 168, 2);
  contours(g, 120, 1010, 1240, 330); glowing(g, () => building(g, 720, 980, 92, 6, 4, 9, 5)); crane(g, 1250, 1010, 52);
  // the deck being built, cut open: a section line with its label
  g.setLineDash([14, 10]); g.strokeStyle = '#C9B8FF'; g.lineWidth = 2; g.beginPath(); g.moveTo(170, 626); g.lineTo(1330, 626); g.stroke(); g.setLineDash([]); text(g, 'Section A, level 3', 176, 612, 24, '#C9B8FF');
  // right: the sequence, the scan of the deck, and how far each trade has come
  g.fillStyle = 'rgba(140,155,200,.07)'; g.fillRect(1460, 260, 1016, 520); g.fillRect(1460, 820, 490, 540); g.fillRect(1986, 820, 490, 540);
  text(g, '4D sequence', 1500, 316, 30, '#fff', 700); ['Steel', 'Deck', 'Concrete', 'Services', 'Crane', 'Fit-out', 'Checks'].forEach((s, i) => text(g, s, 1500, 384 + i * 54, 24)); gantt(g, 1680, 350, 760, 7, 54, 5);
  text(g, 'Point cloud, today', 1500, 876, 28, '#fff', 700); cloud(g, 1490, 930, 430, 400, 9);
  text(g, 'Progress', 2026, 876, 28, '#fff', 700); rings(g, 2130, 1110, [['Steel', .82], ['Deck', .56], ['Concrete', .34], ['Services', .18]]);
});
const small = [
  g => { building(g, 300, 330, 46, 5, 3, 5, 4); text(g, 'Model', 30, 44, 24, '#fff', 700); },
  g => { text(g, 'Programme', 30, 44, 24, '#fff', 700); gantt(g, 40, 80, 560, 9, 29, 11); },
  g => { text(g, 'Quantities', 30, 44, 24, '#fff', 700); const R = random(9); for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? 'rgba(140,155,200,.10)' : 'rgba(140,155,200,.04)'; g.fillRect(30, 66 + i * 27, 580, 26); g.fillStyle = 'rgba(200,208,230,.72)'; g.fillRect(42, 75 + i * 27, 90 + R() * 130, 8); g.fillRect(330, 75 + i * 27, 40 + R() * 30, 8); g.fillStyle = i === 4 ? VIO : 'rgba(200,208,230,.45)'; g.fillRect(450, 75 + i * 27, 40 + R() * 90, 8); } },
  g => { g.strokeStyle = PALE; g.lineWidth = 1.4; const R = random(17); for (let i = 0; i < 6; i++) { g.strokeRect(50 + i * 92, 70, 80, 110); g.strokeRect(50 + i * 92, 215, 80, 90); } g.strokeStyle = DIM; for (let i = 0; i < 22; i++) { g.beginPath(); g.moveTo(40, 66 + i * 12); g.lineTo(620, 66 + i * 12); g.stroke(); } g.strokeStyle = VIO; g.lineWidth = 4; g.beginPath(); g.moveTo(40, 198); g.lineTo(420, 198); g.lineTo(420, 320); g.stroke(); text(g, 'Sheet S-101', 30, 44, 24, '#fff', 700); }].map(f => () => canvas(640, 360, f));

export default function office(film) {
  const k = film.k, set = new THREE.Group(), look = ink({ dirt: .12 }), cloth = ink({ dirt: 0 }), out = ink({ dirt: 0 }), R = random(77), B = -10.6, on = { value: 1 };
  const screen = (tex, w, h, gain) => { const l = ink({ dirt: 0, uniforms: { uS: { value: tex }, uOn: on }, head: 'uniform sampler2D uS; uniform float uOn;', skin: `M=vec4(.01,.16,0.,0.); if(vO.z>0.) own+=texture2D(uS,vec2(vO.x/${w.toFixed(3)}+.5,vO.y/${h.toFixed(3)}+.5)).rgb*${gain.toFixed(2)}*uOn;` }); return new THREE.Mesh(made(new THREE.BoxGeometry(w, h, .02), 'dark'), l.mat); };
  // the room: floor, ceiling with its long lights, columns, the glass wall
  const floor = ink({ dirt: 0, skin: 'float n=vn(vP*3.1)*.6+vn(vP*11.)*.4; vec2 j=abs(fract(vP.xz/1.2)-.5); float seam=smoothstep(.4965,.4985,max(j.x,j.y)); M=vec4(.040*(1.-.5*seam),mix(.20,.34,n)+.3*seam,0.,0.);' }); set.add(many(block('cdark', 235), floor, [at(1, -.05, -5, 22, .1, 14)]), many(block('cdark', 220), look, [at(1, 3.13, -5, 22, .10, 14)]), many(block('cdark', 235), look, [at(-4.2, 1.5, B + .35, .55, 3.2, .55), at(6.6, 1.5, B + .35, .55, 3.2, .55)]));
  const mull = []; for (let x = -9; x <= 12; x += 1.5) mull.push(at(x, 1.55, B, .055, 3.1, .14)); mull.push(at(1, .10, B, 22, .20, .16), at(1, 3.0, B, 22, .16, .16), at(1, 2.35, B, 22, .045, .10)); set.add(many(block('dark', 235), look, mull));
  const strip = [], S = 3.1; for (const x of [1.2, 3.9]) for (const z of [-4.3]) strip.push([x, 3.072, z, .07, .012]); const tubes = bulbs(strip, S, [1, .86, .70], .16); set.add(tubes);
  // the table, with the drawing on it, a small model of the building, a laptop, cups
  const TX = 2.62, TZ = -4.35, TW = 2.7, TD = 1.25; set.add(many(block('wood', 245), look, [at(TX, .735, TZ, TW, .035, TD)]), many(block('dark', 235), look, [at(TX - 1.1, .36, TZ, .05, .72, .95), at(TX + 1.1, .36, TZ, .05, .72, .95), at(TX, .66, TZ, 2.2, .05, .05)]));
  if (film.sheet) { const p = ink({ dirt: 0, uniforms: { uD: { value: film.sheet } }, head: 'uniform sampler2D uD;', skin: 'float q=1.-texture2D(uD,vec2(vO.x/1.35+.5,.5-vO.z/.88)).r; M=vec4(mix(.66,.05,q),.86,0.,0.);' }), m = new THREE.Mesh(made(new THREE.BoxGeometry(1.35, .003, .88), 'paper'), p.mat); m.position.set(TX + .10, .755, TZ - .08); m.rotation.y = .04; set.add(m); }
  set.add(many(block('paper', 245), look, [at(TX - .95, .756, TZ + .30, .30, .006, .21, 0, .3), at(TX - .92, .760, TZ + .28, .30, .004, .21, 0, .12), at(TX + .80, .756, TZ + .40, .42, .004, .30, 0, -.2)]));
  { const m = frame(look, { nx: 3, nz: 2, floors: 7, bars: false, posts: false, core: [1, 0] }); m.scale.setScalar(.0165); m.position.set(TX + .98, .757, TZ + .12); m.rotation.y = -.45; set.add(m, many(block('dark', 245), look, [at(TX + 1.10, .757, TZ - .06, .52, .012, .42, 0, -.45)])); }
  const cup = made(new THREE.CylinderGeometry(.040, .032, .10, 28), 'paper', 235); set.add(many(cup, look, [at(TX - .55, .803, TZ + .42, 1), at(TX + .42, .803, TZ - .50, 1)]));
  // the wall screen on its stand
  const SX = .75, SZ = -7.35, SW = 2.75, SH = SW * 9 / 16, wall = screen(big(), SW, SH, 1.15); wall.position.set(SX, 1.66, SZ); set.add(wall, many(block('dark', 240), look, [at(SX, 1.66, SZ - .035, SW + .05, SH + .05, .04), at(SX - .8, .45, SZ - .08, .06, .9, .06), at(SX + .8, .45, SZ - .08, .06, .9, .06), at(SX - .8, .02, SZ, .08, .04, .7), at(SX + .8, .02, SZ, .08, .04, .7)]));
  // chairs and desks. A chair looks along +z, like the people
  const soft = [], post = [], chair = (x, z, r) => { const c = Math.cos(r), s = Math.sin(r), p = (a, y, b, w, h, d, tip = 0) => at(x + a * c + b * s, y, z - a * s + b * c, w, h, d, tip, r); soft.push(p(0, .45, .02, .48, .07, .46), p(0, .80, -.25, .44, .52, .05, -.12)); post.push(p(0, .25, 0, .05, .34, .05), p(0, .06, 0, .58, .03, .05), p(0, .06, 0, .05, .03, .58), p(0, .62, -.25, .06, .26, .03)); };
  const desk = [], leg = [], tex = small.map(f => f()), work = (x, z, r, a, b) => { const c = Math.cos(r), s = Math.sin(r), W = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c], p = (u, y, v, w, h, d) => at(...W(u, y, v), w, h, d, 0, r); desk.push(p(0, .72, .62, 1.55, .03, .75)); leg.push(p(-.72, .35, .62, .04, .70, .66), p(.72, .35, .62, .04, .70, .66)); [[-.33, a, .16], [.33, b, -.16]].forEach(([u, i, q]) => { const m = screen(tex[i], .60, .3375, .95); m.position.set(...W(u, 1.06, .82)); m.rotation.y = r + PI + q; set.add(m); leg.push(p(u, .82, .85, .05, .20, .03), p(u, .737, .85, .22, .012, .16)); }); leg.push(p(0, .745, .44, .44, .016, .14)); };
  const people = [];
  const seat = (name, x, z, r, a, b) => { chair(x, z, r); if (a !== undefined) work(x, z, r, a, b); if (name) people.push([name, x, z, r]); };
  seat('o_type', 4.35, -7.55, 2.45, 0, 1); seat('o_type', -2.15, -8.55, 2.15, 2, 3); seat(null, 6.0, -8.9, 2.4, 1, 2); seat(null, -.35, -9.6, 2.9, 3, 0);
  seat('o_talk', TX - TW / 2 - .40, TZ + .05, PI / 2 - .12); chair(TX + .75, TZ + 1.02, PI + .35); chair(TX + 1.85, TZ - .1, -PI / 2);
  people.push(['o_lean', TX + .18, TZ - 1.02, 0], ['o_show', SX + SW / 2 + .32, SZ + .34, -.12], ['o_read', TX + 1.42, TZ - 1.75, -.50]);
  set.add(many(block('jacket', 235), look, soft), many(block('steel', 225), look, post), many(block('wood', 240), look, desk), many(block('dark', 235), look, leg));
  (film.build ||= []).push(() => { for (const [n, x, z, r] of people) { const m = k.person(n, { look: cloth, tone: n === 'o_lean' || n === 'o_show' ? 0 : undefined }); m.position.set(x, 0, z); m.rotation.y = r; set.add(m); } });
  // low shelves by the glass, with rolls and folders
  { const box = [], roll = [], low = []; low.push(at(3.0, .42, B + .42, 5.0, .04, .42), at(3.0, .06, B + .42, 5.0, .04, .42)); for (let i = 0; i < 46; i++) { const h = .22 + R() * .09; box.push(at(.65 + i * .102 + R() * .02, .08 + h / 2, B + .42, .05 + R() * .035, h, .28)); } for (let i = 0; i < 9; i++) roll.push(at(1.2 + i * .13, .485 + (i % 2) * .05, B + .40, .05, .62, .05, PI / 2 - .02, PI / 2 + (R() - .5) * .2)); set.add(many(block('dark', 235), look, low), many(block('paper', 200), look, box), many(made(new THREE.CylinderGeometry(.5, .5, 1, 18), 'paper', 235), look, roll)); }
  // outside, far below and across: the site, still working
  const far = new THREE.Group(), GY = -16, W = [.72, .84, 1.15], A = [1, .62, .30]; for (const [x, z, o, r] of [[-26, -66, { nx: 5, nz: 3, floors: 9, seed: 4 }, .35], [17, -56, { nx: 5, nz: 3, floors: 5, seed: 8 }, -.30], [74, -120, { nx: 6, nz: 3, floors: 9, seed: 6 }, -.5], [-88, -128, { nx: 6, nz: 3, floors: 11, seed: 9 }, .5]]) { const m = frame(out, { posts: false, ...o }); m.position.set(x, GY, z); m.rotation.y = r; far.add(m); const q = []; for (let i = 0; i < o.floors * 5; i++) q.push([1 + R() * o.nx * 7, (Math.floor(R() * o.floors) + .82) * 3.5, .4 - R() * 9, .14, R() < .72 ? A : W, .5 + R() * .9]); const s = lights(q); s.position.copy(m.position); s.rotation.y = r; far.add(s); }
  const c1 = k.crane({ look: out }), c2 = k.crane({ look: out }); c1.g.scale.setScalar(.62); c1.g.position.set(12.5, 2.6 - k.p.crane.extra.H * .62, -58); c1.set(2.9); c2.g.position.set(54, GY, -132); c2.g.scale.setScalar(1.15); c2.set(3.9); far.add(c1.g, c2.g);
  { const q = []; for (let i = 0; i < 420; i++) { const z = -150 - R() * 420; q.push([(R() - .5) * -z * 2.3, GY + R() * R() * 26, z, .35 + R() * .3, R() < .7 ? A : W, .35 + R() * .8]); } far.add(lights(q)); } set.add(far);

  return { set, play(T, t) {
    const w = film.w, q = smooth(span(T, 5.98, 7)); w.noland = true; w.clean = true; w.cam.near = .12;
    film.camera([lerp(.34, .52, q), lerp(1.58, 1.52, q), lerp(1.35, .80, q), 0, 0, 31, -.02, .06], [lerp(1.35, 1.75, q), 1.55, lerp(2.5, 1.9, q), 0, 0, 34, 0, -.26]);
    tubes.visible = innerWidth > innerHeight; w.focus = 6.1; w.aperture = .45; w.post.out.u.toe.value = .010; mist(.0062, .0, 420, .35);
    // the light of the site comes in through the glass and lies along the floor; warm light only where people work
    lamp({ at: [10.5, 6.2, -46], str: .055, tight: .58, aim: [-.20, -.10, 1], wide: 60 }); film.cast(1.5, .8, -5, 40, 28, 62); U.uAmb.value = .016;
    spot(0, [TX - .2, 2.95, TZ + .1], 1.15, [1, .74, .48], 7.5, [0, -1, 0], 66); spot(1, [4.3, 2.95, -7.0], 1.0, WARM, 4.5, [0, -1, 0], 62); spot(2, [-2.0, 2.95, -7.9], 1.0, WARM, 4.2, [0, -1, 0], 62); spot(3, [SX + 1.75, 2.95, SZ + 1.1], 1.0, WARM, 4.5, [0, -1, 0], 62); spot(4, [.2, 2.9, -.2], 1.5, [.85, .86, 1.0], 1.7, [.45, -.45, -1], 70);
    const e = film.view ? 1 : ease(T, 6.02, 6.30), z0 = TZ + TD / 2 + .012; line(0, [TX - TW / 2, .735, z0], [lerp(TX - TW / 2, TX + TW / 2, e), .735, z0], e, 1, .30);
  } };
}
