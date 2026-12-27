// OIM SOCIAL HUB — server
// Runs on your computer. Node 18+, no npm install needed. (Can also run online by setting PUBLIC_URL.)
// Original video files are sent byte-for-byte to each platform — nothing is re-encoded.

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');
const platforms = require('./lib/platforms');
const analytics = require('./lib/analytics');
const store = require('./lib/store');
const auth = require('./lib/auth');
const passkey = require('./lib/passkey');
const notify = require('./lib/notify');
const mp4rotate = require('./lib/mp4rotate');

const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOAD_DIR = path.join(store.DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const PORT = Number(process.env.PORT || store.getSettings().port || 5757);
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/+$/, '');
const HOSTED = !!PUBLIC_URL;
const SECURE = PUBLIC_URL.startsWith('https://');
const BASE_URL = PUBLIC_URL || `http://localhost:${PORT}`;
const MAX_UPLOAD = Number(process.env.MAX_UPLOAD_MB || 4096) * 1048576;
const ALLOWED_ORIGINS = new Set([BASE_URL, `http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`]);
const ALLOWED_HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);
// On your computer you unlock the Hub with a PIN or your fingerprint (Windows Hello / Touch ID).
// Online, it uses email + password (and fingerprint once set up).
const LOGIN_REQUIRED = true;
const RP_ID = HOSTED ? new URL(PUBLIC_URL).hostname : 'localhost';
const IDLE_LOCK_MIN = Number(process.env.IDLE_LOCK_MIN || 30); // locks after 30 minutes of no activity
const SESSION_HOURS = HOSTED ? 30 * 24 : IDLE_LOCK_MIN / 60;
const owner = () => store.getUsers()[0] || null;
const needsPinSetup = () => !HOSTED && (!owner() || (!owner().pinHash && !(owner().passkeys || []).length));
const startSession = userId => ({ 'Set-Cookie': auth.sessionCookie(auth.createSession(userId, SESSION_HOURS), SECURE, HOSTED ? 30 : 1) });
const PLATFORM_IDS = ['youtube', 'tiktok', 'instagram', 'facebook', 'linkedin', 'threads', 'x'];
const TOKEN_KEY = p => (p === 'facebook' || p === 'instagram' ? 'meta' : p);

const oauthStates = new Map(); // state -> { clientId, userId, platform, created }
const liveJobs = new Map();
const statsCache = new Map(); // analytics per brand, kept 30 minutes

// Settings as the app should use them: when hosted, logins come straight back to this server.
function settingsNow() {
  const s = store.getSettings();
  // Logins come straight back to the Hub: http://localhost:5757/auth/callback/ on your computer (allowed by
  // Google, by Meta in development mode, and by TikTok's Desktop setting) — nothing to put on your website.
  s.redirectUri = HOSTED ? `${PUBLIC_URL}/auth/callback/` : `http://localhost:${PORT}/auth/callback/`;
  s.relayChecked = true;
  // LinkedIn, Threads and X only send logins back to a secure web address, so they go through a tiny page on
  // ocean-in-motion.com that forwards straight to this Hub (http://localhost:5757). Nothing is stored there.
  s.relayUri = HOSTED ? s.redirectUri : (process.env.RELAY_URL || 'https://ocean-in-motion.com/auth/relay/');
  return s;
}

// ---------- cleanup: local copies older than 7 days, unless a scheduled post still needs them ----------
function cleanupUploads() {
  try {
    const keep = new Set(store.getQueue().flatMap(q => [q.payload.videoId, q.payload.coverId, q.payload.coverFrameId, q.payload.coverImageId, ...(q.payload.photoIds || [])]).filter(Boolean));
    for (const f of fs.readdirSync(UPLOAD_DIR)) {
      if (keep.has(f.replace(/\.meta\.json$/, '').replace(/(\.ig\.mp4)?(\.fs\.mp4)?(\.part(\.mp4)?)?$/, ''))) continue;
      const p = path.join(UPLOAD_DIR, f);
      if (Date.now() - fs.statSync(p).mtimeMs > 7 * 864e5) fs.unlinkSync(p);
    }
  } catch {}
}
cleanupUploads(); setInterval(cleanupUploads, 6 * 3600e3);

// ---------- helpers ----------
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
  ...(SECURE ? { 'Strict-Transport-Security': 'max-age=15552000' } : {}),
};
const APP_CSP = "default-src 'self'; img-src 'self' blob: data: https:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
function send(res, status, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, { 'Content-Type': isObj ? 'application/json' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY_HEADERS, ...headers });
  res.end(isObj ? JSON.stringify(body) : body);
}
function readJson(req, limit = 2e6) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { reject(new Error('Request too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(new Error('Bad request')); } });
    req.on('error', reject);
  });
}
const MIME = { '.json': 'application/manifest+json', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
function serveFile(res, rel, extra = {}) {
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, 'Not found');
  const ext = path.extname(file);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-store' : 'no-cache', ...SECURITY_HEADERS, ...(ext === '.html' ? { 'Content-Security-Policy': APP_CSP } : {}), ...extra });
  fs.createReadStream(file).pipe(res);
}
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function page(title, msg, ok = true) {
  return `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><link rel="icon" href="/favicon.png">
  <body style="font-family:Inter,system-ui,sans-serif;background:#f4f8f9;color:#14212b;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px">
  <div style="text-align:center;max-width:440px;background:#fff;border:1px solid #e3e9ee;border-radius:20px;padding:36px 30px;box-shadow:0 10px 40px rgba(20,33,43,.08)">
  <img src="/logo.png" alt="" style="width:60px;height:60px;display:block;margin:0 auto 10px">
  <div style="font-weight:800;letter-spacing:1.6px;font-size:12px;color:#2a9aa7;margin-bottom:18px">OIM SOCIAL HUB</div>
  <div style="width:44px;height:44px;border-radius:50%;margin:0 auto 8px;display:grid;place-items:center;font-size:22px;color:#fff;background:${ok ? '#3DBCCA' : '#d93636'}">${ok ? '✓' : '!'}</div>
  <h2 style="margin:6px 0">${title}</h2><p style="color:#6b7a88">${msg}</p>
  <p><a style="color:#2a9aa7;font-weight:600" href="/">Back to OIM SOCIAL HUB</a></p></div>
  <script>try{window.opener&&window.opener.postMessage('oim-auth-done',location.origin);${ok ? 'setTimeout(function(){window.close()},1500)' : ''}}catch(e){}</script></body>`;
}
const uploadPath = id => id ? path.join(UPLOAD_DIR, path.basename(String(id))) : null;
function readMeta(id) { try { return JSON.parse(fs.readFileSync(uploadPath(id) + '.meta.json', 'utf8')); } catch { return {}; } }
function writeMeta(id, m) { fs.writeFileSync(uploadPath(id) + '.meta.json', JSON.stringify(m)); }
const ownsUpload = (user, id) => !!id && fs.existsSync(uploadPath(id)) && readMeta(id).owner === user.id;
const ownClients = user => store.getClients().filter(c => c.ownerId === user.id);
const ownsClient = (user, clientId) => ownClients(user).some(c => c.id === clientId);
const isAdmin = u => u && u.role === 'admin';

