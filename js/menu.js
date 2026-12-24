// The menu: a sheet over the whole page, the same on every page. Returns a function that closes it.
export function menu(change = () => {}) {
  const root = document.documentElement, button = document.querySelector('#menu');
  const open = on => {
    if (on === root.classList.contains('nav-on')) return;
    root.classList.toggle('nav-on', on); button.setAttribute('aria-expanded', on); button.textContent = on ? 'Close' : 'Menu';
    for (const e of document.querySelectorAll('main,footer')) e.inert = on;
    change(on);
  };
  button.addEventListener('click', () => open(!root.classList.contains('nav-on')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('nav-on')) { open(false); button.focus(); } });
  document.querySelector('#nav').addEventListener('click', e => { if (e.target.closest('a')) open(false); });
  return () => open(false);
}
