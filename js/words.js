// Words arrive line by line. A paragraph is cut where the browser itself broke it, so nothing moves when the page changes size.
export function splitter(list) {
  const kept = list.map(el => [el, el.innerHTML]);
  const cut = el => {
    const words = [], walk = (node, bold) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const box = document.createDocumentFragment();
          n.data.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) return box.append(' '); const s = document.createElement('span'); s.textContent = w; words.push([s, bold]); box.append(s); });
          n.replaceWith(box);
        } else if (n.nodeType === 1) walk(n, bold || n.tagName === 'B');
      }
    };
    walk(el, false); const lines = []; let y = null;
    for (const [s, bold] of words) { const top = s.getBoundingClientRect().top; if (y === null || Math.abs(top - y) > 6) { lines.push([]); y = top; } lines[lines.length - 1].push([s.textContent, bold]); }
    el.textContent = '';
    lines.forEach((words, i) => {
      const l = document.createElement('span'); l.className = 'l'; let run = null, was = null;
      words.forEach(([w, bold], j) => { if (bold !== was) { run = bold ? document.createElement('b') : document.createTextNode(''); l.append(run); was = bold; } run.textContent += w + (j < words.length - 1 ? ' ' : ''); });
      el.append(l); if (i < lines.length - 1) el.append(' ');
    });
  };
  const groups = new Set(list.map(el => el.closest('[data-in]')));
  const undo = () => kept.forEach(([el, html]) => { el.innerHTML = html; });
  return Object.assign(() => {
    undo(); list.forEach(cut);
    for (const g of groups) { let i = 0; for (const l of g.querySelectorAll('.l')) if (l.closest('[data-in]') === g) l.style.setProperty('--i', i++); }
  }, { undo });
}
