// Fingerprint / face / device-PIN sign-in (WebAuthn passkeys: Windows Hello, Touch ID).
// No libraries: the browser hands us the public key; we verify signatures with Node's crypto.
const crypto = require('crypto');

const challenges = new Map(); // challenge -> { purpose, userId, expires }
const sha256 = b => crypto.createHash('sha256').update(b).digest();
const b64u = s => Buffer.from(String(s || ''), 'base64url');

function newChallenge(purpose, userId = null) {
  const c = crypto.randomBytes(32).toString('base64url');
  for (const [k, v] of challenges) if (v.expires < Date.now()) challenges.delete(k);
  challenges.set(c, { purpose, userId, expires: Date.now() + 5 * 60 * 1000 });
  return c;
}
function takeChallenge(c, purpose) {
  const v = challenges.get(c);
  challenges.delete(c);
  if (!v || v.purpose !== purpose || v.expires < Date.now()) throw new Error('That request expired — try again.');
  return v;
}

function checkClientData(clientDataB64, type, purpose, allowedOrigins) {
  const raw = b64u(clientDataB64);
  const cd = JSON.parse(raw.toString('utf8'));
  if (cd.type !== type) throw new Error('Wrong request type.');
  if (!allowedOrigins.has(cd.origin)) throw new Error('Wrong website origin.');
  const ch = takeChallenge(cd.challenge, purpose);
  return { raw, ch };
}
function checkAuthData(authData, rpId) {
  if (authData.length < 37) throw new Error('Bad authenticator data.');
  if (!authData.subarray(0, 32).equals(sha256(Buffer.from(rpId)))) throw new Error('Wrong site for this passkey.');
  const flags = authData[32];
  if (!(flags & 0x01)) throw new Error('Touch or fingerprint was not confirmed.');
  if (!(flags & 0x04)) throw new Error('Your fingerprint/face/device PIN was not verified.');
  return { signCount: authData.readUInt32BE(33) };
}

// Registration: the browser gives us the public key (SPKI) via response.getPublicKey().
function verifyRegistration(body, { rpId, allowedOrigins }) {
  const { ch } = checkClientData(body.clientDataJSON, 'webauthn.create', 'register', allowedOrigins);
  checkAuthData(b64u(body.authenticatorData), rpId);
  const alg = Number(body.alg);
  if (![-7, -257].includes(alg)) throw new Error('This device uses an unsupported key type.');
  const spki = b64u(body.publicKey);
  crypto.createPublicKey({ key: spki, format: 'der', type: 'spki' }); // throws if invalid
  return { userId: ch.userId, passkey: { id: String(body.id), publicKey: spki.toString('base64'), alg, signCount: 0, created: Date.now(), name: String(body.name || 'This device').slice(0, 60) } };
}

function verifyAssertion(body, passkey, { rpId, allowedOrigins }) {
  const { raw } = checkClientData(body.clientDataJSON, 'webauthn.get', 'login', allowedOrigins);
  const authData = b64u(body.authenticatorData);
  const { signCount } = checkAuthData(authData, rpId);
  const key = crypto.createPublicKey({ key: Buffer.from(passkey.publicKey, 'base64'), format: 'der', type: 'spki' });
  const data = Buffer.concat([authData, sha256(raw)]);
  const ok = crypto.verify('sha256', data, passkey.alg === -257 ? { key, padding: crypto.constants.RSA_PKCS1_PADDING } : key, b64u(body.signature));
  if (!ok) throw new Error('Fingerprint sign-in could not be verified.');
  if (signCount && passkey.signCount && signCount <= passkey.signCount) throw new Error('This passkey looks cloned — sign in with your PIN.');
  return { signCount };
}

module.exports = { newChallenge, verifyRegistration, verifyAssertion };
