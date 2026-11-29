// OIM Social Hub — local server
// Runs on your own computer. No npm install needed: Node 18+ only.
// Your original video file is sent byte-for-byte to each platform — nothing is re-encoded here.

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');
const platforms = require('./lib/platforms');
const store = require('./lib/store');
const mp4rotate = require('./lib/mp4rotate');

const PUBLIC_DIR = path.join(__dirname, 'public');
const RELAY_FILE = path.join(__dirname, 'upload-to-your-website', 'oauth', 'index.html');
const UPLOAD_DIR = path.join(store.DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const settings = store.getSettings();
const PORT = Number(process.env.PORT || settings.port || 5757);

const oauthStates = new Map(); // state -> { clientId, platform, created }
const liveJobs = new Map();    // jobId -> job (running or recent)

// ---------- cleanup: local copies older than 7 days, unless a scheduled post still needs them ----------
function cleanupUploads() {
  try {
    const keep = new Set(store.getQueue().flatMap(q => [q.payload.videoId, q.payload.coverId]).filter(Boolean));
    const week = 7 * 24 * 3600 * 1000;
    for (const f of fs.readdirSync(UPLOAD_DIR)) {
      const base = f.replace(/\.meta\.json$/, '');
      if (keep.has(base)) continue;
      const p = path.join(UPLOAD_DIR, f);
      if (Date.now() - fs.statSync(p).mtimeMs > week) fs.unlinkSync(p);
    }
  } catch {}
}
cleanupUploads();

// ---------- helpers ----------
function send(res, status, body, headers = {}) {
  const isObj = typeof body === 'object' && !Buffer.isBuffer(body);
  res.writeHead(status, { 'Content-Type': isObj ? 'application/json' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(isObj ? JSON.stringify(body) : body);
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
function serveStatic(req, res, pathname) {
  const rel = pathname === '/' ? '/index.html' : pathname;
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, 'Not found');
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}
function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function page(title, msg, ok = true) {
  return `<!doctype html><meta charset="utf-8"><title>${title}</title><link rel="icon" href="/favicon.png">
  <body style="font-family:system-ui;background:#f7fafb;color:#14212b;display:grid;place-items:center;height:100vh;margin:0">
  <div style="text-align:center;max-width:520px;background:#fff;border:1px solid #e3e9ee;border-radius:18px;padding:36px 30px;box-shadow:0 10px 40px rgba(20,33,43,.08)">
  <img src="/logo.png" alt="" style="width:64px;height:64px;display:block;margin:0 auto 12px">
  <div style="font-weight:800;letter-spacing:1.4px;font-size:13px;color:#2a9aa7;margin-bottom:14px">OIM SOCIAL HUB</div>
  <div style="width:44px;height:44px;border-radius:50%;margin:0 auto 6px;display:grid;place-items:center;font-size:22px;color:#fff;background:${ok ? '#3DBCCA' : '#d93636'}">${ok ? '✓' : '!'}</div>
  <h2 style="margin:6px 0">${title}</h2><p style="color:#6b7a88">${msg}</p>
  <p><a style="color:#2a9aa7;font-weight:600" href="/">Back to OIM Social Hub</a></p></div>
  <script>try{window.opener&&window.opener.postMessage('oim-auth-done','*');${ok ? 'setTimeout(()=>window.close(),1500)' : ''}}catch(e){}</script></body>`;
}
function uploadPath(id) { return id ? path.join(UPLOAD_DIR, path.basename(id)) : null; }
function readMeta(id) { try { return JSON.parse(fs.readFileSync(uploadPath(id) + '.meta.json', 'utf8')); } catch { return {}; } }
function writeMeta(id, m) { fs.writeFileSync(uploadPath(id) + '.meta.json', JSON.stringify(m)); }

function publicState() {
  const tokens = store.getTokens();
  const s = store.getSettings();
  const clients = store.getClients().map(c => {
    const t = tokens[c.id] || {};
    const meta = t.meta;
    const pg = meta && meta.pages && (meta.pages.find(p => p.id === meta.selectedPageId) || meta.pages[0]);
    return {
      ...c,
      connections: {
        youtube: t.youtube ? { connected: true, name: t.youtube.channelTitle || 'YouTube channel' } : { connected: false },
        tiktok: t.tiktok ? { connected: true, name: t.tiktok.displayName || 'TikTok account' } : { connected: false },
        facebook: pg ? { connected: true, name: pg.name } : { connected: false },
        instagram: pg && pg.ig ? { connected: true, name: pg.ig.username || pg.ig.id } : { connected: false },
      },
      metaPages: meta && meta.pages ? meta.pages.map(p => ({ id: p.id, name: p.name, ig: p.ig ? p.ig.username : null })) : [],
      selectedPageId: pg ? pg.id : null,
    };
  });
  return {
    clients,
    configured: { youtube: !!(s.google.clientId && s.google.clientSecret), tiktok: !!(s.tiktok.clientKey && s.tiktok.clientSecret), meta: !!(s.meta.appId && s.meta.appSecret) },
    redirectUri: s.redirectUri,
    relayChecked: !!s.relayChecked,
    port: PORT,
  };
}

// ---------- jobs, queue & history ----------
function summarize(job) {
  return { id: job.id, created: job.created, finished: job.finished || null, scheduledFor: job.scheduledFor || null, caption: job.caption, coverId: job.coverId, targets: job.targets };
}
let saveTimer = null;
function persistHistory(job) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const hist = store.getHistory().filter(h => h.id !== job.id);
    hist.unshift(summarize(job));
    store.saveHistory(hist.slice(0, 300));
  }, 300);
}

