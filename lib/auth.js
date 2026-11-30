// Accounts, sessions and invites for OIM SOCIAL HUB.
// Passwords are hashed with scrypt; session cookies are random, HttpOnly, and stored only as hashes.
const crypto = require('crypto');
const store = require('./store');

const SESSION_DAYS = 30;
const sha = s => crypto.createHash('sha256').update(s).digest('hex');

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}
function checkPassword(pw, stored) {
  try {
    const [, salt, hash] = stored.split('$');
    const test = crypto.scryptSync(pw, Buffer.from(salt, 'base64'), 64, { N: 16384, r: 8, p: 1 });
    return crypto.timingSafeEqual(test, Buffer.from(hash, 'base64'));
  } catch { return false; }
}
const DUMMY_HASH = hashPassword(crypto.randomBytes(8).toString('hex'));

function validatePin(pin) {
  if (!/^\d{4,8}$/.test(String(pin || ''))) return 'Use a PIN of 4 to 8 numbers.';
  if (/^(\d)\1+$/.test(pin) || '0123456789'.includes(pin) || '9876543210'.includes(pin)) return 'Pick a PIN that\'s harder to guess (not 1111 or 1234).';
  return null;
}
function setPin(userId, pin) {
  const err = validatePin(pin); if (err) throw new Error(err);
  const users = store.getUsers(); const u = users.find(x => x.id === userId); if (!u) throw new Error('User not found');
  u.pinHash = hashPassword(String(pin)); store.saveUsers(users);
}
function checkPin(user, pin) { return !!(user && user.pinHash) && checkPassword(String(pin || ''), user.pinHash); }
function addPasskey(userId, pk) {
  const users = store.getUsers(); const u = users.find(x => x.id === userId); if (!u) throw new Error('User not found');
  u.passkeys = (u.passkeys || []).filter(x => x.id !== pk.id); u.passkeys.push(pk); store.saveUsers(users);
}
function updatePasskey(userId, id, patch) {
  const users = store.getUsers(); const u = users.find(x => x.id === userId); if (!u) return;
  const pk = (u.passkeys || []).find(x => x.id === id); if (pk) Object.assign(pk, patch); store.saveUsers(users);
}
function removePasskey(userId, id) {
  const users = store.getUsers(); const u = users.find(x => x.id === userId); if (!u) return;
  u.passkeys = (u.passkeys || []).filter(x => x.id !== id); store.saveUsers(users);
}

function validatePassword(pw) {
  if (typeof pw !== 'string' || pw.length < 8) return 'Use at least 8 characters.';
  if (pw.length > 200) return 'That password is too long.';
  return null;
}
const normEmail = e => String(e || '').trim().toLowerCase();
const validEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 200;

// ---- rate limiting (in memory) ----
const attempts = new Map(); // key -> { n, first }
function limited(key, max = 8, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const a = attempts.get(key);
  if (!a || now - a.first > windowMs) { attempts.set(key, { n: 1, first: now }); return false; }
  a.n++;
  return a.n > max;
}
function clearLimit(key) { attempts.delete(key); }

// ---- users ----
function publicUser(u) { return u && { id: u.id, email: u.email, name: u.name, role: u.role, created: u.created, hasPin: !!u.pinHash, passkeys: (u.passkeys || []).map(p => ({ id: p.id, name: p.name, created: p.created })) }; }
function hasUsers() { return store.getUsers().length > 0; }
function createUser({ email, name, password, role }) {
  email = normEmail(email);
  if (!validEmail(email)) throw new Error('Enter a valid email address.');
  const pwErr = validatePassword(password); if (pwErr) throw new Error(pwErr);
  const users = store.getUsers();
  if (users.some(u => u.email === email)) throw new Error('That email already has an account.');
  const user = { id: crypto.randomUUID(), email, name: String(name || '').trim().slice(0, 80) || email.split('@')[0], role, passwordHash: hashPassword(password), created: Date.now() };
  users.push(user); store.saveUsers(users);
  return user;
}
function login(email, password) {
  email = normEmail(email);
  const user = store.getUsers().find(u => u.email === email);
  const ok = checkPassword(password, user ? user.passwordHash : DUMMY_HASH);
  return ok && user ? user : null;
}
function setPassword(userId, password) {
  const err = validatePassword(password); if (err) throw new Error(err);
  const users = store.getUsers();
  const u = users.find(x => x.id === userId); if (!u) throw new Error('User not found');
  u.passwordHash = hashPassword(password); store.saveUsers(users);
  // sign out everywhere else
  const sessions = store.getSessions();
  for (const [k, s] of Object.entries(sessions)) if (s.userId === userId) delete sessions[k];
  store.saveSessions(sessions);
}

