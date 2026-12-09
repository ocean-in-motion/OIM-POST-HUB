// JSON-file storage in ./data (or DATA_DIR). Keep this folder private.
// Login tokens for social accounts are encrypted at rest (AES-256-GCM).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
fs.mkdirSync(DATA_DIR, { recursive: true });

function read(name, fallback) {
  try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8')); } catch { return fallback; }
}
function write(name, value) {
  const file = path.join(DATA_DIR, name);
  const tmp = file + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

// ---- encryption key: SECRET_KEY env (hosted) or a key file generated on first run (local) ----
function loadKey() {
  if (process.env.SECRET_KEY) return crypto.createHash('sha256').update(process.env.SECRET_KEY).digest();
  const f = path.join(DATA_DIR, 'secret.key');
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  return Buffer.from(fs.readFileSync(f, 'utf8').trim(), 'hex');
}
const KEY = loadKey();
function encrypt(obj) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return { v: 1, iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') };
}
function decrypt(box) {
  if (!box || box.v !== 1) return box || {}; // plain (older version) — re-encrypted on next save
  const d = crypto.createDecipheriv('aes-256-gcm', KEY, Buffer.from(box.iv, 'base64'));
  d.setAuthTag(Buffer.from(box.tag, 'base64'));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(box.data, 'base64')), d.final()]).toString('utf8'));
}

const DEFAULT_SETTINGS = {
  port: 5757,
  redirectUri: 'http://localhost:5757/auth/callback',
  graphVersion: 'v25.0',
  google: { clientId: '', clientSecret: '' },
  tiktok: { clientKey: '', clientSecret: '' },
  meta: { appId: '', appSecret: '', configId: '' },
  linkedin: { clientId: '', clientSecret: '' },
  threads: { appId: '', appSecret: '' },
  x: { clientId: '', clientSecret: '' },
};
const DEFAULT_LIBRARY = {
  hashtagGroups: [{ name: 'Atlanta local', tags: ['atlanta', 'atl', 'georgia', 'shoplocal', 'smallbusiness'] }],
  templates: [{ name: 'Call to action', text: 'Tap the link in bio to book now 👆' }],
};

module.exports = {
  DATA_DIR,
  getSettings() {
    const raw = read('settings.json', null);
    const s = raw && raw.v === 1 ? decrypt(raw) : raw;
    if (!s) return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    return { ...DEFAULT_SETTINGS, ...s, google: { ...DEFAULT_SETTINGS.google, ...s.google }, tiktok: { ...DEFAULT_SETTINGS.tiktok, ...s.tiktok }, meta: { ...DEFAULT_SETTINGS.meta, ...s.meta },
      linkedin: { ...DEFAULT_SETTINGS.linkedin, ...s.linkedin }, threads: { ...DEFAULT_SETTINGS.threads, ...s.threads }, x: { ...DEFAULT_SETTINGS.x, ...s.x } };
  },
  saveSettings(s) { write('settings.json', encrypt(s)); },

  getUsers() { return read('users.json', []); },
  saveUsers(u) { write('users.json', u); },
  getSessions() { return read('sessions.json', {}); },
  saveSessions(s) { write('sessions.json', s); },
  getInvites() { return read('invites.json', []); },
  saveInvites(i) { write('invites.json', i); },

  getClients() { return read('clients.json', []); },
  saveClients(c) { write('clients.json', c); },
  getTokens() { return decrypt(read('tokens.json', null)); },
  saveTokens(t) { write('tokens.json', encrypt(t)); },

  getStats() { return read('stats.json', {}); }, // daily follower counts per brand, for growth charts
  saveStats(st) { write('stats.json', st); },
  getQueue() { return read('queue.json', []); },
  saveQueue(q) { write('queue.json', q); },
  getHistory() { return read('history.json', []); },
  saveHistory(h) { write('history.json', h); },
  getLibrary(userId) {
    const all = read('library.json', {});
    return all[userId] || JSON.parse(JSON.stringify(DEFAULT_LIBRARY));
  },
  saveLibrary(userId, lib) {
    let all = read('library.json', {});
    if (all.hashtagGroups) all = {};
    all[userId] = lib; write('library.json', all);
  },
};
