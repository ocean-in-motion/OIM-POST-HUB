// Simple JSON-file storage in ./data (keep this folder private — it holds your login tokens).
const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

function read(name, fallback) {
  const file = path.join(DATA_DIR, name);
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function write(name, value) {
  const file = path.join(DATA_DIR, name);
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, file);
}

const DEFAULT_SETTINGS = {
  port: 5757,
  // The exact redirect URL you register with Google, TikTok and Meta.
  // TikTok requires an https URL, so the default setup uses the small relay page (upload-to-your-website/oauth/index.html)
  // hosted on your own site, which hands the login back to this portal on localhost.
  redirectUri: 'http://localhost:5757/auth/callback',
  graphVersion: 'v25.0',
  google: { clientId: '', clientSecret: '' },
  tiktok: { clientKey: '', clientSecret: '' },
  meta: { appId: '', appSecret: '' },
};

module.exports = {
  DATA_DIR,
  getSettings() {
    const s = read('settings.json', null);
    if (!s) { write('settings.json', DEFAULT_SETTINGS); return JSON.parse(JSON.stringify(DEFAULT_SETTINGS)); }
    return { ...DEFAULT_SETTINGS, ...s, google: { ...DEFAULT_SETTINGS.google, ...s.google }, tiktok: { ...DEFAULT_SETTINGS.tiktok, ...s.tiktok }, meta: { ...DEFAULT_SETTINGS.meta, ...s.meta } };
  },
  saveSettings(s) { write('settings.json', s); },
  getClients() {
    const c = read('clients.json', null);
    if (!c) {
      const seed = [
        { id: 'client1', name: 'Client 1', color: '#3DBCCA' },
        { id: 'client2', name: 'Client 2', color: '#F28C6B' },
        { id: 'client3', name: 'Client 3', color: '#8B7CF6' },
      ];
      write('clients.json', seed); return seed;
    }
    return c;
  },
  saveClients(c) { write('clients.json', c); },
  getTokens() { return read('tokens.json', {}); },
  saveTokens(t) { write('tokens.json', t); },
  getQueue() { return read('queue.json', []); },
  saveQueue(q) { write('queue.json', q); },
  getHistory() { return read('history.json', []); },
  saveHistory(h) { write('history.json', h); },
  getLibrary() {
    return read('library.json', {
      hashtagGroups: [{ name: 'Atlanta local', tags: ['atlanta', 'atl', 'georgia', 'atlantabusiness', 'shoplocal'] }],
      templates: [{ name: 'Call to action', text: 'Tap the link in bio to book now 👆' }],
    });
  },
  saveLibrary(l) { write('library.json', l); },
};
