// Platform connectors: YouTube, TikTok, Facebook (Pages), Instagram, LinkedIn, Threads and X.
// Every upload sends the ORIGINAL file bytes — no transcoding, no resizing.

const fs = require('fs');
const igcopy = require('./igcopy');
const https = require('https');
const crypto = require('crypto');
const { URL } = require('url');

// ---------- low-level HTTP ----------
// Tests swap in a fake network (hooks.transport) and fast clocks (hooks.sleepScale) — real use never touches these.
const hooks = { transport: null, sleepScale: 1 };
function request(url, { method = 'GET', headers = {}, body, stream, onProgress } = {}) {
  if (hooks.transport) return hooks.transport(url, { method, headers, body, stream, onProgress });
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = https.request({ method, hostname: u.hostname, path: u.pathname + u.search, headers }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        let json = null; try { json = JSON.parse(text); } catch {}
        resolve({ status: res.statusCode, headers: res.headers, text, json });
      });
    });
    req.on('error', reject);
    req.setTimeout(60 * 60 * 1000, () => req.destroy(new Error('Upload timed out')));
    if (stream) {
      let sent = 0;
      stream.on('data', c => { sent += c.length; onProgress && onProgress(sent); });
      stream.on('error', e => { req.destroy(e); reject(e); });
      stream.pipe(req);
    } else {
      if (body) req.write(body);
      req.end();
    }
  });
}
const form = obj => new URLSearchParams(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString();
function multipart(fields, files = []) {
  const boundary = '----oim' + crypto.randomBytes(12).toString('hex');
  const parts = [];
  for (const [k, v] of Object.entries(fields)) {
    if (v === undefined || v === null) continue;
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  }
  for (const f of files) {
    parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${f.name}"; filename="${f.filename}"\r\nContent-Type: ${f.type}\r\n\r\n`));
    parts.push(f.data, Buffer.from('\r\n'));
  }
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return { body: Buffer.concat(parts), contentType: `multipart/form-data; boundary=${boundary}` };
}
async function readSlice(file, start, length) {
  const fh = await fs.promises.open(file, 'r');
  try {
    const buf = Buffer.alloc(length);
    const { bytesRead } = await fh.read(buf, 0, length, start);
    return bytesRead === length ? buf : buf.subarray(0, bytesRead);
  } finally { await fh.close(); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms * hooks.sleepScale));
const FRIENDLY = {
  unaudited_client_can_only_post_to_private_accounts: 'TikTok only lets apps it hasn\'t approved yet post to PRIVATE TikTok accounts. To test now, set the TikTok account to Private (TikTok app → Settings and privacy → Privacy → Private account), post, then switch it back. This goes away once TikTok approves your app.',
  spam_risk_too_many_posts: 'TikTok says this account has posted too many times today. Try again tomorrow.',
  spam_risk_user_banned_from_posting: 'TikTok has blocked this account from posting right now.',
  privacy_level_option_mismatch: 'That TikTok privacy choice isn\'t allowed for this account. Pick one from the list again.',
};
function apiError(label, r) {
  const j = r.json || {};
  const code = j.error && typeof j.error.code === 'string' ? j.error.code : '';
  if (FRIENDLY[code]) return new Error(`${label}: ${FRIENDLY[code]}`);
  const msg = (j.error && (j.error.error_user_msg || j.error.message || j.error.error_description)) ||
    j.error_description || (j.error && typeof j.error === 'string' && j.error) ||
    (j.error && j.error.code && `${j.error.code}`) || r.text.slice(0, 300);
  return new Error(`${label} (${r.status}): ${msg}`);
}
const pct = (done, total, from = 0, to = 100) => Math.round(from + (to - from) * Math.min(1, done / total));
const mb = n => (n / 1048576).toFixed(1) + ' MB';

// ---------- OAuth ----------
const SCOPES = {
  youtube: ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube.readonly'],
  tiktok: ['user.info.basic', 'video.publish'],
  tiktokStats: ['user.info.stats', 'video.list'], // only asked for once TikTok has approved them (Setup switch)
  meta: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts', 'business_management', 'instagram_basic', 'instagram_content_publish', 'instagram_manage_insights', 'read_insights'],
};

function authUrl(platform, s, state, extra = {}) {
  if (platform === 'youtube') {
    if (!s.google.clientId) throw new Error('Add your Google OAuth Client ID in Settings first.');
    return 'https://accounts.google.com/o/oauth2/v2/auth?' + form({
      client_id: s.google.clientId, redirect_uri: s.redirectUri, response_type: 'code',
      scope: SCOPES.youtube.join(' '), access_type: 'offline', prompt: 'consent select_account', include_granted_scopes: 'true', state,
    });
  }
  if (platform === 'tiktok') {
    if (!s.tiktok.clientKey) throw new Error('Add your TikTok Client Key in Settings first.');
    return 'https://www.tiktok.com/v2/auth/authorize/?' + form({
      client_key: s.tiktok.clientKey, scope: [...SCOPES.tiktok, ...(s.tiktok.stats ? SCOPES.tiktokStats : [])].join(','), response_type: 'code', redirect_uri: s.redirectUri, state, disable_auto_auth: 1,
      code_challenge: extra.codeChallenge, code_challenge_method: extra.codeChallenge ? 'S256' : undefined,
    });
  }
  if (platform === 'meta') {
    if (!s.meta.appId) throw new Error('Add your Meta App ID in Settings first.');
    return `https://www.facebook.com/${s.graphVersion}/dialog/oauth?` + form({
      client_id: s.meta.appId, redirect_uri: s.relayUri, state, response_type: 'code',
      // Facebook Login for Business apps use a saved configuration (its permissions live in Meta's dashboard).
      ...(s.meta.configId ? { config_id: s.meta.configId } : { scope: SCOPES.meta.join(','), auth_type: 'rerequest' }),
    });
  }
  if (platform === 'linkedin') {
    if (!s.linkedin.clientId) throw new Error('Add your LinkedIn Client ID in Setup first.');
    return 'https://www.linkedin.com/oauth/v2/authorization?' + form({
      response_type: 'code', client_id: s.linkedin.clientId, redirect_uri: s.relayUri, state,
      scope: ['openid', 'profile', 'w_member_social', ...(s.linkedin.pages ? ['w_organization_social', 'r_organization_admin'] : [])].join(' '),
    });
  }
  if (platform === 'threads') {
    if (!s.threads.appId) throw new Error('Add your Threads App ID in Setup first.');
    return 'https://threads.net/oauth/authorize?' + form({ client_id: s.threads.appId, redirect_uri: s.relayUri, scope: 'threads_basic,threads_content_publish,threads_manage_insights', response_type: 'code', state });
  }
  if (platform === 'x') {
    if (!s.x.clientId) throw new Error('Add your X Client ID in Setup first.');
    return 'https://x.com/i/oauth2/authorize?' + form({
      response_type: 'code', client_id: s.x.clientId, redirect_uri: s.relayUri, state,
      scope: 'tweet.read tweet.write users.read media.write offline.access', code_challenge: extra.codeChallenge, code_challenge_method: 'S256',
    });
  }
  throw new Error('Unknown platform');
}

async function exchangeCode(platform, s, code, extra = {}) {
  if (platform === 'youtube') {
    const r = await request('https://oauth2.googleapis.com/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form({ code, client_id: s.google.clientId, client_secret: s.google.clientSecret, redirect_uri: s.redirectUri, grant_type: 'authorization_code' }),
    });
    if (r.status !== 200) throw apiError('Google login failed', r);
    const tok = { access_token: r.json.access_token, refresh_token: r.json.refresh_token, expires_at: Date.now() + r.json.expires_in * 1000 };
    const ch = await request('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', { headers: { Authorization: `Bearer ${tok.access_token}` } });
    const item = ch.json && ch.json.items && ch.json.items[0];
    tok.channelTitle = item ? item.snippet.title : 'YouTube channel';
    tok.channelId = item ? item.id : null;
    if (!tok.refresh_token) throw new Error('Google did not return a refresh token. Remove the app at myaccount.google.com/permissions and connect again.');
    return tok;
  }
  if (platform === 'tiktok') {
    const r = await request('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Cache-Control': 'no-cache' },
      body: form({ client_key: s.tiktok.clientKey, client_secret: s.tiktok.clientSecret, code, grant_type: 'authorization_code', redirect_uri: s.redirectUri, code_verifier: extra.codeVerifier }),
    });
    if (r.status !== 200 || !r.json.access_token) throw apiError('TikTok login failed', r);
    const tok = {
      access_token: r.json.access_token, refresh_token: r.json.refresh_token, open_id: r.json.open_id,
      expires_at: Date.now() + r.json.expires_in * 1000, refresh_expires_at: Date.now() + (r.json.refresh_expires_in || 0) * 1000,
    };
    const info = await request('https://open.tiktokapis.com/v2/user/info/?fields=display_name,avatar_url', { headers: { Authorization: `Bearer ${tok.access_token}` } });
    tok.displayName = (info.json && info.json.data && info.json.data.user && info.json.data.user.display_name) || 'TikTok account';
    return tok;
  }
  if (platform === 'meta') {
    const g = `https://graph.facebook.com/${s.graphVersion}`;
    const r1 = await request(`${g}/oauth/access_token?` + form({ client_id: s.meta.appId, client_secret: s.meta.appSecret, redirect_uri: s.relayUri, code }));
    if (r1.status !== 200) throw apiError('Facebook login failed', r1);
    // Swap for a long-lived user token so Page tokens don't expire.
    const r2 = await request(`${g}/oauth/access_token?` + form({ grant_type: 'fb_exchange_token', client_id: s.meta.appId, client_secret: s.meta.appSecret, fb_exchange_token: r1.json.access_token }));
    if (r2.status !== 200) throw apiError('Facebook token exchange failed', r2);
    const userToken = r2.json.access_token;
    const pr = await request(`${g}/me/accounts?` + form({ fields: 'id,name,access_token,instagram_business_account{id,username}', limit: 100, access_token: userToken }));
    if (pr.status !== 200) throw apiError('Could not list Facebook Pages', pr);
    const pages = (pr.json.data || []).map(p => ({ id: p.id, name: p.name, access_token: p.access_token, ig: p.instagram_business_account || null }));
    if (!pages.length) throw new Error('No Facebook Pages found on this login. Make sure the login is an admin of the client\'s Page and that you ticked the Page during login.');
    return { userToken, expires_at: r2.json.expires_in ? Date.now() + r2.json.expires_in * 1000 : null, pages, selectedPageId: pages[0].id };
  }
  if (platform === 'linkedin') {
    const r = await request('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form({ grant_type: 'authorization_code', code, redirect_uri: s.relayUri, client_id: s.linkedin.clientId, client_secret: s.linkedin.clientSecret }),
    });
    if (r.status !== 200 || !r.json.access_token) throw apiError('LinkedIn login failed', r);
    const tok = { access_token: r.json.access_token, refresh_token: r.json.refresh_token || null, expires_at: Date.now() + (r.json.expires_in || 5184000) * 1000 };
    const me = await request('https://api.linkedin.com/v2/userinfo', { headers: { Authorization: `Bearer ${tok.access_token}` } });
    if (me.status !== 200) throw apiError('LinkedIn profile lookup failed', me);
    tok.sub = me.json.sub; tok.name = me.json.name || 'LinkedIn profile';
    tok.authors = [{ urn: `urn:li:person:${tok.sub}`, name: tok.name, kind: 'person' }];
    if (s.linkedin.pages) {
      try {
        const acl = await liApi(tok.access_token, 'GET', '/rest/organizationAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED');
        for (const el of (acl.json && acl.json.elements) || []) {
          const id = String(el.organization || '').split(':').pop();
          const org = await liApi(tok.access_token, 'GET', `/rest/organizations/${id}`);
          tok.authors.push({ urn: el.organization, name: (org.json && org.json.localizedName) || 'Company Page', kind: 'org' });
        }
      } catch {}
    }
    tok.authorUrn = (tok.authors.find(a => a.kind === 'org') || tok.authors[0]).urn;
    return tok;
  }
  if (platform === 'threads') {
    const r1 = await request('https://graph.threads.net/oauth/access_token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form({ client_id: s.threads.appId, client_secret: s.threads.appSecret, grant_type: 'authorization_code', redirect_uri: s.relayUri, code }),
    });
    if (r1.status !== 200 || !r1.json.access_token) throw apiError('Threads login failed', r1);
    const r2 = await request('https://graph.threads.net/access_token?' + form({ grant_type: 'th_exchange_token', client_secret: s.threads.appSecret, access_token: r1.json.access_token }));
    if (r2.status !== 200 || !r2.json.access_token) throw apiError('Threads token exchange failed', r2);
    const tok = { access_token: r2.json.access_token, expires_at: Date.now() + (r2.json.expires_in || 5184000) * 1000, user_id: String(r1.json.user_id || '') };
    const me = await request('https://graph.threads.net/v1.0/me?' + form({ fields: 'id,username', access_token: tok.access_token }));
    if (me.status === 200) { tok.user_id = me.json.id; tok.username = me.json.username; }
    return tok;
  }
  if (platform === 'x') {
    const r = await request('https://api.x.com/2/oauth2/token', {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + Buffer.from(`${s.x.clientId}:${s.x.clientSecret}`).toString('base64') },
      body: form({ grant_type: 'authorization_code', code, redirect_uri: s.relayUri, code_verifier: extra.codeVerifier, client_id: s.x.clientId }),
    });
    if (r.status !== 200 || !r.json.access_token) throw apiError('X login failed', r);
    const tok = { access_token: r.json.access_token, refresh_token: r.json.refresh_token, expires_at: Date.now() + (r.json.expires_in || 7200) * 1000 };
    const me = await request('https://api.x.com/2/users/me', { headers: { Authorization: `Bearer ${tok.access_token}` } });
    tok.username = me.json && me.json.data ? me.json.data.username : 'X account';
    tok.user_id = me.json && me.json.data ? me.json.data.id : null;
    return tok;
  }
  throw new Error('Unknown platform');
}

