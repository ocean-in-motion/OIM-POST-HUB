// OIM SOCIAL HUB — Analytics. Reads followers and recent-post stats from each connected app.
// Every app is read on its own; one app failing (or lacking a permission) never blocks the others.
'use strict';
const P = require('./platforms');
const { request, form, youtubeToken, tiktokToken, metaPage, threadsToken, xToken } = P._internal;

const n = v => (v === undefined || v === null || v === '' ? null : Number(v));
const sum = (posts, k) => posts.reduce((a, p) => a + (p.metrics[k] || 0), 0);
// run async fns with a small concurrency limit (be gentle with rate limits)
async function pool(items, limit, fn) {
  const out = new Array(items.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}
const permissionNote = (r, fix) => {
  const m = (r && r.json && r.json.error && (r.json.error.message || r.json.error.code)) || '';
  return /permission|scope|insufficient|not authorized|#10|#200|OAuthException/i.test(String(m) + (r && r.text || '')) ? fix : null;
};

async function youtube(ctx) {
  const token = await youtubeToken(ctx), H = { headers: { Authorization: `Bearer ${token}` } }, Y = 'https://www.googleapis.com/youtube/v3';
  const ch = await request(`${Y}/channels?part=snippet,statistics,contentDetails&mine=true`, H);
  const c = ch.json && ch.json.items && ch.json.items[0];
  if (!c) throw new Error('Couldn\'t read the YouTube channel.');
  const ids = [];
  const pl = await request(`${Y}/playlistItems?part=contentDetails&maxResults=25&playlistId=${c.contentDetails.relatedPlaylists.uploads}`, H);
  ((pl.json && pl.json.items) || []).forEach(it => ids.push(it.contentDetails.videoId));
  let posts = [];
  if (ids.length) {
    const v = await request(`${Y}/videos?part=snippet,statistics,contentDetails&id=${ids.join(',')}`, H);
    posts = ((v.json && v.json.items) || []).map(x => ({
      id: x.id, url: `https://youtu.be/${x.id}`, date: x.snippet.publishedAt, text: x.snippet.title,
      thumb: (x.snippet.thumbnails.medium || x.snippet.thumbnails.default || {}).url, type: 'video',
      metrics: { views: n(x.statistics.viewCount), likes: n(x.statistics.likeCount), comments: n(x.statistics.commentCount) },
    }));
  }
  return { account: { name: c.snippet.title, followers: n(c.statistics.subscriberCount), followersLabel: 'subscribers', totalViews: n(c.statistics.viewCount), postsCount: n(c.statistics.videoCount) }, posts };
}

async function instagram(ctx) {
  const page = metaPage(ctx);
  if (!page.ig) throw new Error('No Instagram account is linked to this brand\'s Facebook Page.');
  const tok = ctx.clientTokens.meta.userToken || page.access_token, G = `https://graph.facebook.com/${ctx.settings.graphVersion}`;
  const acc = await request(`${G}/${page.ig.id}?` + form({ fields: 'username,followers_count,media_count', access_token: tok }));
  if (acc.status !== 200) throw new Error('Couldn\'t read Instagram. Reconnect Facebook + Instagram in Accounts.');
  const m = await request(`${G}/${page.ig.id}/media?` + form({ fields: 'id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count,thumbnail_url,media_url', limit: 25, access_token: tok }));
  const items = (m.json && m.json.data) || [];
  let note = null;
  const posts = await pool(items, 5, async x => {
    const metrics = { views: null, likes: n(x.like_count), comments: n(x.comments_count), shares: null, saves: null, reach: null };
    const ins = await request(`${G}/${x.id}/insights?` + form({ metric: 'reach,saved,shares,views', access_token: tok }));
    if (ins.status === 200) for (const d of ins.json.data || []) { const v = d.values && d.values[0] ? d.values[0].value : d.total_value && d.total_value.value; ({ reach: () => (metrics.reach = n(v)), saved: () => (metrics.saves = n(v)), shares: () => (metrics.shares = n(v)), views: () => (metrics.views = n(v)) })[d.name]?.(); }
    else note = note || permissionNote(ins, 'Views, reach, saves and shares need one more permission: click Reconnect next to Facebook + Instagram in Accounts.') || null;
    return { id: x.id, url: x.permalink, date: x.timestamp, text: x.caption || '', thumb: x.thumbnail_url || x.media_url, type: x.media_product_type === 'REELS' ? 'reel' : (x.media_type || '').toLowerCase(), metrics };
  });
  return { account: { name: '@' + acc.json.username, followers: n(acc.json.followers_count), followersLabel: 'followers', postsCount: n(acc.json.media_count) }, posts, note };
}

async function facebook(ctx) {
  const page = metaPage(ctx), G = `https://graph.facebook.com/${ctx.settings.graphVersion}`, tok = page.access_token;
  const acc = await request(`${G}/${page.id}?` + form({ fields: 'name,followers_count,fan_count', access_token: tok }));
  if (acc.status !== 200) throw new Error('Couldn\'t read the Facebook Page. Reconnect Facebook + Instagram in Accounts.');
  const r = await request(`${G}/${page.id}/posts?` + form({ fields: 'id,message,created_time,permalink_url,full_picture,shares,reactions.summary(total_count).limit(0),comments.summary(total_count).limit(0)', limit: 25, access_token: tok }));
  let note = r.status === 200 ? null : permissionNote(r, 'Post stats need one more permission: click Reconnect next to Facebook + Instagram in Accounts.') || 'Couldn\'t read the Page\'s posts.';
  const items = (r.json && r.json.data) || [];
  const posts = await pool(items, 5, async x => {
    const metrics = { views: null, likes: x.reactions && x.reactions.summary ? n(x.reactions.summary.total_count) : null, comments: x.comments && x.comments.summary ? n(x.comments.summary.total_count) : null, shares: x.shares ? n(x.shares.count) : 0 };
    const ins = await request(`${G}/${x.id}/insights?` + form({ metric: 'post_impressions_unique', access_token: tok }));
    if (ins.status === 200) { const d = (ins.json.data || [])[0]; if (d && d.values && d.values[0]) metrics.reach = n(d.values[0].value); }
    return { id: x.id, url: x.permalink_url, date: x.created_time, text: x.message || '', thumb: x.full_picture, type: 'post', metrics };
  });
  return { account: { name: acc.json.name, followers: n(acc.json.followers_count ?? acc.json.fan_count), followersLabel: 'followers' }, posts, note };
}

async function threads(ctx) {
  const t = await threadsToken(ctx), T = 'https://graph.threads.net/v1.0', uid = t.user_id || 'me';
  const me = await request(`${T}/${uid}?` + form({ fields: 'username', access_token: t.access_token }));
  let followers = null, note = null;
  const fi = await request(`${T}/${uid}/threads_insights?` + form({ metric: 'followers_count', access_token: t.access_token }));
  if (fi.status === 200) { const d = (fi.json.data || [])[0]; followers = d && d.total_value ? n(d.total_value.value) : null; }
  else note = 'Views and followers need the threads_manage_insights permission: turn it on in the Meta app\'s Threads use case, then Reconnect Threads.';
  const r = await request(`${T}/${uid}/threads?` + form({ fields: 'id,text,permalink,timestamp,media_type,thumbnail_url,media_url', limit: 25, access_token: t.access_token }));
  const items = (r.json && r.json.data) || [];
  const posts = await pool(items, 5, async x => {
    const metrics = { views: null, likes: null, comments: null, shares: null };
    const ins = await request(`${T}/${x.id}/insights?` + form({ metric: 'views,likes,replies,reposts,quotes', access_token: t.access_token }));
    if (ins.status === 200) for (const d of ins.json.data || []) { const v = n(d.values && d.values[0] ? d.values[0].value : d.total_value && d.total_value.value); if (d.name === 'views') metrics.views = v; if (d.name === 'likes') metrics.likes = v; if (d.name === 'replies') metrics.comments = v; if (d.name === 'reposts' || d.name === 'quotes') metrics.shares = (metrics.shares || 0) + (v || 0); }
    return { id: x.id, url: x.permalink, date: x.timestamp, text: x.text || '', thumb: x.thumbnail_url || (x.media_type === 'IMAGE' ? x.media_url : null), type: (x.media_type || 'text').toLowerCase(), metrics };
  });
  return { account: { name: '@' + ((me.json && me.json.username) || t.username || 'threads'), followers, followersLabel: 'followers' }, posts, note };
}

async function tiktok(ctx) {
  const token = await tiktokToken(ctx), H = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const u = await request('https://open.tiktokapis.com/v2/user/info/?fields=display_name,follower_count,likes_count,video_count', { headers: H });
  const code = u.json && u.json.error && u.json.error.code;
  if (code && code !== 'ok') return { account: { name: 'TikTok' }, posts: [], note: 'TikTok only shares follower and view counts after TikTok approves the Hub\'s stats permissions (user.info.stats and video.list). Once approved, turn on "TikTok stats" in Setup → Connect TikTok and Reconnect TikTok.' };
  const user = (u.json.data && u.json.data.user) || {};
  const v = await request('https://open.tiktokapis.com/v2/video/list/?fields=id,title,video_description,cover_image_url,share_url,create_time,view_count,like_count,comment_count,share_count', { method: 'POST', headers: H, body: JSON.stringify({ max_count: 20 }) });
  const vids = (v.json && v.json.data && v.json.data.videos) || [];
  return {
    account: { name: user.display_name || 'TikTok', followers: n(user.follower_count), followersLabel: 'followers', postsCount: n(user.video_count), totalLikes: n(user.likes_count) },
    posts: vids.map(x => ({ id: x.id, url: x.share_url, date: new Date(x.create_time * 1000).toISOString(), text: x.title || x.video_description || '', thumb: x.cover_image_url, type: 'video', metrics: { views: n(x.view_count), likes: n(x.like_count), comments: n(x.comment_count), shares: n(x.share_count) } })),
  };
}

async function x(ctx) {
  const token = await xToken(ctx), H = { headers: { Authorization: `Bearer ${token}` } };
  const me = await request('https://api.x.com/2/users/me?user.fields=public_metrics', H);
  if (me.status !== 200) throw new Error('Couldn\'t read X. Reconnect X in Accounts.');
  const u = me.json.data;
  const tw = await request(`https://api.x.com/2/users/${u.id}/tweets?max_results=10&tweet.fields=public_metrics,created_at`, H);
  return {
    account: { name: '@' + u.username, followers: n(u.public_metrics.followers_count), followersLabel: 'followers', postsCount: n(u.public_metrics.tweet_count) },
    posts: ((tw.json && tw.json.data) || []).map(t => ({ id: t.id, url: `https://x.com/${u.username}/status/${t.id}`, date: t.created_at, text: t.text, thumb: null, type: 'post', metrics: { views: n(t.public_metrics.impression_count), likes: n(t.public_metrics.like_count), comments: n(t.public_metrics.reply_count), shares: n((t.public_metrics.retweet_count || 0) + (t.public_metrics.quote_count || 0)) } })),
    note: 'Reading X stats uses your X credits (about half a cent per post read), so X only refreshes when you click Load X stats.',
  };
}

const FETCH = { youtube, instagram, facebook, threads, tiktok, x };
const TOKEN_KEY = p => (p === 'facebook' || p === 'instagram' ? 'meta' : p);

// One brand: every connected app, in parallel. opts.withX: X costs credits, so it's only read on request.
async function forBrand(ctx, platforms, { withX = false, cachedX = null } = {}) {
  const out = {};
  await Promise.all(platforms.map(async pid => {
    if (pid === 'linkedin') { out.linkedin = ctx.clientTokens.linkedin ? { ok: true, account: { name: (ctx.clientTokens.linkedin.authors || [])[0]?.name || ctx.clientTokens.linkedin.name || 'LinkedIn' }, posts: [], note: 'LinkedIn only shares post stats with its approved partner apps. See them on LinkedIn under your post → Analytics.' } : null; return; }
    if (!FETCH[pid] || !ctx.clientTokens[TOKEN_KEY(pid)]) return;
    if (pid === 'x' && !withX) { out.x = cachedX || { ok: true, account: { name: 'X' }, posts: [], note: 'Reading X stats uses your X credits, so it only loads when you click Load X stats.', notLoaded: true }; return; }
    try {
      const r = await FETCH[pid](ctx);
      r.posts.sort((a, b) => new Date(b.date) - new Date(a.date));
      const recent = r.posts.filter(p => Date.now() - new Date(p.date) < 30 * 864e5);
      r.totals = { posts30: recent.length, views30: sum(recent, 'views'), likes30: sum(recent, 'likes'), comments30: sum(recent, 'comments'), shares30: sum(recent, 'shares') };
      const eng = recent.filter(p => p.metrics.views);
      r.totals.engagement30 = eng.length ? (sum(eng, 'likes') + sum(eng, 'comments') + sum(eng, 'shares')) / sum(eng, 'views') : null;
      out[pid] = { ok: true, ...r };
    } catch (e) { out[pid] = { ok: false, error: e.message, posts: [] }; }
  }));
  return out;
}

module.exports = { forBrand, _test: { pool } };