function publicState(user) {
  const tokens = store.getTokens();
  const s = settingsNow();
  const clients = ownClients(user).map(c => {
    const t = tokens[c.id] || {};
    const meta = t.meta;
    const pg = meta && meta.pages && (meta.pages.find(p => p.id === meta.selectedPageId) || meta.pages[0]);
    return {
      id: c.id, name: c.name, color: c.color, off: Array.isArray(c.off) ? c.off : [],
      connections: {
        youtube: t.youtube ? { connected: true, name: t.youtube.channelTitle || 'YouTube channel' } : { connected: false },
        tiktok: t.tiktok ? { connected: true, name: t.tiktok.displayName || 'TikTok account' } : { connected: false },
        facebook: pg ? { connected: true, name: pg.name } : { connected: false },
        instagram: pg && pg.ig ? { connected: true, name: pg.ig.username || pg.ig.id } : { connected: false },
        linkedin: t.linkedin ? { connected: true, name: ((t.linkedin.authors || []).find(a => a.urn === t.linkedin.authorUrn) || {}).name || t.linkedin.name || 'LinkedIn', expires: t.linkedin.expires_at || null } : { connected: false },
        threads: t.threads ? { connected: true, name: t.threads.username ? '@' + t.threads.username : 'Threads account' } : { connected: false },
        x: t.x ? { connected: true, name: t.x.username ? '@' + t.x.username : 'X account' } : { connected: false },
      },
      health: Object.fromEntries(KEEP_KEYS.filter(k => t[k] && t[k].health && (!t[k].health.ok || t[k].health.warn)).map(k => [k, { ok: t[k].health.ok, message: t[k].health.message }])),
      linkedinAuthors: t.linkedin && t.linkedin.authors ? t.linkedin.authors.map(a => ({ urn: a.urn, name: a.name, kind: a.kind })) : [],
      linkedinAuthor: t.linkedin ? t.linkedin.authorUrn : null,
      metaPages: meta && meta.pages ? meta.pages.map(p => ({ id: p.id, name: p.name, ig: p.ig ? p.ig.username : null })) : [],
      selectedPageId: pg ? pg.id : null,
    };
  });
  return {
    user: auth.publicUser(user),
    isAdmin: isAdmin(user),
    loginRequired: LOGIN_REQUIRED,
    idleLockMin: HOSTED ? null : IDLE_LOCK_MIN,
    clients,
    configured: { youtube: !!(s.google.clientId && s.google.clientSecret), tiktok: !!(s.tiktok.clientKey && s.tiktok.clientSecret), meta: !!(s.meta.appId && s.meta.appSecret),
      linkedin: !!(s.linkedin.clientId && s.linkedin.clientSecret), threads: !!(s.threads.appId && s.threads.appSecret), x: !!(s.x.clientId && s.x.clientSecret) },
    relayUri: isAdmin(user) ? s.relayUri : undefined,
    hosted: HOSTED,
    igConverter: (require('./lib/igcopy').findTool() || {}).kind || null,
    redirectUri: isAdmin(user) ? s.redirectUri : undefined,
    relayChecked: !!s.relayChecked,
    baseUrl: BASE_URL,
  };
}

// ---------- jobs, queue & history ----------
const summarize = job => ({ id: job.id, ownerId: job.ownerId, created: job.created, finished: job.finished || null, scheduledFor: job.scheduledFor || null, caption: job.caption, coverId: job.coverId, targets: job.targets });
const pendingSaves = new Map(); let saveTimer = null;
function persistHistory(job) {
  pendingSaves.set(job.id, job);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    let hist = store.getHistory();
    for (const j of pendingSaves.values()) { hist = hist.filter(h => h.id !== j.id); hist.unshift(summarize(j)); }
    pendingSaves.clear();
    hist.sort((a, b) => b.created - a.created);
    store.saveHistory(hist.slice(0, 2000));
  }, 300);
}