// ---- sessions ----
function createSession(userId, hours = SESSION_DAYS * 24) {
  const token = crypto.randomBytes(32).toString('base64url');
  const sessions = store.getSessions();
  const now = Date.now();
  for (const [k, s] of Object.entries(sessions)) if (s.expires < now) delete sessions[k];
  sessions[sha(token)] = { userId, created: now, expires: now + hours * 3600e3 };
  store.saveSessions(sessions);
  return token;
}
function getSessionUser(token) {
  if (!token) return null;
  const s = store.getSessions()[sha(token)];
  if (!s || s.expires < Date.now()) return null;
  return store.getUsers().find(u => u.id === s.userId) || null;
}
// Push the lock time back while you're actively using the Hub (idle auto-lock).
function touchSession(token, minutes) {
  if (!token) return false;
  const sessions = store.getSessions(), s = sessions[sha(token)];
  if (!s || s.expires < Date.now()) return false;
  s.expires = Date.now() + minutes * 60e3; s.lastActive = Date.now();
  store.saveSessions(sessions); return true;
}
function destroySession(token) {
  if (!token) return;
  const sessions = store.getSessions(); delete sessions[sha(token)]; store.saveSessions(sessions);
}
function parseCookies(header) {
  const out = {};
  String(header || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return out;
}
function sessionCookie(token, secure, maxAgeDays = SESSION_DAYS) {
  return `oim_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.round(maxAgeDays * 86400)}${secure ? '; Secure' : ''}`;
}

// ---- invites (also used for password resets) ----
function createInvite(createdBy, { type = 'join', userId = null, note = '' } = {}) {
  const token = crypto.randomBytes(24).toString('base64url');
  const invites = store.getInvites().filter(i => i.expires > Date.now() && !i.used);
  invites.push({ hash: sha(token), type, userId, note: String(note).slice(0, 80), createdBy, created: Date.now(), expires: Date.now() + 7 * 864e5, used: false });
  store.saveInvites(invites);
  return token;
}
function findInvite(token) {
  if (!token) return null;
  const inv = store.getInvites().find(i => i.hash === sha(token));
  return inv && !inv.used && inv.expires > Date.now() ? inv : null;
}
function useInvite(token) {
  const invites = store.getInvites();
  const inv = invites.find(i => i.hash === sha(token));
  if (inv) { inv.used = true; store.saveInvites(invites); }
}
function listInvites() {
  return store.getInvites().filter(i => !i.used && i.expires > Date.now() && i.type === 'join').map(i => ({ id: i.hash.slice(0, 12), note: i.note, created: i.created, expires: i.expires }));
}
function revokeInvite(id) {
  store.saveInvites(store.getInvites().filter(i => i.hash.slice(0, 12) !== id));
}

module.exports = {
  hasUsers, createUser, login, setPassword, publicUser, validatePassword, normEmail,
  validatePin, setPin, checkPin, addPasskey, updatePasskey, removePasskey,
  createSession, getSessionUser, touchSession, destroySession, parseCookies, sessionCookie,
  createInvite, findInvite, useInvite, listInvites, revokeInvite,
  limited, clearLimit,
};
