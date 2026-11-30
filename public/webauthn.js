// Fingerprint / face / device-PIN helpers (Windows Hello, Touch ID) shared by the unlock screen and the app.
window.OIMPasskey = (function () {
  const toBuf = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer; };
  const toB64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  async function post(path, body) {
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Something went wrong.');
    return j;
  }
  const deviceName = () => /Win/i.test(navigator.userAgent) ? 'Windows Hello' : /Mac|iPhone|iPad/i.test(navigator.userAgent) ? 'Touch ID / Face ID' : 'This device';
  async function supported() {
    try { return !!(window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch { return false; }
  }
  function friendly(e) {
    if (e && (e.name === 'NotAllowedError' || e.name === 'AbortError')) return 'Fingerprint sign-in was cancelled or timed out.';
    if (e && e.name === 'InvalidStateError') return 'This device is already set up.';
    if (e && e.name === 'SecurityError') return 'Open the Hub at http://localhost:5757 to use your fingerprint.';
    return (e && e.message) || 'Fingerprint sign-in didn\'t work.';
  }
  async function register() {
    const o = await post('/api/auth/passkey/register-options');
    let cred;
    try {
      cred = await navigator.credentials.create({ publicKey: {
        challenge: toBuf(o.challenge), rp: { id: o.rpId, name: 'OIM SOCIAL HUB' },
        user: { id: toBuf(o.userId), name: o.userName, displayName: o.userName },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
        excludeCredentials: o.exclude.map(id => ({ type: 'public-key', id: toBuf(id) })), attestation: 'none', timeout: 60000,
      } });
    } catch (e) { throw new Error(friendly(e)); }
    const r = cred.response;
    if (!r.getPublicKey || !r.getPublicKey()) throw new Error('This browser can\'t set up fingerprint sign-in. Try Chrome or Edge.');
    return post('/api/auth/passkey/register', {
      id: cred.id, clientDataJSON: toB64u(r.clientDataJSON), authenticatorData: toB64u(r.getAuthenticatorData()),
      publicKey: toB64u(r.getPublicKey()), alg: r.getPublicKeyAlgorithm(), name: deviceName(),
    });
  }
  async function login() {
    const o = await post('/api/auth/passkey/login-options');
    let a;
    try {
      a = await navigator.credentials.get({ publicKey: {
        challenge: toBuf(o.challenge), rpId: o.rpId, userVerification: 'required', timeout: 60000,
        allowCredentials: o.allow.map(id => ({ type: 'public-key', id: toBuf(id), transports: ['internal'] })),
      } });
    } catch (e) { throw new Error(friendly(e)); }
    const r = a.response;
    return post('/api/auth/passkey/login', { id: a.id, clientDataJSON: toB64u(r.clientDataJSON), authenticatorData: toB64u(r.authenticatorData), signature: toB64u(r.signature) });
  }
  return { supported, register, login, deviceName };
})();
