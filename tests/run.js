// OIM SOCIAL HUB — automated tests. Run: node tests/run.js
// Every social app is replaced by a fake that answers like the real API, so nothing is ever posted.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const P = require('../lib/platforms');
const igcopy = require('../lib/igcopy');

// ---------- fake internet ----------
const net = {
  routes: [], calls: [],
  reset() { this.routes = []; this.calls = []; },
  on(method, re, fn) { this.routes.unshift({ method, re, fn }); return this; },
  count(re, method) { return this.calls.filter(c => re.test(c.url) && (!method || c.method === method)).length; },
};
const R = (status, json, headers = {}) => ({ status, json, text: json === undefined ? '' : JSON.stringify(json), headers });
P.hooks.sleepScale = 0;
P.hooks.transport = async (url, { method, headers, body, stream, onProgress }) => {
  let bytes = body ? body.length : 0;
  if (stream) await new Promise((res, rej) => { stream.on('data', c => { bytes += c.length; onProgress && onProgress(bytes); }); stream.on('end', res); stream.on('error', rej); });
  const call = { url, method, headers, bytes, body: body && body.length < 20000 ? String(body) : '' };
  net.calls.push(call);
  const r = net.routes.find(rt => rt.method === method && rt.re.test(url));
  if (!r) return R(404, { error: { message: `fake: no route for ${method} ${url}` } });
  return r.fn(call);
};

// ---------- fixtures ----------
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'oimtest-'));
const ff = (...a) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...a]);
let haveFfmpeg = true;
try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch { haveFfmpeg = false; }
const VID = path.join(TMP, 'v.mp4'), JPG = path.join(TMP, 'p.jpg'), JPG2 = path.join(TMP, 'p2.jpg');
if (haveFfmpeg) {
  ff('-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=2', '-f', 'lavfi', '-i', 'sine=d=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', VID);
  ff('-f', 'lavfi', '-i', 'testsrc2=s=1080x1350:d=1', '-frames:v', '1', JPG);
  ff('-f', 'lavfi', '-i', 'testsrc2=s=1080x1080:d=1', '-frames:v', '1', JPG2);
}
// Rewrite a fast-start MP4 with its index (moov) at the end, like many editors export
function moovToEnd(src, dst) {
  const b = fs.readFileSync(src), top = []; let p = 0;
  while (p + 8 <= b.length) { const len = b.readUInt32BE(p); top.push({ t: b.toString('latin1', p + 4, p + 8), p, len }); p += len; }
  const moov = top.find(x => x.t === 'moov'), mv = Buffer.from(b.subarray(moov.p, moov.p + moov.len));
  const walk = (s, e) => { let q = s; while (q + 8 <= e) { const len = mv.readUInt32BE(q), t = mv.toString('latin1', q + 4, q + 8);
    if (['trak', 'mdia', 'minf', 'stbl'].includes(t)) walk(q + 8, q + len);
    else if (t === 'stco') { const n = mv.readUInt32BE(q + 12); for (let i = 0; i < n; i++) { const at = q + 16 + i * 4; mv.writeUInt32BE(mv.readUInt32BE(at) - moov.len, at); } }
    q += len; } };
  walk(8, mv.length);
  fs.writeFileSync(dst, Buffer.concat([...top.filter(x => x.t !== 'moov').map(x => b.subarray(x.p, x.p + x.len)), mv]));
}
const settings = { graphVersion: 'v25.0', relayUri: 'https://ocean-in-motion.com/auth/relay/', redirectUri: 'http://localhost:5757/auth/callback/',
  google: { clientId: 'g', clientSecret: 'gs' }, tiktok: { clientKey: 'tk', clientSecret: 'ts' }, meta: { appId: 'm', appSecret: 'ms' },
  linkedin: { clientId: 'l', clientSecret: 'ls' }, threads: { appId: 't', appSecret: 'tsec' }, x: { clientId: 'x', clientSecret: 'xs' } };
const tokens = () => ({
  youtube: { access_token: 'yt', refresh_token: 'ytr', expires_at: Date.now() + 3600e3 },
  tiktok: { access_token: 'tt', refresh_token: 'ttr', expires_at: Date.now() + 3600e3, open_id: 'o' },
  meta: { userToken: 'UT', expires_at: Date.now() + 50 * 864e5, selectedPageId: 'PG', pages: [{ id: 'PG', name: 'OIM Page', access_token: 'PT', ig: { id: 'IG', username: 'oim' } }] },
  linkedin: { access_token: 'li', expires_at: Date.now() + 50 * 864e5, sub: 'abc', authorUrn: 'urn:li:person:abc' },
  threads: { access_token: 'th', expires_at: Date.now() + 50 * 864e5, user_id: 'TU', username: 'oim' },
  x: { access_token: 'xa', refresh_token: 'xr', expires_at: Date.now() + 3600e3, username: 'oim' },
});
const videoMedia = () => ({ kind: 'video', videoPath: VID, videoSize: fs.statSync(VID).size, videoMime: 'video/mp4', duration: 2, width: 1080, height: 1920,
  title: 'Test', caption: 'Hello #oim', captions: {}, options: { tiktok: { privacy: 'PUBLIC_TO_EVERYONE' } }, covers: {}, coverPick: {}, coverFrameMs: 0 });