function startJob(payload, { scheduledFor } = {}) {
  const videoPath = uploadPath(payload.videoId);
  if (!payload.videoId || !fs.existsSync(videoPath)) throw new Error('Video not found — add the video again.');
  const coverPath = uploadPath(payload.coverId);
  const clients = store.getClients();
  const job = {
    id: crypto.randomUUID(), created: Date.now(), scheduledFor: scheduledFor || null,
    caption: (payload.captions && Object.values(payload.captions)[0]) || payload.caption || '',
    coverId: payload.coverId || null,
    targets: (payload.targets || []).map(t => ({
      clientId: t.clientId, clientName: (clients.find(c => c.id === t.clientId) || {}).name || t.clientId,
      platform: t.platform, status: 'queued', progress: 0, message: 'Waiting…', warnings: [], url: null,
    })),
  };
  if (!job.targets.length) throw new Error('Pick at least one account to post to.');
  liveJobs.set(job.id, job);
  persistHistory(job);
  runJob(job, {
    videoPath, videoMime: payload.videoMime || 'video/mp4', videoSize: fs.statSync(videoPath).size,
    coverPath: coverPath && fs.existsSync(coverPath) ? coverPath : null,
    coverFrameMs: Math.max(0, Math.round(Number(payload.coverFrameMs) || 0)),
    coverSource: payload.coverSource || 'frame',
    caption: payload.caption || '', captions: payload.captions || {}, title: payload.title || '',
    options: payload.options || {}, orientation: payload.orientation || 'vertical', duration: Number(payload.duration) || 0,
  });
  return job;
}