function startJob(ownerId, payload, { scheduledFor } = {}) {
  const kind = ['photo', 'text'].includes(payload.postType) ? payload.postType : 'video';
  const videoPath = kind === 'video' ? uploadPath(payload.videoId) : null;
  if (kind === 'video' && (!payload.videoId || !fs.existsSync(videoPath))) throw new Error('Video not found — add the video again.');
  const photos = kind === 'photo' ? (payload.photoIds || []).map(id => uploadPath(id)).filter(p => p && fs.existsSync(p)).map(p => ({ path: p, size: fs.statSync(p).size })) : [];
  if (kind === 'photo' && !photos.length) throw new Error('Photos not found — add them again.');
  const exists = id => { const p = id && uploadPath(id); return p && fs.existsSync(p) ? p : null; };
  let frame = exists(payload.coverFrameId), image = exists(payload.coverImageId), pick = payload.coverPick || {};
  if (!frame && !image && payload.coverId) { // posts scheduled before frame + image covers existed
    if (payload.coverSource === 'image') { image = exists(payload.coverId); pick = { youtube: 'image', facebook: 'image', instagram: 'frame' }; }
    else frame = exists(payload.coverId);
  }
  const clients = store.getClients();
  const job = {
    id: crypto.randomUUID(), ownerId, created: Date.now(), scheduledFor: scheduledFor || null,
    caption: (payload.captions && Object.values(payload.captions)[0]) || payload.caption || '',
    coverId: payload.coverId || null,
    targets: (payload.targets || []).map(t => ({
      clientId: t.clientId, clientName: (clients.find(c => c.id === t.clientId) || {}).name || 'Account',
      platform: t.platform, status: 'queued', progress: 0, message: 'Waiting…', warnings: [], url: null,
    })),
  };
  if (!job.targets.length) throw new Error('Pick at least one account to post to.');
  liveJobs.set(job.id, job);
  persistHistory(job);
  runJob(job, {
    kind, photos, altText: String(payload.altText || '').slice(0, 1000),
    videoPath, videoMime: payload.videoMime || 'video/mp4', videoSize: videoPath ? fs.statSync(videoPath).size : 0,
    covers: { frame, image }, coverPick: pick,
    coverFrameMs: Math.max(0, Math.round(Number(payload.coverFrameMs) || 0)),
    caption: String(payload.caption || ''), captions: payload.captions || {}, title: String(payload.title || ''),
    options: payload.options || {}, orientation: payload.orientation || 'vertical', duration: Number(payload.duration) || 0,
  });
  return job;
}
async function runJob(job, media) {
  const queue = [...job.targets];
  const label = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', threads: 'Threads', x: 'X' };
  await Promise.all(Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const target = queue.shift();
      const update = p => { Object.assign(target, p); persistHistory(job); };
      update({ status: 'uploading', message: 'Starting…' });
      try {
        const clientTokens = store.getTokens()[target.clientId] || {};
        const saveTokens = (key, value) => { const t = store.getTokens(); t[target.clientId] = t[target.clientId] || {}; t[target.clientId][key] = value; store.saveTokens(t); };
        const result = await platforms.publish(target.platform, { settings: settingsNow(), clientTokens, saveTokens, media, update, warn: w => target.warnings.push(w) });
        update({ status: 'done', progress: 100, message: result.message || 'Posted', url: result.url || null });
        notify.send(settingsNow(), 'live', { clientName: target.clientName, platform: target.platform, caption: (media.captions || {})[target.platform] || media.caption, url: result.url, note: result.note });
      } catch (e) {
        console.error(`[${target.clientName} / ${target.platform}]`, e.message);
        const net = /ENOTFOUND|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ECONNREFUSED|socket hang up/i.test(e.message || '');
        update({ status: 'error', message: net ? `Couldn't reach ${label[target.platform]} — check the internet connection and try again.` : (e.message || String(e)) });
        notify.send(settingsNow(), 'failed', { clientName: target.clientName, platform: target.platform, caption: (media.captions || {})[target.platform] || media.caption, message: target.message });
      }
    }
  }));
  job.finished = Date.now();
  persistHistory(job);
  if (job.targets.length > 1) notify.send(settingsNow(), 'summary', { targets: job.targets, caption: job.caption });
  setTimeout(() => liveJobs.delete(job.id), 3600e3);
}

// ---------- keep every login alive in the background (like Metricool) ----------
// Every 6 hours (and a minute after the Hub starts) each saved login is refreshed and checked. A login that
// needs you gets a "Reconnect" flag in Accounts and one phone notification — before a post fails.
const KEEP_KEYS = ['youtube', 'tiktok', 'meta', 'linkedin', 'threads', 'x'];
const KEEP_LABEL = { youtube: 'YouTube', tiktok: 'TikTok', meta: 'Facebook + Instagram', linkedin: 'LinkedIn', threads: 'Threads', x: 'X' };
let keepRunning = false;
async function keepLoginsAlive() {
  if (keepRunning) return; keepRunning = true;
  try {
    const clients = store.getClients();
    for (const c of clients) {
      for (const key of KEEP_KEYS) {
        const all = store.getTokens(), ct = all[c.id] || {};
        if (!ct[key]) continue;
        // never renew a login while a post for this brand is using it (some apps cancel the old login on renewal)
        if ([...liveJobs.values()].some(j => !j.finished && j.targets.some(tg => tg.clientId === c.id && TOKEN_KEY(tg.platform) === key))) continue;
        const saveTokens = (k, v) => { const t = store.getTokens(); t[c.id] = t[c.id] || {}; t[c.id][k] = { ...v, health: (t[c.id][k] || {}).health }; store.saveTokens(t); };
        const r = await platforms.keepAlive(key, { settings: settingsNow(), clientTokens: ct, saveTokens });
        if (r.skipped || r.offline) continue;
        const t = store.getTokens(); if (!t[c.id] || !t[c.id][key]) continue;
        const prev = t[c.id][key].health || {};
        const health = { ok: r.ok, warn: !!r.warn, message: r.message || '', checked: Date.now(), notified: prev.notified };
        if ((!r.ok || r.warn) && prev.notified !== health.message) {
          health.notified = health.message;
          notify.send(settingsNow(), 'login', { clientName: c.name, label: KEEP_LABEL[key], message: health.message, urgent: !r.ok });
        }
        if (r.ok && !r.warn) health.notified = '';
        t[c.id][key].health = health; store.saveTokens(t);
      }
    }
  } catch (e) { console.error('Login check:', e.message); }
  finally { keepRunning = false; }
}
setTimeout(keepLoginsAlive, 60 * 1000); setInterval(keepLoginsAlive, 6 * 3600e3);

// Scheduler: checks every 20 seconds.
setInterval(() => {
  const q = store.getQueue();
  const due = q.filter(i => i.runAt <= Date.now());
  if (!due.length) return;
  store.saveQueue(q.filter(i => i.runAt > Date.now()));
  for (const item of due) {
    if (!store.getUsers().some(u => u.id === item.ownerId)) continue;
    try {
      const job = startJob(item.ownerId, item.payload, { scheduledFor: item.runAt });
      notify.send(settingsNow(), 'scheduled', { targets: job.targets, caption: job.caption });
      if (Date.now() - item.runAt > 5 * 60 * 1000) job.targets.forEach(t => t.warnings.push('Posted late — the Hub was offline at the scheduled time.'));
    } catch (e) {
      const hist = store.getHistory();
      hist.unshift({ id: item.id, ownerId: item.ownerId, created: Date.now(), finished: Date.now(), scheduledFor: item.runAt, caption: item.caption, targets: (item.targets || []).map(t => ({ ...t, status: 'error', message: e.message, warnings: [] })) });
      store.saveHistory(hist);
    }
  }
}, 20000);