// ---------- token refresh ----------
async function youtubeToken(ctx) {
  const t = ctx.clientTokens.youtube;
  if (!t) throw new Error('YouTube is not connected for this client.');
  if (t.expires_at > Date.now() + 120000) return t.access_token;
  const s = ctx.settings;
  const r = await request('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form({ client_id: s.google.clientId, client_secret: s.google.clientSecret, refresh_token: t.refresh_token, grant_type: 'refresh_token' }),
  });
  if (r.status !== 200) throw apiError('YouTube login expired — click Connect again', r);
  t.access_token = r.json.access_token; t.expires_at = Date.now() + r.json.expires_in * 1000;
  ctx.saveTokens('youtube', t);
  return t.access_token;
}
async function tiktokToken(ctx) {
  const t = ctx.clientTokens.tiktok;
  if (!t) throw new Error('TikTok is not connected for this client.');
  if (t.expires_at > Date.now() + 120000) return t.access_token;
  const s = ctx.settings;
  const r = await request('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form({ client_key: s.tiktok.clientKey, client_secret: s.tiktok.clientSecret, grant_type: 'refresh_token', refresh_token: t.refresh_token }),
  });
  if (r.status !== 200 || !r.json.access_token) throw apiError('TikTok login expired — click Connect again', r);
  Object.assign(t, { access_token: r.json.access_token, refresh_token: r.json.refresh_token || t.refresh_token, expires_at: Date.now() + r.json.expires_in * 1000 });
  ctx.saveTokens('tiktok', t);
  return t.access_token;
}
// ---------- keep logins alive (what Metricool does): refresh every login in the background ----------
// Returns { ok, warn?, message?, changed } for one platform's saved login. Never throws.
async function keepAlive(platform, ctx) {
  const t = ctx.clientTokens[platform], s = ctx.settings, now = Date.now(), DAY = 864e5;
  if (!t) return { ok: true, skipped: true };
  const bad = message => ({ ok: false, message });
  try {
    const due = days => !t.keptAt || t.keptAt < now - days * DAY; // don't renew more often than needed
    if (platform === 'youtube') {
      if (!due(1)) return { ok: true, skipped: true };
      t.expires_at = 0; t.keptAt = now; await youtubeToken(ctx); // a fresh refresh proves the login still works (and keeps it in use)
      return { ok: true };
    }
    if (platform === 'tiktok') {
      if (t.refresh_expires_at && t.refresh_expires_at < now) return bad('The TikTok login expired. Click Reconnect next to TikTok.');
      if (!due(1)) return { ok: true, skipped: true };
      t.expires_at = 0; t.keptAt = now; await tiktokToken(ctx); // also renews TikTok's 1-year refresh token
      return { ok: true };
    }
    if (platform === 'meta') {
      const g = `https://graph.facebook.com/${s.graphVersion}`;
      // Page logins from a long-lived login never expire; your own Facebook login lasts ~60 days, so it's swapped for a fresh one well before then.
      if (t.userToken && (!t.expires_at || t.expires_at < now + 30 * DAY) && (!t.extendedAt || t.extendedAt < now - DAY)) {
        const r = await request(`${g}/oauth/access_token?` + form({ grant_type: 'fb_exchange_token', client_id: s.meta.appId, client_secret: s.meta.appSecret, fb_exchange_token: t.userToken }));
        if (r.status === 200 && r.json.access_token) { t.userToken = r.json.access_token; t.expires_at = r.json.expires_in ? now + r.json.expires_in * 1000 : t.expires_at; t.extendedAt = now; ctx.saveTokens('meta', t); }
      }
      const page = metaPage(ctx);
      const chk = await request(`${g}/${page.id}?` + form({ fields: 'id', access_token: page.access_token }));
      if (chk.status !== 200) return bad('The Facebook + Instagram login stopped working. Click Reconnect next to Facebook + Instagram.');
      if (t.userToken) {
        const me = await request(`${g}/me?` + form({ fields: 'id', access_token: t.userToken }));
        if (me.status !== 200) return bad('The Facebook + Instagram login expired. Click Reconnect next to Facebook + Instagram (Instagram videos need it).');
      }
      if (t.expires_at && t.expires_at < now + 7 * DAY) return { ok: true, warn: true, message: 'Facebook + Instagram login runs out within a week — click Reconnect to renew it.' };
      return { ok: true };
    }
    if (platform === 'threads') {
      if (t.expires_at && t.expires_at < now) return bad('The Threads login expired. Click Reconnect next to Threads.');
      if (!t.refreshedAt || t.refreshedAt < now - 7 * DAY) { // a Threads login can be renewed for another 60 days once it's a day old
        const r = await request('https://graph.threads.net/refresh_access_token?' + form({ grant_type: 'th_refresh_token', access_token: t.access_token }));
        if (r.status === 200 && r.json.access_token) { t.access_token = r.json.access_token; t.expires_at = now + (r.json.expires_in || 5184000) * 1000; t.refreshedAt = now; ctx.saveTokens('threads', t); }
        else if (r.status === 190 || /expired|invalid/i.test(r.text || '')) return bad('The Threads login stopped working. Click Reconnect next to Threads.');
      }
      return { ok: true };
    }
    if (platform === 'x') {
      if (!due(3)) return { ok: true, skipped: true };
      t.expires_at = 0; t.keptAt = now; await xToken(ctx); // X logins last 2 hours but renew themselves with a refresh token that stays good while it's used
      return { ok: true };
    }
    if (platform === 'linkedin') {
      if (t.refresh_token && t.expires_at < now + 14 * DAY) {
        const r = await request('https://www.linkedin.com/oauth/v2/accessToken', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ grant_type: 'refresh_token', refresh_token: t.refresh_token, client_id: s.linkedin.clientId, client_secret: s.linkedin.clientSecret }) });
        if (r.status === 200 && r.json.access_token) { Object.assign(t, { access_token: r.json.access_token, refresh_token: r.json.refresh_token || t.refresh_token, expires_at: now + (r.json.expires_in || 5184000) * 1000 }); ctx.saveTokens('linkedin', t); }
      }
      if (t.expires_at && t.expires_at < now) return bad('The LinkedIn login expired (LinkedIn makes everyone sign in again every 60 days). Click Reconnect next to LinkedIn.');
      if (t.expires_at && t.expires_at < now + 10 * DAY) return { ok: true, warn: true, message: `LinkedIn makes you sign in again every 60 days — this one runs out in ${Math.max(1, Math.round((t.expires_at - now) / DAY))} days. Click Reconnect next to LinkedIn.` };
      return { ok: true };
    }
    return { ok: true, skipped: true };
  } catch (e) {
    if (/ENOTFOUND|ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket|network/i.test(e.message)) return { ok: true, offline: true }; // no internet right now: not a login problem
    return bad(e.message);
  }
}
function metaPage(ctx) {
  const m = ctx.clientTokens.meta;
  if (!m || !m.pages) throw new Error('Facebook/Instagram is not connected for this client.');
  return m.pages.find(p => p.id === m.selectedPageId) || m.pages[0];
}

