// OIM Social Hub — local server
// Runs on your own computer. No npm install needed: Node 18+ only.
// Your original video file is sent byte-for-byte to each platform — nothing is re-encoded here.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');
const platforms = require('./lib/platforms');
const store = require('./lib/store');

const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOAD_DIR = path.join(store.DATA_DIR, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const settings = store.getSettings();
const PORT = Number(process.env.PORT || settings.port || 5757);

// Clean up copies older than 7 days (these are just the local copies the portal made).
try {
  const week = 7 * 24 * 3600 * 1000;
  for (const f of fs.readdirSync(UPLOAD_DIR)) {
    const p = path.join(UPLOAD_DIR, f);
    if (Date.now() - fs.statSync(p).mtimeMs > week) fs.unlinkSync(p);
  }
} catch {}

const oauthStates = new Map(); // state -> { clientId, platform, created }
const jobs = new Map();        // jobId -> job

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
function page(title, msg, ok = true) {
  return `<!doctype html><meta charset="utf-8"><title>${title}</title>
  <body style="font-family:system-ui;background:#f7fafb;color:#14212b;display:grid;place-items:center;height:100vh;margin:0">
  <div style="text-align:center;max-width:520px"><div style="font-size:48px">${ok ? '✅' : '⚠️'}</div><h2>${title}</h2><p style="opacity:.8">${msg}</p>
  <p><a style="color:#2a9aa7" href="/">Back to the portal</a></p></div>
  <script>try{window.opener&&window.opener.postMessage('oim-auth-done','*');${ok ? 'setTimeout(()=>window.close(),1500)' : ''}}catch(e){}</script></body>`;
}
function publicState() {
  const s = store.getSettings();
  const tokens = store.getTokens();
  const clients = store.getClients().map(c => {
    const t = tokens[c.id] || {};
    const meta = t.meta;
    const page = meta && meta.pages && (meta.pages.find(p => p.id === meta.selectedPageId) || meta.pages[0]);
    return {
      ...c,
      connections: {
        youtube: t.youtube ? { connected: true, name: t.youtube.channelTitle || 'YouTube channel' } : { connected: false },
        tiktok: t.tiktok ? { connected: true, name: t.tiktok.displayName || 'TikTok account' } : { connected: false },
        facebook: page ? { connected: true, name: page.name } : { connected: false },
        instagram: page && page.ig ? { connected: true, name: '@' + (page.ig.username || page.ig.id) } : { connected: false, reason: page ? 'No Instagram Business/Creator account linked to this Facebook Page' : undefined },
      },
      metaPages: meta && meta.pages ? meta.pages.map(p => ({ id: p.id, name: p.name, ig: p.ig ? p.ig.username : null })) : [],
      selectedPageId: page ? page.id : null,
    };
  });
  return {
    clients,
    configured: {
      youtube: !!(s.google.clientId && s.google.clientSecret),
      tiktok: !!(s.tiktok.clientKey && s.tiktok.clientSecret),
      meta: !!(s.meta.appId && s.meta.appSecret),
    },
    redirectUri: s.redirectUri,
  };
}

// ---------- routes ----------
async function handle(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const p = url.pathname;

  try {
    // ---- state / clients ----
    if (p === '/api/state' && req.method === 'GET') return send(res, 200, publicState());

    if (p === '/api/clients' && req.method === 'POST') {
      const body = await readJson(req);
      const clients = store.getClients();
      if (body.action === 'add') clients.push({ id: crypto.randomUUID().slice(0, 8), name: body.name || 'New client', color: body.color || '#7dd3fc' });
      if (body.action === 'rename') { const c = clients.find(c => c.id === body.id); if (c) { c.name = body.name || c.name; if (body.color) c.color = body.color; } }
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
      if (t[clientId]) {
        const key = platform === 'facebook' || platform === 'instagram' ? 'meta' : platform;
        delete t[clientId][key];
        store.saveTokens(t);
      }
      return send(res, 200, publicState());
    }

    if (p === '/api/select-page' && req.method === 'POST') {
      const { clientId, pageId } = await readJson(req);
      const t = store.getTokens();
      if (t[clientId] && t[clientId].meta) { t[clientId].meta.selectedPageId = pageId; store.saveTokens(t); }
      return send(res, 200, publicState());
    }

    // ---- settings ----
    if (p === '/api/settings' && req.method === 'GET') {
      const s = store.getSettings();
      const mask = v => (v ? v.slice(0, 4) + '•••••' : '');
      return send(res, 200, {
        redirectUri: s.redirectUri, graphVersion: s.graphVersion,
        google: { clientId: s.google.clientId, clientSecret: mask(s.google.clientSecret) },
        tiktok: { clientKey: s.tiktok.clientKey, clientSecret: mask(s.tiktok.clientSecret) },
        meta: { appId: s.meta.appId, appSecret: mask(s.meta.appSecret) },
      });
    }
    if (p === '/api/settings' && req.method === 'POST') {
      const body = await readJson(req);
      const s = store.getSettings();
      const keep = (oldV, newV) => (newV === undefined || (typeof newV === 'string' && newV.includes('•••••')) ? oldV : String(newV).trim());
      if (body.redirectUri !== undefined) s.redirectUri = String(body.redirectUri).trim() || s.redirectUri;
      if (body.graphVersion) s.graphVersion = String(body.graphVersion).trim();
      for (const [group, fields] of Object.entries({ google: ['clientId', 'clientSecret'], tiktok: ['clientKey', 'clientSecret'], meta: ['appId', 'appSecret'] })) {
        if (!body[group]) continue;
        for (const f of fields) s[group][f] = keep(s[group][f], body[group][f]);
      }
      store.saveSettings(s);
      return send(res, 200, { ok: true });
    }

    // ---- OAuth ----
    const authStart = p.match(/^\/auth\/(youtube|tiktok|meta)\/start$/);
    if (authStart && req.method === 'GET') {
      const platform = authStart[1];
      const clientId = url.searchParams.get('client');
      if (!store.getClients().find(c => c.id === clientId)) return send(res, 400, page('Unknown client', 'Pick a client first.', false));
      const state = crypto.randomBytes(16).toString('hex');
      oauthStates.set(state, { clientId, platform, created: Date.now() });
      try {
        const authUrl = platforms.authUrl(platform, store.getSettings(), state);
        res.writeHead(302, { Location: authUrl }); return res.end();
      } catch (e) { return send(res, 400, page('Setup needed', e.message, false)); }
    }

    if (p === '/auth/callback' && req.method === 'GET') {
      const state = url.searchParams.get('state');
      const entry = oauthStates.get(state);
      if (!entry || Date.now() - entry.created > 15 * 60 * 1000) return send(res, 400, page('Login expired', 'That login link expired or was already used. Click Connect again.', false));
      oauthStates.delete(state);
      const err = url.searchParams.get('error_description') || url.searchParams.get('error');
      if (err) return send(res, 400, page('Login cancelled', String(err), false));
      const code = url.searchParams.get('code');
      const result = await platforms.exchangeCode(entry.platform, store.getSettings(), code);
      const t = store.getTokens();
      t[entry.clientId] = t[entry.clientId] || {};
      t[entry.clientId][entry.platform] = result;
      store.saveTokens(t);
      const client = store.getClients().find(c => c.id === entry.clientId);
      const label = { youtube: 'YouTube', tiktok: 'TikTok', meta: 'Facebook + Instagram' }[entry.platform];
      return send(res, 200, page(`${label} connected`, `Connected for ${client ? client.name : 'client'}. You can close this tab.`));
    }

    // ---- media upload (browser -> this computer, byte-for-byte) ----
    if (p === '/api/media' && req.method === 'PUT') {
      const kind = url.searchParams.get('kind') === 'cover' ? 'cover' : 'video';
      const name = (url.searchParams.get('name') || 'file').replace(/[^\w.\-]+/g, '_').slice(-80);
      const ext = path.extname(name).toLowerCase() || (kind === 'cover' ? '.jpg' : '.mp4');
      const id = `${kind}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}${ext}`;
      const dest = path.join(UPLOAD_DIR, id);
      const out = fs.createWriteStream(dest);
      const hash = crypto.createHash('sha256');
      let size = 0;
      req.on('data', c => { size += c.length; hash.update(c); });
      req.pipe(out);
      out.on('finish', () => send(res, 200, { id, size, sha256: hash.digest('hex'), name, mime: req.headers['content-type'] || '' }));
      out.on('error', e => send(res, 500, { error: e.message }));
      return;
    }

    // ---- publish ----
    if (p === '/api/publish' && req.method === 'POST') {
      const body = await readJson(req);
      const videoPath = path.join(UPLOAD_DIR, path.basename(body.videoId || ''));
      if (!body.videoId || !fs.existsSync(videoPath)) return send(res, 400, { error: 'Video not found — add the video again.' });
      const coverPath = body.coverId ? path.join(UPLOAD_DIR, path.basename(body.coverId)) : null;
      const clients = store.getClients();
      const job = {
        id: crypto.randomUUID(),
        created: Date.now(),
        targets: (body.targets || []).map(t => ({
          clientId: t.clientId,
          clientName: (clients.find(c => c.id === t.clientId) || {}).name || t.clientId,
          platform: t.platform,
          status: 'queued', progress: 0, message: 'Waiting…', warnings: [], url: null,
        })),
      };
      if (!job.targets.length) return send(res, 400, { error: 'Pick at least one account to post to.' });
      jobs.set(job.id, job);
      runJob(job, {
        videoPath,
        videoMime: body.videoMime || 'video/mp4',
        videoSize: fs.statSync(videoPath).size,
        coverPath: coverPath && fs.existsSync(coverPath) ? coverPath : null,
        coverFrameMs: Math.max(0, Math.round(Number(body.coverFrameMs) || 0)),
        coverSource: body.coverSource || 'frame',
        caption: body.caption || '',
        captions: body.captions || {},
        title: body.title || '',
        options: body.options || {},
        orientation: body.orientation || 'vertical',
      });
      return send(res, 200, { jobId: job.id });
    }

    const jobMatch = p.match(/^\/api\/jobs\/([\w-]+)$/);
    if (jobMatch && req.method === 'GET') {
      const job = jobs.get(jobMatch[1]);
      return job ? send(res, 200, job) : send(res, 404, { error: 'Job not found' });
    }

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
function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

async function runJob(job, media) {
  const queue = [...job.targets];
  const workers = Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const target = queue.shift();
      const update = patch => Object.assign(target, patch);
      update({ status: 'uploading', message: 'Starting…' });
      try {
        const tokens = store.getTokens();
        const clientTokens = tokens[target.clientId] || {};
        const saveTokens = (key, value) => { const t = store.getTokens(); t[target.clientId] = t[target.clientId] || {}; t[target.clientId][key] = value; store.saveTokens(t); };
        const result = await platforms.publish(target.platform, {
          settings: store.getSettings(), clientTokens, saveTokens, media, update,
          warn: w => target.warnings.push(w),
        });
        update({ status: 'done', progress: 100, message: result.message || 'Posted', url: result.url || null });
      } catch (e) {
        console.error(`[${target.clientName} / ${target.platform}]`, e);
        update({ status: 'error', message: e.message || String(e) });
      }
    }
  });
  await Promise.all(workers);
  job.finished = Date.now();
}

const server = http.createServer(handle);
server.requestTimeout = 0; // allow very large local uploads
server.listen(PORT, '127.0.0.1', () => {
  console.log('\n  OIM Social Hub is running');
  console.log(`  Open:  http://localhost:${PORT}\n`);
  console.log('  Leave this window open while you post. Press Ctrl+C to stop.\n');
});
