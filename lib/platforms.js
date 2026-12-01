// Platform connectors: YouTube, TikTok, Facebook (Pages) and Instagram (Reels).
// Every upload sends the ORIGINAL file bytes — no transcoding, no resizing.

const fs = require('fs');
const igcopy = require('./igcopy');
const https = require('https');
const crypto = require('crypto');
const { URL } = require('url');

// ---------- low-level HTTP ----------
function request(url, { method = 'GET', headers = {}, body, stream, onProgress } = {}) {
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
const sleep = ms => new Promise(r => setTimeout(r, ms));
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
  meta: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts', 'business_management', 'instagram_basic', 'instagram_content_publish'],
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
      client_key: s.tiktok.clientKey, scope: SCOPES.tiktok.join(','), response_type: 'code', redirect_uri: s.redirectUri, state, disable_auto_auth: 1,
      code_challenge: extra.codeChallenge, code_challenge_method: extra.codeChallenge ? 'S256' : undefined,
    });
  }
  if (platform === 'meta') {
    if (!s.meta.appId) throw new Error('Add your Meta App ID in Settings first.');
    return `https://www.facebook.com/${s.graphVersion}/dialog/oauth?` + form({
      client_id: s.meta.appId, redirect_uri: s.redirectUri, state, response_type: 'code',
      // Facebook Login for Business apps use a saved configuration (its permissions live in Meta's dashboard).
      ...(s.meta.configId ? { config_id: s.meta.configId } : { scope: SCOPES.meta.join(','), auth_type: 'rerequest' }),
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
    const r1 = await request(`${g}/oauth/access_token?` + form({ client_id: s.meta.appId, client_secret: s.meta.appSecret, redirect_uri: s.redirectUri, code }));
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
    if (tr.status !== 200) warn('Thumbnail not set: ' + apiError('YouTube', tr).message + ' (custom thumbnails need a phone-verified channel)');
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
  // Instagram's API caps videos at 1080p-class size and 25 Mbps. Only Instagram gets a copy; every other app gets the original.
  let vPath = media.videoPath, vSize = media.videoSize;
  let info = null; try { info = igcopy.videoInfo(vPath); } catch {}
  if (info && igcopy.tooBig(info, vSize)) {
    update({ progress: 2, message: 'Making an Instagram-sized copy (Instagram only)…' });
    const c = await igcopy.makeCopy(vPath, info, f => update({ progress: Math.round(2 + f * 28), message: `Making an Instagram-sized copy… ${Math.round(f * 100)}%` }));
    vPath = c.path; vSize = c.size;
    warn(`Your video is ${info.width}×${info.height}, over Instagram's API limit, so Instagram got a ${c.width}×${c.height} copy at ${c.mbps} Mbps (the most it accepts). YouTube, TikTok and Facebook got your original.`);
  }
  if (vSize > 300 * 1048576) throw new Error(`Instagram's limit for Reels is 300 MB; this file is ${mb(vSize)}. Export a smaller master for IG.`);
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

  update({ message: 'Creating Instagram Reel…' });
  const c = await request(`${g}/${page.ig.id}/media`, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form({
      media_type: 'REELS', upload_type: 'resumable', caption: captionFor('instagram', media).slice(0, 2200),
      share_to_feed: opts.shareToFeed === false ? 'false' : 'true', access_token: tok,
      ...(coverUrl ? { cover_url: coverUrl } : { thumb_offset: media.coverFrameMs || 0 }),
      collaborators: opts.collaborators && opts.collaborators.length ? JSON.stringify(opts.collaborators.slice(0, 3)) : undefined,
    }),
  });
  if (c.status !== 200 || !c.json.id) throw apiError('Instagram rejected the Reel', c);
  const containerId = c.json.id;
  const uri = c.json.uri || `https://rupload.facebook.com/ig-api-upload/${settings.graphVersion}/${containerId}`;
  const up = await request(uri, {
    method: 'POST', headers: { Authorization: `OAuth ${tok}`, offset: '0', file_size: String(vSize), 'Content-Length': vSize, 'Content-Type': 'application/octet-stream' },
    stream: fs.createReadStream(vPath, { highWaterMark: 1048576 }),
    onProgress: n => update({ progress: pct(n, vSize, 30, 80), message: `Uploading to Instagram… ${mb(n)} / ${mb(vSize)}` }),
  });
  if (up.status !== 200) {
    const t = (up.text || '');
    if (/unauthorized/i.test(t)) throw new Error('Instagram didn\'t accept the login for this upload. In Accounts, click Reconnect next to Facebook + Instagram, then try again.');
    if (/ProcessingFailed/i.test(t)) throw new Error('Instagram couldn\'t take this upload. Reconnect Facebook + Instagram in Accounts and try again. If it still fails, export the video as H.264 MP4 (not HDR/HEVC), 60 fps or less, under 15 minutes.');
    throw apiError('Instagram upload failed', up);
  }

  update({ status: 'processing', message: 'Instagram is processing…' });
  for (let i = 0; i < 120; i++) {
    await sleep(5000);
    const st = await request(`${g}/${containerId}?` + form({ fields: 'status_code,status', access_token: tok }));
    const code = st.json && st.json.status_code;
    if (code === 'FINISHED') break;
    if (code === 'ERROR' || code === 'EXPIRED') throw new Error('Instagram could not process the video: ' + ((st.json && st.json.status) || code));
    update({ progress: Math.min(95, 80 + i), message: 'Instagram is processing…' });
    if (i === 119) throw new Error('Instagram is taking too long to process. Try again later.');
  }
  const pub = await request(`${g}/${page.ig.id}/media_publish`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: form({ creation_id: containerId, access_token: tok }) });
  if (tempPhoto) request(`${g}/${tempPhoto}?` + form({ access_token: page.access_token }), { method: 'DELETE' }).catch(() => {});
  if (pub.status !== 200) throw apiError('Instagram could not publish', pub);
  const link = await request(`${g}/${pub.json.id}?` + form({ fields: 'permalink', access_token: tok }));
  return { url: link.json && link.json.permalink, message: 'Live' };
}

async function publish(platform, ctx) {
  if (platform === 'youtube') return publishYouTube(ctx);
  if (platform === 'tiktok') return publishTikTok(ctx);
  if (platform === 'facebook') return publishFacebook(ctx);
  if (platform === 'instagram') return publishInstagram(ctx);
  throw new Error('Unknown platform ' + platform);
}

module.exports = { authUrl, exchangeCode, publish, tiktokCreatorInfo };