// ---------- publishers ----------
// Which cover file an app uses: TikTok always a frame; the others follow the per-app pick.
function coverFor(media, pid) {
  const c = media.covers || {}, pick = pid === 'tiktok' ? 'frame' : (media.coverPick || {})[pid];
  if (pick === 'image' && c.image) return { path: c.image, kind: 'image' };
  return c.frame ? { path: c.frame, kind: 'frame' } : null;
}
function captionFor(platform, media) {
  const c = (media.captions && media.captions[platform]) || media.caption || '';
  return c;
}
function ytTags(tags) {
  // YouTube keyword tags: 500 characters total; tags with spaces count their quotes.
  const out = []; let used = 0;
  for (const t of (tags || []).map(t => String(t).replace(/^#/, '').trim()).filter(Boolean)) {
    const cost = t.length + (t.includes(' ') ? 2 : 0) + (out.length ? 1 : 0);
    if (used + cost > 500) break;
    out.push(t); used += cost;
  }
  return out.length ? out : undefined;
}
function titleFrom(media, max) {
  const t = (media.title || media.caption.split('\n')[0] || 'New video').trim();
  return t.length > max ? t.slice(0, max - 1) + '…' : t;
}

async function publishYouTube(ctx) {
  const { media, update, warn } = ctx;
  const token = await youtubeToken(ctx);
  const opts = media.options.youtube || {};
  const description = captionFor('youtube', media).slice(0, 5000);
  const meta = {
    snippet: { title: titleFrom(media, 100).replace(/[<>]/g, ''), description: description.replace(/[<>]/g, ''), categoryId: opts.categoryId || '22', tags: ytTags(opts.tags) },
    status: { privacyStatus: opts.privacy || 'public', selfDeclaredMadeForKids: !!opts.madeForKids },
  };
  update({ message: 'Opening YouTube upload…' });
  const init = await request(`https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status&notifySubscribers=${opts.notifySubscribers === false ? 'false' : 'true'}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Length': media.videoSize, 'X-Upload-Content-Type': media.videoMime },
    body: JSON.stringify(meta),
  });
  if (init.status !== 200 || !init.headers.location) throw apiError('YouTube rejected the upload', init);
  const uploadUrl = init.headers.location;
  const CHUNK = 256 * 1024 * 32; // 8 MB (must be a multiple of 256 KB)
  let offset = 0, videoId = null;
  while (offset < media.videoSize) {
    const len = Math.min(CHUNK, media.videoSize - offset);
    const buf = await readSlice(media.videoPath, offset, len);
    const r = await request(uploadUrl, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Length': buf.length, 'Content-Range': `bytes ${offset}-${offset + buf.length - 1}/${media.videoSize}` },
      body: buf,
    });
    if (r.status === 308) {
      const range = r.headers.range; // e.g. bytes=0-8388607
      offset = range ? Number(range.split('-')[1]) + 1 : offset + buf.length;
    } else if (r.status === 200 || r.status === 201) {
      videoId = r.json.id; offset = media.videoSize;
    } else throw apiError('YouTube upload failed', r);
    update({ progress: pct(offset, media.videoSize, 0, 90), message: `Uploading original file… ${mb(offset)} / ${mb(media.videoSize)}` });
  }
  const ytCover = coverFor(media, 'youtube');
  if (ytCover) {
    update({ message: 'Setting thumbnail…' });
    const img = fs.readFileSync(ytCover.path);
    const tr = await request(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${videoId}`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'image/jpeg', 'Content-Length': img.length }, body: img,
    });
    if (tr.status === 403 || /permission|forbidden/i.test(tr.text || '')) warn('Video posted, but YouTube didn\'t let the Hub set your chosen cover: this channel isn\'t allowed custom thumbnails yet. Fix it once: sign in to this brand\'s YouTube account, go to youtube.com/verify and confirm a phone number. Covers work on the next post. (For this video, pick the cover in YouTube Studio.)');
    else if (tr.status !== 200) warn('Cover not set on YouTube: ' + apiError('YouTube', tr).message);
  }
  // Wait until YouTube has finished processing so "live" really means watchable.
  update({ status: 'processing', progress: 92, message: 'YouTube is processing…' });
  let processed = false;
  for (let i = 0; i < 45; i++) {
    const st = await request(`https://www.googleapis.com/youtube/v3/videos?part=status,processingDetails&id=${videoId}`, { headers: { Authorization: `Bearer ${token}` } });
    const item = st.json && st.json.items && st.json.items[0];
    const up = item && item.status && item.status.uploadStatus, pr = item && item.processingDetails && item.processingDetails.processingStatus;
    if (up === 'failed' || up === 'rejected' || pr === 'failed') throw new Error('YouTube could not process the video' + (item.status.failureReason ? ` (${item.status.failureReason})` : item.status.rejectionReason ? ` (${item.status.rejectionReason})` : '') + '.');
    if (up === 'processed' || pr === 'succeeded') { processed = true; break; }
    await sleep(20000);
  }
  const vis = meta.status.privacyStatus;
  return { url: `https://youtu.be/${videoId}`, message: processed ? (vis === 'public' ? 'Live' : `Live as ${vis}`) : 'Uploaded — YouTube is still processing', note: processed ? (vis === 'public' ? '' : vis) : 'still processing on YouTube' };
}

