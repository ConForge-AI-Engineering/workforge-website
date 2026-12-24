// The map of ConForge AI. The film stops three times; while it waits, the scroll draws the map and moves through it.
// First: the logo comes out of the violet line, rises, and three lines run from it to the three parts; then the view dives into Super Intelligence.
// Second and third: the view comes back out of the part just seen, and dives into the next one.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); };

export class Chart {
  constructor(root) {
    this.root = root; if (!root) return;
    this.stage = root.querySelector('.stage'); this.mark = root.querySelector('.mark'); this.rule = root.querySelector('.rule');
    this.nodes = [...root.querySelectorAll('.nodes li')]; this.wires = [...root.querySelectorAll('.wires path')]; this.svg = root.querySelector('.wires');
    this.key = ''; this.live = false; this.sized = '';
  }
  /** where everything stands when the map is complete, and the three lines that join them */
  size() {
    const r = this.root, w = innerWidth, h = innerHeight; if (this.sized === w + 'x' + h) return; this.sized = w + 'x' + h;
    r.classList.add('measure'); const M = this.mark.getBoundingClientRect(), N = this.nodes.map(n => n.getBoundingClientRect()); r.classList.remove('measure');
    this.lift = h / 2 - (M.top + M.height / 2); this.at = N.map(n => [n.left + n.width / 2, n.top + n.height / 2]);
    this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`); this.svg.setAttribute('width', w); this.svg.setAttribute('height', h);
    const x0 = M.left + M.width / 2, y0 = M.bottom + 14, narrow = w < 900 && h > w * .9, R = 16;
    this.wires.forEach((p, i) => {
      const n = N[i]; let d;
      if (narrow) { const xl = n.left - 16, yn = n.top + 22; d = `M${x0} ${y0} V${y0 + 18 - R} Q${x0} ${y0 + 18} ${x0 - R} ${y0 + 18} H${xl + R} Q${xl} ${y0 + 18} ${xl} ${y0 + 18 + R} V${yn - R} Q${xl} ${yn} ${xl + R} ${yn} H${n.left - 4}`; }
      else { const xn = n.left + n.width / 2, yn = n.top - 18, yj = y0 + (yn - y0) * .42, s = Math.sign(xn - x0); d = Math.abs(xn - x0) < 2 ? `M${x0} ${y0} V${yn}` : `M${x0} ${y0} V${yj - R} Q${x0} ${yj} ${x0 + s * R} ${yj} H${xn - s * R} Q${xn} ${yj} ${xn} ${yj + R} V${yn}`; }
      p.setAttribute('d', d); const L = p.getTotalLength(); p.style.strokeDasharray = `${L} ${L}`; p.dataset.l = L;
    });
  }
  off() { if (this.root) { this.root.classList.remove('on'); this.root.style.cssText = ''; this.gone = true; } }
  /** sy: the scroll; holds: [start, end] of each stop, in pixels */
  run(sy, holds) {
    if (!this.root || this.gone || !holds?.length) return;
    let k = -1, p = 0; holds.forEach((h, i) => { if (h && sy >= h[0] && sy <= h[1]) { k = i; p = (sy - h[0]) / Math.max(1, h[1] - h[0]); } });
    const live = k >= 0 && p > .001 && p < .999; if (live !== this.live) { this.live = live; this.root.classList.toggle('on', live); } if (!live) return;
    this.size();
    // what each part of the map is doing at this point of the stop
    let back, logo, rise, wires, nodes, from = -1, to = k, out = 0, dive = 0;
    if (k === 0) { back = ease(p, 0, .06); logo = ease(p, .04, .18); rise = ease(p, .20, .34); wires = [0, 1, 2].map(i => ease(p, .34 + i * .045, .52 + i * .045)); nodes = [0, 1, 2].map(i => ease(p, .46 + i * .06, .58 + i * .06)); dive = ease(p, .80, 1); }
    else { back = 1; logo = 1; rise = 1; wires = [1, 1, 1]; nodes = [1, 1, 1]; from = k - 1; out = 1 - ease(p, 0, .30); dive = k < 3 ? ease(p, .62, 1) : 0; }
    // after the last part, the map stands complete for a moment, then gives way to the page
    const leave = k === 3 ? ease(p, .66, .98) : 0;
    // one zoom at a time: out of the part just seen, or into the next
    const z = out > 0 ? out : dive, focus = out > 0 || k === 3 ? from : to, [cx, cy] = this.at[focus], W = innerWidth, H = innerHeight, s = 1 + 5.2 * z * z;
    this.stage.style.transformOrigin = `${cx}px ${cy}px`;
    this.stage.style.transform = leave ? `translate3d(0,${(-leave * 40).toFixed(1)}px,0)` : `translate3d(${((W / 2 - cx) * z).toFixed(1)}px,${((H / 2 - cy) * z).toFixed(1)}px,0) scale(${s.toFixed(4)})`;
    const seen = (1 - ease(z, .45, .95)) * (1 - leave); this.stage.style.opacity = seen.toFixed(3); this.root.style.setProperty('--back', (back * (1 - ease(z, .62, 1)) * (1 - leave)).toFixed(3));
    this.mark.style.opacity = logo.toFixed(3); this.mark.style.transform = `translate3d(0,${(this.lift * (1 - rise)).toFixed(1)}px,0) scale(${(1.28 - .28 * rise + (1 - logo) * .06).toFixed(4)})`; this.mark.style.filter = logo < .999 ? `blur(${((1 - logo) * 14).toFixed(1)}px)` : '';
    this.rule.style.transform = `scaleX(${ease(logo, 0, .55).toFixed(3)})`; this.rule.style.opacity = (1 - rise * .65).toFixed(3);
    this.wires.forEach((w, i) => { const L = +w.dataset.l || 0; w.style.strokeDashoffset = (L * (1 - wires[i])).toFixed(1); w.style.opacity = wires[i] > 0 ? 1 : 0; });
    const all = k === 3 && p > .3, lit = all ? -1 : out > 0 ? (p > .34 ? to : from) : to;
    this.nodes.forEach((n, i) => { const v = nodes[i]; n.style.opacity = v.toFixed(3); n.style.transform = `translate3d(0,${((1 - v) * 26).toFixed(1)}px,0)`; n.classList.toggle('lit', i === lit && (k > 0 || p > .64)); n.classList.toggle('seen', !all && i < k && i !== lit); n.classList.toggle('all', all); });
    this.wires.forEach((w, i) => w.classList.toggle('lit', all || i === lit && (k > 0 || p > .64)));
  }
}