async function runJob(job, media) {
  const queue = [...job.targets];
  const workers = Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const target = queue.shift();
      const update = p => { Object.assign(target, p); persistHistory(job); };
      update({ status: 'uploading', message: 'Starting…' });
      try {
        const clientTokens = store.getTokens()[target.clientId] || {};
        const saveTokens = (key, value) => { const t = store.getTokens(); t[target.clientId] = t[target.clientId] || {}; t[target.clientId][key] = value; store.saveTokens(t); };
        const result = await platforms.publish(target.platform, {
          settings: store.getSettings(), clientTokens, saveTokens, media, update, warn: w => target.warnings.push(w),
        });
        update({ status: 'done', progress: 100, message: result.message || 'Posted', url: result.url || null });
      } catch (e) {
        console.error(`[${target.clientName} / ${target.platform}]`, e.message);
        const net = /ENOTFOUND|ECONNRESET|ETIMEDOUT|EAI_AGAIN|ECONNREFUSED|socket hang up/i.test(e.message || '');
        update({ status: 'error', message: net ? 'Couldn\'t reach ' + ({ youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook' }[target.platform]) + ' — check the internet connection and try again.' : (e.message || String(e)) });
      }
    }
  });
  await Promise.all(workers);
  job.finished = Date.now();
  persistHistory(job);
}

// Scheduler: checks every 20 seconds. The Hub must be running at the scheduled time.
setInterval(() => {
  const q = store.getQueue();
  const due = q.filter(i => i.runAt <= Date.now());
  if (!due.length) return;
  store.saveQueue(q.filter(i => i.runAt > Date.now()));
  for (const item of due) {
    try {
      const job = startJob(item.payload, { scheduledFor: item.runAt });
      if (Date.now() - item.runAt > 5 * 60 * 1000) job.targets.forEach(t => t.warnings.push('Posted late — the Hub was closed at the scheduled time.'));
    } catch (e) {
      const hist = store.getHistory();
      hist.unshift({ id: item.id, created: Date.now(), finished: Date.now(), scheduledFor: item.runAt, caption: item.caption, targets: (item.payload.targets || []).map(t => ({ ...t, clientName: t.clientName || t.clientId, status: 'error', message: e.message, warnings: [] })) });
      store.saveHistory(hist);
    }
  }
}, 20000);

function checkUrl(url) {
  return new Promise(resolve => {
    try {
      const u = new URL(url);
      if (u.protocol !== 'https:') return resolve({ ok: false, reason: 'The redirect URL must start with https:// (TikTok requires it).' });
      const req = https.get(u, { headers: { 'User-Agent': 'OIM-Social-Hub' } }, res => {
        let body = ''; res.on('data', c => { if (body.length < 20000) body += c; });
        res.on('end', () => {
          if (res.statusCode >= 300 && res.statusCode < 400) return resolve({ ok: false, reason: `That address redirects to ${res.headers.location}. Use the final address (often with a trailing slash).` });
          if (res.statusCode !== 200) return resolve({ ok: false, reason: `Your site answered ${res.statusCode}. Is the oauth folder uploaded?` });
          resolve(body.includes('OIM Social Hub') ? { ok: true } : { ok: false, reason: 'A page loads there, but it isn\'t the OIM Social Hub relay page.' });
        });
      });
      req.on('error', e => resolve({ ok: false, reason: e.message }));
      req.setTimeout(10000, () => { req.destroy(); resolve({ ok: false, reason: 'Timed out reaching your site.' }); });
    } catch (e) { resolve({ ok: false, reason: 'That doesn\'t look like a full web address.' }); }
  });
}

// ---------- routes ----------
async function handle(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const p = url.pathname;
  try {
    if (p === '/api/state' && req.method === 'GET') return send(res, 200, publicState());

    if (p === '/api/clients' && req.method === 'POST') {
      const body = await readJson(req);
      const clients = store.getClients();
      if (body.action === 'add') clients.push({ id: crypto.randomUUID().slice(0, 8), name: body.name || 'New client', color: body.color || '#3DBCCA' });
      if (body.action === 'rename') { const c = clients.find(c => c.id === body.id); if (c) { if (body.name) c.name = body.name; if (body.color) c.color = body.color; } }
      if (body.action === 'delete') {
        const i = clients.findIndex(c => c.id === body.id); if (i >= 0) clients.splice(i, 1);
        const t = store.getTokens(); delete t[body.id]; store.saveTokens(t);
      }
      store.saveClients(clients);
      return send(res, 200, publicState());
    }
    if (p === '/api/disconnect' && req.method === 'POST') {
      const { clientId, platform } = await readJson(req);
      const t = store.getTokens();
      if (t[clientId]) { delete t[clientId][platform === 'facebook' || platform === 'instagram' ? 'meta' : platform]; store.saveTokens(t); }
      return send(res, 200, publicState());
    }
    if (p === '/api/select-page' && req.method === 'POST') {
      const { clientId, pageId } = await readJson(req);
      const t = store.getTokens();
      if (t[clientId] && t[clientId].meta) { t[clientId].meta.selectedPageId = pageId; store.saveTokens(t); }
      return send(res, 200, publicState());
    }

    // ---- settings / setup ----
    if (p === '/api/settings' && req.method === 'GET') {
      const s = store.getSettings();
      const mask = v => (v ? v.slice(0, 4) + '•••••' : '');
      return send(res, 200, {
        redirectUri: s.redirectUri, graphVersion: s.graphVersion, relayChecked: !!s.relayChecked,
        google: { clientId: s.google.clientId, clientSecret: mask(s.google.clientSecret) },
        tiktok: { clientKey: s.tiktok.clientKey, clientSecret: mask(s.tiktok.clientSecret) },
        meta: { appId: s.meta.appId, appSecret: mask(s.meta.appSecret) },
      });
    }
    if (p === '/api/settings' && req.method === 'POST') {
      const body = await readJson(req);
      const s = store.getSettings();
      const keep = (oldV, newV) => (newV === undefined || (typeof newV === 'string' && newV.includes('•••••')) ? oldV : String(newV).trim());
      if (body.redirectUri !== undefined && String(body.redirectUri).trim() !== s.redirectUri) { s.redirectUri = String(body.redirectUri).trim() || s.redirectUri; s.relayChecked = false; }
      if (body.graphVersion) s.graphVersion = String(body.graphVersion).trim();
      for (const [group, fields] of Object.entries({ google: ['clientId', 'clientSecret'], tiktok: ['clientKey', 'clientSecret'], meta: ['appId', 'appSecret'] })) {
        if (!body[group]) continue;
        for (const f of fields) s[group][f] = keep(s[group][f], body[group][f]);
      }
      store.saveSettings(s);
      return send(res, 200, { ok: true });
    }
    if (p === '/api/check-relay' && req.method === 'POST') {
      const s = store.getSettings();
      const r = await checkUrl(s.redirectUri);
      s.relayChecked = r.ok; store.saveSettings(s);
      return send(res, 200, r);
    }
    if (p === '/download/relay' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Disposition': 'attachment; filename="index.html"' });
      return fs.createReadStream(RELAY_FILE).pipe(res);
    }

    // ---- library (hashtag groups, caption templates) ----
    if (p === '/api/library' && req.method === 'GET') return send(res, 200, store.getLibrary());
    if (p === '/api/library' && req.method === 'POST') {
      const body = await readJson(req);
      const lib = { hashtagGroups: Array.isArray(body.hashtagGroups) ? body.hashtagGroups.slice(0, 200) : [], templates: Array.isArray(body.templates) ? body.templates.slice(0, 200) : [] };
      store.saveLibrary(lib);
      return send(res, 200, lib);
    }

    // ---- OAuth ----
    const authStart = p.match(/^\/auth\/(youtube|tiktok|meta)\/start$/);
    if (authStart && req.method === 'GET') {
      const platform = authStart[1];
      const clientId = url.searchParams.get('client');
      if (!store.getClients().find(c => c.id === clientId)) return send(res, 400, page('Unknown client', 'Pick a client first.', false));
      const state = crypto.randomBytes(16).toString('hex');
      oauthStates.set(state, { clientId, platform, created: Date.now() });
      try { res.writeHead(302, { Location: platforms.authUrl(platform, store.getSettings(), state) }); return res.end(); }
      catch (e) { return send(res, 400, page('Setup needed', escapeHtml(e.message), false)); }
    }
    if (p === '/auth/callback' && req.method === 'GET') {
      const state = url.searchParams.get('state');
      const entry = oauthStates.get(state);
      if (!entry || Date.now() - entry.created > 15 * 60 * 1000) return send(res, 400, page('Login expired', 'That login link expired or was already used. Click Connect again.', false));
      oauthStates.delete(state);
      const err = url.searchParams.get('error_description') || url.searchParams.get('error');
      if (err) return send(res, 400, page('Login cancelled', escapeHtml(err), false));
      const result = await platforms.exchangeCode(entry.platform, store.getSettings(), url.searchParams.get('code'));
      const t = store.getTokens();
      t[entry.clientId] = t[entry.clientId] || {};
      t[entry.clientId][entry.platform] = result;
      store.saveTokens(t);
      const s = store.getSettings(); if (!s.relayChecked && s.redirectUri.startsWith('https')) { s.relayChecked = true; store.saveSettings(s); }
      const client = store.getClients().find(c => c.id === entry.clientId);
      const label = { youtube: 'YouTube', tiktok: 'TikTok', meta: 'Facebook + Instagram' }[entry.platform];
      return send(res, 200, page(`${label} connected`, `Connected for ${escapeHtml(client ? client.name : 'client')}. You can close this tab.`));
    }

    // ---- media (browser -> this computer, byte-for-byte) ----
    if (p === '/api/media' && req.method === 'PUT') {
      const kind = url.searchParams.get('kind') === 'cover' ? 'cover' : 'video';
      const name = (url.searchParams.get('name') || 'file').replace(/[^\w.\-]+/g, '_').slice(-80);
      const ext = path.extname(name).toLowerCase() || (kind === 'cover' ? '.jpg' : '.mp4');
      const id = `${kind}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
      const out = fs.createWriteStream(uploadPath(id));
      const hash = crypto.createHash('sha256');
      let size = 0;
      req.on('data', c => { size += c.length; hash.update(c); });
      req.pipe(out);
      out.on('finish', () => send(res, 200, { id, size, sha256: hash.digest('hex'), name }));
      out.on('error', e => send(res, 500, { error: e.message }));
      return;
    }
    if (p.startsWith('/media/') && req.method === 'GET') {
      const f = uploadPath(p.slice(7));
      if (!f || !fs.existsSync(f) || !path.basename(f).startsWith('cover_')) return send(res, 404, 'Not found');
      res.writeHead(200, { 'Content-Type': 'image/jpeg' }); return fs.createReadStream(f).pipe(res);
    }
    if (p === '/api/rotate' && req.method === 'POST') {
      const { videoId, rotation } = await readJson(req);
      const f = uploadPath(videoId);
      if (!f || !fs.existsSync(f)) return send(res, 400, { error: 'Video not found' });
      const meta = readMeta(videoId);
      if (meta.originalRotation === undefined) { meta.originalRotation = await mp4rotate.getRotation(f); writeMeta(videoId, meta); }
      const applied = await mp4rotate.setRotation(f, meta.originalRotation + Number(rotation || 0));
      return send(res, 200, { ok: true, applied, size: fs.statSync(f).size });
    }

    // ---- publish / schedule ----
    if (p === '/api/publish' && req.method === 'POST') {
      const body = await readJson(req);
      if (body.scheduleAt && Number(body.scheduleAt) > Date.now() + 30000) {
        if (!body.videoId || !fs.existsSync(uploadPath(body.videoId))) return send(res, 400, { error: 'Video not found — add the video again.' });
        if (!(body.targets || []).length) return send(res, 400, { error: 'Pick at least one account to post to.' });
        const clients = store.getClients();
        body.targets = body.targets.map(t => ({ ...t, clientName: (clients.find(c => c.id === t.clientId) || {}).name || t.clientId }));
        const q = store.getQueue();
        const item = { id: crypto.randomUUID(), runAt: Number(body.scheduleAt), created: Date.now(), caption: (body.captions && Object.values(body.captions)[0]) || body.caption || '', coverId: body.coverId || null, targets: body.targets, payload: body };
        q.push(item); q.sort((a, b) => a.runAt - b.runAt); store.saveQueue(q);
        return send(res, 200, { scheduled: true, id: item.id, runAt: item.runAt });
      }
      const job = startJob(body);
      return send(res, 200, { jobId: job.id });
    }
    const jobMatch = p.match(/^\/api\/jobs\/([\w-]+)$/);
    if (jobMatch && req.method === 'GET') {
      const job = liveJobs.get(jobMatch[1]) || store.getHistory().find(h => h.id === jobMatch[1]);
      return job ? send(res, 200, summarize(job)) : send(res, 404, { error: 'Job not found' });
    }
    if (p === '/api/queue' && req.method === 'GET') {
      return send(res, 200, {
        scheduled: store.getQueue().map(({ payload, ...rest }) => rest),
        history: store.getHistory().slice(0, 100).map(h => liveJobs.has(h.id) ? summarize(liveJobs.get(h.id)) : h),
      });
    }
    if (p === '/api/queue' && req.method === 'POST') {
      const { action, id } = await readJson(req);
      const q = store.getQueue();
      const item = q.find(i => i.id === id);
      if (!item) return send(res, 404, { error: 'Not found' });
      store.saveQueue(q.filter(i => i.id !== id));
      if (action === 'now') { const job = startJob(item.payload); return send(res, 200, { jobId: job.id }); }
      return send(res, 200, { ok: true });
    }
    if (p === '/api/history/clear' && req.method === 'POST') { store.saveHistory([]); return send(res, 200, { ok: true }); }

    if (req.method === 'GET') return serveStatic(req, res, p);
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
server.requestTimeout = 0; // allow very large local uploads
server.listen(PORT, '127.0.0.1', () => {
  console.log('\n  OIM Social Hub is running');
  console.log(`  Open:  http://localhost:${PORT}\n`);
  console.log('  Leave this window open while you post (and for scheduled posts). Press Ctrl+C to stop.\n');
});