// Creator info (nickname, avatar, allowed privacy options, interaction settings, max length) — fetched fresh each time.
async function tiktokCreatorInfo(ctx) {
  const token = await tiktokToken(ctx);
  const r = await request('https://open.tiktokapis.com/v2/post/publish/creator_info/query/', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' }, body: '{}' });
  const code = r.json && r.json.error && r.json.error.code;
  if (code && code !== 'ok') {
    if (/spam|reached|limit|too_many/i.test(code)) throw new Error('TikTok says this account can\'t post right now (posting limit reached). Try again later.');
    throw apiError('TikTok account check failed', r);
  }
  if (r.status !== 200) throw apiError('TikTok account check failed', r);
  return r.json.data || {};
}

async function publishTikTok(ctx) {
  const { media, update, warn } = ctx;
  const token = await tiktokToken(ctx);
  const opts = media.options.tiktok || {};
  const auth = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' };

  update({ message: 'Checking TikTok account settings…' });
  const info = await tiktokCreatorInfo(ctx);
  const allowed = info.privacy_level_options || ['SELF_ONLY'];
  let privacy = opts.privacy;
  if (!privacy) throw new Error('Choose who can view the TikTok video before posting.');
  const branded = !!opts.brandContent;
  if (branded && privacy === 'SELF_ONLY') throw new Error('Branded content visibility cannot be set to private.');
  if (!allowed.includes(privacy)) {
    if (!allowed.includes('SELF_ONLY')) throw new Error(`This TikTok account can't post with that privacy setting right now.`);
    warn(`Until TikTok approves your app, it only allows “Only me” posts — so this was posted privately. You can make it public in the TikTok app.`);
    privacy = 'SELF_ONLY';
  }
  if (info.max_video_post_duration_sec && media.duration && media.duration > info.max_video_post_duration_sec + 0.5)
    throw new Error(`This TikTok account can post videos up to ${Math.floor(info.max_video_post_duration_sec / 60)} min ${info.max_video_post_duration_sec % 60}s.`);
  const allow = (k, oldK) => (opts[k] !== undefined ? !!opts[k] : !opts[oldK]);

  const size = media.videoSize;
  const MIN = 5 * 1048576, CH = 10 * 1048576;
  let chunkSize, count;
  if (size <= MIN || size <= CH) { chunkSize = size; count = 1; }
  else { chunkSize = CH; count = Math.floor(size / CH); } // last chunk absorbs the remainder (TikTok rule)

  const init = await request('https://open.tiktokapis.com/v2/post/publish/video/init/', {
    method: 'POST', headers: auth,
    body: JSON.stringify({
      post_info: {
        title: captionFor('tiktok', media).slice(0, 2200),
        privacy_level: privacy,
        disable_comment: !allow('allowComment', 'disableComment') || !!info.comment_disabled,
        disable_duet: !allow('allowDuet', 'disableDuet') || !!info.duet_disabled,
        disable_stitch: !allow('allowStitch', 'disableStitch') || !!info.stitch_disabled,
        video_cover_timestamp_ms: media.coverFrameMs || 0,
        brand_content_toggle: !!opts.brandContent,
        brand_organic_toggle: !!opts.brandOrganic,
        is_aigc: !!opts.aiGenerated,
      },
      source_info: { source: 'FILE_UPLOAD', video_size: size, chunk_size: chunkSize, total_chunk_count: count },
    }),
  });
  if (init.status !== 200 || !init.json.data || !init.json.data.upload_url) throw apiError('TikTok rejected the upload', init);
  const { publish_id, upload_url } = init.json.data;

  for (let i = 0; i < count; i++) {
    const start = i * chunkSize;
    const end = i === count - 1 ? size - 1 : start + chunkSize - 1;
    const buf = await readSlice(media.videoPath, start, end - start + 1);
    const r = await request(upload_url, {
      method: 'PUT', headers: { 'Content-Type': media.videoMime === 'video/quicktime' ? 'video/quicktime' : 'video/mp4', 'Content-Length': buf.length, 'Content-Range': `bytes ${start}-${end}/${size}` }, body: buf,
    });
    if (![200, 201, 206].includes(r.status)) throw apiError('TikTok upload failed', r);
    update({ progress: pct(end + 1, size, 0, 85), message: `Uploading original file… ${mb(end + 1)} / ${mb(size)}` });
  }

  update({ status: 'processing', message: 'TikTok is processing…' });
  for (let i = 0; i < 120; i++) {
    await sleep(5000);
    const st = await request('https://open.tiktokapis.com/v2/post/publish/status/fetch/', { method: 'POST', headers: auth, body: JSON.stringify({ publish_id }) });
    const d = (st.json && st.json.data) || {};
    if (d.status === 'PUBLISH_COMPLETE') return { message: privacy === 'SELF_ONLY' ? 'Live (private until TikTok approves your app)' : 'Live', note: privacy === 'SELF_ONLY' ? 'private' : '' };
    if (d.status === 'FAILED') throw new Error('TikTok failed: ' + (d.fail_reason || 'unknown reason'));
    update({ progress: Math.min(99, 85 + i), message: `TikTok is processing… (${(d.status || 'working').toLowerCase().replace(/_/g, ' ')})` });
  }
  return { message: 'Sent — TikTok is still processing. Check the app in a few minutes.' };
}

async function publishFacebook(ctx) {
  const { media, update, warn, settings } = ctx;
  const page = metaPage(ctx);
  const g = `https://graph.facebook.com/${settings.graphVersion}`;
  const opts = media.options.facebook || {};
  let asReel = (opts.format || 'auto') === 'reel' || ((opts.format || 'auto') === 'auto' && media.orientation !== 'horizontal');
  if (asReel && media.duration > 90) { asReel = false; warn('Facebook Reels made through the API are limited to 90 seconds, so this went up as a regular video post.'); }
  const description = captionFor('facebook', media);
  let videoId;

  if (asReel) {
    update({ message: 'Opening Facebook Reel upload…' });
    const start = await request(`${g}/${page.id}/video_reels`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ upload_phase: 'start', access_token: page.access_token }) });
    if (start.status !== 200 || !start.json.video_id) throw apiError('Facebook rejected the Reel', start);
    videoId = start.json.video_id;
    const up = await request(start.json.upload_url || `https://rupload.facebook.com/video-upload/${settings.graphVersion}/${videoId}`, {
      method: 'POST', headers: { Authorization: `OAuth ${page.access_token}`, offset: '0', file_size: String(media.videoSize), 'Content-Length': media.videoSize, 'Content-Type': 'application/octet-stream' },
      stream: fs.createReadStream(media.videoPath, { highWaterMark: 1048576 }),
      onProgress: n => update({ progress: pct(n, media.videoSize, 0, 85), message: `Uploading original file… ${mb(n)} / ${mb(media.videoSize)}` }),
    });
    if (up.status !== 200) throw apiError('Facebook upload failed', up);
    update({ status: 'processing', message: 'Publishing Reel…' });
    const fin = await request(`${g}/${page.id}/video_reels`, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form({ upload_phase: 'finish', video_id: videoId, video_state: 'PUBLISHED', description, title: media.title || undefined, access_token: page.access_token }),
    });
    if (fin.status !== 200) throw apiError('Facebook could not publish the Reel', fin);
  } else {
    update({ message: 'Opening Facebook video upload…' });
    const gv = `https://graph-video.facebook.com/${settings.graphVersion}/${page.id}/videos`;
    const start = await request(gv, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ upload_phase: 'start', file_size: media.videoSize, access_token: page.access_token }) });
    if (start.status !== 200) throw apiError('Facebook rejected the video', start);
    const session = start.json.upload_session_id; videoId = start.json.video_id;
    let s0 = Number(start.json.start_offset), e0 = Number(start.json.end_offset);
    while (s0 < e0) {
      const buf = await readSlice(media.videoPath, s0, e0 - s0);
      const mp = multipart({ upload_phase: 'transfer', upload_session_id: session, start_offset: s0, access_token: page.access_token }, [{ name: 'video_file_chunk', filename: 'chunk', type: 'application/octet-stream', data: buf }]);
      const r = await request(gv, { method: 'POST', headers: { 'Content-Type': mp.contentType, 'Content-Length': mp.body.length }, body: mp.body });
      if (r.status !== 200) throw apiError('Facebook upload failed', r);
      s0 = Number(r.json.start_offset); e0 = Number(r.json.end_offset);
      update({ progress: pct(s0, media.videoSize, 0, 85), message: `Uploading original file… ${mb(s0)} / ${mb(media.videoSize)}` });
    }
    update({ status: 'processing', message: 'Publishing video…' });
    const fin = await request(gv, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ upload_phase: 'finish', upload_session_id: session, title: titleFrom(media, 255), description, access_token: page.access_token }) });
    if (fin.status !== 200) throw apiError('Facebook could not publish the video', fin);
  }

  const fbCover = coverFor(media, 'facebook');
  if (fbCover) {
    update({ message: 'Setting cover…' });
    await sleep(4000);
    const img = fs.readFileSync(fbCover.path);
    const mp = multipart({ is_preferred: 'true', access_token: page.access_token }, [{ name: 'source', filename: 'cover.jpg', type: 'image/jpeg', data: img }]);
    const tr = await request(`${g}/${videoId}/thumbnails`, { method: 'POST', headers: { 'Content-Type': mp.contentType, 'Content-Length': mp.body.length }, body: mp.body });
    if (tr.status !== 200) warn('Cover not set on Facebook: ' + apiError('Facebook', tr).message + ' — you can change it on the Page.');
  }
  // Wait until Facebook says the video is ready and published.
  update({ status: 'processing', progress: 95, message: 'Facebook is processing…' });
  let ready = false;
  for (let i = 0; i < 40; i++) {
    const st = await request(`${g}/${videoId}?` + form({ fields: 'status', access_token: page.access_token }));
    const v = st.json && st.json.status;
    if (v && v.video_status === 'error') throw new Error('Facebook could not process the video' + (v.processing_phase && v.processing_phase.errors ? ': ' + JSON.stringify(v.processing_phase.errors).slice(0, 160) : '.'));
    if (v && (v.video_status === 'ready' || (v.publishing_phase && v.publishing_phase.status === 'complete'))) { ready = true; break; }
    if (!st.json || st.status !== 200) break; // status not readable — don't block on it
    await sleep(15000);
  }
  return { url: asReel ? `https://www.facebook.com/reel/${videoId}` : `https://www.facebook.com/${videoId}`, message: ready ? (asReel ? 'Live as a Reel' : 'Live') : (asReel ? 'Posted as Reel — finishing processing' : 'Posted — finishing processing'), note: ready ? (asReel ? 'Reel' : '') : 'still processing on Facebook' };
}

