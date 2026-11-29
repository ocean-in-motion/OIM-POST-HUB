(async function () {
  try { const t = localStorage.getItem('oim.theme'); if (t) document.documentElement.dataset.theme = JSON.parse(t); } catch {}
  // Fingerprint sign-in only works on "localhost" (not 127.0.0.1)
  if (location.hostname === '127.0.0.1') { location.replace(location.href.replace('127.0.0.1', 'localhost')); return; }
  const $ = s => document.querySelector(s);
  const show = (s, on) => $(s).classList.toggle('hidden', !on);
  const st = await fetch('/api/auth/status').then(r => r.json()).catch(() => ({}));
  if (st.user) { location.href = '/'; return; }
  const go = () => { location.href = '/'; };

  // ---------------- online mode: email + password ----------------
  if (st.mode === 'hosted') {
    show('#form', true);
    const setup = !st.hasUsers;
    show('#hName', setup); show('#fCode', setup && st.needsSetupCode);
    $('#title').textContent = setup ? 'Create your login' : 'Welcome back';
    $('#sub').textContent = setup ? 'Set up the email and password for your Hub.' : 'Sign in to your Social Hub.';
    $('#hgo').textContent = setup ? 'Create login' : 'Sign in';
    $('#form').addEventListener('submit', async e => {
      e.preventDefault(); $('#herr').textContent = ''; $('#hgo').disabled = true;
      try {
        const r = await fetch(setup ? '/api/auth/setup' : '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: $('#hname').value, email: $('#email').value, password: $('#password').value, setupCode: $('#code').value }) });
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Something went wrong.');
        go();
      } catch (err) { $('#herr').textContent = err.message; $('#hgo').disabled = false; }
    });
    return;
  }

  // ---------------- on your computer: PIN + fingerprint ----------------
  show('#localUI', true);
  const setup = st.needsPinSetup;
  const err = m => { $('#err').textContent = m || ''; };
  if (setup) {
    $('#title').textContent = 'Set up your PIN';
    $('#sub').textContent = 'Pick a 4–8 number PIN to unlock your Hub. You can add your fingerprint right after.';
    $('#pinLabel').textContent = 'New PIN';
    show('#fName', true); show('#fPin2', true); show('#foot', false);
    $('#go').textContent = 'Save PIN';
  } else {
    $('#title').textContent = `Welcome back${st.name ? ', ' + st.name : ''}`;
    $('#sub').textContent = st.hasPasskey ? 'Use your fingerprint, or type your PIN.' : 'Type your PIN to unlock.';
  }
  ['#pin', '#pin2'].forEach(s => $(s).addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8); err(''); }));

  const canFp = !setup && st.hasPasskey && await OIMPasskey.supported();
  async function fp() {
    err(''); $('#fpBtn').disabled = true;
    try { await OIMPasskey.login(); go(); }
    catch (e) { err(e.message); $('#fpBtn').disabled = false; $('#pin').focus(); }
  }
  if (canFp) {
    show('#fpBtn', true); show('#orLine', true);
    $('#fpBtn').onclick = fp;
    fp(); // pop the fingerprint prompt right away
  } else $(setup ? '#name' : '#pin').focus();

  $('#pinForm').addEventListener('submit', async e => {
    e.preventDefault(); err('');
    const pin = $('#pin').value;
    if (setup && pin !== $('#pin2').value) { err('Those PINs don\'t match.'); return; }
    $('#go').disabled = true;
    try {
      const r = await fetch(setup ? '/api/auth/pin-setup' : '/api/auth/pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin, name: $('#name').value }) });
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Something went wrong.');
      location.href = setup ? '/?welcome=1' : '/';
    } catch (ex) { err(ex.message); $('#go').disabled = false; $('#pin').value = ''; $('#pin').focus(); }
  });
})();
