// A temporary strip under the nav, on the home page only, for the Louisiana Construction Hackathon. It sits on the first screen and scrolls away with it. It goes away by itself after the event,
// and anyone who closes it does not see it again on this browser.
const END = new Date('2027-01-18T00:00:00-06:00'), KEY = 'cf-hackbar-closed';
const closed = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const header = document.querySelector('header');
if (header && Date.now() < END.getTime() && !closed()) {
  const bar = document.createElement('div');
  bar.className = 'hackbar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Louisiana Construction Hackathon');
  bar.innerHTML = '<a href="https://www.conforgeai.com/hackathon" target="_blank" rel="noopener"><span class="dot" aria-hidden="true"></span><strong>The Louisiana Construction Hackathon</strong><span class="when">16 to 17 January 2027, Baton Rouge</span><span class="go">See the hackathon <span aria-hidden="true">↗</span></span></a><button type="button" aria-label="Close the hackathon notice">×</button>';
  bar.querySelector('button').addEventListener('click', () => { bar.remove(); document.documentElement.classList.remove('has-hackbar'); try { localStorage.setItem(KEY, '1'); } catch {} });
  document.body.appendChild(bar); document.documentElement.classList.add('has-hackbar');
}