async function publishInstagram(ctx) {
  const { media, update, warn, settings } = ctx;
  const page = metaPage(ctx);
  if (!page.ig) throw new Error(`The Facebook Page "${page.name}" has no Instagram Business/Creator account linked.`);
  const tok = ctx.clientTokens.meta.userToken || page.access_token; // Meta's docs: Reels uploads use the app user's token
  // Instagram's API is strict about the file (size, codec, color, audio, index at the front).
  // Only Instagram gets a fixed copy when it needs one; every other app gets the original.
  let vPath = media.videoPath, vSize = media.videoSize;
  let info = null; try { info = igcopy.videoInfo(vPath); } catch {}
  let copied = false, fixedStart = false;
  const hasConverter = () => !!igcopy.findTool();
  const makeIgCopy = async reason => {
    update({ progress: 2, message: 'Making an Instagram copy (Instagram only)…' });
    const c = await igcopy.makeCopy(media.videoPath, info || { width: 1080, height: 1920, duration: 0 }, f => update({ progress: Math.round(2 + f * 28), message: `Making an Instagram copy… ${Math.round(f * 100)}%` }));
    vPath = c.path; vSize = c.size; copied = true;
    try { const fs2 = await igcopy.fastStart(vPath); if (fs2) { vPath = fs2; vSize = fs.statSync(fs2).size; } } catch {}
    warn(`${reason}, so Instagram got a ${c.width}×${c.height} H.264 copy at ${c.mbps} Mbps (the best its API accepts). Every other app got your original.`);
  };
  let goViaFacebook = false; // no converter on this computer: Facebook converts it for us instead
  if (info && igcopy.needsCopy(info, vSize)) {
    if (hasConverter()) await makeIgCopy(`Your video is ${igcopy.why(info, vSize)}, which Instagram's API doesn't take`);
    else { goViaFacebook = true; warn(`Your video is ${igcopy.why(info, vSize)}, which Instagram's API doesn't take directly, so the Hub handed it to Instagram through Facebook (which converts it). For the sharpest Instagram copies, install ffmpeg on this computer.`); }
  } else if (info && !info.moovFirst) {
    // Same video, just reorganised so its index comes first (no quality change)
    update({ progress: 2, message: 'Getting the file ready for Instagram…' });
    try { const f = await igcopy.fastStart(vPath); if (f) { vPath = f; vSize = fs.statSync(f).size; fixedStart = true; } } catch {}
  }
  if (vSize > 300 * 1048576 && !goViaFacebook) throw new Error(`Instagram's limit for Reels is 300 MB; this file is ${mb(vSize)}. Export a smaller master for IG.`);
  const g = `https://graph.facebook.com/${settings.graphVersion}`;
  const opts = media.options.instagram || {};
  // A custom cover image has to be at a public web link. We park it on the Page as an unpublished
  // (never shown) photo, hand Instagram that link, and delete the photo once the Reel is up.
  let coverUrl = null, tempPhoto = null;
  const igCover = coverFor(media, 'instagram');
  if (igCover && igCover.kind === 'image') {
    try {
      update({ message: 'Preparing your cover image…' });
      const mp = multipart({ published: 'false', access_token: page.access_token }, [{ name: 'source', filename: 'cover.jpg', type: 'image/jpeg', data: fs.readFileSync(igCover.path) }]);
      const ph = await request(`${g}/${page.id}/photos`, { method: 'POST', headers: { 'Content-Type': mp.contentType, 'Content-Length': mp.body.length }, body: mp.body });
      if (ph.status === 200 && ph.json.id) {
        tempPhoto = ph.json.id;
        const im = await request(`${g}/${tempPhoto}?` + form({ fields: 'images', access_token: page.access_token }));
        const best = im.json && im.json.images && im.json.images.sort((a, b) => b.width - a.width)[0];
        coverUrl = best && best.source;
      }
    } catch {}
    if (!coverUrl) warn('Couldn\'t attach your cover image, so Instagram used the video frame. You can change the cover in the Instagram app.');
  }

  // Is the Facebook/Instagram login still good? An expired one makes Instagram say "processing failed".
  const chk = await request(`${g}/me?` + form({ fields: 'id', access_token: tok }));
  if (chk.status !== 200) {
    const e = (chk.json && chk.json.error) || {};
    if (e.code === 190 || /expired|session|validat/i.test(e.message || '')) throw new Error('The Facebook + Instagram login for this brand has expired. In Accounts, click Reconnect next to Facebook + Instagram, then post again.');
  }
  let useCover = true;
  const createReel = async (useTok, extra) => {
    update({ message: 'Creating Instagram Reel…' });
    const c = await request(`${g}/${page.ig.id}/media`, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form({
        media_type: 'REELS', caption: captionFor('instagram', media).slice(0, 2200),
        share_to_feed: opts.shareToFeed === false ? 'false' : 'true', access_token: useTok,
        ...(coverUrl && useCover ? { cover_url: coverUrl } : { thumb_offset: Math.max(0, Math.min(media.coverFrameMs || 0, info && info.duration ? Math.floor(info.duration * 1000) - 200 : Infinity)) }),
        collaborators: opts.collaborators && opts.collaborators.length ? JSON.stringify(opts.collaborators.slice(0, 3)) : undefined,
        ...extra,
      }),
    });
    if (c.status !== 200 || !c.json.id) throw apiError('Instagram rejected the Reel', c);
    return c.json;
  };
  // Instagram sometimes fails processing (codes like 2207076). Sending the exact same file again rarely helps,
  // so each try hands Instagram the video a different way:
  //   1. the file uploaded straight to Instagram (your login, then the Page's login)
  //   2. a fresh "safe" H.264/AAC copy (needs ffmpeg, or the converter built into macOS)
  //   3. through the brand's Facebook Page: an unpublished, never-shown copy that Facebook converts
  // and only after all of them fail does it give up.
  const tokens = [...new Set([tok, page.access_token].filter(Boolean))];
  const TRANSIENT = /2207076|2207053|2207001|2207032|2207082|2207003|2207026|2207020|server error|try again|ProcessingFailed/i;
  const plan = goViaFacebook ? ['facebook', 'facebook'] : ['direct', ...(copied ? [] : ['safecopy']), 'facebook'];
  const tried = [];
  let containerId = null, useTok = tok, parked = null, lastFail = '';
  const directUpload = async () => {
    const fails = [];
    for (const t of tokens) {
      const c = await createReel(t, { upload_type: 'resumable' });
      const uri = c.uri || `https://rupload.facebook.com/ig-api-upload/${settings.graphVersion}/${c.id}`;
      const up = await request(uri, {
        method: 'POST', headers: { Authorization: `OAuth ${t}`, offset: '0', file_size: String(vSize), 'Content-Length': vSize, 'Content-Type': 'application/octet-stream' },
        stream: fs.createReadStream(vPath, { highWaterMark: 1048576 }),
        onProgress: n => update({ progress: pct(n, vSize, 30, 80), message: `Uploading to Instagram… ${mb(n)} / ${mb(vSize)}` }),
      });
      if (up.status === 200) return { id: c.id, tok: t };
      fails.push(String(up.text || up.status).slice(0, 160));
      if (!/ProcessingFailed|unauthorized|OAuth|2207|timeout|ECONN|socket/i.test(up.text || '')) throw apiError('Instagram upload failed', up);
    }
    throw new Error('Instagram refused the direct upload (' + fails.join(' | ') + ')');
  };
  for (let step = 0; step < plan.length; step++) {
    const way = plan[step];
    if (parked) { parked.drop(); parked = null; }
    if (step > 0) {
      useCover = false; // a custom cover link is one more thing Instagram has to fetch: leave it out on retries
      if (plan[step - 1] === way) { update({ status: 'processing', message: 'Instagram hiccuped. Trying again in 1 min…' }); await sleep(60000); }
    }
    try {
      if (way === 'safecopy') {
        if (!hasConverter()) { tried.push('safe copy skipped (no ffmpeg on this computer)'); continue; }
        update({ message: 'Instagram didn\'t like that file — making a fresh Instagram-safe copy and trying again…', progress: 5 });
        await makeIgCopy('Instagram couldn\'t process the original file');
      }
      if (way === 'facebook') {
        update({ message: step ? 'Trying another way: handing the video to Instagram through Facebook…' : 'Handing the video to Instagram through Facebook…', progress: 30 });
        parked = await parkVideoOnFacebook(ctx, way === 'facebook' && goViaFacebook ? media.videoPath : vPath, way === 'facebook' && goViaFacebook ? media.videoSize : vSize, 'Instagram');
        const c = await createReel(tok, { video_url: parked.url });
        containerId = c.id; useTok = tok;
      } else {
        const r = await directUpload(); containerId = r.id; useTok = r.tok;
      }
    } catch (e) {
      lastFail = e.message; tried.push(`${way}: ${e.message.slice(0, 140)}`);
      if (/expired|log ?in|session|190/i.test(e.message) && !/2207/.test(e.message)) throw e;
      containerId = null; continue;
    }
    update({ status: 'processing', message: 'Instagram is processing…' });
    let failMsg = null;
    for (let i = 0; i < 120; i++) {
      await sleep(5000);
      const st = await request(`${g}/${containerId}?` + form({ fields: 'status_code,status', access_token: useTok }));
      const code = st.json && st.json.status_code;
      if (code === 'FINISHED') break;
      if (code === 'ERROR' || code === 'EXPIRED') { failMsg = (st.json && st.json.status) || code; break; }
      update({ progress: Math.min(95, 80 + i), message: 'Instagram is processing…' });
      if (i === 119) failMsg = 'took too long to process';
    }
    if (!failMsg) {
      if (step > 0) warn(`Instagram failed the first way, so the Hub got it through ${way === 'facebook' ? 'Facebook' : 'a fresh Instagram-safe copy'}${coverUrl ? ' (with the video frame as the cover — you can change it in the Instagram app)' : ''}.`);
      break;
    }
    lastFail = failMsg.replace(/^Error:\s*/, ''); tried.push(`${way}: ${lastFail}`);
    containerId = null;
    if (!TRANSIENT.test(failMsg) && way !== 'direct') break;
  }
  if (!containerId) {
    if (parked) parked.drop();
    if (tempPhoto) request(`${g}/${tempPhoto}?` + form({ access_token: page.access_token }), { method: 'DELETE' }).catch(() => {});
    const desc = info ? igcopy.describe(info, media.videoSize) : '';
    throw new Error(`Instagram couldn't process this video, even after trying ${tried.length} different ways. ${desc ? `Your file: ${desc}. ` : ''}`
      + `If other videos post fine, re-export this one as MP4 (H.264, AAC audio, 30 fps) and try again; if every video fails, click Reconnect next to Facebook + Instagram in Accounts. (Details: ${tried.join(' | ')})`);
  }
  const pub = await request(`${g}/${page.ig.id}/media_publish`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ creation_id: containerId, access_token: useTok }) });
  if (parked) parked.drop();
  if (tempPhoto) request(`${g}/${tempPhoto}?` + form({ access_token: page.access_token }), { method: 'DELETE' }).catch(() => {});
  if (pub.status !== 200) throw apiError('Instagram could not publish', pub);
  const link = await request(`${g}/${pub.json.id}?` + form({ fields: 'permalink', access_token: useTok }));
  return { url: link.json && link.json.permalink, message: 'Live' };
}

