// When the reader stops scrolling, the page settles onto the section they were heading into, so a screen never rests
// half in one section and half in the next. It always settles in the direction they were scrolling, never back.
// Sections taller than two screens (questions, roles) scroll freely.
const SEL = 'main > section:not(.split):not(.open), main .split > .b';
let timer = 0, busy = false, rest = scrollY;
const settle = () => {
  if (busy || document.documentElement.classList.contains('nav-on')) return;
  const L0 = window.__lenis; if (L0 && (L0.isScrolling || Math.abs(L0.velocity || 0) > .05)) { timer = setTimeout(settle, 160); return; }   // still gliding: wait until it stops
  const vh = innerHeight, y = scrollY, max = document.documentElement.scrollHeight - vh, dir = Math.sign(y - rest); let best = null, bd = 1e9;
  if (!dir) return;
  // inside a long section (questions, roles, footer area) the reader scrolls freely
  for (const el of document.querySelectorAll('main > section:not(.split), footer')) { const r = el.getBoundingClientRect(); if (r.height > vh * 2.05 && r.top < vh * .2 && r.bottom > vh * .8) { rest = y; return; } }
  for (const el of document.querySelectorAll(SEL)) {
    const r = el.getBoundingClientRect(); if (r.height < vh * .55 || r.height > vh * 2.05) continue;
    // a section up to one screen settles on its top; a scene step a little taller settles with its words in the middle
    const t = Math.min(max, r.top + y + Math.max(0, (r.height - vh) / 2));
    if (dir > 0 ? t < y - vh * .12 : t > y + vh * .12) continue;
    const d = Math.abs(t - y); if (d < bd) { bd = d; best = t; }
  }
  if (best === null || bd > vh * 1.8) { rest = y; return; }
  if (bd < 4) { rest = y; return; }
  busy = true; rest = best; const L = window.__lenis, done = () => { busy = false; rest = scrollY; };
  if (L) L.scrollTo(best, { duration: .55, easing: t => 1 - Math.pow(1 - t, 3), onComplete: done });
  else { scrollTo({ top: best, behavior: 'smooth' }); setTimeout(done, 650); }
  setTimeout(() => { if (busy) done(); }, 1000);
};
addEventListener('scroll', () => { clearTimeout(timer); if (!busy) timer = setTimeout(settle, 260); }, { passive: true });