// ---------- first admin: migrate data from the single-user version ----------
function claimLegacyData(adminId) {
  let clients = store.getClients();
  if (!clients.length) clients = [
    { id: 'client1', name: 'Client 1', color: '#3DBCCA' }, { id: 'client2', name: 'Client 2', color: '#F28C6B' }, { id: 'client3', name: 'Client 3', color: '#8B7CF6' },
  ];
  clients.forEach(c => { if (!c.ownerId) c.ownerId = adminId; });
  store.saveClients(clients);
  store.saveQueue(store.getQueue().map(i => ({ ownerId: adminId, ...i })));
  store.saveHistory(store.getHistory().map(h => ({ ownerId: adminId, ...h })));
  store.saveTokens(store.getTokens()); // encrypts tokens saved by older versions
  store.saveSettings(store.getSettings());
}

// ---------- routes ----------
const PUBLIC_FILES = new Set(['/login.html', '/login.js', '/webauthn.js', '/app.css', '/logo.png', '/logo-white.png', '/favicon.png', '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png', '/manifest.json']);

async function handle(req, res) {
  const url = new URL(req.url, BASE_URL);
  const p = url.pathname;
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  try {
    // Local mode: only answer requests addressed to this computer (blocks DNS-rebinding tricks).
    if (!HOSTED && !ALLOWED_HOSTS.has(String(req.headers.host || '').toLowerCase())) return send(res, 403, 'Blocked');
    // Block cross-site writes.
    if (req.method !== 'GET' && req.method !== 'HEAD' && req.headers.origin && !ALLOWED_ORIGINS.has(req.headers.origin)) return send(res, 403, { error: 'Blocked' });

    const cookies = auth.parseCookies(req.headers.cookie);
    const user = auth.getSessionUser(cookies.oim_session);

    // ---- public ----
    if (p === '/healthz') return send(res, 200, { ok: true });
    if (PUBLIC_FILES.has(p) && req.method === 'GET') return serveFile(res, p);
    if (p === '/login' && req.method === 'GET') return serveFile(res, '/login.html');

    if (p === '/api/auth/status' && req.method === 'GET') {
      const o = owner();
      return send(res, 200, {
        mode: HOSTED ? 'hosted' : 'local', hasUsers: auth.hasUsers(), user: auth.publicUser(user), needsSetupCode: !!process.env.SETUP_CODE, invite: null,
        needsPinSetup: needsPinSetup(), hasPin: !!(o && o.pinHash), hasPasskey: !!(o && (o.passkeys || []).length), name: o ? o.name : null,
      });
    }
    // ---- PIN (local) ----
    if (p === '/api/auth/pin-setup' && req.method === 'POST') {
      if (HOSTED || !needsPinSetup()) return send(res, 400, { error: 'A PIN is already set. Unlock with it, or run Reset PIN in the Hub folder.' });
      const b = await readJson(req);
      const err = auth.validatePin(b.pin); if (err) return send(res, 400, { error: err });
      let u = owner();
      if (!u) { u = auth.createUser({ email: 'owner@localhost.local', name: String(b.name || 'Ocean'), password: crypto.randomBytes(24).toString('hex'), role: 'admin' }); claimLegacyData(u.id); }
      else if (b.name) { const us = store.getUsers(); us[0].name = String(b.name).slice(0, 80); store.saveUsers(us); }
      auth.setPin(u.id, b.pin);
      return send(res, 200, { ok: true }, startSession(u.id));
    }
    if (p === '/api/auth/pin' && req.method === 'POST') {
      if (HOSTED) return send(res, 400, { error: 'Use your email and password.' });
      if (auth.limited('pin', 5, 15 * 60 * 1000)) return send(res, 429, { error: 'Too many wrong PINs. Wait 15 minutes, or use your fingerprint.' });
      const b = await readJson(req);
      const u = owner();
      if (!auth.checkPin(u, b.pin)) return send(res, 401, { error: 'Wrong PIN.' });
      auth.clearLimit('pin');
      return send(res, 200, { ok: true }, startSession(u.id));
    }
    // ---- fingerprint / passkey sign-in ----
    if (p === '/api/auth/passkey/login-options' && req.method === 'POST') {
      const o = owner(); const keys = (o && o.passkeys) || [];
      if (!keys.length) return send(res, 400, { error: 'Fingerprint sign-in isn\'t set up yet.' });
      return send(res, 200, { challenge: passkey.newChallenge('login'), rpId: RP_ID, allow: keys.map(k => k.id) });
    }
    if (p === '/api/auth/passkey/login' && req.method === 'POST') {
      if (auth.limited('passkey:' + ip, 20)) return send(res, 429, { error: 'Too many tries. Wait 15 minutes.' });
      const b = await readJson(req);
      const u = store.getUsers().find(x => (x.passkeys || []).some(k => k.id === b.id));
      if (!u) return send(res, 401, { error: 'This fingerprint key isn\'t registered with the Hub.' });
      try {
        const pk = u.passkeys.find(k => k.id === b.id);
        const { signCount } = passkey.verifyAssertion(b, pk, { rpId: RP_ID, allowedOrigins: ALLOWED_ORIGINS });
        auth.updatePasskey(u.id, pk.id, { signCount, lastUsed: Date.now() });
      } catch (e) { return send(res, 401, { error: e.message }); }
      return send(res, 200, { ok: true }, startSession(u.id));
    }
    if (p === '/api/auth/setup' && req.method === 'POST') {
      if (!HOSTED) return send(res, 400, { error: 'Set up a PIN instead.' });
      const b = await readJson(req);
      if (auth.hasUsers()) return send(res, 400, { error: 'This Hub already has an admin. Please sign in.' });
      if (auth.limited('setup:' + ip, 10)) return send(res, 429, { error: 'Too many tries. Wait 15 minutes.' });
      if (process.env.SETUP_CODE && b.setupCode !== process.env.SETUP_CODE) return send(res, 403, { error: 'That setup code isn\'t right.' });
      const u = auth.createUser({ email: b.email, name: b.name, password: b.password, role: 'admin' });
      claimLegacyData(u.id);
      return send(res, 200, { ok: true }, { 'Set-Cookie': auth.sessionCookie(auth.createSession(u.id), SECURE) });
    }
    if (p === '/api/auth/login' && req.method === 'POST') {
      const b = await readJson(req);
      const key = 'login:' + ip + ':' + auth.normEmail(b.email);
      if (auth.limited(key, 8) || auth.limited('loginip:' + ip, 40)) return send(res, 429, { error: 'Too many tries. Wait 15 minutes and try again.' });
      const u = auth.login(b.email, String(b.password || ''));
      if (!u) return send(res, 401, { error: 'Email or password is incorrect.' });
      auth.clearLimit(key);
      return send(res, 200, { ok: true }, { 'Set-Cookie': auth.sessionCookie(auth.createSession(u.id), SECURE) });
    }
    if (p === '/api/auth/logout' && req.method === 'POST') {
      auth.destroySession(cookies.oim_session);
      return send(res, 200, { ok: true }, { 'Set-Cookie': auth.sessionCookie('', SECURE, 0) });
    }

    // ---- everything below needs a signed-in user ----
    if (!user) {
      if (p.startsWith('/api/') || p.startsWith('/media/')) return send(res, 401, { error: 'Please sign in.' });
      if (p.startsWith('/auth/callback')) return send(res, 401, page('Please sign in', 'Sign in to OIM SOCIAL HUB in this browser, then click Connect again.', false));
      res.writeHead(302, { Location: auth.hasUsers() ? '/login' : '/login?setup=1', ...SECURITY_HEADERS }); return res.end();
    }
    const admin = isAdmin(user);
    const forbid = () => send(res, 403, { error: 'Only the Hub admin can do that.' });

    if (p === '/' || p === '/index.html') return serveFile(res, '/index.html');
    if (p === '/app.js' && req.method === 'GET') return serveFile(res, '/app.js');
    if (p === '/emoji-data.js' && req.method === 'GET') return serveFile(res, '/emoji-data.js');
    if (p === '/editor.js' && req.method === 'GET') return serveFile(res, '/editor.js');

    if (p === '/api/state' && req.method === 'GET') return send(res, 200, publicState(user));
    if (p === '/api/auth/ping' && req.method === 'POST') {
      if (!HOSTED) auth.touchSession(cookies.oim_session, IDLE_LOCK_MIN);
      return send(res, 200, { ok: true, idleLockMin: HOSTED ? null : IDLE_LOCK_MIN });
    }
    if (p === '/api/auth/passkey/register-options' && req.method === 'POST') {
      return send(res, 200, { challenge: passkey.newChallenge('register', user.id), rpId: RP_ID, userId: Buffer.from(user.id).toString('base64url'), userName: user.name, exclude: (user.passkeys || []).map(k => k.id) });
    }
    if (p === '/api/auth/passkey/register' && req.method === 'POST') {
      const b = await readJson(req);
      try {
        const r = passkey.verifyRegistration(b, { rpId: RP_ID, allowedOrigins: ALLOWED_ORIGINS });
        if (r.userId !== user.id) throw new Error('Session changed — try again.');
        auth.addPasskey(user.id, r.passkey);
      } catch (e) { return send(res, 400, { error: e.message }); }
      return send(res, 200, publicState(auth.getSessionUser(cookies.oim_session)));
    }
    if (p === '/api/auth/passkey/remove' && req.method === 'POST') {
      const b = await readJson(req);
      auth.removePasskey(user.id, String(b.id));
      return send(res, 200, publicState(auth.getSessionUser(cookies.oim_session)));
    }
    if (p === '/api/auth/pin-change' && req.method === 'POST') {
      const b = await readJson(req);
      if (auth.limited('pinchange', 5)) return send(res, 429, { error: 'Too many tries. Wait 15 minutes.' });
      if (user.pinHash && !auth.checkPin(user, b.current)) return send(res, 400, { error: 'Your current PIN isn\'t right.' });
      const err = auth.validatePin(b.pin); if (err) return send(res, 400, { error: err });
      auth.setPin(user.id, b.pin);
      return send(res, 200, { ok: true });
    }
    if (p === '/api/auth/password' && req.method === 'POST') {
      const b = await readJson(req);
      if (!auth.login(user.email, String(b.current || ''))) return send(res, 400, { error: 'Your current password isn\'t right.' });
      auth.setPassword(user.id, String(b.password || ''));
      return send(res, 200, { ok: true }, { 'Set-Cookie': auth.sessionCookie(auth.createSession(user.id), SECURE) });
    }

    // ---- clients ----
    if (p === '/api/clients' && req.method === 'POST') {
      const b = await readJson(req);
      const clients = store.getClients();
      if (b.action === 'add') {
        clients.push({ id: crypto.randomUUID().slice(0, 8), ownerId: user.id, name: String(b.name || 'New client').slice(0, 60), color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#3DBCCA' });
      }
      if (b.action === 'rename') {
        const c = clients.find(c => c.id === b.id && c.ownerId === user.id);
        if (c) { if (b.name) c.name = String(b.name).slice(0, 60); if (/^#[0-9a-f]{6}$/i.test(b.color || '')) c.color = b.color; }
      }
      if (b.action === 'reorder' && Array.isArray(b.ids)) { // tab order: drag tabs to rearrange
        const rank = new Map(b.ids.map((id, i) => [String(id), i]));
        const mine = clients.filter(c => c.ownerId === user.id).sort((x, y) => (rank.has(x.id) ? rank.get(x.id) : 1e9) - (rank.has(y.id) ? rank.get(y.id) : 1e9));
        let k = 0; for (let i = 0; i < clients.length; i++) if (clients[i].ownerId === user.id) clients[i] = mine[k++];
      }
      if (b.action === 'platforms') { // which apps this brand doesn't use (hidden, logins kept)
        const c = clients.find(c => c.id === b.id && c.ownerId === user.id);
        if (c) c.off = (Array.isArray(b.off) ? b.off : []).filter(x => PLATFORM_IDS.includes(x));
      }
      if (b.action === 'delete') {
        if (!admin) return forbid();
        const i = clients.findIndex(c => c.id === b.id && c.ownerId === user.id);
        if (i >= 0) { clients.splice(i, 1); const t = store.getTokens(); delete t[b.id]; store.saveTokens(t); }
      }
      store.saveClients(clients);
      return send(res, 200, publicState(user));
    }
    if (p === '/api/disconnect' && req.method === 'POST') {
      const { clientId, platform } = await readJson(req);
      if (!ownsClient(user, clientId)) return forbid();
      const t = store.getTokens();
      if (t[clientId]) { delete t[clientId][TOKEN_KEY(platform)]; store.saveTokens(t); }
      return send(res, 200, publicState(user));
    }
    if (p === '/api/select-page' && req.method === 'POST') {
      const { clientId, pageId } = await readJson(req);
      if (!ownsClient(user, clientId)) return forbid();
      const t = store.getTokens();
      if (t[clientId] && t[clientId].meta && t[clientId].meta.pages.some(pg => pg.id === pageId)) { t[clientId].meta.selectedPageId = pageId; store.saveTokens(t); }
      return send(res, 200, publicState(user));
    }

    if (p === '/api/analytics' && req.method === 'GET') {
      const cid = url.searchParams.get('client');
      if (!ownsClient(user, cid)) return forbid();
      const c = store.getClients().find(x => x.id === cid);
      const refresh = url.searchParams.get('refresh') === '1', withX = url.searchParams.get('x') === '1';
      const hit = statsCache.get(cid);
      if (hit && !refresh && !withX && Date.now() - hit.at < 30 * 60e3) return send(res, 200, hit.data);
      const saveTokens = (k, v) => { const t = store.getTokens(); t[cid] = t[cid] || {}; t[cid][k] = { ...v, health: (t[cid][k] || {}).health }; store.saveTokens(t); };
      const ctx = { settings: settingsNow(), clientTokens: (store.getTokens()[cid]) || {}, saveTokens };
      const on = PLATFORM_IDS.filter(pid => !(c.off || []).includes(pid));
      const apps = await analytics.forBrand(ctx, on, { withX, cachedX: hit && hit.data.apps.x && !hit.data.apps.x.notLoaded ? hit.data.apps.x : null });
      // remember followers once a day per app, for the growth chart
      const st = store.getStats(), day = new Date().toISOString().slice(0, 10);
      st[cid] = st[cid] || {};
      for (const [pid, a] of Object.entries(apps)) if (a && a.ok && a.account && a.account.followers != null) { st[cid][pid] = st[cid][pid] || {}; st[cid][pid][day] = a.account.followers; }
      store.saveStats(st);
      const data = { at: Date.now(), apps, growth: st[cid] };
      statsCache.set(cid, { at: Date.now(), data });
      return send(res, 200, data);
    }
    if (p === '/api/check-logins' && req.method === 'POST') { await keepLoginsAlive(); return send(res, 200, publicState(user)); }
    if (p === '/api/select-author' && req.method === 'POST') { // LinkedIn: post as you or as a Company Page
      const { clientId, urn } = await readJson(req);
      if (!ownsClient(user, clientId)) return forbid();
      const t = store.getTokens(), li = t[clientId] && t[clientId].linkedin;
      if (li && (li.authors || []).some(a => a.urn === urn)) { li.authorUrn = urn; store.saveTokens(t); }
      return send(res, 200, publicState(user));
    }

    // ---- admin: settings / setup ----
    if (p === '/api/settings' && req.method === 'GET') {
      if (!admin) return forbid();
      const s = settingsNow();
      const mask = v => (v ? v.slice(0, 4) + '•••••' : '');
      return send(res, 200, {
        redirectUri: s.redirectUri, graphVersion: s.graphVersion, relayChecked: !!s.relayChecked, hosted: HOSTED,
        google: { clientId: s.google.clientId, clientSecret: mask(s.google.clientSecret) },
        tiktok: { clientKey: s.tiktok.clientKey, clientSecret: mask(s.tiktok.clientSecret), stats: !!s.tiktok.stats },
        meta: { appId: s.meta.appId, appSecret: mask(s.meta.appSecret), configId: s.meta.configId || '' },
        linkedin: { clientId: s.linkedin.clientId, clientSecret: mask(s.linkedin.clientSecret), pages: !!s.linkedin.pages },
        threads: { appId: s.threads.appId, appSecret: mask(s.threads.appSecret) },
        x: { clientId: s.x.clientId, clientSecret: mask(s.x.clientSecret) },
        relayUri: s.relayUri,
      });
    }
    if (p === '/api/settings' && req.method === 'POST') {
      if (!admin) return forbid();
      const b = await readJson(req);
      const s = store.getSettings();
      // a blank or masked box keeps what's saved (browsers sometimes blank out key boxes on their own)
      const keep = (oldV, newV) => (newV === undefined || newV === null || String(newV).trim() === '' || (typeof newV === 'string' && newV.includes('•••••')) ? oldV : String(newV).trim());
      if (b.graphVersion && /^v\d+\.\d+$/.test(b.graphVersion.trim())) s.graphVersion = b.graphVersion.trim();
      if (b.linkedin && typeof b.linkedin.pages === 'boolean') s.linkedin.pages = b.linkedin.pages;
      if (b.tiktok && typeof b.tiktok.stats === 'boolean') s.tiktok.stats = b.tiktok.stats;
      for (const [group, fields] of Object.entries({ google: ['clientId', 'clientSecret'], tiktok: ['clientKey', 'clientSecret'], meta: ['appId', 'appSecret', 'configId'], linkedin: ['clientId', 'clientSecret'], threads: ['appId', 'appSecret'], x: ['clientId', 'clientSecret'] })) {
        if (!b[group]) continue;
        for (const f of fields) s[group][f] = keep(s[group][f], b[group][f]);
      }
      store.saveSettings(s);
      return send(res, 200, { ok: true });
    }
    // ---- phone notifications ----
    if (p === '/api/notify' && req.method === 'GET') {
      if (!admin) return forbid();
      return send(res, 200, notify.config(store.getSettings()));
    }
    if (p === '/api/notify' && req.method === 'POST') {
      if (!admin) return forbid();
      const b = await readJson(req);
      const s = store.getSettings();
      const n = notify.config(s);
      if (b.newTopic || !n.topic) n.topic = notify.newTopic();
      if (typeof b.enabled === 'boolean') n.enabled = b.enabled;
      if (typeof b.hideCaptions === 'boolean') n.hideCaptions = b.hideCaptions;
      if (b.server && /^https?:\/\/[^\s]+$/.test(b.server)) n.server = String(b.server).replace(/\/+$/, '');
      if (b.events) for (const k of Object.keys(n.events)) if (typeof b.events[k] === 'boolean') n.events[k] = b.events[k];
      s.notify = n; store.saveSettings(s);
      return send(res, 200, n);
    }
    if (p === '/api/notify/test' && req.method === 'POST') {
      if (!admin) return forbid();
      const r = (await notify.send(store.getSettings(), 'test', {})) || { ok: false };
      if (r.ok) { const s = store.getSettings(); s.notify = { ...notify.config(s), tested: true, enabled: true }; store.saveSettings(s); }
      return send(res, 200, r);
    }


    // ---- TikTok creator info (shown on the posting screen, per TikTok's rules) ----
    if (p === '/api/tiktok/creator' && req.method === 'GET') {
      const clientId = url.searchParams.get('clientId');
      if (!ownsClient(user, clientId)) return forbid();
      const t = store.getTokens()[clientId] || {};
      if (!t.tiktok) return send(res, 400, { error: 'TikTok isn\'t connected for this brand.' });
      try {
        const saveTokens = (key, value) => { const all = store.getTokens(); all[clientId] = all[clientId] || {}; all[clientId][key] = value; store.saveTokens(all); };
        const info = await platforms.tiktokCreatorInfo({ settings: settingsNow(), clientTokens: t, saveTokens });
        return send(res, 200, {
          nickname: info.creator_nickname || t.tiktok.displayName, username: info.creator_username || null, avatar: info.creator_avatar_url || null,
          privacyOptions: info.privacy_level_options || [], commentDisabled: !!info.comment_disabled, duetDisabled: !!info.duet_disabled, stitchDisabled: !!info.stitch_disabled,
          maxDuration: info.max_video_post_duration_sec || null,
        });
      } catch (e) { return send(res, 200, { error: e.message }); }
    }
    // ---- library ----
    if (p === '/api/library' && req.method === 'GET') return send(res, 200, store.getLibrary(user.id));
    if (p === '/api/library' && req.method === 'POST') {
      const b = await readJson(req);
      const clean = arr => (Array.isArray(arr) ? arr : []).slice(0, 200);
      const lib = {
        hashtagGroups: clean(b.hashtagGroups).map(g => ({ name: String(g.name || '').slice(0, 60), tags: (Array.isArray(g.tags) ? g.tags : []).slice(0, 60).map(t => String(t).slice(0, 100)), clientId: String(g.clientId || '').slice(0, 64) })),
        templates: clean(b.templates).map(t => ({ name: String(t.name || '').slice(0, 60), text: String(t.text || '').slice(0, 5000) })),
      };
      store.saveLibrary(user.id, lib);
      return send(res, 200, lib);
    }

    // ---- OAuth ----
    const authStart = p.match(/^\/auth\/(youtube|tiktok|meta|linkedin|threads|x)\/start$/);
    if (authStart && req.method === 'GET') {
      const platform = authStart[1];
      const clientId = url.searchParams.get('client');
      if (!ownsClient(user, clientId)) return send(res, 400, page('Unknown account', 'Pick one of your brands first.', false));
      const state = crypto.randomBytes(16).toString('hex');
      const codeVerifier = crypto.randomBytes(48).toString('base64url');
      const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest(platform === 'x' ? 'base64url' : 'hex'); // TikTok desktop PKCE uses hex
      oauthStates.set(state, { clientId, userId: user.id, platform, created: Date.now(), codeVerifier });
      try { res.writeHead(302, { Location: platforms.authUrl(platform, settingsNow(), state, (platform === 'tiktok' && !HOSTED) || platform === 'x' ? { codeChallenge } : {}) }); return res.end(); }
      catch (e) { return send(res, 400, page('Setup needed', escapeHtml(e.message), false)); }
    }
    if ((p === '/auth/callback' || p === '/auth/callback/') && req.method === 'GET') {
      const state = url.searchParams.get('state');
      const entry = oauthStates.get(state);
      if (!entry || Date.now() - entry.created > 15 * 60 * 1000 || entry.userId !== user.id) return send(res, 400, page('Login expired', 'That login link expired or was already used. Click Connect again.', false));
      oauthStates.delete(state);
      const err = url.searchParams.get('error_description') || url.searchParams.get('error');
      if (err) return send(res, 400, page('Login cancelled', escapeHtml(err), false));
      const result = await platforms.exchangeCode(entry.platform, settingsNow(), url.searchParams.get('code'), (entry.platform === 'tiktok' && !HOSTED) || entry.platform === 'x' ? { codeVerifier: entry.codeVerifier } : {});
      // members: one Facebook Page (and its Instagram) only
      const t = store.getTokens();
      t[entry.clientId] = t[entry.clientId] || {};
      t[entry.clientId][entry.platform] = result;
      store.saveTokens(t);
      const label = { youtube: 'YouTube', tiktok: 'TikTok', meta: 'Facebook + Instagram', linkedin: 'LinkedIn', threads: 'Threads', x: 'X' }[entry.platform];
      return send(res, 200, page(`${label} connected`, 'You can close this tab.'));
    }

    // ---- media ----
    if (p === '/api/media' && req.method === 'PUT') {
      const kind = ['cover', 'photo'].includes(url.searchParams.get('kind')) ? url.searchParams.get('kind') : 'video';
      const name = (url.searchParams.get('name') || 'file').replace(/[^\w.\-]+/g, '_').slice(-80);
      let ext = path.extname(name).toLowerCase();
      if (kind !== 'video') ext = '.jpg'; else if (!['.mp4', '.mov', '.m4v'].includes(ext)) ext = '.mp4';
      const limit = kind === 'video' ? MAX_UPLOAD : 30 * 1048576;
      if (Number(req.headers['content-length'] || 0) > limit) return send(res, 413, { error: `That file is bigger than this Hub allows (${Math.round(limit / 1048576)} MB).` });
      const id = `${kind}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}${ext}`;
      const dest = uploadPath(id);
      const out = fs.createWriteStream(dest);
      const hash = crypto.createHash('sha256');
      let size = 0, aborted = false;
      req.on('data', c => {
        size += c.length; hash.update(c);
        if (size > limit && !aborted) { aborted = true; req.unpipe(out); out.destroy(); fs.rm(dest, () => {}); send(res, 413, { error: 'File too large.' }); req.destroy(); }
      });
      req.pipe(out);
      out.on('finish', () => { if (aborted) return; writeMeta(id, { owner: user.id }); send(res, 200, { id, size, sha256: hash.digest('hex'), name }); });
      out.on('error', e => { if (!aborted) send(res, 500, { error: e.message }); });
      return;
    }
    if (p.startsWith('/media/') && req.method === 'GET') {
      const id = p.slice(7);
      if (!/^(cover|photo)_/.test(id) || !ownsUpload(user, id)) return send(res, 404, 'Not found');
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=86400', ...SECURITY_HEADERS });
      return fs.createReadStream(uploadPath(id)).pipe(res);
    }
    if (p === '/api/rotate' && req.method === 'POST') {
      const { videoId, rotation } = await readJson(req);
      if (!ownsUpload(user, videoId)) return send(res, 400, { error: 'Video not found' });
      const f = uploadPath(videoId);
      const meta = readMeta(videoId);
      if (meta.originalRotation === undefined) { meta.originalRotation = await mp4rotate.getRotation(f); writeMeta(videoId, meta); }
      const applied = await mp4rotate.setRotation(f, meta.originalRotation + Number(rotation || 0));
      return send(res, 200, { ok: true, applied });
    }

    // ---- publish / schedule ----
    if (p === '/api/publish' && req.method === 'POST') {
      const b = await readJson(req);
      b.postType = ['photo', 'text'].includes(b.postType) ? b.postType : 'video';
      if (b.postType === 'video' && !ownsUpload(user, b.videoId)) return send(res, 400, { error: 'Video not found — add the video again.' });
      if (b.postType === 'photo') {
        b.photoIds = (Array.isArray(b.photoIds) ? b.photoIds : []).filter(id => /^photo_/.test(String(id)) && ownsUpload(user, id)).slice(0, 20);
        if (!b.photoIds.length) return send(res, 400, { error: 'Photos not found — add them again.' });
      }
      const NO = { photo: ['youtube', 'tiktok'], text: ['youtube', 'tiktok', 'instagram'] }[b.postType] || [];
      for (const k of ['coverId', 'coverFrameId', 'coverImageId']) if (b[k] && !ownsUpload(user, b[k])) b[k] = null;
      b.targets = (b.targets || []).filter(t => ownsClient(user, t.clientId) && PLATFORM_IDS.includes(t.platform) && !NO.includes(t.platform));
      { const cl = store.getClients(); b.targets = b.targets.filter(t => !((cl.find(c => c.id === t.clientId) || {}).off || []).includes(t.platform)); }
      const seen = new Set(); b.targets = b.targets.filter(t => { const k = t.clientId + t.platform; if (seen.has(k)) return false; seen.add(k); return true; });
      if (!b.targets.length) return send(res, 400, { error: 'Pick at least one account to post to.' });
      if (b.scheduleAt && Number(b.scheduleAt) > Date.now() + 30000) {
        const clients = store.getClients();
        const q = store.getQueue();
        const item = {
          id: crypto.randomUUID(), ownerId: user.id, runAt: Number(b.scheduleAt), created: Date.now(),
          caption: (b.captions && Object.values(b.captions)[0]) || b.caption || '', coverId: b.coverId || null,
          targets: b.targets.map(t => ({ ...t, clientName: (clients.find(c => c.id === t.clientId) || {}).name || 'Account' })), payload: b,
        };
        q.push(item); q.sort((x, y) => x.runAt - y.runAt); store.saveQueue(q);
        return send(res, 200, { scheduled: true, id: item.id, runAt: item.runAt });
      }
      return send(res, 200, { jobId: startJob(user.id, b).id });
    }
    const jobMatch = p.match(/^\/api\/jobs\/([\w-]+)$/);
    if (jobMatch && req.method === 'GET') {
      const job = liveJobs.get(jobMatch[1]) || store.getHistory().find(h => h.id === jobMatch[1]);
      return job && job.ownerId === user.id ? send(res, 200, summarize(job)) : send(res, 404, { error: 'Not found' });
    }
    if (p === '/api/queue' && req.method === 'GET') {
      return send(res, 200, {
        scheduled: store.getQueue().filter(i => i.ownerId === user.id).map(({ payload, ...rest }) => rest),
        history: store.getHistory().filter(h => h.ownerId === user.id).slice(0, 300).map(h => liveJobs.has(h.id) ? summarize(liveJobs.get(h.id)) : h),
      });
    }
    if (p === '/api/queue' && req.method === 'POST') {
      const { action, id, runAt } = await readJson(req);
      const q = store.getQueue();
      const item = q.find(i => i.id === id && i.ownerId === user.id);
      if (!item) return send(res, 404, { error: 'Not found' });
      if (action === 'reschedule') {
        if (!(Number(runAt) > Date.now() + 30000)) return send(res, 400, { error: 'Pick a time in the future.' });
        item.runAt = Number(runAt); q.sort((x, y) => x.runAt - y.runAt); store.saveQueue(q); return send(res, 200, { ok: true });
      }
      store.saveQueue(q.filter(i => i.id !== id));
      if (action === 'now') return send(res, 200, { jobId: startJob(user.id, item.payload).id });
      return send(res, 200, { ok: true });
    }
    if (p === '/api/history/clear' && req.method === 'POST') { store.saveHistory(store.getHistory().filter(h => h.ownerId !== user.id)); return send(res, 200, { ok: true }); }

    return send(res, 404, { error: 'Not found' });
  } catch (e) {
    console.error(e);
    if (!res.headersSent) {
      if (p.startsWith('/auth/')) return send(res, 500, page('Something went wrong', escapeHtml(e.message), false));
      return send(res, 500, { error: e.message });
    }
  }
}

const server = http.createServer(handle);
server.requestTimeout = 0; // allow very large uploads
server.headersTimeout = 60000;
server.on('error', e => {
  if (e.code === 'EADDRINUSE') { console.log(`\n  OIM SOCIAL HUB is already running — open http://localhost:${PORT}\n`); process.exit(0); }
  throw e;
});
server.listen(PORT, HOST, () => {
  // The update tools use this to restart a Hub that runs in the background.
  try { fs.writeFileSync(path.join(store.DATA_DIR || path.join(__dirname, 'data'), 'hub.pid'), String(process.pid)); } catch {}
  console.log('\n  OIM SOCIAL HUB is running');
  console.log(`  Open:  ${BASE_URL}\n`);
  if (!HOSTED) console.log('  Leave this window open while you post (and for scheduled posts). Press Ctrl+C to stop.\n');
});