// =====================================================================
// Photo and text posts, LinkedIn, Threads and X
// media.kind is 'video' (default), 'photo' (media.photos = [{ path, size, w, h }]) or 'text'.
// =====================================================================
const kindOf = media => media.kind || 'video';
const jpegs = media => (media.photos || []).map(ph => ({ ...ph, data: fs.readFileSync(ph.path) }));
const postJson = (url, body, headers = {}) => { const b = Buffer.from(JSON.stringify(body)); return request(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': b.length, ...headers }, body: b }); };

// A photo needs a public web link for Instagram and Threads. We park it on the brand's Facebook Page as an
// unpublished photo (never shown on the Page), use Facebook's link, then delete it once the post is up.
async function parkOnFacebook(ctx, buf, why) {
  const m = ctx.clientTokens.meta;
  if (!m || !m.pages) throw new Error(`${why} needs Facebook connected for this brand too (the Hub uses it to hand the photo over). Connect Facebook + Instagram in Accounts.`);
  const page = metaPage(ctx), g = `https://graph.facebook.com/${ctx.settings.graphVersion}`;
  const mp = multipart({ published: 'false', access_token: page.access_token }, [{ name: 'source', filename: 'photo.jpg', type: 'image/jpeg', data: buf }]);
  const ph = await request(`${g}/${page.id}/photos`, { method: 'POST', headers: { 'Content-Type': mp.contentType, 'Content-Length': mp.body.length }, body: mp.body });
  if (ph.status !== 200 || !ph.json.id) throw apiError('Couldn\'t prepare the photo', ph);
  const im = await request(`${g}/${ph.json.id}?` + form({ fields: 'images', access_token: page.access_token }));
  const best = im.json && im.json.images && im.json.images.sort((a, b) => b.width - a.width)[0];
  if (!best) throw new Error('Couldn\'t get a link for the photo from Facebook.');
  return { url: best.source, drop: () => request(`${g}/${ph.json.id}?` + form({ access_token: page.access_token }), { method: 'DELETE' }).catch(() => {}) };
}
// Same idea for a video (Threads only): an unpublished Page video, used by its link, then deleted.
async function parkVideoOnFacebook(ctx, vPath = ctx.media.videoPath, vSize = ctx.media.videoSize, who = 'Threads') {
  const { update } = ctx, media = { videoPath: vPath, videoSize: vSize };
  const m = ctx.clientTokens.meta;
  if (!m || !m.pages) throw new Error(who + ' videos need Facebook connected for this brand too (the Hub uses it to hand the video over). Connect Facebook + Instagram in Accounts.');
  const page = metaPage(ctx), gv = `https://graph-video.facebook.com/${ctx.settings.graphVersion}/${page.id}/videos`, g = `https://graph.facebook.com/${ctx.settings.graphVersion}`;
  const start = await request(gv, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ upload_phase: 'start', file_size: media.videoSize, access_token: page.access_token }) });
  if (start.status !== 200) throw apiError(`Couldn't prepare the video for ${who}`, start);
  const session = start.json.upload_session_id, vid = start.json.video_id;
  let s0 = Number(start.json.start_offset), e0 = Number(start.json.end_offset);
  while (s0 < e0) {
    const buf = await readSlice(media.videoPath, s0, e0 - s0);
    const mp = multipart({ upload_phase: 'transfer', upload_session_id: session, start_offset: s0, access_token: page.access_token }, [{ name: 'video_file_chunk', filename: 'chunk', type: 'application/octet-stream', data: buf }]);
    const r = await request(gv, { method: 'POST', headers: { 'Content-Type': mp.contentType, 'Content-Length': mp.body.length }, body: mp.body });
    if (r.status !== 200) throw apiError(`Couldn't prepare the video for ${who}`, r);
    s0 = Number(r.json.start_offset); e0 = Number(r.json.end_offset);
    update({ progress: pct(s0, media.videoSize, 30, 60), message: `Preparing video for ${who}… ${mb(s0)} / ${mb(media.videoSize)}` });
  }
  const fin = await request(gv, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ upload_phase: 'finish', upload_session_id: session, published: 'false', no_story: 'true', access_token: page.access_token }) });
  if (fin.status !== 200) throw apiError(`Couldn't prepare the video for ${who}`, fin);
  const drop = () => request(`${g}/${vid}?` + form({ access_token: page.access_token }), { method: 'DELETE' }).catch(() => {});
  for (let i = 0; i < 80; i++) {
    await sleep(8000);
    const st = await request(`${g}/${vid}?` + form({ fields: 'status,source', access_token: page.access_token }));
    const v = st.json || {};
    if (v.status && v.status.video_status === 'error') { drop(); throw new Error(`Facebook couldn't process the video, so it couldn't be handed to ${who}.`); }
    if (v.source && v.status && v.status.video_status === 'ready') return { url: v.source, drop };
    update({ progress: Math.min(70, 60 + i), message: `Preparing video for ${who}…` });
  }
  drop(); throw new Error(`Preparing the video for ${who} took too long. Try again later.`);
}

// ---------- Facebook: photos and text ----------
async function publishFacebookPost(ctx) {
  const { media, update, settings } = ctx;
  const page = metaPage(ctx), g = `https://graph.facebook.com/${settings.graphVersion}`;
  const message = captionFor('facebook', media);
  if (kindOf(media) === 'text') {
    update({ message: 'Posting to Facebook…', progress: 50 });
    const r = await request(`${g}/${page.id}/feed`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ message, access_token: page.access_token }) });
    if (r.status !== 200) throw apiError('Facebook rejected the post', r);
    return { url: `https://www.facebook.com/${r.json.id}`, message: 'Live' };
  }
  const photos = jpegs(media);
  if (photos.length === 1) {
    update({ message: 'Uploading photo to Facebook…', progress: 40 });
    const mp = multipart({ message, published: 'true', access_token: page.access_token }, [{ name: 'source', filename: 'photo.jpg', type: 'image/jpeg', data: photos[0].data }]);
    const r = await request(`${g}/${page.id}/photos`, { method: 'POST', headers: { 'Content-Type': mp.contentType, 'Content-Length': mp.body.length }, body: mp.body });
    if (r.status !== 200) throw apiError('Facebook rejected the photo', r);
    return { url: `https://www.facebook.com/${r.json.post_id || r.json.id}`, message: 'Live' };
  }
  const ids = [];
  for (const [i, ph] of photos.entries()) {
    update({ message: `Uploading photo ${i + 1} of ${photos.length} to Facebook…`, progress: pct(i, photos.length, 5, 80) });
    const mp = multipart({ published: 'false', access_token: page.access_token }, [{ name: 'source', filename: `photo${i + 1}.jpg`, type: 'image/jpeg', data: ph.data }]);
    const r = await request(`${g}/${page.id}/photos`, { method: 'POST', headers: { 'Content-Type': mp.contentType, 'Content-Length': mp.body.length }, body: mp.body });
    if (r.status !== 200) throw apiError('Facebook rejected a photo', r);
    ids.push(r.json.id);
  }
  update({ message: 'Publishing album post…', progress: 90 });
  const fields = { message, access_token: page.access_token };
  ids.forEach((id, i) => { fields[`attached_media[${i}]`] = JSON.stringify({ media_fbid: id }); });
  const r = await request(`${g}/${page.id}/feed`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form(fields) });
  if (r.status !== 200) throw apiError('Facebook couldn\'t publish the photos', r);
  return { url: `https://www.facebook.com/${r.json.id}`, message: 'Live' };
}