const photoMedia = (n = 1) => ({ kind: 'photo', photos: [JPG, JPG2, JPG, JPG2, JPG].slice(0, n).map(p => ({ path: p, size: fs.statSync(p).size })), caption: 'Photo day #oim (link) @you', captions: {}, options: {} });
const textMedia = () => ({ kind: 'text', caption: 'Just words #oim', captions: {}, options: {} });
function ctx(media, toks = tokens()) {
  const out = { warnings: [], updates: 0, saved: {} };
  out.ctx = { settings, clientTokens: toks, media, saveTokens: (k, v) => { out.saved[k] = v; }, update: () => { out.updates++; }, warn: w => out.warnings.push(w) };
  return out;
}

// ---------- fake apps ----------
const G = 'graph\\.facebook\\.com/v25\\.0';
function fakeMeta({ reelStatus = ['FINISHED'], rupload = 200 } = {}) {
  let n = 0, statusIdx = 0;
  net.on('GET', new RegExp(`${G}/me\\?`), () => R(200, { id: 'ME' }))
    .on('GET', new RegExp(`${G}/PG\\?`), () => R(200, { id: 'PG' }))
    .on('POST', new RegExp(`${G}/PG/photos`), () => R(200, { id: 'PH' + (++n), post_id: 'PG_' + n }))
    .on('GET', new RegExp(`${G}/PH\\d+\\?fields=images`), () => R(200, { images: [{ width: 1080, source: 'https://cdn.fb/p.jpg' }] }))
    .on('DELETE', new RegExp(`${G}/(PH|V)\\d+`), () => R(200, { success: true }))
    .on('POST', new RegExp(`${G}/PG/feed`), () => R(200, { id: 'PG_FEED' }))
    .on('POST', new RegExp(`${G}/PG/video_reels`), c => /upload_phase=start/.test(c.body) ? R(200, { video_id: 'FBV', upload_url: 'https://rupload.facebook.com/video-upload/v25.0/FBV' }) : R(200, { success: true }))
    .on('POST', /rupload\.facebook\.com\/video-upload/, () => R(200, { success: true }))
    .on('GET', new RegExp(`${G}/FBV\\?`), () => R(200, { status: { video_status: 'ready', processing_phase: { status: 'complete' }, publishing_phase: { status: 'complete' } }, permalink_url: '/reel/FBV' }))
    .on('POST', new RegExp(`${G}/FBV/thumbnails`), () => R(200, { success: true }))
    .on('POST', new RegExp(`${G}/IG/media$`), c => R(200, { id: 'C' + (++n), uri: /resumable/.test(c.body) ? `https://rupload.facebook.com/ig-api-upload/v25.0/C${n}` : undefined }))
    .on('POST', /rupload\.facebook\.com\/ig-api-upload/, () => rupload === 200 ? R(200, { success: true }) : R(400, { debug_info: { type: 'ProcessingFailedError' } }))
    .on('GET', new RegExp(`${G}/C\\d+\\?fields=status_code`), () => { const s = reelStatus[Math.min(statusIdx++, reelStatus.length - 1)]; return R(200, s === 'FINISHED' ? { status_code: 'FINISHED' } : { status_code: 'ERROR', status: s }); })
    .on('POST', new RegExp(`${G}/IG/media_publish`), () => R(200, { id: 'IGM' }))
    .on('GET', new RegExp(`${G}/IGM\\?`), () => R(200, { permalink: 'https://instagram.com/p/IGM' }))
    .on('POST', /graph-video\.facebook\.com\/v25\.0\/PG\/videos/, c => { const sz = (/file_size=(\d+)/.exec(c.body) || [])[1]; return /upload_phase=start/.test(c.body) ? R(200, { upload_session_id: 'S', video_id: 'V1', start_offset: '0', end_offset: sz }) : R(200, { start_offset: '1', end_offset: '1', success: true }); })
    .on('GET', new RegExp(`${G}/V1\\?`), () => R(200, { status: { video_status: 'ready' }, source: 'https://cdn.fb/v.mp4' }));
}
function fakeYouTube({ thumb = 200 } = {}) {
  net.on('POST', /oauth2\.googleapis\.com\/token/, () => R(200, { access_token: 'yt2', expires_in: 3600 }))
    .on('POST', /youtube\/v3\/videos\?uploadType=resumable/, () => R(200, {}, { location: 'https://upload.youtube/up1' }))
    .on('PUT', /upload\.youtube\/up1/, () => R(200, { id: 'YTID' }))
    .on('POST', /thumbnails\/set/, () => thumb === 200 ? R(200, {}) : R(403, { error: { message: 'The authenticated user doesn\'t have permissions to upload and set custom video thumbnails.' } }))
    .on('GET', /youtube\/v3\/videos\?part=status/, () => R(200, { items: [{ status: { uploadStatus: 'processed', privacyStatus: 'public' }, processingDetails: { processingStatus: 'succeeded' } }] }));
}
function fakeTikTok({ status = 'PUBLISH_COMPLETE' } = {}) {
  net.on('POST', /tiktokapis\.com\/v2\/oauth\/token/, () => R(200, { access_token: 'tt2', refresh_token: 'ttr2', expires_in: 86400 }))
    .on('POST', /creator_info\/query/, () => R(200, { data: { privacy_level_options: ['PUBLIC_TO_EVERYONE', 'SELF_ONLY'], max_video_post_duration_sec: 600 }, error: { code: 'ok' } }))
    .on('POST', /post\/publish\/video\/init/, () => R(200, { data: { publish_id: 'PUB', upload_url: 'https://open-upload.tiktokapis.com/up' }, error: { code: 'ok' } }))
    .on('PUT', /open-upload\.tiktokapis\.com/, () => R(201, {}))
    .on('POST', /publish\/status\/fetch/, () => R(200, { data: { status } }));
}
function fakeLinkedIn() {
  net.on('POST', /api\.linkedin\.com\/rest\/images\?action=initializeUpload/, () => R(200, { value: { uploadUrl: 'https://li-up/img', image: 'urn:li:image:1' } }))
    .on('PUT', /li-up\/img/, () => R(201, {}))
    .on('POST', /api\.linkedin\.com\/rest\/videos\?action=initializeUpload/, () => R(200, { value: { video: 'urn:li:video:1', uploadToken: '', uploadInstructions: [{ uploadUrl: 'https://li-up/vid', firstByte: 0, lastByte: fs.statSync(VID).size - 1 }] } }))
    .on('PUT', /li-up\/vid/, () => R(200, {}, { etag: '"E1"' }))
    .on('POST', /rest\/videos\?action=finalizeUpload/, () => R(200, {}))
    .on('GET', /rest\/videos\//, () => R(200, { status: 'AVAILABLE' }))
    .on('POST', /api\.linkedin\.com\/rest\/posts/, () => R(201, {}, { 'x-restli-id': 'urn:li:share:9' }));
}
function fakeThreads() {
  let n = 0;
  net.on('POST', /graph\.threads\.net\/v1\.0\/TU\/threads$/, () => R(200, { id: 'TC' + (++n) }))
    .on('GET', /graph\.threads\.net\/v1\.0\/TC\d+\?/, () => R(200, { status: 'FINISHED' }))
    .on('POST', /graph\.threads\.net\/v1\.0\/TU\/threads_publish/, () => R(200, { id: 'TP' }))
    .on('GET', /graph\.threads\.net\/v1\.0\/TP\?/, () => R(200, { permalink: 'https://threads.net/@oim/post/TP' }))
    .on('GET', /graph\.threads\.net\/refresh_access_token/, () => R(200, { access_token: 'th2', expires_in: 5184000 }));
}
function fakeX({ tweet = 201 } = {}) {
  let n = 0;
  net.on('POST', /api\.x\.com\/2\/oauth2\/token/, () => R(200, { access_token: 'xa2', refresh_token: 'xr2', expires_in: 7200 }))
    .on('POST', /api\.x\.com\/2\/media\/upload\/initialize/, () => R(200, { data: { id: 'M' + (++n) } }))
    .on('POST', /api\.x\.com\/2\/media\/upload\/M\d+\/append/, () => R(204))
    .on('POST', /api\.x\.com\/2\/media\/upload\/M\d+\/finalize/, () => R(200, { data: { id: 'M', processing_info: { state: 'succeeded' } } }))
    .on('POST', /api\.x\.com\/2\/tweets/, () => tweet === 201 ? R(201, { data: { id: 'TW1' } }) : R(tweet, { title: 'CreditsDepleted', detail: 'Your enrolled account does not have any credits' }));
}

// ---------- tiny test runner ----------
const results = [];
async function test(name, fn) {
  net.reset();
  const t0 = Date.now();
  try { await fn(); results.push({ name, ok: true, ms: Date.now() - t0 }); console.log('  \x1b[32m✓\x1b[0m', name); }
  catch (e) { results.push({ name, ok: false, err: e.message }); console.log('  \x1b[31m✗\x1b[0m', name, '\n     ', e.message); }
}
const assert = (c, m) => { if (!c) throw new Error(m || 'assertion failed'); };
const eq = (a, b, m) => assert(a === b, `${m || 'expected equal'}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);
async function rejects(p, re) { try { await p; } catch (e) { assert(re.test(e.message), `wrong error: ${e.message}`); return e; } throw new Error('expected an error'); }

(async () => {
  if (!haveFfmpeg) { console.log('ffmpeg is needed to build test videos.'); process.exit(1); }
  console.log('\nVideo posts');
  await test('YouTube video posts and sets the cover', async () => {
    fakeYouTube(); const c = ctx(videoMedia()); c.ctx.media.covers = { frame: JPG }; c.ctx.media.coverPick = { youtube: 'frame' };
    const r = await P.publish('youtube', c.ctx);
    eq(r.url, 'https://youtu.be/YTID'); eq(net.count(/thumbnails\/set/), 1, 'cover set once'); eq(c.warnings.length, 0, 'no warnings');
  });
  await test('YouTube: unverified channel still posts, with a clear cover warning', async () => {
    fakeYouTube({ thumb: 403 }); const c = ctx(videoMedia()); c.ctx.media.covers = { frame: JPG }; c.ctx.media.coverPick = { youtube: 'frame' };
    const r = await P.publish('youtube', c.ctx);
    eq(r.url, 'https://youtu.be/YTID'); assert(/youtube\.com\/verify/.test(c.warnings.join(' ')), 'warning mentions youtube.com/verify');
  });
  await test('YouTube refreshes an expired login before uploading', async () => {
    fakeYouTube(); const t = tokens(); t.youtube.expires_at = 0; const c = ctx(videoMedia(), t);
    await P.publish('youtube', c.ctx); eq(net.count(/oauth2\.googleapis/), 1); eq(c.saved.youtube.access_token, 'yt2');
  });
  await test('TikTok video posts', async () => { fakeTikTok(); const c = ctx(videoMedia()); const r = await P.publish('tiktok', c.ctx); assert(/Live/.test(r.message)); });
  await test('TikTok failure is reported', async () => { fakeTikTok({ status: 'FAILED' }); await rejects(P.publish('tiktok', ctx(videoMedia()).ctx), /TikTok/); });
  await test('Facebook Reel posts', async () => { fakeMeta(); const r = await P.publish('facebook', ctx(videoMedia()).ctx); assert(r.url, 'has link'); });
  await test('Instagram Reel posts via direct upload', async () => {
    fakeMeta(); const r = await P.publish('instagram', ctx(videoMedia()).ctx);
    eq(r.url, 'https://instagram.com/p/IGM'); eq(net.count(/media_publish/), 1);
  });
  await test('Instagram: a 2207076 failure is retried with a fresh Instagram-safe copy (not the same file)', async () => {
    fakeMeta({ reelStatus: ['Error: Media upload has failed with error code 2207076', 'FINISHED'] });
    const c = ctx(videoMedia()); const r = await P.publish('instagram', c.ctx);
    eq(r.url, 'https://instagram.com/p/IGM'); eq(net.count(/IG\/media$/, 'POST'), 2, 'second attempt made');
    assert(fs.existsSync(VID + '.ig.mp4'), 'safe copy made'); assert(/safe copy|Instagram-safe/.test(c.warnings.join(' ')), c.warnings.join(' | '));
    fs.rmSync(VID + '.ig.mp4', { force: true });
  });
  await test('Instagram: if the safe copy fails too, it goes through Facebook', async () => {
    fakeMeta({ reelStatus: ['Error: Media upload has failed with error code 2207076', 'Error: Media upload has failed with error code 2207076', 'FINISHED'] });
    const c = ctx(videoMedia()); const r = await P.publish('instagram', c.ctx);
    eq(r.url, 'https://instagram.com/p/IGM'); assert(net.calls.some(x => /video_url=/.test(x.body)), 'used video_url'); eq(net.count(new RegExp(`${G}/V1`), 'DELETE'), 1, 'hidden Facebook copy deleted');
    fs.rmSync(VID + '.ig.mp4', { force: true });
  });
  await test('Instagram gives up only after 3 different ways, with the file details', async () => {
    fakeMeta({ reelStatus: ['Error: Media upload has failed with error code 2207076'] });
    const e = await rejects(P.publish('instagram', ctx(videoMedia()).ctx), /couldn't process this video, even after trying 3 different ways/);
    assert(/1080×1920, H\.264/.test(e.message), e.message); eq(net.count(/IG\/media$/, 'POST'), 3);
    fs.rmSync(VID + '.ig.mp4', { force: true });
  });
  await test('Instagram: a file with its index at the end is fixed first (no re-encode)', async () => {
    const t = path.join(TMP, 'tail.mp4'); moovToEnd(VID, t);
    assert(!igcopy.videoInfo(t).moovFirst, 'fixture has moov at end');
    fakeMeta(); const m = { ...videoMedia(), videoPath: t, videoSize: fs.statSync(t).size };
    await P.publish('instagram', ctx(m).ctx);
    assert(fs.existsSync(t + '.fs.mp4') && igcopy.videoInfo(t + '.fs.mp4').moovFirst, 'fast-start copy used');
    const up = net.calls.find(x => /ig-api-upload/.test(x.url)); eq(up.headers.file_size, String(fs.statSync(t + '.fs.mp4').size));
  });
  await test('Instagram: no converter on this computer + a file IG can\'t take = goes through Facebook', async () => {
    const h = path.join(TMP, 'pcm.mov'); ff('-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=1', '-f', 'lavfi', '-i', 'sine=d=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'pcm_s16le', '-shortest', h);
    const real = igcopy.findTool; igcopy.findTool = () => null;
    try {
      fakeMeta(); const c = ctx({ ...videoMedia(), videoPath: h, videoSize: fs.statSync(h).size, videoMime: 'video/quicktime' });
      const r = await P.publish('instagram', c.ctx);
      eq(r.url, 'https://instagram.com/p/IGM'); eq(net.count(/ig-api-upload/), 0, 'no direct upload'); assert(/through Facebook/.test(c.warnings.join(' ')), c.warnings.join(' | '));
    } finally { igcopy.findTool = real; }
  });
  await test('Instagram falls back to handing the video over through Facebook', async () => {
    fakeMeta({ rupload: 400 });
    net.on('POST', new RegExp(`graph-video\\.facebook\\.com/v25\\.0/PG/videos`), cl => /upload_phase=start/.test(cl.body) || /start/.test(cl.body) ? R(200, { upload_session_id: 'S', video_id: 'V1', start_offset: '0', end_offset: String(fs.statSync(VID).size) }) : R(200, { start_offset: String(fs.statSync(VID).size), end_offset: String(fs.statSync(VID).size), success: true }));
    net.on('GET', new RegExp(`${G}/V1\\?`), () => R(200, { status: { video_status: 'ready' }, source: 'https://cdn.fb/v.mp4' }));
    const r = await P.publish('instagram', ctx(videoMedia()).ctx);
    eq(r.url, 'https://instagram.com/p/IGM'); assert(net.calls.some(c => /video_url=/.test(c.body)), 'used video_url');
    eq(net.count(new RegExp(`${G}/V1`), 'DELETE'), 1, 'hidden Facebook copy deleted');
  });
  await test('Instagram: expired login is caught before uploading', async () => {
    fakeMeta(); net.on('GET', new RegExp(`${G}/me\\?`), () => R(400, { error: { code: 190, message: 'Session has expired' } }));
    await rejects(P.publish('instagram', ctx(videoMedia()).ctx), /expired.*Reconnect/);
    eq(net.count(/IG\/media/), 0, 'did not try to upload');
  });
  await test('LinkedIn video posts', async () => { fakeLinkedIn(); const r = await P.publish('linkedin', ctx(videoMedia()).ctx); assert(/urn:li:share:9/.test(r.url)); });
  await test('X video posts', async () => { fakeX(); const r = await P.publish('x', ctx(videoMedia()).ctx); assert(/status\/TW1/.test(r.url)); });
  await test('X: out of credits gives a clear message', async () => { fakeX({ tweet: 402 }); await rejects(P.publish('x', ctx(textMedia()).ctx), /credits/); });
  await test('YouTube refuses photo posts with a clear message', async () => { await rejects(P.publish('youtube', ctx(photoMedia()).ctx), /only takes videos/); });

  console.log('\nPhoto posts');
  await test('Facebook single photo', async () => { fakeMeta(); const r = await P.publish('facebook', ctx(photoMedia(1)).ctx); assert(/facebook\.com/.test(r.url)); });
  await test('Facebook album (3 photos)', async () => {
    fakeMeta(); await P.publish('facebook', ctx(photoMedia(3)).ctx);
    const feed = net.calls.find(c => /PG\/feed/.test(c.url)); assert(feed && /attached_media/.test(feed.body), 'album uses attached_media'); eq(net.count(/PG\/photos/), 3);
  });
  await test('Instagram single photo (hidden Facebook copy deleted after)', async () => {
    fakeMeta(); await P.publish('instagram', ctx(photoMedia(1)).ctx);
    eq(net.count(/media_publish/), 1); eq(net.count(/PH\d+\?access_token/, 'DELETE'), 1);
  });
  await test('Instagram carousel (3 photos)', async () => {
    fakeMeta(); await P.publish('instagram', ctx(photoMedia(3)).ctx);
    assert(net.calls.some(c => /media_type=CAROUSEL/.test(c.body)), 'carousel container'); eq(net.count(/PH\d+\?access_token/, 'DELETE'), 3);
  });
  await test('LinkedIn multi-photo', async () => {
    fakeLinkedIn(); await P.publish('linkedin', ctx(photoMedia(3)).ctx);
    const post = net.calls.find(c => /rest\/posts/.test(c.url)); assert(/multiImage/.test(post.body)); eq(net.count(/images\?action=initializeUpload/), 3);
  });
  await test('LinkedIn escapes ( ) @ and keeps #hashtags', async () => {
    fakeLinkedIn(); await P.publish('linkedin', ctx(photoMedia(1)).ctx);
    const body = JSON.parse(net.calls.find(c => /rest\/posts/.test(c.url)).body);
    assert(body.commentary.includes('\\(link\\)') && body.commentary.includes('\\@you') && body.commentary.includes('{hashtag|\\#|oim}'), body.commentary);
  });
  await test('Threads photo', async () => { fakeMeta(); fakeThreads(); const r = await P.publish('threads', ctx(photoMedia(1)).ctx); assert(/threads\.net/.test(r.url)); });
  await test('Threads carousel', async () => { fakeMeta(); fakeThreads(); await P.publish('threads', ctx(photoMedia(3)).ctx); assert(net.calls.some(c => /media_type=CAROUSEL/.test(c.body))); });
  await test('X photos (max 4 sent)', async () => { fakeX(); await P.publish('x', ctx(photoMedia(5)).ctx); eq(net.count(/media\/upload\/initialize/), 4); });

  console.log('\nText posts');
  await test('Facebook text', async () => { fakeMeta(); await P.publish('facebook', ctx(textMedia()).ctx); eq(net.count(/PG\/feed/), 1); });
  await test('LinkedIn text', async () => { fakeLinkedIn(); await P.publish('linkedin', ctx(textMedia()).ctx); const b = JSON.parse(net.calls.find(c => /rest\/posts/.test(c.url)).body); assert(!b.content, 'no media'); });
  await test('Threads text', async () => { fakeThreads(); await P.publish('threads', ctx(textMedia()).ctx); assert(net.calls.some(c => /media_type=TEXT/.test(c.body))); });
  await test('X text', async () => { fakeX(); await P.publish('x', ctx(textMedia()).ctx); eq(net.count(/media\/upload/), 0); });
  await test('Instagram refuses text-only', async () => { await rejects(P.publish('instagram', ctx(textMedia()).ctx), /photo or video/); });

  console.log('\nStaying logged in');
  await test('YouTube login renewed in the background', async () => { fakeYouTube(); const c = ctx(videoMedia()); const r = await P.keepAlive('youtube', c.ctx); assert(r.ok); eq(c.saved.youtube.access_token, 'yt2'); });
  await test('TikTok login renewed (1-year refresh token rolls forward)', async () => { fakeTikTok(); const c = ctx(videoMedia()); const r = await P.keepAlive('tiktok', c.ctx); assert(r.ok); eq(c.saved.tiktok.refresh_token, 'ttr2'); });
  await test('Facebook login extended before it runs out', async () => {
    fakeMeta(); net.on('GET', /oauth\/access_token\?grant_type=fb_exchange_token/, () => R(200, { access_token: 'UT2', expires_in: 5184000 }));
    const t = tokens(); t.meta.expires_at = Date.now() + 10 * 864e5; const c = ctx(videoMedia(), t);
    const r = await P.keepAlive('meta', c.ctx); assert(r.ok && !r.warn, JSON.stringify(r)); eq(c.saved.meta.userToken, 'UT2');
  });
  await test('Facebook dead login is flagged', async () => {
    fakeMeta(); net.on('GET', new RegExp(`${G}/me\\?`), () => R(400, { error: { code: 190 } }));
    const r = await P.keepAlive('meta', ctx(videoMedia()).ctx); assert(!r.ok && /Reconnect/.test(r.message));
  });
  await test('Threads login renewed', async () => { fakeThreads(); const c = ctx(textMedia()); const r = await P.keepAlive('threads', c.ctx); assert(r.ok); eq(c.saved.threads.access_token, 'th2'); });
  await test('X login renewed (rotating refresh token saved)', async () => { fakeX(); const c = ctx(textMedia()); const r = await P.keepAlive('x', c.ctx); assert(r.ok); eq(c.saved.x.refresh_token, 'xr2'); });
  await test('LinkedIn warns 10 days before the 60-day sign-in', async () => {
    const t = tokens(); t.linkedin.expires_at = Date.now() + 5 * 864e5; const r = await P.keepAlive('linkedin', ctx(textMedia(), t).ctx);
    assert(r.ok && r.warn && /5 days/.test(r.message), JSON.stringify(r));
  });
  await test('No internet is not treated as a broken login', async () => {
    net.routes = []; const saved = P.hooks.transport; P.hooks.transport = async () => { throw new Error('getaddrinfo ENOTFOUND oauth2.googleapis.com'); };
    try { const r = await P.keepAlive('youtube', ctx(videoMedia()).ctx); assert(r.ok && r.offline); } finally { P.hooks.transport = saved; }
  });

  console.log('\nAnalytics');
  const A = require('../lib/analytics');
  const day = d => new Date(Date.now() - d * 864e5).toISOString();
  await test('Analytics reads every app at once, and one failing app does not block the others', async () => {
    net.on('GET', /youtube\/v3\/channels/, () => R(200, { items: [{ snippet: { title: 'OIM' }, statistics: { subscriberCount: '120', viewCount: '5000', videoCount: '9' }, contentDetails: { relatedPlaylists: { uploads: 'UU1' } } }] }))
      .on('GET', /youtube\/v3\/playlistItems/, () => R(200, { items: [{ contentDetails: { videoId: 'A' } }, { contentDetails: { videoId: 'B' } }] }))
      .on('GET', /youtube\/v3\/videos\?part=snippet,statistics/, () => R(200, { items: [{ id: 'A', snippet: { title: 'Vid A', publishedAt: day(2), thumbnails: { medium: { url: 'a.jpg' } } }, statistics: { viewCount: '300', likeCount: '20', commentCount: '3' } }, { id: 'B', snippet: { title: 'Old', publishedAt: day(60), thumbnails: {} }, statistics: { viewCount: '999' } }] }))
      .on('GET', new RegExp(`${G}/IG\\?`), () => R(200, { username: 'oim', followers_count: 800, media_count: 40 }))
      .on('GET', new RegExp(`${G}/IG/media\\?`), () => R(200, { data: [{ id: 'm1', caption: 'Reel!', media_type: 'VIDEO', media_product_type: 'REELS', permalink: 'https://ig/m1', timestamp: day(1), like_count: 50, comments_count: 4 }] }))
      .on('GET', new RegExp(`${G}/m1/insights`), () => R(200, { data: [{ name: 'views', values: [{ value: 1000 }] }, { name: 'reach', values: [{ value: 700 }] }, { name: 'saved', values: [{ value: 9 }] }, { name: 'shares', values: [{ value: 6 }] }] }))
      .on('GET', new RegExp(`${G}/PG\\?fields=name`), () => R(400, { error: { message: 'Session has expired' } }))
      .on('GET', /threads\.net\/v1\.0\/TU\?/, () => R(200, { username: 'oim' }))
      .on('GET', /threads_insights/, () => R(200, { data: [{ name: 'followers_count', total_value: { value: 55 } }] }))
      .on('GET', /threads\.net\/v1\.0\/TU\/threads\?/, () => R(200, { data: [{ id: 'th1', text: 'hi', permalink: 'https://threads/th1', timestamp: day(3), media_type: 'TEXT_POST' }] }))
      .on('GET', /threads\.net\/v1\.0\/th1\/insights/, () => R(200, { data: [{ name: 'views', values: [{ value: 40 }] }, { name: 'likes', values: [{ value: 5 }] }, { name: 'replies', values: [{ value: 1 }] }, { name: 'reposts', values: [{ value: 2 }] }] }))
      .on('GET', /tiktokapis\.com\/v2\/user\/info/, () => R(200, { error: { code: 'scope_not_authorized' } }));
    const c = ctx(textMedia());
    const out = await A.forBrand(c.ctx, ['youtube', 'instagram', 'facebook', 'threads', 'tiktok', 'linkedin', 'x']);
    eq(out.youtube.account.followers, 120); eq(out.youtube.totals.views30, 300, 'only last 30 days counted');
    eq(out.instagram.posts[0].metrics.views, 1000); eq(out.instagram.posts[0].metrics.saves, 9); eq(out.instagram.account.followers, 800);
    assert(!out.facebook.ok && /Reconnect/.test(out.facebook.error), 'facebook error shown, others fine');
    eq(out.threads.account.followers, 55); eq(out.threads.posts[0].metrics.shares, 2);
    assert(/approves/.test(out.tiktok.note), 'tiktok explains the approval step');
    assert(/partner/.test(out.linkedin.note)); assert(out.x.notLoaded, 'X not read unless asked (costs credits)'); eq(net.count(/api\.x\.com/), 0);
  });
  await test('Analytics: X stats load when asked', async () => {
    net.on('GET', /api\.x\.com\/2\/users\/me/, () => R(200, { data: { id: '9', username: 'oim', public_metrics: { followers_count: 33, tweet_count: 4 } } }))
      .on('GET', /api\.x\.com\/2\/users\/9\/tweets/, () => R(200, { data: [{ id: 't1', text: 'yo', created_at: day(1), public_metrics: { impression_count: 90, like_count: 3, reply_count: 1, retweet_count: 1, quote_count: 0 } }] }));
    const out = await A.forBrand(ctx(textMedia()).ctx, ['x'], { withX: true });
    eq(out.x.account.followers, 33); eq(out.x.totals.views30, 90);
  });
  await test('Analytics: Instagram missing insights permission explains the fix', async () => {
    net.on('GET', new RegExp(`${G}/IG\\?`), () => R(200, { username: 'oim', followers_count: 1, media_count: 1 }))
      .on('GET', new RegExp(`${G}/IG/media\\?`), () => R(200, { data: [{ id: 'm1', timestamp: day(1), like_count: 2 }] }))
      .on('GET', new RegExp(`${G}/m1/insights`), () => R(403, { error: { message: '(#10) Application does not have permission for this action', type: 'OAuthException' } }));
    const out = await A.forBrand(ctx(textMedia()).ctx, ['instagram']);
    assert(out.instagram.ok && /Reconnect/.test(out.instagram.note), JSON.stringify(out.instagram.note)); eq(out.instagram.posts[0].metrics.likes, 2);
  });

  console.log('\nHelpers');
  await test('LinkedIn API version list is recent months', async () => { const v = P._test.liVersions(); assert(/^\d{6}$/.test(v[0]) && v.length >= 12); });
  await test('Video inspector reads size, codec and fps', async () => {
    const i = igcopy.videoInfo(VID); eq(i.width, 1080); eq(i.height, 1920); eq(i.codec, 'avc1'); assert(Math.round(i.fps) === 30, 'fps ' + i.fps);
    assert(!igcopy.needsCopy(i, fs.statSync(VID).size), 'a normal 1080p H.264 file needs no copy');
    eq(i.audio.codec, 'mp4a'); assert(i.moovFirst, 'index first');
  });
  await test('Video inspector flags 10-bit/4:2:2 color and PCM / 96 kHz audio', async () => {
    const h = path.join(TMP, 'pro.mov'); ff('-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=1', '-f', 'lavfi', '-i', 'sine=d=1:r=96000', '-c:v', 'libx264', '-pix_fmt', 'yuv422p', '-c:a', 'pcm_s24le', '-shortest', h);
    const i = igcopy.videoInfo(h); assert(igcopy.needsCopy(i, fs.statSync(h).size), 'flagged'); const w = igcopy.why(i, fs.statSync(h).size);
    assert(/4:2:2/.test(w) && /audio/.test(w), w);
  });
  await test('Fast-start fix keeps every frame and sample identical', async () => {
    const t = path.join(TMP, 'tail2.mp4'); moovToEnd(VID, t); const f = await igcopy.fastStart(t);
    const md5 = x => execFileSync('ffmpeg', ['-v', 'error', '-i', x, '-f', 'framemd5', '-']).toString();
    eq(md5(f), md5(VID)); eq(await igcopy.fastStart(VID), null, 'already fine: left alone');
  });
  await test('HEVC 120 fps video gets an Instagram copy', async () => {
    const h = path.join(TMP, 'h.mp4'); ff('-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=120:d=1', '-c:v', 'libx265', '-tag:v', 'hvc1', '-x265-params', 'log-level=error', '-pix_fmt', 'yuv420p', h);
    const i = igcopy.videoInfo(h); assert(igcopy.needsCopy(i, fs.statSync(h).size), 'flagged'); const c = await igcopy.makeCopy(h, i);
    const j = igcopy.videoInfo(c.path); eq(j.codec, 'avc1'); assert(j.fps <= 60.5, 'fps capped');
  });

  const bad = results.filter(r => !r.ok);
  console.log(`\n${results.length - bad.length}/${results.length} passed${bad.length ? `, ${bad.length} failed` : ''}\n`);
  fs.rmSync(TMP, { recursive: true, force: true });
  process.exit(bad.length ? 1 : 0);
})();
