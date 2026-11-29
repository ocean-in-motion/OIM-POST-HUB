(async function () {
  try { const t = localStorage.getItem('oim.theme'); if (t) document.documentElement.dataset.theme = JSON.parse(t); } catch {}
  const $ = s => document.querySelector(s);
  const q = new URLSearchParams(location.search);
  const invite = q.get('invite'), reset = q.get('reset');
  const st = await fetch('/api/auth/status' + (invite ? '?invite=' + encodeURIComponent(invite) : reset ? '?reset=' + encodeURIComponent(reset) : '')).then(r => r.json()).catch(() => ({}));
  if (st.user && !invite && !reset) { location.href = '/'; return; }

  let mode = 'login';
  if (!st.hasUsers) mode = 'setup';
  else if (invite) mode = st.invite && st.invite.valid && st.invite.type === 'join' ? 'join' : 'badlink';
  else if (reset) mode = st.invite && st.invite.valid && st.invite.type === 'reset' ? 'reset' : 'badlink';

  const show = (id, on) => $(id).classList.toggle('hidden', !on);
  show('#fName', mode === 'setup' || mode === 'join');
  show('#fEmail', mode !== 'reset');
  show('#fCode', mode === 'setup' && st.needsSetupCode);
  const T = {
    setup: ['Create your login', 'Set up the email and password you\'ll use to sign in to your Hub.', 'Create login'],
    join: ['Join OIM Social Hub', 'You\'ve been invited! Create your account to connect your social media.', 'Create my account'],
    reset: ['Choose a new password', 'Pick a new password for your account.', 'Save password'],
    login: ['Welcome back', 'Sign in to your Social Hub.', 'Sign in'],
    badlink: ['Link expired', 'This link has expired or was already used. Ask the Hub owner for a new one.', 'Go to sign in'],
  }[mode];
  $('#title').textContent = T[0]; $('#sub').textContent = T[1]; $('#go').textContent = T[2];
  if (mode === 'badlink') { ['#fName', '#fEmail', '#fPass', '#fCode'].forEach(s => show(s, false)); }
  if (mode === 'setup' || mode === 'join' || mode === 'reset') { $('#password').autocomplete = 'new-password'; $('#password').placeholder = 'At least 8 characters'; $('#foot').classList.add('hidden'); }

  $('#form').addEventListener('submit', async e => {
    e.preventDefault();
    if (mode === 'badlink') { location.href = '/login'; return; }
    $('#err').textContent = ''; $('#go').disabled = true;
    const body = { name: $('#name').value, email: $('#email').value, password: $('#password').value, setupCode: $('#code').value, token: invite || reset };
    const ep = { setup: '/api/auth/setup', join: '/api/auth/join', reset: '/api/auth/reset', login: '/api/auth/login' }[mode];
    try {
      const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Something went wrong.');
      location.href = '/';
    } catch (err) { $('#err').textContent = err.message; $('#go').disabled = false; }
  });
  (mode === 'reset' ? $('#password') : mode === 'login' ? $('#email') : $('#name')).focus();
})();