// ---------- Instagram: photo or carousel ----------
async function publishInstagramPhotos(ctx) {
  const { media, update, settings } = ctx;
  const page = metaPage(ctx);
  if (!page.ig) throw new Error(`The Facebook Page "${page.name}" has no Instagram Business/Creator account linked.`);
  if (kindOf(media) === 'text') throw new Error('Instagram needs a photo or video — it doesn\'t take text-only posts.');
  const tok = ctx.clientTokens.meta.userToken || page.access_token, g = `https://graph.facebook.com/${settings.graphVersion}`;
  const photos = jpegs(media).slice(0, 10), parked = [];
  const waitReady = async id => {
    for (let i = 0; i < 40; i++) {
      const st = await request(`${g}/${id}?` + form({ fields: 'status_code,status', access_token: tok }));
      const code = st.json && st.json.status_code;
      if (code === 'FINISHED' || (!code && st.status === 200 && i > 2)) return;
      if (code === 'ERROR' || code === 'EXPIRED') throw new Error('Instagram couldn\'t use this photo: ' + ((st.json && st.json.status) || code) + '. Instagram takes JPEG photos from 4:5 (tall) to 1.91:1 (wide).');
      await sleep(2500);
    }
  };
  try {
    const caption = captionFor('instagram', media).slice(0, 2200);
    let creation;
    if (photos.length === 1) {
      update({ message: 'Handing the photo to Instagram…', progress: 30 });
      const pk = await parkOnFacebook(ctx, photos[0].data, 'Instagram photos'); parked.push(pk);
      const c = await request(`${g}/${page.ig.id}/media`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ image_url: pk.url, caption, access_token: tok }) });
      if (c.status !== 200 || !c.json.id) throw apiError('Instagram rejected the photo', c);
      creation = c.json.id;
    } else {
      const kids = [];
      for (const [i, ph] of photos.entries()) {
        update({ message: `Handing photo ${i + 1} of ${photos.length} to Instagram…`, progress: pct(i, photos.length, 5, 75) });
        const pk = await parkOnFacebook(ctx, ph.data, 'Instagram photos'); parked.push(pk);
        const c = await request(`${g}/${page.ig.id}/media`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ image_url: pk.url, is_carousel_item: 'true', access_token: tok }) });
        if (c.status !== 200 || !c.json.id) throw apiError(`Instagram rejected photo ${i + 1}`, c);
        kids.push(c.json.id);
      }
      for (const k of kids) await waitReady(k);
      const c = await request(`${g}/${page.ig.id}/media`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ media_type: 'CAROUSEL', children: kids.join(','), caption, access_token: tok }) });
      if (c.status !== 200 || !c.json.id) throw apiError('Instagram rejected the carousel', c);
      creation = c.json.id;
    }
    update({ status: 'processing', message: 'Instagram is processing…', progress: 85 });
    await waitReady(creation);
    const pub = await request(`${g}/${page.ig.id}/media_publish`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ creation_id: creation, access_token: tok }) });
    if (pub.status !== 200) throw apiError('Instagram could not publish', pub);
    const link = await request(`${g}/${pub.json.id}?` + form({ fields: 'permalink', access_token: tok }));
    return { url: link.json && link.json.permalink, message: 'Live' };
  } finally { parked.forEach(p => p.drop()); }
}

