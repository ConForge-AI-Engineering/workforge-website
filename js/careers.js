// The careers form: pressing "Let's forge" opens a prefilled email to careers@conforgeai.com, as on conforgeai.com.
// A link such as careers.html#careers-ai-engineer, or an "Apply for this role" button, chooses that role and brings up the form.
const form = document.querySelector('#applyForm');
if (form) {
  const $ = s => form.querySelector(s), role = $('#rl'), note = $('#formNote');
  const empty = () => role.classList.toggle('is-empty', !role.value); role.addEventListener('change', empty);
  const choose = () => {
    const pick = location.hash.match(/^#careers-([\w-]+)$/);
    if (!pick || ![...role.options].some(o => o.value === pick[1])) return;
    role.value = pick[1]; empty(); document.querySelector('#apply').scrollIntoView({ block: 'start', behavior: 'smooth' }); setTimeout(() => $('#nm').focus({ preventScroll: true }), 700);
  };
  choose(); addEventListener('hashchange', choose);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#nm'), mail = $('#em'), bad = [];
    if (!name.value.trim()) bad.push(name);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim())) bad.push(mail);
    form.querySelectorAll('.bad').forEach(x => x.classList.remove('bad')); bad.forEach(x => x.classList.add('bad'));
    if (bad.length) { note.textContent = 'Please add your name and a valid email'; bad[0].focus(); return; }
    const label = role.value ? role.options[role.selectedIndex].text : 'Not chosen yet';
    const body = [`Name: ${name.value.trim()}`, `Email: ${mail.value.trim()}`, `LinkedIn or portfolio: ${$('#li').value.trim() || '-'}`, `Where I think I fit: ${label}`, '', $('#ms').value.trim(), '', '(Resume or CV attached)'].join('\n');
    const subject = `Application: ${role.value && role.value !== 'other' ? label : 'ConForge AI'} - ${name.value.trim()}`;
    location.href = `mailto:careers@conforgeai.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    note.textContent = 'Your email app should open now';
  });
}