// ---------- LinkedIn ----------
// LinkedIn's API is versioned by month (YYYYMM) and old versions retire, so we find one it accepts and remember it.
let liVersion = null;
function liVersions() {
  const out = [], d = new Date();
  for (let i = 1; i <= 14; i++) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); out.push(`${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}`); }
  return out;
}
async function liApi(token, method, pathQ, body, extraHeaders = {}) {
  const tries = liVersion ? [liVersion, ...liVersions().filter(v => v !== liVersion)] : liVersions();
  let last;
  for (const v of tries) {
    const b = body ? Buffer.from(JSON.stringify(body)) : null;
    const r = await request('https://api.linkedin.com' + pathQ, {
      method, body: b,
      headers: { Authorization: `Bearer ${token}`, 'LinkedIn-Version': v, 'X-Restli-Protocol-Version': '2.0.0', ...(b ? { 'Content-Type': 'application/json', 'Content-Length': b.length } : {}), ...extraHeaders },
    });
    const code = (r.json && (r.json.code || r.json.serviceErrorCode)) || '';
    if (r.status === 426 || /VERSION/.test(String(code)) || /version/i.test((r.json && r.json.message) || '') && r.status === 400) { last = r; continue; }
    liVersion = v;
    return r;
  }
  return last;
}
// LinkedIn treats \ | { } @ [ ] ( ) < > # * _ ~ as formatting, so those are escaped; #hashtags become real hashtags.
function liText(text) {
  const escape = t => t.replace(/[\\|{}@[\]()<>#*_~]/g, c => '\\' + c);
  return String(text).split(/(#[\p{L}\p{N}_]+)/u).map((part, i) => i % 2 ? `{hashtag|\\#|${part.slice(1)}}` : escape(part)).join('');
}
async function liUploadImage(token, owner, buf) {
  const init = await liApi(token, 'POST', '/rest/images?action=initializeUpload', { initializeUploadRequest: { owner } });
  if (init.status !== 200) throw apiError('LinkedIn wouldn\'t start the photo upload', init);
  const { uploadUrl, image } = init.json.value;
  const up = await request(uploadUrl, { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'image/jpeg', 'Content-Length': buf.length }, body: buf });
  if (up.status >= 300) throw apiError('LinkedIn photo upload failed', up);
  return image;
}
async function publishLinkedIn(ctx) {
  const { media, update, warn } = ctx;
  const t = ctx.clientTokens.linkedin;
  if (!t) throw new Error('LinkedIn is not connected for this brand.');
  if (t.expires_at && t.expires_at < Date.now() + 60000) throw new Error('The LinkedIn login expired (LinkedIn logins last 60 days). Click Reconnect next to LinkedIn in Accounts.');
  const token = t.access_token, author = t.authorUrn || `urn:li:person:${t.sub}`;
  const post = {
    author, commentary: liText(captionFor('linkedin', media).slice(0, 3000)), visibility: 'PUBLIC',
    distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
    lifecycleState: 'PUBLISHED', isReshareDisabledByAuthor: false,
  };
  const kind = kindOf(media);
  if (kind === 'photo') {
    const photos = jpegs(media).slice(0, 20), ids = [];
    for (const [i, ph] of photos.entries()) {
      update({ message: `Uploading photo ${i + 1} of ${photos.length} to LinkedIn…`, progress: pct(i, photos.length, 5, 80) });
      ids.push(await liUploadImage(token, author, ph.data));
    }
    post.content = ids.length === 1 ? { media: { id: ids[0], altText: media.altText || '' } } : { multiImage: { images: ids.map(id => ({ id, altText: media.altText || '' })) } };
  }
  if (kind === 'video') {
    if (media.videoSize > 5 * 1024 * 1048576) throw new Error(`LinkedIn's video limit is 5 GB; this file is ${mb(media.videoSize)}.`);
    const cover = coverFor(media, 'linkedin');
    update({ message: 'Opening LinkedIn video upload…' });
    const init = await liApi(token, 'POST', '/rest/videos?action=initializeUpload', { initializeUploadRequest: { owner: author, fileSizeBytes: media.videoSize, uploadCaptions: false, uploadThumbnail: !!cover } });
    if (init.status !== 200) throw apiError('LinkedIn wouldn\'t start the video upload', init);
    const v = init.json.value, etags = [];
    let sent = 0;
    for (const part of v.uploadInstructions) {
      const buf = await readSlice(media.videoPath, part.firstByte, part.lastByte - part.firstByte + 1);
      const r = await request(part.uploadUrl, { method: 'PUT', headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': buf.length }, body: buf });
      if (r.status >= 300) throw apiError('LinkedIn video upload failed', r);
      etags.push(String(r.headers.etag || '').replace(/"/g, ''));
      sent += buf.length;
      update({ progress: pct(sent, media.videoSize, 0, 80), message: `Uploading original file… ${mb(sent)} / ${mb(media.videoSize)}` });
    }
    if (cover && v.thumbnailUploadUrl) {
      const img = fs.readFileSync(cover.path);
      const r = await request(v.thumbnailUploadUrl, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg', 'Content-Length': img.length }, body: img });
      if (r.status >= 300) warn('Cover not set on LinkedIn — LinkedIn picked its own.');
    }
    const fin = await liApi(token, 'POST', '/rest/videos?action=finalizeUpload', { finalizeUploadRequest: { video: v.video, uploadToken: v.uploadToken || '', uploadedPartIds: etags } });
    if (fin.status >= 300) throw apiError('LinkedIn couldn\'t finish the video upload', fin);
    update({ status: 'processing', message: 'LinkedIn is processing…', progress: 85 });
    for (let i = 0; i < 90; i++) {
      const st = await liApi(token, 'GET', `/rest/videos/${encodeURIComponent(v.video)}`);
      const s = st.json && st.json.status;
      if (s === 'AVAILABLE') break;
      if (s === 'PROCESSING_FAILED') throw new Error('LinkedIn couldn\'t process the video. Try an H.264 MP4 under 10 minutes.');
      await sleep(8000);
    }
    post.content = { media: { id: v.video, title: (media.title || '').slice(0, 200) } };
  }
  update({ message: 'Publishing on LinkedIn…', progress: 95 });
  const r = await liApi(token, 'POST', '/rest/posts', post);
  if (r.status !== 201 && r.status !== 200) {
    if (r.status === 401) throw new Error('LinkedIn didn\'t accept the login. Click Reconnect next to LinkedIn in Accounts.');
    throw apiError('LinkedIn rejected the post', r);
  }
  const urn = r.headers['x-restli-id'] || r.headers['x-linkedin-id'] || '';
  return { url: urn ? `https://www.linkedin.com/feed/update/${urn}/` : null, message: 'Live' };
}

// ---------- Threads ----------
async function threadsToken(ctx) {
  const t = ctx.clientTokens.threads;
  if (!t) throw new Error('Threads is not connected for this brand.');
  if (t.expires_at && t.expires_at < Date.now()) throw new Error('The Threads login expired. Click Reconnect next to Threads in Accounts.');
  if (t.expires_at && t.expires_at < Date.now() + 10 * 864e5) { // refresh in the last 10 days (lasts another 60)
    const r = await request('https://graph.threads.net/refresh_access_token?' + form({ grant_type: 'th_refresh_token', access_token: t.access_token }));
    if (r.status === 200 && r.json.access_token) { t.access_token = r.json.access_token; t.expires_at = Date.now() + (r.json.expires_in || 5184000) * 1000; ctx.saveTokens('threads', t); }
  }
  return t;
}
async function publishThreads(ctx) {
  const { media, update } = ctx;
  const t = await threadsToken(ctx), G = 'https://graph.threads.net/v1.0', uid = t.user_id || 'me';
  const text = captionFor('threads', media).slice(0, 500), kind = kindOf(media), parked = [];
  const create = async params => {
    const r = await request(`${G}/${uid}/threads`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ ...params, access_token: t.access_token }) });
    if (r.status !== 200 || !r.json.id) throw apiError('Threads rejected the post', r);
    return r.json.id;
  };
  const waitReady = async (id, label) => {
    for (let i = 0; i < 120; i++) {
      const st = await request(`${G}/${id}?` + form({ fields: 'status,error_message', access_token: t.access_token }));
      const s = st.json && st.json.status;
      if (s === 'FINISHED') return;
      if (s === 'ERROR' || s === 'EXPIRED') throw new Error(`Threads couldn't use the ${label}: ${(st.json && st.json.error_message) || s}`);
      await sleep(i < 5 ? 2000 : 5000);
    }
    throw new Error('Threads is taking too long. Try again later.');
  };
  try {
    let creation;
    if (kind === 'text') { update({ message: 'Posting to Threads…', progress: 50 }); creation = await create({ media_type: 'TEXT', text }); }
    else if (kind === 'photo') {
      const photos = jpegs(media).slice(0, 20);
      if (photos.length === 1) {
        update({ message: 'Handing the photo to Threads…', progress: 30 });
        const pk = await parkOnFacebook(ctx, photos[0].data, 'Threads photos'); parked.push(pk);
        creation = await create({ media_type: 'IMAGE', image_url: pk.url, text });
      } else {
        const kids = [];
        for (const [i, ph] of photos.entries()) {
          update({ message: `Handing photo ${i + 1} of ${photos.length} to Threads…`, progress: pct(i, photos.length, 5, 70) });
          const pk = await parkOnFacebook(ctx, ph.data, 'Threads photos'); parked.push(pk);
          kids.push(await create({ media_type: 'IMAGE', image_url: pk.url, is_carousel_item: 'true' }));
        }
        for (const k of kids) await waitReady(k, 'photo');
        creation = await create({ media_type: 'CAROUSEL', children: kids.join(','), text });
      }
    } else {
      const pk = await parkVideoOnFacebook(ctx); parked.push(pk);
      update({ message: 'Handing the video to Threads…', progress: 65 });
      creation = await create({ media_type: 'VIDEO', video_url: pk.url, text });
    }
    update({ status: 'processing', message: 'Threads is processing…', progress: 85 });
    await waitReady(creation, kind === 'video' ? 'video' : 'post');
    const pub = await request(`${G}/${uid}/threads_publish`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ creation_id: creation, access_token: t.access_token }) });
    if (pub.status !== 200 || !pub.json.id) throw apiError('Threads couldn\'t publish', pub);
    const link = await request(`${G}/${pub.json.id}?` + form({ fields: 'permalink', access_token: t.access_token }));
    return { url: (link.json && link.json.permalink) || (t.username ? `https://www.threads.net/@${t.username}` : null), message: 'Live' };
  } finally { parked.forEach(p => p.drop()); }
}

// ---------- X ----------
async function xToken(ctx) {
  const t = ctx.clientTokens.x, s = ctx.settings;
  if (!t) throw new Error('X is not connected for this brand.');
  if (t.expires_at > Date.now() + 60000) return t.access_token;
  const r = await request('https://api.x.com/2/oauth2/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + Buffer.from(`${s.x.clientId}:${s.x.clientSecret}`).toString('base64') },
    body: form({ grant_type: 'refresh_token', refresh_token: t.refresh_token, client_id: s.x.clientId }),
  });
  if (r.status !== 200 || !r.json.access_token) throw new Error('The X login expired. Click Reconnect next to X in Accounts.');
  Object.assign(t, { access_token: r.json.access_token, refresh_token: r.json.refresh_token || t.refresh_token, expires_at: Date.now() + (r.json.expires_in || 7200) * 1000 });
  ctx.saveTokens('x', t);
  return t.access_token;
}
async function xUpload(token, file, size, type, category, update, label) {
  const X = 'https://api.x.com/2/media/upload', auth = { Authorization: `Bearer ${token}` };
  const init = await postJson(`${X}/initialize`, { media_type: type, total_bytes: size, media_category: category }, auth);
  if (init.status >= 300 || !(init.json && init.json.data)) throw apiError(`X wouldn't take the ${label}`, init);
  const id = init.json.data.id, CH = 4 * 1048576;
  for (let off = 0, seg = 0; off < size; off += CH, seg++) {
    const buf = Buffer.isBuffer(file) ? file.subarray(off, off + CH) : await readSlice(file, off, Math.min(CH, size - off));
    const mp = multipart({ segment_index: seg }, [{ name: 'media', filename: 'blob', type: 'application/octet-stream', data: buf }]);
    const r = await request(`${X}/${id}/append`, { method: 'POST', headers: { ...auth, 'Content-Type': mp.contentType, 'Content-Length': mp.body.length }, body: mp.body });
    if (r.status >= 300) throw apiError(`X ${label} upload failed`, r);
    update && update(Math.min(1, (off + buf.length) / size));
  }
  const fin = await request(`${X}/${id}/finalize`, { method: 'POST', headers: auth });
  if (fin.status >= 300) throw apiError(`X couldn't finish the ${label} upload`, fin);
  let info = fin.json && fin.json.data && fin.json.data.processing_info;
  while (info && (info.state === 'pending' || info.state === 'in_progress')) {
    await sleep(Math.max(1, info.check_after_secs || 3) * 1000);
    const st = await request(`${X}?` + form({ command: 'STATUS', media_id: id }), { headers: auth });
    info = st.json && st.json.data && st.json.data.processing_info;
  }
  if (info && info.state === 'failed') throw new Error(`X couldn't process the ${label}: ${(info.error && info.error.message) || 'unknown reason'}`);
  return id;
}
async function publishX(ctx) {
  const { media, update } = ctx;
  const token = await xToken(ctx), kind = kindOf(media);
  const body = { text: captionFor('x', media) };
  if (kind === 'photo') {
    const photos = jpegs(media).slice(0, 4), ids = [];
    for (const [i, ph] of photos.entries()) {
      update({ message: `Uploading photo ${i + 1} of ${photos.length} to X…`, progress: pct(i, photos.length, 5, 80) });
      ids.push(await xUpload(token, ph.data, ph.data.length, 'image/jpeg', 'tweet_image', null, 'photo'));
    }
    body.media = { media_ids: ids };
  }
  if (kind === 'video') {
    if (media.videoSize > 512 * 1048576) throw new Error(`X's video limit is 512 MB; this file is ${mb(media.videoSize)}.`);
    const id = await xUpload(token, media.videoPath, media.videoSize, 'video/mp4', 'tweet_video',
      f => update({ progress: Math.round(f * 85), message: `Uploading original file to X… ${Math.round(f * 100)}%` }), 'video');
    body.media = { media_ids: [id] };
  }
  update({ message: 'Posting to X…', progress: 95 });
  const r = await postJson('https://api.x.com/2/tweets', body, { Authorization: `Bearer ${token}` });
  if (r.status !== 201 && r.status !== 200) {
    if (r.status === 402 || /credit|payment/i.test(r.text)) throw new Error('X says the developer account is out of credits. Add credits at console.x.com, then try again.');
    if (r.status === 403 && /duplicate/i.test(r.text)) throw new Error('X doesn\'t allow posting the exact same text twice. Change the caption a little.');
    throw apiError('X rejected the post', r);
  }
  const u = ctx.clientTokens.x.username;
  return { url: `https://x.com/${u || 'i/web'}/status/${r.json.data.id}`, message: 'Live' };
}

async function publish(platform, ctx) {
  const kind = kindOf(ctx.media);
  if (platform === 'linkedin') return publishLinkedIn(ctx);
  if (platform === 'threads') return publishThreads(ctx);
  if (platform === 'x') return publishX(ctx);
  if (platform === 'facebook') return kind === 'video' ? publishFacebook(ctx) : publishFacebookPost(ctx);
  if (platform === 'instagram') return kind === 'video' ? publishInstagram(ctx) : publishInstagramPhotos(ctx);
  if (kind !== 'video') throw new Error(`${platform === 'youtube' ? 'YouTube' : 'TikTok'} only takes videos through the Hub.`);
  if (platform === 'youtube') return publishYouTube(ctx);
  if (platform === 'tiktok') return publishTikTok(ctx);
  throw new Error('Unknown platform ' + platform);
}

module.exports = { authUrl, exchangeCode, publish, tiktokCreatorInfo, keepAlive, hooks,
  _internal: { request, form, youtubeToken, tiktokToken, metaPage, threadsToken, xToken, sleep }, _test: { liText, liVersions } };
