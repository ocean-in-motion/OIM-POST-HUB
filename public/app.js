// OIM SOCIAL HUB — app
'use strict';

// ================= icons =================
const ICON_PATHS = {
  send:'<path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/>',
  chart:'<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  sliders:'<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  userPlus:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon:'<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  key:'<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  play:'<path d="M6 3l14 9-14 9V3z" fill="currentColor"/>',
  pause:'<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/>',
  volume:'<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  mute:'<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m23 9-6 6M17 9l6 6"/>',
  rotL:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  rotR:'<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  film:'<rect x="2" y="2" width="20" height="20" rx="2.18"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  alert:'<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  bang:'<path d="M12 6v8M12 18h.01"/>',
  info:'<path d="M12 11v6M12 7h.01"/>',
  chevDown:'<path d="m6 9 6 6 6-6"/>', chevUp:'<path d="m18 15-6-6-6 6"/>', chevL:'<path d="m15 18-6-6 6-6"/>', chevR:'<path d="m9 18 6-6-6-6"/>',
  copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  trash:'<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  external:'<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  paste:'<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  eye:'<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  hash:'<path d="M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"/>',
  fingerprint:'<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>',
  lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  type:'<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  inbox:'<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
};
const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24">${ICON_PATHS[n] || ''}</svg>`;
const ICONS = {
  youtube:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1c.4-1.6.5-3.2.5-4.8s-.1-3.2-.5-4.8zM9.7 15.1V8.9L15.5 12l-5.8 3.1z"/></svg>',
  tiktok:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 2h-3.3v13.3a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9.1a6.3 6.3 0 1 0 5.3 6.2V8.6a7.9 7.9 0 0 0 4.6 1.5V6.8a4.6 4.6 0 0 1-4.6-4.8z"/></svg>',
  instagram:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
  facebook:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.3c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2H7.6v3.6h2.7V22H14v-9.9h2.7l.4-3.6H14z"/></svg>',
  linkedin:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45z"/></svg>',
  threads:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M16.4 11.3c-.3-2.6-1.9-4-4.3-4-2.6 0-4.1 1.9-4.1 4.7 0 2.9 1.6 4.7 4.2 4.7 2.5 0 4-1.6 4.2-4.4.3-4.6-1.3-7.8-5.6-7.8C6.5 4.5 4 7.5 4 12s2.6 7.5 6.9 7.5c2.5 0 4.5-.8 5.8-2.3"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.68l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12z"/></svg>',
};
const UI = {
  heart:'<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4 7 4c2.2 0 3.6 1.2 5 3 1.4-1.8 2.8-3 5-3 4 0 6.2 4.2 4.6 7.8C19.5 16.4 12 21 12 21z"/></svg>',
  comment:'<svg viewBox="0 0 24 24"><path d="M12 3C6.5 3 2 6.8 2 11.5c0 2.6 1.4 4.9 3.6 6.5L5 22l4.3-2.4c.9.2 1.8.3 2.7.3 5.5 0 10-3.8 10-8.5S17.5 3 12 3z"/></svg>',
  share:'<svg viewBox="0 0 24 24"><path d="M13 4v4C6 9 3 14 2 20c2.5-3.5 6-5.1 11-5.1V19l9-7.5L13 4z"/></svg>',
  save:'<svg viewBox="0 0 24 24"><path d="M6 2h12a1 1 0 0 1 1 1v19l-7-4.5L5 22V3a1 1 0 0 1 1-1z"/></svg>',
  music:'♫',
};
function hydrateIcons(root = document) {
  root.querySelectorAll('i[data-i]').forEach(el => { const t = document.createElement('template'); t.innerHTML = icon(el.dataset.i, el.className); el.replaceWith(t.content.firstChild); });
  root.querySelectorAll('[data-ic]').forEach(el => { el.innerHTML = ICONS[el.dataset.ic]; });
}

// ================= constants & state =================
const PLATFORMS = [
  { id:'tiktok',    label:'TikTok',    short:'TikTok',  limit:2200, tagMax:5,  tagNote:'TikTok shows a 5-hashtag cap on many accounts' },
  { id:'instagram', label:'Instagram', short:'Reels',   limit:2200, tagMax:5,  tagNote:'Instagram allows 5 hashtags per post (caption + comments)' },
  { id:'youtube',   label:'YouTube',   short:'YouTube', limit:5000, tagMax:60, tagNote:'YouTube ignores ALL hashtags past 60; first 3 show above the title' },
  { id:'facebook',  label:'Facebook',  short:'Facebook',limit:63206,tagMax:30, tagNote:'Facebook has no hard cap — a few relevant tags works best' },
  { id:'linkedin',  label:'LinkedIn',  short:'LinkedIn',limit:3000, tagMax:5,  tagNote:'LinkedIn works best with 3–5 hashtags' },
  { id:'threads',   label:'Threads',   short:'Threads', limit:500,  tagMax:1,  tagNote:'Threads makes only one hashtag per post into a topic tag' },
  { id:'x',         label:'X',         short:'X',       limit:280,  tagMax:2,  tagNote:'X recommends 1–2 hashtags — they count toward the 280 characters' },
];
const ORDER = ['youtube','tiktok','instagram','facebook','linkedin','threads','x'];
// Which apps take each kind of post through their API.
const KIND_APPS = { video: ORDER, photo: ['instagram','facebook','linkedin','threads','x'], text: ['facebook','linkedin','threads','x'] };
const KIND_WHY = { photo: { youtube:'Video only', tiktok:'Photos after TikTok approval' }, text: { youtube:'Video only', tiktok:'Video only', instagram:'Needs a photo or video' } };
// X counts links as 23 characters and emoji/styled letters as 2.
const capLen = (pid, text) => pid !== 'x' ? text.length : [...String(text).replace(/https?:\/\/\S+/g, 'x'.repeat(23))].reduce((n, c) => n + (c.codePointAt(0) > 0x10FF ? 2 : 1), 0);
const EMOJIS = ['🔥','✨','👇','👆','📍','💯','🙌','❤️','😍','🎉','✅','📲','🚗','🏡','💼','⭐'];
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = { get(k, d){ try { const v = localStorage.getItem('oim.'+k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v){ try { localStorage.setItem('oim.'+k, JSON.stringify(v)); } catch {} } };

let state = { clients:[], configured:{} };
let library = { hashtagGroups:[], templates:[] };
const selected = new Set(store.get('selected', []));
// Two covers can exist at once: a frame from the video and an uploaded image. Each app uses the one picked for it.
const noCover = () => ({ frameSet:false, frameBlob:null, frameId:null, frameUrl:null, coverFrameMs:0, imageBlob:null, imageId:null, coverUrl:null,
  coverPick: { youtube:'frame', instagram:'image', facebook:'image', linkedin:'image' } });
const coverPickFor = pid => pid === 'tiktok' ? 'frame' : (media.imageBlob && media.coverPick[pid] === 'image' ? 'image' : 'frame');
const hasCover = () => media.frameSet || !!media.imageBlob;
const newMedia = () => ({ postType:'video', photos:[], file:null, url:null, videoId:null, uploading:false, uploadPromise:null, w:0, h:0, duration:0, playable:true,
  rotation:0, postAs:'auto', ...noCover(), status:'' });
let media = newMedia();
// Each brand is its own page: its own video, caption, hashtags and accounts. Nothing is shared between brands.
let activeClient = store.get('activeClient', null);
const workspaces = {}; // brand id -> that brand's video/cover state
const currentClient = () => state.clients.find(c => c.id === activeClient) || null;
const usesP = (c, p) => !(c && c.off || []).includes(p);
const appsFor = () => KIND_APPS[media.postType] || ORDER;
const activeSel = () => [...selected].filter(k => { if (!activeClient || !k.startsWith(activeClient + ':')) return false; const p = k.split(':')[1]; return usesP(currentClient(), p) && appsFor().includes(p); });
const hasContent = () => media.postType === 'video' ? !!media.file : media.postType === 'photo' ? media.photos.length > 0 : !!$('#caption').value.trim();
let tags = [];
let previewPlatform = 'tiktok';
let when = 'now';
let currentView = 'create';

// ================= theme =================
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  store.set('theme', t);
  const b = $('#themeBtn'); if (b) b.innerHTML = icon(t === 'dark' ? 'sun' : 'moon') + `<span>${t === 'dark' ? 'Light mode' : 'Dark mode'}</span>`;
}
applyTheme(store.get('theme', window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
const toggleTheme = () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');

// ================= ui helpers =================
function toast(msg, ic = 'check') { const t = $('#toast'); t.innerHTML = icon(ic, 'sm') + esc(msg); t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2300); }
function dialog({ title, text = '', input = null, value = '', ok = 'OK', cancel = 'Cancel', danger = false, html = '' }) {
  return new Promise(resolve => {
    $('#dlgTitle').textContent = title; $('#dlgText').textContent = text;
    $('#dlgBody').innerHTML = html || (input !== null ? `<input type="${input === 'password' ? 'password' : 'text'}" id="dlgInput" style="margin-top:14px" placeholder="${esc(input)}" value="${esc(value)}">` : '');
    $('#dlgOk').textContent = ok; $('#dlgOk').className = 'btn ' + (danger ? 'danger' : 'primary');
    $('#dlgCancel').textContent = cancel; $('#dlgCancel').classList.toggle('hidden', cancel === null);
    $('#dlg').classList.add('show');
    const inp = $('#dlgInput'); setTimeout(() => (inp || (danger && cancel ? $('#dlgCancel') : $('#dlgOk'))).focus(), 30);
    const done = v => { $('#dlg').classList.remove('show'); $('#dlgOk').onclick = $('#dlgCancel').onclick = null; document.removeEventListener('keydown', key); resolve(v); };
    const key = e => { if (e.key === 'Escape') done(null); if (e.key === 'Enter' && !danger && !e.target.matches('textarea')) $('#dlgOk').click(); };
    document.addEventListener('keydown', key);
    $('#dlgOk').onclick = () => done(html ? true : inp ? inp.value : true);
    $('#dlgCancel').onclick = () => done(null);
  });
}
const confirmBox = (title, text, ok = 'Yes', danger = false) => dialog({ title, text, ok, danger });
const promptBox = (title, placeholder, value = '') => dialog({ title, input: placeholder, value, ok: 'Save' });
const alertBox = (title, text) => dialog({ title, text, ok: 'OK', cancel: null });
$('#dlg').addEventListener('click', e => { if (e.target.id === 'dlg') $('#dlgCancel').click(); });

async function api(path, body) {
  const r = await fetch(path, body !== undefined ? { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) } : {});
  if (r.status === 401) { location.href = '/login'; throw new Error('Please sign in.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}
async function refresh() {
  state = await api('/api/state');
  if (!refresh.booted && state.clients.some(c => c.id === activeClient)) { refresh.booted = true; switchClient(activeClient, true); }
  else if (!state.clients.some(c => c.id === activeClient)) {
    refresh.booted = true;
    const first = state.clients[0] ? state.clients[0].id : null;
    if (first) { migrateOldDraft(first); switchClient(first, true); } else { activeClient = null; renderClientTabs(); }
  } else renderClientTabs();
  renderMe(); renderTargets(); renderAccounts(); renderSetup(); renderGroups(); renderAll();
}

// ================= navigation =================
function show(view) {
  currentView = view;
  $$('[data-view]').forEach(x => x.classList.toggle('on', x.dataset.view === view));
  ['create','calendar','analytics','accounts','setup'].forEach(v => $('#view-'+v).classList.toggle('hidden', v !== view));
  if (view === 'analytics') loadAnalytics();
  if (view === 'calendar') loadQueue();
  if (view === 'create' && typeof loadTikTokCreators === 'function') loadTikTokCreators();
  if (view === 'setup') loadSettingsIntoSetup();
  window.scrollTo({ top:0 });
}
$$('[data-view]').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));

// ================= me menu =================
let fpSupported = false;
OIMPasskey.supported().then(v => { fpSupported = v; renderMe(); });
function renderMe() {
  if (!state.user) return;
  const local = !state.hosted;
  $('#meName').textContent = state.user.name;
  $('#meRole').textContent = local ? `${state.user.passkeys.length ? 'Fingerprint' : 'PIN'} · locks after ${state.idleLockMin || 30} min idle` : state.user.email;
  $('#meAv').textContent = (state.user.name || 'O')[0].toUpperCase();
  $('#pwBtn').classList.toggle('hidden', local); $('#pinBtn').classList.toggle('hidden', !local);
  $('#fpMenuBtn').classList.toggle('hidden', !fpSupported);
  $('#fpMenuBtn').querySelector('span').textContent = state.user.passkeys.length ? 'Remove fingerprint' : 'Set up fingerprint';
  $('#logoutBtn').querySelector('span').textContent = local ? 'Lock' : 'Sign out';
}
async function setupFingerprint() {
  try { state = await OIMPasskey.register(); renderMe(); toast('Fingerprint sign-in is on'); }
  catch (e) { alertBox('Couldn\'t set up fingerprint', e.message); }
}
$('#fpMenuBtn').onclick = async () => {
  if (state.user.passkeys.length) {
    if (await confirmBox('Turn off fingerprint sign-in?', 'You\'ll unlock with your PIN instead.', 'Turn off', true)) {
      for (const k of state.user.passkeys) state = await api('/api/auth/passkey/remove', { id: k.id });
      renderMe(); toast('Fingerprint sign-in removed');
    }
  } else setupFingerprint();
};
$('#pinBtn').onclick = async () => {
  const ok = await dialog({ title:'Change PIN', ok:'Save PIN', html:`<label class="f" style="margin-top:14px">Current PIN</label><input type="password" inputmode="numeric" id="pinCur" class="pinbox" maxlength="8"><label class="f" style="margin-top:12px">New PIN <span class="muted">(4–8 numbers)</span></label><input type="password" inputmode="numeric" id="pinNew" class="pinbox" maxlength="8">` });
  if (!ok) return;
  try { await api('/api/auth/pin-change', { current: $('#pinCur').value, pin: $('#pinNew').value }); toast('PIN changed'); }
  catch (e) { alertBox('Couldn\'t change PIN', e.message); }
};
$('#meBtn').addEventListener('click', e => { if (!e.target.closest('.menu')) $('#meMenu').classList.toggle('hidden'); });
document.addEventListener('click', e => { if (!e.target.closest('#meBtn')) $('#meMenu').classList.add('hidden'); });
$('#themeBtn').onclick = toggleTheme; $('#themeBtn2').onclick = toggleTheme;
async function logout() { await fetch('/api/auth/logout', { method:'POST' }); location.href = '/login'; }
$('#logoutBtn').onclick = logout; $('#mLogout').onclick = logout;
$('#pwBtn').onclick = async () => {
  const ok = await dialog({ title:'Change password', ok:'Save password', html:`<label class="f" style="margin-top:14px">Current password</label><input type="password" id="pwCur"><label class="f" style="margin-top:12px">New password</label><input type="password" id="pwNew" placeholder="At least 8 characters">` });
  if (!ok) return;
  try { await api('/api/auth/password', { current: $('#pwCur').value, password: $('#pwNew').value }); toast('Password changed'); }
  catch (e) { alertBox('Couldn\'t change password', e.message); }
};

// ================= video =================
const drop = $('#drop'), videoInput = $('#videoInput'), video = $('#video');
drop.onclick = () => videoInput.click();
$('#changeVideo').onclick = () => videoInput.click();
['dragover','dragenter'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.add('over'); }));
['dragleave','drop'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', ev => ev.dataTransfer.files[0] && loadVideo(ev.dataTransfer.files[0]));
videoInput.onchange = () => { videoInput.files[0] && loadVideo(videoInput.files[0]); videoInput.value = ''; };

const fmtTime = s => { s = Math.max(0, s || 0); const m = Math.floor(s/60); return `${m}:${(s-m*60).toFixed(1).padStart(4,'0')}`; };
const fmtSize = b => b > 1073741824 ? (b/1073741824).toFixed(2)+' GB' : (b/1048576).toFixed(1)+' MB';
const guessMime = f => f.type || (f.name.split('.').pop().toLowerCase() === 'mov' ? 'video/quicktime' : 'video/mp4');
const rotDims = () => media.rotation % 180 ? [media.h, media.w] : [media.w, media.h];
function orientation() {
  if (media.postAs !== 'auto') return media.postAs;
  const [w, h] = rotDims();
  if (!w) return 'vertical';
  return w > h ? 'horizontal' : w === h ? 'square' : 'vertical';
}
function loadVideo(file) {
  if (media.url) URL.revokeObjectURL(media.url);
  Object.assign(media, { file, url:URL.createObjectURL(file), videoId:null, w:0, h:0, duration:0, playable:true, rotation:0, postAs:'auto',
    ...noCover(), status:'' });
  $$('#postAs button').forEach(b => b.classList.toggle('on', b.dataset.v === 'auto'));
  $('#coverPrev').classList.add('hidden'); $('#coverHint').classList.remove('hidden');
  drop.classList.add('hidden'); $('#playerWrap').classList.remove('hidden');
  $('#vidName').textContent = file.name;
  video.src = media.url;
  renderAll(); startLocalUpload();
}
video.addEventListener('loadedmetadata', () => {
  media.w = video.videoWidth; media.h = video.videoHeight; media.duration = video.duration;
  const s = $('#scrub'); s.max = video.duration; s.disabled = false; s.value = 0; $('#useFrame').disabled = false;
  layoutStage(); renderAll();
});
video.addEventListener('error', () => { media.playable = false; $('#useFrame').disabled = true; renderAll(); });
video.addEventListener('timeupdate', () => { if (document.activeElement !== $('#scrub')) $('#scrub').value = video.currentTime; $('#scrubTime').textContent = fmtTime(video.currentTime); });
video.addEventListener('play', () => { $('#playBtn').innerHTML = icon('pause'); $('#stage').classList.add('playing'); });
video.addEventListener('pause', () => { $('#playBtn').innerHTML = icon('play'); $('#stage').classList.remove('playing'); });
$('#playBtn').onclick = () => video.paused ? video.play() : video.pause();
$('#stage').onclick = () => video.paused ? video.play() : video.pause();
$('#muteBtn').onclick = () => { video.muted = !video.muted; $('#muteBtn').innerHTML = icon(video.muted ? 'mute' : 'volume'); };

function fitRotated(el, boxW, boxH, w, h, rot, mode = 'contain') {
  const [rw, rh] = rot % 180 ? [h, w] : [w, h];
  const scale = mode === 'cover' ? Math.max(boxW/rw, boxH/rh) : Math.min(boxW/rw, boxH/rh);
  Object.assign(el.style, { width:(w*scale)+'px', height:(h*scale)+'px', transform:`translate(-50%,-50%) rotate(${rot}deg)`, position:'absolute', top:'50%', left:'50%', maxWidth:'none', display:'block' });
}
function layoutStage() {
  if (!media.w) return;
  const st = $('#stage'), box = $('#rotbox'), [rw, rh] = rotDims();
  const scale = Math.min(st.clientWidth / rw, st.clientHeight / rh);
  box.style.width = rw*scale + 'px'; box.style.height = rh*scale + 'px';
  fitRotated(video, rw*scale, rh*scale, media.w, media.h, media.rotation);
}
window.addEventListener('resize', () => { layoutStage(); renderAll(); });

function setStatus(m, html) { m.status = html; if (m === media) $('#uplStatus').innerHTML = html; }
async function rotate(delta) {
  const m = media;
  if (!m.file) return;
  m.rotation = (m.rotation + delta + 360) % 360;
  layoutStage(); renderAll();
  if (m.frameUrl) await captureFrame(m.coverFrameMs/1000, true);
  try {
    await m.uploadPromise;
    await api('/api/rotate', { videoId: m.videoId, rotation: m.rotation });
    setStatus(m, m.rotation ? `Rotated ${m.rotation}° without re-encoding — only the file's orientation flag changed.` : 'Back to the original orientation.');
  } catch (e) { toast('Could not rotate: ' + e.message, 'alert'); m.rotation = (m.rotation - delta + 360) % 360; if (m === media) { layoutStage(); renderAll(); } }
}
$('#rotL').onclick = () => rotate(-90);
$('#rotR').onclick = () => rotate(90);
$$('#postAs button').forEach(b => b.onclick = () => { $$('#postAs button').forEach(x => x.classList.toggle('on', x === b)); media.postAs = b.dataset.v; renderAll(); });

function startLocalUpload() {
  const m = media, file = m.file;
  m.uploading = true;
  m.uploadPromise = new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', `/api/media?kind=video&name=${encodeURIComponent(file.name)}`);
    xhr.setRequestHeader('Content-Type', guessMime(file));
    xhr.upload.onprogress = e => { if (m.file === file) setStatus(m, `Preparing original file… ${Math.round(e.loaded/e.total*100)}%`); };
    xhr.onload = () => {
      if (m.file !== file) return resolve(null);
      if (xhr.status === 401) { location.href = '/login'; return; }
      m.uploading = false;
      if (xhr.status !== 200) { let msg = 'Could not prepare the file — is the Hub still running?'; try { msg = JSON.parse(xhr.responseText).error || msg; } catch {} setStatus(m, esc(msg)); return reject(new Error(msg)); }
      const j = JSON.parse(xhr.responseText);
      if (j.size !== file.size) { setStatus(m, 'Size mismatch — please add the video again.'); return reject(new Error('Size mismatch')); }
      m.videoId = j.id;
      setStatus(m, `${icon('check','sm')} Ready · exact copy verified (${fmtSize(j.size)}, byte count matches)`);
      renderAll(); resolve(j.id);
    };
    xhr.onerror = () => { m.uploading = false; setStatus(m, 'Could not reach the Hub — is it still running?'); reject(new Error('network')); };
    xhr.send(file);
  });
  m.uploadPromise.catch(() => {});
}

// ================= cover =================
$$('[data-cover]').forEach(b => b.onclick = () => {
  $$('[data-cover]').forEach(x => x.classList.toggle('on', x === b));
  $('#cover-frame').classList.toggle('hidden', b.dataset.cover !== 'frame');
  $('#cover-image').classList.toggle('hidden', b.dataset.cover !== 'image');
});
$('#scrub').addEventListener('input', e => { video.pause(); video.currentTime = Number(e.target.value); $('#scrubTime').textContent = fmtTime(Number(e.target.value)); });
$('#manualTime').addEventListener('change', e => {
  const t = Math.max(0, parseFloat(e.target.value) || 0);
  if (media.playable && media.duration) { video.currentTime = Math.min(t, media.duration); return; }
  media.coverFrameMs = Math.round(t*1000); media.frameSet = true; media.frameBlob = null; media.frameId = null;
  renderCover();
});
async function jpegUnder(drawFn, w, h, maxBytes = 2*1024*1024) {
  let scale = 1, q = 0.95, blob;
  for (let i = 0; i < 14; i++) {
    const c = document.createElement('canvas'); c.width = Math.round(w*scale); c.height = Math.round(h*scale);
    drawFn(c.getContext('2d'), c.width, c.height);
    blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
    if (blob.size <= maxBytes) return blob;
    if (q > 0.8) q -= 0.05; else scale *= 0.85;
  }
  return blob;
}
const seek = t => new Promise(r => { if (Math.abs(video.currentTime - t) < 0.01) return r(); video.addEventListener('seeked', r, { once:true }); video.currentTime = t; });
async function captureFrame(t, silent) {
  video.pause();
  if (t !== undefined) await seek(t);
  media.coverFrameMs = Math.round(video.currentTime * 1000);
  const rot = media.rotation, [rw, rh] = rotDims();
  const blob = await jpegUnder((ctx, W, H) => {
    ctx.translate(W/2, H/2); ctx.rotate(rot * Math.PI/180);
    const [dw, dh] = rot % 180 ? [H, W] : [W, H];
    ctx.drawImage(video, -dw/2, -dh/2, dw, dh);
  }, rw, rh);
  if (media.frameUrl) URL.revokeObjectURL(media.frameUrl);
  media.frameUrl = URL.createObjectURL(blob);
  media.frameSet = true; media.frameBlob = blob; media.frameId = null;
  renderCover();
  if (!silent) toast('Cover frame set');
}
$('#useFrame').onclick = () => captureFrame();
const coverDrop = $('#coverDrop'), coverInput = $('#coverInput');
coverDrop.onclick = () => coverInput.click();
['dragover','dragenter'].forEach(e => coverDrop.addEventListener(e, ev => { ev.preventDefault(); coverDrop.classList.add('over'); }));
['dragleave','drop'].forEach(e => coverDrop.addEventListener(e, ev => { ev.preventDefault(); coverDrop.classList.remove('over'); }));
coverDrop.addEventListener('drop', ev => ev.dataTransfer.files[0] && loadCover(ev.dataTransfer.files[0]));
coverInput.onchange = () => { coverInput.files[0] && loadCover(coverInput.files[0]); coverInput.value = ''; };
async function loadCover(file) {
  let blob = file;
  if (!(file.type === 'image/jpeg' && file.size <= 2*1024*1024)) {
    const img = await createImageBitmap(file);
    blob = await jpegUnder((ctx, W, H) => ctx.drawImage(img, 0, 0, W, H), img.width, img.height); // only when YouTube's 2 MB JPEG rule requires it
  }
  if (media.coverUrl) URL.revokeObjectURL(media.coverUrl);
  media.imageBlob = blob; media.imageId = null; media.coverUrl = URL.createObjectURL(blob);
  renderCover(); toast('Cover image added');
}
const CP_APPS = [['youtube','YouTube'],['tiktok','TikTok'],['instagram','Instagram'],['facebook','Facebook'],['linkedin','LinkedIn']];
function renderCover() {
  const any = hasCover();
  $('#coverPrev').classList.toggle('hidden', !any); $('#coverHint').classList.toggle('hidden', any);
  if (!any) { renderAll(); return; }
  const thumb = (kind, src, label) => `<div class="cthumb">${src ? `<img src="${src}" alt="">` : `<div class="noimg">${icon('film')}</div>`}<div><b>${label}</b><button class="linkbtn" data-rm="${kind}">${icon('x','sm')}Remove</button></div></div>`;
  $('#coverThumbs').innerHTML = (media.frameSet ? thumb('frame', media.frameUrl, `Frame at ${fmtTime(media.coverFrameMs/1000)}`) : '') + (media.imageBlob ? thumb('image', media.coverUrl, 'Uploaded image') : '');
  $$('#coverThumbs [data-rm]').forEach(b => b.onclick = () => {
    if (b.dataset.rm === 'frame') Object.assign(media, { frameSet:false, frameBlob:null, frameId:null, frameUrl:null, coverFrameMs:0 });
    else Object.assign(media, { imageBlob:null, imageId:null, coverUrl:null });
    renderCover();
  });
  // which cover each app uses
  $('#coverPicks').innerHTML = !media.imageBlob ? `<div class="muted small">This frame is the cover on every app.</div>` :
    `<div class="muted small" style="margin-bottom:6px">Cover for each app:</div>` + CP_APPS.map(([pid, lab]) => {
      const pick = coverPickFor(pid), lock = pid === 'tiktok';
      return `<div class="cpick"><span>${lab}</span><div class="seg sm">${['frame','image'].map(k => `<button data-pid="${pid}" data-k="${k}" class="${pick === k ? 'on' : ''}" ${lock && k === 'image' ? 'disabled title="TikTok only allows a frame from the video"' : ''}>${k === 'frame' ? 'Frame' : 'Image'}</button>`).join('')}</div>${lock ? '<small class="muted">frame only</small>' : ''}</div>`;
    }).join('') + (media.frameSet ? '' : `<div class="muted small" style="margin-top:6px">Apps set to "Frame" use their own default frame until you pick one in the Pick a frame tab.</div>`);
  $$('#coverPicks [data-pid]').forEach(b => b.onclick = () => { if (b.disabled) return; media.coverPick[b.dataset.pid] = b.dataset.k; renderCover(); });
  renderAll();
}
$('#clearCover').onclick = () => { Object.assign(media, noCover()); renderCover(); };

// ================= caption, templates, emoji =================
let lastText = $('#caption');
document.addEventListener('focusin', e => { if (e.target.matches('#caption, #perPlatformBox textarea, #title')) lastText = e.target; });
// Clear all: empties this brand's page (with a warning first). Other brands, saved sets and templates stay.
$('#clearAll').onclick = async () => {
  const c = currentClient(), who = c ? c.name : 'this page';
  if (media.uploading || ($('#progress').classList.contains('show') && /Posting…/.test($('#progTitle').textContent))) return alertBox('Hold on', 'Wait until the upload or post finishes, then clear.');
  const ok = await confirmBox(`Clear everything for ${who}?`, `This removes the title, caption, hashtags, video, photos and cover on ${who}'s page so you can start fresh.\n\nYour other brands, saved hashtag sets and templates aren't touched. This can't be undone.`, 'Yes, clear all', true);
  if (!ok) return;
  video.pause();
  [media.url, media.frameUrl, media.coverUrl, ...media.photos.map(p => p.url)].forEach(u => { if (u) URL.revokeObjectURL(u); });
  const keepType = media.postType;
  media = newMedia(); media.postType = keepType; if (activeClient) workspaces[activeClient] = media;
  $('#altText').value = '';
  $('#title').value = ''; $('#caption').value = ''; tags = [];
  $$('.tagOn').forEach(c => { c.checked = true; });
  PLATFORMS.forEach(p => { const t = $(`#cap-${p.id}`); if (t) t.value = ''; });
  const pp = $('#perPlatform'); if (pp.checked) { pp.checked = false; pp.onchange({ target: pp }); }
  resetTikTokChoices(); restoreMediaUI(); tagInput.value = ''; renderTagBox(); saveDraft(true); renderClientTabs(); renderAll();
  showStep('video', true);
  toast(`Cleared ${who}'s page`);
};
$('#pasteBtn').onclick = async () => {
  if (!(lastText && lastText.isConnected)) lastText = $('#caption');
  try {
    const txt = await navigator.clipboard.readText();
    if (!txt) return toast('Nothing copied yet', 'info');
    insertText(txt); toast('Pasted');
  } catch { $('#caption').focus(); alertBox('Your browser blocked pasting', 'Click in the caption and press ⌘V (Mac) or Ctrl+V (Windows). To use this button, allow clipboard access for localhost in your browser when it asks.'); }
};
function insertText(txt) {
  const t = lastText, s = t.selectionStart ?? t.value.length;
  t.value = t.value.slice(0, s) + txt + t.value.slice(t.selectionEnd ?? s);
  t.focus(); t.selectionStart = t.selectionEnd = s + txt.length; onTextChange();
}
// Bold / italic / underline in captions: swaps the selected words for look-alike "styled letters".
$$('#styleBar [data-sty]').forEach(b => {
  b.onmousedown = e => e.preventDefault(); // keep the selection in the caption
  b.onclick = () => {
    if (!(lastText && lastText.isConnected) || lastText.id === 'title' && b.dataset.sty !== 'plain' && false) lastText = $('#caption');
    const t = lastText, a = t.selectionStart, z = t.selectionEnd;
    if (a === z) return toast('Select some words in the caption first', 'info');
    const out = OIMStyle.style(t.value.slice(a, z), b.dataset.sty);
    t.value = t.value.slice(0, a) + out + t.value.slice(z);
    t.focus(); t.selectionStart = a; t.selectionEnd = a + out.length; onTextChange();
  };
});

// ================= post type: video, photos or text =================
$$('#postType button').forEach(b => b.onclick = () => setPostType(b.dataset.v));
function setPostType(v) {
  if (media.postType === v) return;
  video.pause();
  media.postType = v;
  if (!appsFor().includes(previewPlatform)) previewPlatform = appsFor()[0];
  restoreMediaUI(); renderTargets(); renderAll();
}
const photoInput = $('#photoInput'), photoDrop = $('#photoDrop');
photoDrop.onclick = () => photoInput.click();
$('#addPhotos').onclick = () => photoInput.click();
['dragover','dragenter'].forEach(e => photoDrop.addEventListener(e, ev => { ev.preventDefault(); photoDrop.classList.add('over'); }));
['dragleave','drop'].forEach(e => photoDrop.addEventListener(e, ev => { ev.preventDefault(); photoDrop.classList.remove('over'); }));
photoDrop.addEventListener('drop', ev => addPhotos([...ev.dataTransfer.files]));
photoInput.onchange = () => { addPhotos([...photoInput.files]); photoInput.value = ''; };
let photoKey = 0;
async function addPhotos(files) {
  const m = media, imgs = files.filter(f => /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
  if (!imgs.length) return toast('Those aren\'t photos', 'alert');
  const room = 20 - m.photos.length;
  if (room <= 0) return toast('20 photos is the most any app takes', 'info');
  if (imgs.length > room) toast(`Only the first ${room} were added (20 max)`, 'info');
  for (const f of imgs.slice(0, room)) {
    let src;
    try { src = await createImageBitmap(f); }
    catch { alertBox('Couldn\'t open a photo', `${f.name} can't be opened in this browser. iPhone HEIC photos open in Safari — or export them as JPEG.`); continue; }
    const out = await OIMEditor.prepare(src);
    m.photos.push({ key: ++photoKey, name: f.name, src, st: null, blob: out.blob, w: out.w, h: out.h, url: URL.createObjectURL(out.blob), id: null });
    if (m === media) renderPhotos();
  }
  if (m === media) { renderPhotos(); renderAll(); }
}
async function editPhoto(i) {
  const m = media, ph = m.photos[i]; if (!ph) return;
  const r = await OIMEditor.open({ src: ph.src, state: ph.st, title: ph.src ? 'Edit photo' : 'Edit text card' });
  if (!r) return;
  URL.revokeObjectURL(ph.url);
  Object.assign(ph, { st: r.state, blob: r.blob, w: r.w, h: r.h, url: URL.createObjectURL(r.blob), id: null });
  if (m === media) { renderPhotos(); renderAll(); }
}
async function addCard(text) {
  const m = media;
  if (m.photos.length >= 20) return toast('20 photos is the most any app takes', 'info');
  const st = OIMEditor.defaults(true);
  if (text) { st.texts[0].text = text.slice(0, 280); st.texts[0].size = text.length > 120 ? 0.05 : text.length > 50 ? 0.065 : 0.085; }
  const r = await OIMEditor.open({ src: null, state: st, title: 'Text card' });
  if (!r) return;
  m.photos.push({ key: ++photoKey, name: 'Text card', src: null, st: r.state, blob: r.blob, w: r.w, h: r.h, url: URL.createObjectURL(r.blob), id: null });
  if (m === media) { renderPhotos(); renderAll(); }
}
$('#addCard').onclick = () => addCard();
$('#textToCard').onclick = async e => {
  e.preventDefault();
  const txt = OIMStyle.plain($('#caption').value.trim());
  setPostType('photo'); await addCard(txt);
};
function renderPhotos() {
  const g = $('#photoGrid'), list = media.photos;
  $('#photoDrop').classList.toggle('compact', list.length > 0);
  g.innerHTML = list.map((ph, i) => `<div class="pthumb" data-i="${i}">
    <img src="${ph.url}" alt="" data-edit="${i}" title="Click to edit">
    <span class="pnum">${i + 1}</span>
    ${ph.st && OIMEditor.isEdited(ph.st) ? `<span class="pedited">${ph.src ? 'Edited' : 'Card'}</span>` : ''}
    <div class="pacts">
      <button type="button" data-edit="${i}" title="Edit">${icon('edit','sm')}</button>
      <button type="button" data-mv="${i}" data-d="-1" title="Move earlier" ${i ? '' : 'disabled'}>${icon('chevL','sm')}</button>
      <button type="button" data-mv="${i}" data-d="1" title="Move later" ${i < list.length - 1 ? '' : 'disabled'}>${icon('chevR','sm')}</button>
      <button type="button" data-rmp="${i}" title="Remove">${icon('x','sm')}</button>
    </div>
    <small>${ph.w}×${ph.h}</small></div>`).join('');
  g.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => editPhoto(Number(b.dataset.edit)));
  g.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => { const i = Number(b.dataset.mv), j = i + Number(b.dataset.d); [list[i], list[j]] = [list[j], list[i]]; renderPhotos(); renderAll(); });
  g.querySelectorAll('[data-rmp]').forEach(b => b.onclick = () => { const [ph] = list.splice(Number(b.dataset.rmp), 1); URL.revokeObjectURL(ph.url); renderPhotos(); renderAll(); });
}
$('#altText').addEventListener('input', () => { media.altText = $('#altText').value; });

// ---------- full emoji picker ----------
const EMOJI_ALIASES = {
  car:'🚗🚙🏎️🚘🚕🛻', cars:'🚗🚙🏎️🚘', truck:'🚚🛻🚛', drive:'🚗🛣️', dealer:'🚗🔑🤝', key:'🔑🗝️', house:'🏠🏡🏘️', home:'🏠🏡', money:'💰💵💸🤑💲', cash:'💵💰💸', price:'🏷️💲', sale:'🏷️🛍️💲🔥',
  love:'❤️😍🥰💕💖', heart:'❤️🧡💛💚💙💜🖤🤍💕💖', happy:'😀😊😄😁', smile:'😊😀😁', sad:'😢😭', laugh:'😂🤣', lol:'😂🤣', fire:'🔥', hot:'🔥🥵', cool:'😎🆒',
  party:'🎉🥳🎊', celebrate:'🎉🥳🍾🎊', congrats:'🎉🥳👏', thanks:'🙏', thank:'🙏', pray:'🙏', ok:'👌✅', yes:'✅👍', no:'❌🚫', new:'🆕✨', wow:'🤩😮😲',
  phone:'📱📲☎️', call:'📞📲', link:'🔗', point:'👇👆👉👈', down:'👇⬇️', up:'👆⬆️', location:'📍', pin:'📍📌', star:'⭐🌟', sparkle:'✨', shine:'✨🌟',
  hair:'💇💇‍♀️💈', salon:'💇‍♀️💅💈', nails:'💅', beauty:'💄💅💇‍♀️', plumbing:'🔧🚰🪠🛠️', plumber:'🔧🚰🪠', tools:'🔧🛠️🔨🪛', build:'🏗️🔨🧱', construction:'🏗️🚧👷',
  music:'🎵🎶🎧🎤', dj:'🎧🎛️🎶', song:'🎵🎶🎤', camera:'📸📷', photo:'📸📷', video:'🎥📹🎬', clock:'⏰🕒', time:'⏰⏳🕒', check:'✅✔️', hundred:'💯',
  strong:'💪', eyes:'👀', look:'👀', food:'🍔🍕🍗🌮', coffee:'☕', drink:'🥤🍹☕', atl:'🍑', atlanta:'🍑🏙️', georgia:'🍑', peach:'🍑', sun:'☀️🌞', weekend:'🎉😎🛍️',
};
const aliasCache = {};
function aliasSet(w) {
  if (!aliasCache[w]) {
    const seg = window.Intl && Intl.Segmenter ? [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(EMOJI_ALIASES[w] || '')].map(x => x.segment) : [...(EMOJI_ALIASES[w] || '')];
    aliasCache[w] = new Set(seg);
  }
  return aliasCache[w];
}
const TONES = ['', '\u{1F3FB}', '\u{1F3FC}', '\u{1F3FD}', '\u{1F3FE}', '\u{1F3FF}'];
const CAT_ICONS = { 'Recently used':'🕘', 'Smileys & Emotion':'😀', 'People & Body':'👋', 'Animals & Nature':'🐻', 'Food & Drink':'🍔', 'Travel & Places':'🚗', 'Activities':'⚽', 'Objects':'💡', 'Symbols':'❤️', 'Flags':'🏁' };
let emojiTone = store.get('emojiTone', 0);
let recentEmoji = store.get('recentEmoji', EMOJIS.slice(0, 12));
let emojiSupport = null; // emoji this device can show (very new ones may appear as boxes on older systems)
function withTone(e, can) {
  if (!can || !emojiTone || /\u{1F91D}|❤/u.test(e)) return e; // skip couples/handshake sequences
  const parts = e.split('‍');
  const cps = [...parts[0]];
  if (cps[1] === '️') cps.splice(1, 1);
  cps.splice(1, 0, TONES[emojiTone]);
  parts[0] = cps.join('');
  return parts.join('‍');
}
function deviceCanShow(list) {
  // Draw each very-new emoji; if the system has no color glyph for it, it comes out blank or grey.
  const c = document.createElement('canvas'); c.width = c.height = 20;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.textBaseline = 'top'; ctx.font = '16px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const ok = new Set();
  for (const e of list) {
    ctx.clearRect(0, 0, 20, 20); ctx.fillText(e, 0, 0);
    const d = ctx.getImageData(0, 0, 20, 20).data;
    for (let i = 0; i < d.length; i += 4) { if (d[i+3] > 0 && (Math.abs(d[i]-d[i+1]) > 12 || Math.abs(d[i+1]-d[i+2]) > 12)) { ok.add(e); break; } }
  }
  return ok;
}
function emojiList() {
  const groups = window.OIM_EMOJI || [];
  if (!emojiSupport) {
    const newer = groups.flatMap(g => g[1]).filter(x => x[3] >= 13).map(x => x[0]);
    const ok = deviceCanShow(newer);
    emojiSupport = x => x[3] < 13 || ok.has(x[0]);
  }
  return groups.map(([name, list]) => [name, list.filter(emojiSupport)]);
}
function rememberEmoji(e) {
  recentEmoji = [e, ...recentEmoji.filter(x => x !== e)].slice(0, 24);
  store.set('recentEmoji', recentEmoji); renderQuickEmoji();
}
function renderQuickEmoji() {
  $('#emojiQuick').innerHTML = recentEmoji.slice(0, 10).map(e => `<button class="emoji" type="button" title="Recently used">${e}</button>`).join('');
  $$('#emojiQuick .emoji').forEach(b => b.onclick = () => { insertText(b.textContent); rememberEmoji(b.textContent); });
}
$('#emojis').innerHTML = `<button class="btn small" type="button" id="emojiOpen"><span style="font-size:15px">😀</span>All emoji${icon('chevDown','sm')}</button><span id="emojiQuick" class="row" style="gap:0"></span>
  <div class="epick hidden" id="epick">
    <div class="ephead">
      <input type="text" id="eSearch" placeholder="Search emoji — e.g. car, heart, fire" autocomplete="off">
      <div class="tones" id="eTones" title="Skin tone">${['✋','✋🏻','✋🏼','✋🏽','✋🏾','✋🏿'].map((t, i) => `<button type="button" data-tone="${i}" class="${i === emojiTone ? 'on' : ''}">${t}</button>`).join('')}</div>
    </div>
    <div class="ecats" id="eCats"></div>
    <div class="egrid" id="eGrid"></div>
    <div class="efoot" id="eFoot">Click to add · it stays open so you can add more</div>
  </div>`;
renderQuickEmoji();
function renderEmojiGrid() {
  const q = $('#eSearch').value.trim().toLowerCase();
  const groups = emojiList();
  let html = '';
  if (q) {
    const words = q.split(/\s+/);
    const boostHas = (e, w) => aliasSet(w).has(e);
    const score = x => {
      const ws = x[1].split(/[\s:,\-]+/); let total = 0;
      for (const w of words) {
        if (EMOJI_ALIASES[w] && boostHas(x[0], w)) { total += 20; continue; }
        const sc = ws.includes(w) ? 3 : ws.some(t => t.startsWith(w)) ? 2 : x[1].includes(w) ? 1 : 0;
        if (!sc) return 0; total += sc;
      }
      return total;
    };
    const hits = groups.flatMap(g => g[1]).map(x => [x, score(x)]).filter(h => h[1]).sort((a, b) => b[1] - a[1]).map(h => h[0]).slice(0, 240);
    html = hits.length ? `<div class="esec">Results</div><div class="ecells">${hits.map(x => `<button type="button" data-e="${withTone(x[0], x[2])}" title="${esc(x[1])}">${withTone(x[0], x[2])}</button>`).join('')}</div>` : `<div class="empty small">No emoji match “${esc(q)}”.</div>`;
  } else {
    if (recentEmoji.length) html += `<div class="esec" id="ecat-0">Recently used</div><div class="ecells">${recentEmoji.map(e => `<button type="button" data-e="${e}">${e}</button>`).join('')}</div>`;
    groups.forEach(([name, list], i) => {
      html += `<div class="esec" id="ecat-${i+1}">${esc(name)}</div><div class="ecells">${list.map(x => `<button type="button" data-e="${withTone(x[0], x[2])}" title="${esc(x[1])}">${withTone(x[0], x[2])}</button>`).join('')}</div>`;
    });
  }
  $('#eGrid').innerHTML = html;
  $('#eCats').classList.toggle('hidden', !!q);
}
function renderEmojiCats() {
  const names = ['Recently used', ...(window.OIM_EMOJI || []).map(g => g[0])];
  $('#eCats').innerHTML = names.map((n, i) => `<button type="button" data-cat="${i}" title="${esc(n)}">${CAT_ICONS[n] || '•'}</button>`).join('');
  $$('#eCats [data-cat]').forEach(b => b.onclick = () => {
    const el = document.getElementById('ecat-' + b.dataset.cat);
    if (el) $('#eGrid').scrollTo({ top: el.offsetTop - $('#eGrid').offsetTop, behavior: 'smooth' });
  });
}
$('#emojiOpen').onclick = e => {
  e.stopPropagation();
  const p = $('#epick'), opening = p.classList.contains('hidden');
  p.classList.toggle('hidden');
  if (opening) { renderEmojiCats(); renderEmojiGrid(); $('#eSearch').value = ''; setTimeout(() => $('#eSearch').focus(), 20); }
};
$('#eGrid').addEventListener('click', e => {
  const b = e.target.closest('[data-e]'); if (!b) return;
  insertText(b.dataset.e); rememberEmoji(b.dataset.e);
  $('#eFoot').textContent = `Added ${b.dataset.e}${b.title ? ' · ' + b.title : ''}`;
});
$('#eSearch').addEventListener('input', renderEmojiGrid);
$('#eSearch').addEventListener('keydown', e => {
  if (e.key === 'Escape') $('#epick').classList.add('hidden');
  if (e.key === 'Enter') { e.preventDefault(); const first = $('#eGrid [data-e]'); if (first) first.click(); }
});
$$('#eTones [data-tone]').forEach(b => b.onclick = () => {
  emojiTone = Number(b.dataset.tone); store.set('emojiTone', emojiTone);
  $$('#eTones [data-tone]').forEach(x => x.classList.toggle('on', x === b)); renderEmojiGrid();
});
document.addEventListener('mousedown', e => { if (!e.target.closest('#epick, #emojiOpen')) $('#epick').classList.add('hidden'); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#epick').classList.add('hidden'); });
function onTextChange(){ saveDraft(); renderAll(); }
['#caption','#title'].forEach(s => $(s).addEventListener('input', onTextChange));
$('#perPlatform').onchange = e => {
  const box = $('#perPlatformBox');
  box.classList.toggle('hidden', !e.target.checked);
  if (!box.innerHTML) {
    box.innerHTML = PLATFORMS.map(p => `<label class="f" style="margin-top:12px;display:flex;align-items:center;gap:8px"><span class="badge xs b-${p.id}">${ICONS[p.id]}</span>${p.label} <span class="muted">(blank = main caption)</span></label><textarea id="cap-${p.id}" style="min-height:70px"></textarea>`).join('');
    box.querySelectorAll('textarea').forEach(t => t.oninput = onTextChange);
  }
  renderAll();
};
const baseCaption = pid => { const o = $('#perPlatform').checked && $(`#cap-${pid}`) ? $(`#cap-${pid}`).value.trim() : ''; return o || $('#caption').value; };
function renderTemplates() {
  $('#tplSelect').innerHTML = '<option value="">Insert template…</option>' + library.templates.map((t, i) => `<option value="${i}">${esc(t.name)}</option>`).join('') + (library.templates.length ? '<option value="__del">Delete a template…</option>' : '');
}
$('#tplSelect').onchange = async e => {
  const v = e.target.value; e.target.value = '';
  if (v === '__del') {
    const ok = await dialog({ title:'Delete a template', ok:'Delete', danger:true, html:`<select id="tplDel" style="margin-top:14px">${library.templates.map((t, i) => `<option value="${i}">${esc(t.name)}</option>`).join('')}</select>` });
    if (ok) { library.templates.splice(Number($('#tplDel').value), 1); saveLibrary(); toast('Template deleted'); }
    return;
  }
  const t = library.templates[Number(v)]; if (!t) return;
  const c = $('#caption'); c.value = c.value ? c.value.replace(/\s*$/, '') + '\n\n' + t.text : t.text; onTextChange();
};
$('#saveTpl').onclick = async () => {
  const text = $('#caption').value.trim(); if (!text) return toast('Write a caption first', 'info');
  const name = await promptBox('Name this caption template', 'e.g. Book now CTA'); if (!name) return;
  library.templates.push({ name: name.trim(), text }); saveLibrary(); toast('Template saved');
};
async function saveLibrary() { library = await api('/api/library', library); renderTemplates(); renderGroups(); }

// ================= hashtags =================
function normTag(raw) {
  let t = String(raw).trim().replace(/^#+/, '');
  t = t.replace(/[\s\-]+(.)/g, (m, c) => c.toUpperCase());
  t = t.normalize('NFC').replace(/[^\p{L}\p{N}_]/gu, '');           // only letters, numbers and _ make a working hashtag
  return t.slice(0, 100);
}
const tagProblem = t => !t ? 'empty' : /^\d+$/.test(t) ? 'Numbers-only hashtags don\'t link' : null;
function addTags(text) {
  let added = 0;
  for (const p of String(text).split(/[\s,;]+/).flatMap(p => p.split(/(?=#)/))) {
    const t = normTag(p);
    if (!t || tags.some(x => x.toLowerCase() === t.toLowerCase())) continue;
    tags.push(t); added++;
  }
  if (added) { saveDraft(); renderAll(); }
}
const tagInput = $('#tagInput');
$('#tagBox').onclick = e => { if (e.target.id === 'tagBox') tagInput.focus(); };
tagInput.addEventListener('keydown', e => {
  if (['Enter',',',' ','Tab'].includes(e.key) && tagInput.value.trim()) { e.preventDefault(); addTags(tagInput.value); tagInput.value = ''; }
  else if (e.key === 'Backspace' && !tagInput.value && tags.length) { tags.pop(); saveDraft(); renderAll(); }
});
tagInput.addEventListener('paste', e => { e.preventDefault(); addTags(e.clipboardData.getData('text')); });
tagInput.addEventListener('blur', () => { if (tagInput.value.trim()) { addTags(tagInput.value); tagInput.value = ''; } });
function renderTagBox() {
  $$('#tagBox .tag').forEach(x => x.remove());
  tags.forEach((t, i) => {
    const el = document.createElement('span');
    const bad = tagProblem(t);
    el.className = 'tag' + (bad ? ' bad' : '');
    el.title = bad || 'Click to move to the front';
    el.innerHTML = `<span class="ix">${i+1}</span>#${esc(t)}<button title="Remove">${icon('x','sm')}</button>`;
    el.onclick = ev => { tags.splice(i, 1); if (!ev.target.closest('button')) tags.unshift(t); saveDraft(); renderAll(); };
    $('#tagBox').insertBefore(el, tagInput);
  });
}
function renderGroups() {
  const c = currentClient();
  const mine = library.hashtagGroups.map((g, i) => [g, i]).filter(([g]) => !g.clientId || (c && g.clientId === c.id));
  $('#groups').innerHTML = `<span class="small muted">${c ? esc(c.name) + "'s" : 'Saved'} sets:</span>` + (mine.length ? '' : '<span class="small muted">none yet</span>') +
    mine.map(([g, i]) => `<span class="group" data-i="${i}" title="${esc(g.tags.map(t => '#'+t).join(' '))}${g.clientId ? '' : ' · shared with all brands'}">${icon('plus','sm')}${esc(g.name)}${g.clientId ? '' : ' <span class="muted">(all)</span>'} <button data-del="${i}" title="Delete set">${icon('x','sm')}</button></span>`).join('') +
    `<button class="btn small ghost" id="saveGroup">${icon('hash','sm')}Save current tags as a set${c ? ' for ' + esc(c.name) : ''}</button>`;
  $$('#groups .group').forEach(g => g.onclick = async ev => {
    const del = ev.target.closest('[data-del]');
    if (del) { if (await confirmBox('Delete this hashtag set?', library.hashtagGroups[Number(del.dataset.del)].name, 'Delete', true)) { library.hashtagGroups.splice(Number(del.dataset.del), 1); saveLibrary(); } return; }
    addTags(library.hashtagGroups[Number(g.dataset.i)].tags.map(t => '#'+t).join(' '));
  });
  $('#saveGroup').onclick = async () => {
    if (!tags.length) return toast('Add some hashtags first', 'info');
    const c = currentClient();
    const name = await promptBox(c ? `Name this hashtag set for ${c.name}` : 'Name this hashtag set', 'e.g. Weekly promo'); if (!name) return;
    library.hashtagGroups.push({ name: name.trim(), tags: [...tags], clientId: c ? c.id : '' }); saveLibrary(); toast(c ? `Saved for ${c.name}` : 'Hashtag set saved');
  };
}
$$('.tagOn').forEach(c => c.onchange = () => { saveDraft(); renderAll(); });
const tagsInText = txt => [...String(txt).matchAll(/#([\p{L}\p{N}_]+)/gu)].map(m => m[1]);
const isShort = () => orientation() !== 'horizontal' && (!media.duration || media.duration <= 180);
function tagPlan(pid) {
  const p = PLATFORMS.find(x => x.id === pid);
  const inCap = tagsInText(baseCaption(pid) + ' ' + (pid === 'youtube' ? $('#title').value : ''));
  const enabled = $(`.tagOn[data-p="${pid}"]`).checked;
  let list = enabled ? tags.filter(t => !tagProblem(t) && !inCap.some(c => c.toLowerCase() === t.toLowerCase())) : [];
  if (pid === 'youtube' && $('#ytShorts').checked && isShort() && !inCap.concat(list).some(t => t.toLowerCase() === 'shorts')) list = ['Shorts', ...list];
  const room = Math.max(0, p.tagMax - inCap.length);
  return { used: list.slice(0, room), dropped: list.slice(room), inCap, max: p.tagMax, enabled };
}
function finalCaption(pid) {
  const base = baseCaption(pid).replace(/\s+$/, '');
  const { used } = tagPlan(pid);
  return used.length ? (base ? base + '\n\n' : '') + used.map(t => '#'+t).join(' ') : base;
}
function renderTagPlan() {
  $$('.tagOn').forEach(c => c.closest('label').classList.toggle('hidden', !appsFor().includes(c.dataset.p)));
  $('#tagPlan').innerHTML = PLATFORMS.filter(p => appsFor().includes(p.id)).map(p => {
    const pl = tagPlan(p.id), total = pl.used.length + pl.inCap.length;
    const body = !pl.enabled ? '<span class="muted">Off</span>' :
      (pl.used.map(t => `<span class="t">#${esc(t)}</span>`).join('') + pl.dropped.map(t => `<span class="x" title="Over the limit — not added">#${esc(t)}</span>`).join('')) || '<span class="muted">No hashtags</span>';
    const note = pl.inCap.length ? `<div class="muted">${pl.inCap.length} already in the caption count toward the limit</div>` : '';
    return `<tr><td><span class="row" style="gap:8px;flex-wrap:nowrap"><span class="badge xs b-${p.id}">${ICONS[p.id]}</span>${p.label}</span></td><td>${body}${note}${pl.dropped.length ? `<div class="muted">${esc(p.tagNote)}</div>` : ''}</td><td class="lim">${total}/${p.tagMax}</td></tr>`;
  }).join('');
}

// ================= targets =================
const connected = (c, p) => c.connections[p] && c.connections[p].connected;
function renderTargets() {
  const wrap = $('#targetsWrap');
  const c = currentClient();
  if (!c) { wrap.innerHTML = `<div class="empty"><div class="eic">${icon('link')}</div>No brands yet — add one in <a href="#" data-goto="accounts">Accounts</a>.</div>`; bindGoto(wrap); return; }
  const off = ORDER.filter(p => !usesP(c, p)), on = ORDER.filter(p => usesP(c, p));
  wrap.innerHTML = `<p class="small muted" style="margin:0 0 10px">Posting to <b style="color:var(--text)">${esc(c.name)}</b>'s accounts only. Switch brands with the tabs at the top.</p>` +
    (on.length ? '' : `<div class="empty">${esc(c.name)} has every app turned off. Turn some on in <a href="#" data-goto="accounts">Accounts</a>.</div>`) +
    `<div class="solo">${on.map(p => {
    const key = `${c.id}:${p}`, ok = connected(c, p);
    if (!ok) selected.delete(key);
    const can = appsFor().includes(p), why = (KIND_WHY[media.postType] || {})[p];
    if (!can) return `<button class="tile off nope" data-key="${key}" data-ok="no" title="${esc(why || '')}"><span class="badge b-${p}">${ICONS[p]}</span><span class="nm"><b>${PLATFORMS.find(x => x.id === p).label}</b><small>${esc(why || 'Not for this post')}</small></span></button>`;
    return `<button class="tile ${selected.has(key)?'on':''} ${ok?'':'off'}" data-key="${key}" data-ok="${ok?1:0}"><span class="badge b-${p}">${ICONS[p]}</span><span class="nm"><b>${PLATFORMS.find(x => x.id === p).label}</b><small>${ok ? esc(c.connections[p].name) : 'Not connected'}</small></span></button>`;
  }).join('')}</div>` +
    (off.length ? `<p class="small muted" style="margin:10px 0 0">Not used by ${esc(c.name)}: ${off.map(p => PLATFORMS.find(x => x.id === p).label).join(', ')} · <a href="#" data-goto="accounts">change</a></p>` : '');
  bindGoto(wrap);
  wrap.querySelectorAll('[data-key]').forEach(b => b.onclick = () => {
    if (b.dataset.ok === 'no') return toast(`${b.title || 'Not available'} — switch to Video at the top`, 'info');
    if (b.dataset.ok !== '1') return show('accounts');
    const k = b.dataset.key; selected.has(k) ? selected.delete(k) : selected.add(k);
    store.set('selected', [...selected]); renderTargets(); renderAll();
    if (k.endsWith(':tiktok')) loadTikTokCreators();
  });
}

// ================= brand tabs (one page per brand) =================
function renderClientTabs() {
  const box = $('#clientTabs'), c = currentClient();
  box.innerHTML = state.clients.map(cl => `<button class="ctab ${cl.id === activeClient ? 'on' : ''}" data-cid="${cl.id}" draggable="true" title="Drag to reorder" style="--cc:${esc(cl.color)}"><span class="dot" style="background:${esc(cl.color)}"></span>${esc(cl.name)}${workspaces[cl.id] && (workspaces[cl.id].file || workspaces[cl.id].photos.length) && cl.id !== activeClient ? '<span class="vdot" title="Has a video in progress"></span>' : ''}</button>`).join('') +
    `<button class="ctab add" data-goto="accounts" title="Add or rename brands">${icon('plus','sm')}</button>`;
  box.querySelectorAll('[data-cid]').forEach(b => b.onclick = () => { if (!dragMoved) switchClient(b.dataset.cid); });
  enableTabDrag(box);
  bindGoto(box);
  $('#createTitle').textContent = c ? `Post for ${c.name}` : 'Create a post';
  $('#createSub').textContent = c ? `Everything on this page goes only to ${c.name}'s accounts.` : 'Add a brand in Accounts to get started.';
  document.documentElement.style.setProperty('--brand', c ? c.color : 'var(--accent)');
}
// Drag a brand tab left or right to change the order (saved, and used on the Accounts page too).
let dragMoved = false;
function enableTabDrag(box) {
  let dragEl = null;
  box.querySelectorAll('[data-cid]').forEach(t => {
    t.addEventListener('dragstart', e => { dragEl = t; dragMoved = false; t.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', t.dataset.cid); } catch {} });
    t.addEventListener('dragend', async () => {
      t.classList.remove('dragging'); dragEl = null;
      const ids = [...box.querySelectorAll('[data-cid]')].map(x => x.dataset.cid);
      if (ids.join() !== state.clients.map(c => c.id).join()) {
        dragMoved = true; setTimeout(() => { dragMoved = false; }, 50);
        state.clients.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
        try { await api('/api/clients', { action: 'reorder', ids }); } catch (e) { toast('Could not save the order: ' + e.message, 'alert'); }
        renderAccounts();
      }
    });
  });
  box.ondragover = e => {
    if (!dragEl) return; e.preventDefault();
    const tabs = [...box.querySelectorAll('[data-cid]:not(.dragging)')];
    const after = tabs.find(t => { const r = t.getBoundingClientRect(); return e.clientX < r.left + r.width / 2; });
    after ? box.insertBefore(dragEl, after) : box.insertBefore(dragEl, box.querySelector('.ctab.add'));
  };
}
function resetTikTokChoices() {
  $('#ttPrivacy').value = '';
  ['#ttAllowComment','#ttAllowDuet','#ttAllowStitch','#ttDisclose','#ttBrandOrganic','#ttBrandContent','#ttAI'].forEach(id => { $(id).checked = false; });
  $('#ttDiscBox').classList.add('hidden');
  $('#igCollab').value = '';
}
function restoreMediaUI() {
  const kind = media.postType, isV = kind === 'video';
  const has = !!media.file && isV;
  $$('#postType button').forEach(b => b.classList.toggle('on', b.dataset.v === kind));
  $('#step1Title').textContent = { video:'Video', photo:'Photos', text:'Text post' }[kind];
  $('#photoArea').classList.toggle('hidden', kind !== 'photo'); $('#textArea').classList.toggle('hidden', kind !== 'text');
  $('#altText').value = media.altText || '';
  renderPhotos();
  $('#view-create .step[data-step="cover"]').classList.toggle('hidden', !isV);
  $('#ytDetails').classList.toggle('hidden', !isV); $('#ttDetails').classList.toggle('hidden', !isV); $('#fbDetails').classList.toggle('hidden', !isV);
  $('#igDetails').classList.toggle('hidden', kind === 'text');
  drop.classList.toggle('hidden', has || !isV); $('#playerWrap').classList.toggle('hidden', !has);
  $('#vidName').textContent = has ? media.file.name : '';
  $$('#postAs button').forEach(b => b.classList.toggle('on', b.dataset.v === media.postAs));
  $('#uplStatus').innerHTML = media.status || '';
  if (media.file) { if (video.src !== media.url) video.src = media.url; if (has) layoutStage(); }
  else { video.removeAttribute('src'); video.load(); $('#scrub').disabled = true; $('#useFrame').disabled = true; }
  renderCover();
}
function switchClient(cid, force) {
  if (cid === activeClient && !force) return;
  if (activeClient && !force) { saveDraft(true); workspaces[activeClient] = media; }
  video.pause();
  activeClient = cid; store.set('activeClient', cid);
  media = workspaces[cid] || (workspaces[cid] = newMedia());
  restoreDraft(); restoreMediaUI(); resetTikTokChoices();
  renderClientTabs(); renderTargets(); renderGroups(); renderAll(); loadTikTokCreators();
  showStep(defaultStep());
}
const selectedPlatforms = () => [...new Set(activeSel().map(k => k.split(':')[1]))];
function bindGoto(root) { root.querySelectorAll('[data-goto]').forEach(a => a.onclick = e => { e.preventDefault(); show(a.dataset.goto); }); }

// ================= preview =================
const highlight = (text, cls = 'ht') => String(text).split(/(#[\p{L}\p{N}_]+)/u).map((part, i) => i % 2 ? `<span class="${cls}">${esc(part)}</span>` : esc(part)).join('').replace(/\n/g, '<br>');
function accountName(pid) {
  const c = currentClient();
  if (!c) return { name:'yourbrand', initial:'Y' };
  const conn = c.connections[pid];
  const name = conn && conn.connected ? conn.name : c.name;
  return { name, initial: (name || 'C').replace(/^@/, '')[0].toUpperCase() };
}
function previewMediaEl(pid) {
  if (media.postType === 'photo') return media.photos[0] ? { el: Object.assign(document.createElement('img'), { src: media.photos[0].url }), natural: true } : null;
  if (media.postType === 'text') return null;
  const useImage = coverPickFor(pid) === 'image' && media.coverUrl;
  if (useImage) return { el: Object.assign(document.createElement('img'), { src: media.coverUrl }), natural: true };
  if (media.frameUrl) return { el: Object.assign(document.createElement('img'), { src: media.frameUrl }), natural: true };
  if (media.url && media.playable) {
    const v = document.createElement('video'); v.src = media.url + '#t=' + (media.coverFrameMs/1000 || 0.1); v.muted = true; v.playsInline = true; v.preload = 'metadata';
    return { el: v, w: media.w, h: media.h, rot: media.rotation };
  }
  return null;
}
function placeMedia(container, pid, mode) {
  const m = previewMediaEl(pid);
  if (!m) { container.innerHTML = `<div style="color:#8a99a6;font-size:12px;text-align:center;padding:20px">${icon(media.postType === 'photo' ? 'image' : 'film')}<br>Your ${media.postType === 'photo' ? 'photo' : 'video'}<br>shows here</div>`; return; }
  container.appendChild(m.el);
  const fit = (w, h, rot) => fitRotated(m.el, container.clientWidth, container.clientHeight, w, h, rot, mode);
  if (m.natural) { m.el.onload = () => fit(m.el.naturalWidth, m.el.naturalHeight, 0); if (m.el.complete && m.el.naturalWidth) fit(m.el.naturalWidth, m.el.naturalHeight, 0); }
  else { if (m.w) fit(m.w, m.h, m.rot); m.el.onloadedmetadata = () => fit(m.el.videoWidth, m.el.videoHeight, m.rot); }
}
const ytTitle = () => ($('#title').value.trim() || baseCaption('youtube').split('\n')[0] || 'Your video title').slice(0, 100);
function phoneShell(pid) {
  const acc = accountName(pid), cap = finalCaption(pid), handle = acc.name.replace(/^@/, '');
  let topbar = '', rail = '', meta = '';
  if (pid === 'tiktok') {
    topbar = '<span style="opacity:.7">Following</span>&nbsp;&nbsp; For You';
    rail = `<div><span class="av" style="margin:0;width:34px;height:34px">${esc(acc.initial)}</span></div><div>${UI.heart}12.4K</div><div>${UI.comment}318</div><div>${UI.save}902</div><div>${UI.share}Share</div>`;
    meta = `<b>@${esc(handle)}</b><div class="cap clamp2">${highlight(cap)}</div><div class="music">${UI.music} original sound - ${esc(handle)}</div>`;
  } else if (pid === 'instagram') {
    topbar = 'Reels';
    rail = `<div>${UI.heart}2,481</div><div>${UI.comment}96</div><div>${UI.share}</div><div>${UI.save}</div>`;
    meta = `<div><span class="av">${esc(acc.initial)}</span><b>${esc(handle)}</b><span class="follow">Follow</span></div><div class="cap clamp1">${highlight(cap)}</div><div class="music">${UI.music} ${esc(handle)} · Original audio</div>`;
  } else if (pid === 'youtube') {
    topbar = 'Shorts';
    rail = `<div>${UI.heart}Like</div><div>${UI.comment}84</div><div>${UI.share}Share</div>`;
    meta = `<div><span class="av">${esc(acc.initial)}</span><b>@${esc(handle.replace(/\s+/g,'').toLowerCase())}</b><span class="follow" style="background:#fff;color:#000;border:0">Subscribe</span></div><div class="cap clamp2">${highlight(ytTitle())}</div>`;
  } else {
    topbar = 'Reels';
    rail = `<div>${UI.heart}1.2K</div><div>${UI.comment}54</div><div>${UI.share}22</div>`;
    meta = `<div><span class="av">${esc(acc.initial)}</span><b>${esc(acc.name)}</b><span class="follow">Follow</span></div><div class="cap clamp2">${highlight(cap)}</div>`;
  }
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="phone"><div class="media"></div><div class="shade"></div><div class="topbar">${topbar}</div><div class="rail">${rail}</div><div class="meta">${meta}</div></div>`;
  $('#previewBox').appendChild(wrap);
  placeMedia(wrap.querySelector('.media'), pid, orientation() === 'horizontal' ? 'contain' : 'cover');
}
function deskYouTube() {
  const acc = accountName('youtube'), cap = finalCaption('youtube'), top3 = tagsInText(cap).slice(0, 3);
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="desk"><div class="media"></div><div class="body">
    ${top3.length ? `<div class="yttags">${top3.map(t => '#'+esc(t)).join(' ')}</div>` : ''}
    <div class="title">${esc(ytTitle())}</div>
    <div class="chan"><div class="av">${esc(acc.initial)}</div><div><b>${esc(acc.name)}</b><div class="mutedx">12.3K subscribers</div></div><span class="sub">Subscribe</span></div>
    <div class="descbox"><b style="font-size:12px">0 views · Just now</b><div class="clamp3">${highlight(cap)}</div></div></div></div>`;
  $('#previewBox').appendChild(wrap);
  placeMedia(wrap.querySelector('.media'), 'youtube', 'contain');
}
function deskFacebook() {
  const acc = accountName('facebook'), cap = finalCaption('facebook');
  const short = cap.length > 180 ? highlight(cap.slice(0, 180)) + '… <b style="color:#65676b">See more</b>' : highlight(cap);
  const wrap = document.createElement('div');
  wrap.innerHTML = `<div class="desk fbpost"><div class="head"><div class="av">${esc(acc.initial)}</div><div><b>${esc(acc.name)}</b><div class="mutedx">Just now · 🌐</div></div></div>
    <div class="txt">${short}</div><div class="media"></div><div class="acts"><span>👍 Like</span><span>💬 Comment</span><span>↗ Share</span></div></div>`;
  $('#previewBox').appendChild(wrap);
  placeMedia(wrap.querySelector('.media'), 'facebook', 'contain');
}
// Feed-style post card: LinkedIn, Threads, X, and photo/text posts on Facebook and Instagram.
function socialPost(pid) {
  const acc = accountName(pid), cap = finalCaption(pid), kind = media.postType, n = media.photos.length;
  const handle = acc.name.replace(/^@/, '');
  const head = {
    linkedin: `<b>${esc(acc.name)}</b><div class="mutedx">Just now · 🌐</div>`,
    threads: `<b>${esc(handle)}</b> <span class="mutedx">· now</span>`,
    x: `<b>${esc((currentClient() || {}).name || handle)}</b> <span class="mutedx">@${esc(handle.replace(/\s+/g, '').toLowerCase())} · now</span>`,
    facebook: `<b>${esc(acc.name)}</b><div class="mutedx">Just now · 🌐</div>`,
    instagram: `<b>${esc(handle)}</b>`,
  }[pid] || `<b>${esc(acc.name)}</b>`;
  const clamp = { linkedin: 220, facebook: 180, instagram: 125 }[pid];
  const body = clamp && cap.length > clamp ? highlight(cap.slice(0, clamp)) + `… <b class="more">${pid === 'linkedin' ? '…more' : pid === 'instagram' ? 'more' : 'See more'}</b>` : highlight(cap);
  const hasMedia = kind !== 'text';
  const acts = { linkedin: '<span>👍 Like</span><span>💬 Comment</span><span>🔁 Repost</span><span>➤ Send</span>', threads: '<span>♡</span><span>💬</span><span>🔁</span><span>➤</span>', x: '<span>💬</span><span>🔁</span><span>♡</span><span>📊</span><span>🔖</span>', facebook: '<span>👍 Like</span><span>💬 Comment</span><span>↗ Share</span>', instagram: '<span>♡</span><span>💬</span><span>➤</span><span style="margin-left:auto">🔖</span>' }[pid] || '';
  const wrap = document.createElement('div');
  const txt = `<div class="txt">${body || '<span class="mutedx">Your caption shows here</span>'}</div>`;
  wrap.innerHTML = `<div class="desk spost sp-${pid}"><div class="head"><div class="av">${esc(acc.initial)}</div><div class="who">${head}</div></div>
    ${pid === 'instagram' ? '' : txt}
    ${hasMedia ? `<div class="media ${kind === 'photo' ? 'ph' : ''}">${n > 1 ? `<span class="pcount">1/${n}</span>` : ''}</div>` : ''}
    <div class="acts">${acts}</div>${pid === 'instagram' ? txt : ''}</div>`;
  $('#previewBox').appendChild(wrap);
  const mEl = wrap.querySelector('.media');
  if (mEl) {
    const ph = kind === 'photo' && media.photos[0];
    if (ph) mEl.style.aspectRatio = pid === 'instagram' ? `${Math.min(1.91, Math.max(0.8, ph.w / ph.h))}` : `${Math.min(1.91, Math.max(0.75, ph.w / ph.h))}`;
    else { const [w, h] = media.w ? rotDims() : [16, 9]; mEl.style.aspectRatio = `${Math.min(1.78, Math.max(0.8, w / h))}`; }
    placeMedia(mEl, pid, kind === 'photo' ? 'cover' : 'contain');
  }
}
function renderPreview() {
  const plats = selectedPlatforms(), allowed = appsFor();
  if (!allowed.includes(previewPlatform)) previewPlatform = (plats[0] || allowed[0]);
  $('#ptabs').innerHTML = PLATFORMS.filter(p => allowed.includes(p.id)).map(p => `<button data-p="${p.id}" class="${p.id === previewPlatform ? 'on' : ''}" style="${plats.length && !plats.includes(p.id) ? 'opacity:.45' : ''}">${ICONS[p.id]}${p.id === 'instagram' && media.postType !== 'video' ? 'Instagram' : p.short}</button>`).join('');
  $$('#ptabs button').forEach(b => b.onclick = () => { previewPlatform = b.dataset.p; renderPreview(); });
  $('#previewBox').innerHTML = '';
  const o = orientation(), pid = previewPlatform;
  let note;
  const NOTES = { linkedin:'LinkedIn shows about 3 lines before “…more”', threads:'Threads: 500 characters, the first hashtag becomes the topic', x:'X: 280 characters · photos show in a grid', facebook:'Facebook shows about 3 lines before “See more”', instagram:'Instagram shows one line of caption under the photo' };
  if (media.postType !== 'video' || ['linkedin','threads','x'].includes(pid)) {
    socialPost(pid);
    $('#pvNote').textContent = (media.postType === 'photo' && media.photos.length > 1 ? `${media.photos.length} photos — swipe on the app · ` : '') + (NOTES[pid] || '');
    return;
  }
  if (pid === 'youtube' && o === 'horizontal') { deskYouTube(); note = 'Regular YouTube video · the first 3 hashtags show above the title'; }
  else if (pid === 'youtube') { phoneShell('youtube'); note = isShort() ? 'Posts as a YouTube Short · the title is what shows on screen' : 'Over 3 minutes: posts as a regular video, not a Short'; }
  else if (pid === 'facebook' && (o === 'horizontal' || media.duration > 90)) { deskFacebook(); note = 'Posts as a regular Facebook video'; }
  else if (pid === 'facebook') { phoneShell('facebook'); note = 'Posts as a Facebook Reel'; }
  else { phoneShell(pid); note = o === 'horizontal' ? 'Horizontal video shows letterboxed — vertical 9:16 fills the screen' : pid === 'tiktok' ? 'TikTok cuts the caption to two lines with “more”' : 'Reels show about one line before “… more”'; }
  $('#pvNote').textContent = note;
}

// ================= TikTok posting rules (creator info, privacy, interactions, disclosure) =================
const ttInfo = {}; // clientId -> creator info (or {error})
const PRIVACY_LABEL = { PUBLIC_TO_EVERYONE:'Everyone', MUTUAL_FOLLOW_FRIENDS:'Friends', FOLLOWER_OF_CREATOR:'Followers', SELF_ONLY:'Only me' };
const ttClients = () => activeSel().filter(k => k.endsWith(':tiktok')).map(k => k.split(':')[0]);
async function loadTikTokCreators() {
  const ids = ttClients();
  await Promise.all(ids.map(async id => {
    ttInfo[id] = { loading: true };
    try { ttInfo[id] = await api(`/api/tiktok/creator?clientId=${encodeURIComponent(id)}`); } catch (e) { ttInfo[id] = { error: e.message }; }
  }));
  renderAll();
}
function tiktokState() {
  const infos = ttClients().map(id => ({ id, ...(ttInfo[id] || { loading: true }) }));
  const ready = infos.filter(i => !i.error && !i.loading);
  let options = ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'FOLLOWER_OF_CREATOR', 'SELF_ONLY'];
  ready.forEach(i => { options = options.filter(o => (i.privacyOptions || []).includes(o)); });
  const maxes = ready.map(i => i.maxDuration).filter(Boolean);
  return {
    infos, options,
    commentOff: ready.some(i => i.commentDisabled), duetOff: ready.some(i => i.duetDisabled), stitchOff: ready.some(i => i.stitchDisabled),
    maxDuration: maxes.length ? Math.min(...maxes) : null,
    errors: infos.filter(i => i.error).map(i => `${(state.clients.find(c => c.id === i.id) || {}).name || 'Account'}: ${i.error}`),
  };
}
function renderTikTok() {
  const on = ttClients().length > 0;
  $('#ttConsent').classList.toggle('hidden', !on);
  $('#ttSumNote').textContent = on ? '' : ' · pick a TikTok account to set these';
  if (!on) return;
  if (!$('#ttDetails').open && !renderTikTok.opened) { $('#ttDetails').open = true; renderTikTok.opened = true; }
  const st = tiktokState();
  // who it posts to (TikTok requires showing the nickname)
  $('#ttCreators').innerHTML = `<span class="small muted" style="align-self:center">Posting to TikTok as</span>` + st.infos.map(i => {
    const c = state.clients.find(x => x.id === i.id) || {};
    if (i.loading) return `<span class="ttc"><span class="ph">…</span>Checking ${esc(c.name || '')}…</span>`;
    if (i.error) return `<span class="ttc err"><span class="ph" style="background:var(--err)">!</span>${esc(c.name || '')}: can't post right now</span>`;
    return `<span class="ttc">${i.avatar ? `<img src="${esc(i.avatar)}" alt="">` : `<span class="ph">${esc((i.nickname || '?')[0].toUpperCase())}</span>`}<b>${esc(i.nickname || '')}</b>${i.username ? `<span class="muted">@${esc(i.username)}</span>` : ''}</span>`;
  }).join('');
  // privacy: only the options TikTok allows, no default
  const sel = $('#ttPrivacy'), cur = sel.value, branded = $('#ttDisclose').checked && $('#ttBrandContent').checked;
  sel.innerHTML = `<option value="" disabled ${cur ? '' : 'selected'}>Select who can view…</option>` + st.options.map(o => {
    const dis = branded && o === 'SELF_ONLY';
    return `<option value="${o}" ${dis ? 'disabled title="Branded content visibility cannot be set to private."' : ''}>${PRIVACY_LABEL[o]}${dis ? ' (not allowed for branded content)' : ''}</option>`;
  }).join('');
  if (cur && st.options.includes(cur) && !(branded && cur === 'SELF_ONLY')) sel.value = cur; else sel.value = '';
  // interactions: off by default; greyed out if the account turned them off
  [['ttAllowComment','lblComment',st.commentOff,'Comments'],['ttAllowDuet','lblDuet',st.duetOff,'Duet'],['ttAllowStitch','lblStitch',st.stitchOff,'Stitch']].forEach(([id, lbl, off, name]) => {
    const box = $('#' + id); box.disabled = off; if (off) box.checked = false;
    $('#' + lbl).classList.toggle('off', off); $('#' + lbl).title = off ? `${name} is turned off in this account's TikTok settings` : '';
  });
  // disclosure
  const disc = $('#ttDisclose').checked, mine = $('#ttBrandOrganic').checked, paid = $('#ttBrandContent').checked;
  $('#ttDiscBox').classList.toggle('hidden', !disc);
  const priv = sel.value === 'SELF_ONLY';
  $('#ttBrandContent').disabled = priv; $('#lblBranded').classList.toggle('off', priv);
  $('#lblBranded').title = priv ? 'Branded content visibility cannot be set to private.' : '';
  if (priv && paid) $('#ttBrandContent').checked = false;
  $('#ttLabelNote').textContent = !disc ? '' : paid ? 'Your video will be labeled as “Paid partnership”' : mine ? 'Your video will be labeled as “Promotional content”' : 'Choose at least one option above.';
  // consent wording, shown right before the Post button
  const music = '<a href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noopener">Music Usage Confirmation</a>';
  const bc = '<a href="https://www.tiktok.com/legal/page/global/bc-policy/en" target="_blank" rel="noopener">Branded Content Policy</a>';
  $('#ttConsent').innerHTML = `<span class="badge xs b-tiktok" style="vertical-align:-5px;margin-right:6px">${ICONS.tiktok}</span>` + (disc && paid ? `By posting, you agree to TikTok's ${bc} and ${music}.` : `By posting, you agree to TikTok's ${music}.`);
  const needPick = disc && !mine && !paid;
  $('#postBtn').title = needPick ? 'You need to indicate if your content promotes yourself, a third party, or both.' : '';
}
['#ttPrivacy','#ttDisclose','#ttBrandOrganic','#ttBrandContent','#ttAllowComment','#ttAllowDuet','#ttAllowStitch'].forEach(id => $(id).addEventListener('change', renderAll));
$('#ttPrivacy').addEventListener('change', () => { if ($('#ttPrivacy').value === 'SELF_ONLY' && $('#ttBrandContent').checked) toast('Branded content can\'t be private', 'info'); });

// ================= checks =================
let checksAll = false;
$('#checksMore').onclick = () => { checksAll = !checksAll; renderAll(); };
function runChecks() {
  const items = [], add = (lvl, p, txt) => items.push({ lvl, p, txt });
  const o = orientation(), d = media.duration, size = media.file ? media.file.size : 0, kind = media.postType, c = currentClient();
  if (kind === 'video') {
    if (!media.file) add('info', '', 'Add a video to see the checks.');
    else add(media.videoId ? 'ok' : 'info', '', media.videoId ? 'Original file ready — no compression' : 'Preparing your original file…');
  } else if (kind === 'photo') {
    if (!media.photos.length) add('info', '', 'Add photos (or make a text card) to see the checks.');
    else add('ok', '', `${media.photos.length} photo${media.photos.length > 1 ? 's' : ''} ready, sharp and under every app's size limit.`);
  } else if (!$('#caption').value.trim()) add('info', '', 'Write your post in the Caption step.');
  if (hasContent() && !activeSel().length) add('warn', '', 'No accounts selected yet.');
  if (OIMStyle.hasStyled(baseCaption('facebook'))) add('info', '', 'Styled letters look great but screen readers and search can\'t read them — keep them to a few words.');
  const plats = selectedPlatforms().length ? selectedPlatforms() : appsFor();
  for (const pid of plats) {
    const P = PLATFORMS.find(x => x.id === pid), cap = finalCaption(pid), pl = tagPlan(pid);
    { const n = capLen(pid, cap); if (n > P.limit) add('err', P.label, `${media.postType === 'text' ? 'Post' : 'Caption'} is ${n}/${P.limit} characters${pid === 'x' ? ' (X counts links as 23 and emoji as 2)' : ''} — shorten it, or write a shorter one for ${P.label} under “Customize the caption for specific platforms”.`); }
    if (pl.dropped.length) add('warn', P.label, `${pl.dropped.length} hashtag${pl.dropped.length>1?'s':''} over the ${P.tagMax} limit won't be added.`);
    else if (pl.used.length || pl.inCap.length) add('ok', P.label, `${pl.used.length + pl.inCap.length} hashtag${pl.used.length + pl.inCap.length === 1 ? '' : 's'} will register.`);
    const fbOK = c && connected(c, 'facebook');
    { const hk = ['facebook','instagram'].includes(pid) ? 'meta' : pid, h = c && (c.health || {})[hk]; if (h && !h.ok) add('err', P.label, h.message); }
    if (pid === 'x') add('info', P.label, /https?:\/\//.test(finalCaption('x')) ? 'Has a link: X charges about 20¢ for this post (1.5¢ without a link).' : 'X charges about 1.5¢ per post from your X credits.');
    if (pid === 'linkedin' && c && c.connections.linkedin && c.connections.linkedin.expires && c.connections.linkedin.expires < Date.now() + 7 * 864e5) add(c.connections.linkedin.expires < Date.now() ? 'err' : 'warn', P.label, 'The LinkedIn login runs out within a week — click Reconnect next to LinkedIn in Accounts.');
    if (kind === 'photo') {
      const n = media.photos.length, max = { instagram:10, x:4, threads:20, linkedin:20, facebook:30 }[pid];
      if (n > max) add('warn', P.label, `${P.label} takes up to ${max} photos — only the first ${max} go there.`);
      if (pid === 'instagram') media.photos.slice(0, 10).forEach((ph, i) => { const r = ph.w / ph.h; if (r < 0.79 || r > 1.92) add('err', P.label, `Photo ${i + 1} is ${ph.w}×${ph.h}. Instagram takes shapes from Portrait 4:5 to Wide 1.91:1 — click it, then Crop.`); });
      if ((pid === 'instagram' || pid === 'threads') && !fbOK) add('err', P.label, `${P.label} photos go through this brand's Facebook Page — connect Facebook + Instagram in Accounts.`);
      if (pid === 'instagram' && n > 1) add('info', P.label, 'Posts as a carousel.');
      continue;
    }
    if (kind === 'text') continue;
    if (!media.file) continue;
    if (pid === 'linkedin' && size > 5 * 1073741824) add('err', P.label, 'LinkedIn takes videos up to 5 GB.');
    if (pid === 'linkedin' && d && (d < 3 || d > 1800)) add('err', P.label, 'LinkedIn videos must be 3 seconds to 30 minutes.');
    if (pid === 'x' && size > 512 * 1048576) add('err', P.label, `File is ${fmtSize(size)} — X takes videos up to 512 MB.`);
    if (pid === 'x' && d > 140.5) add('err', P.label, 'X takes videos up to 2 min 20 s through the API.');
    if (pid === 'threads') { if (d > 300) add('err', P.label, 'Threads takes videos up to 5 minutes.'); if (!fbOK) add('err', P.label, 'Threads videos go through this brand\'s Facebook Page — connect Facebook + Instagram in Accounts.'); }
    if (pid === 'youtube') {
      if (ytTitle().length > 100) add('err', P.label, 'Title is over 100 characters.');
      add('info', P.label, isShort() ? 'Posts as a Short.' : 'Posts as a regular video.');
      if (coverPickFor('youtube') === 'image' || media.frameBlob) add('info', P.label, 'Custom thumbnail needs a phone-verified channel.');
    }
    if (pid === 'tiktok') {
      const tt = tiktokState();
      tt.errors.forEach(e => add('err', P.label, e));
      if (!$('#ttPrivacy').value) add('err', P.label, 'Choose who can view the TikTok video (TikTok options).');
      if ($('#ttDisclose').checked && !$('#ttBrandOrganic').checked && !$('#ttBrandContent').checked) add('err', P.label, 'You need to indicate if your content promotes yourself, a third party, or both.');
      if (tt.maxDuration && d > tt.maxDuration + 0.5) add('err', P.label, `This account can post videos up to ${Math.floor(tt.maxDuration / 60)}:${String(tt.maxDuration % 60).padStart(2, '0')} long.`);
      if (o === 'horizontal') add('warn', P.label, 'Horizontal video will be letterboxed — 9:16 fills the screen.');
      if (!tt.maxDuration && d > 600) add('warn', P.label, 'Over 10 minutes — some accounts can\'t post this length through the API.');
      if (d && d < 3) add('err', P.label, 'Under 3 seconds.');
      if (media.imageBlob) add('info', P.label, 'Uses a frame from the video as the cover (TikTok only allows that).');
    }
    if (pid === 'instagram') {
      if (size > 300*1048576) add('err', P.label, `File is ${fmtSize(size)} — Instagram's limit is 300 MB.`);
      { const [vw, vh] = rotDims(), mbps = d ? size * 8 / d / 1e6 : 0;
        const over = Math.min(vw, vh) > 1920 || vw > 1920 || Math.max(vw, vh) > 3600 || mbps > 24;
        if (over && state.igConverter) add('info', P.label, `Gets its own 1080p copy at up to ~23 Mbps (the most Instagram's API accepts). Every other app gets your original ${vw}×${vh} file.`);
        else if (over) add('err', P.label, `Video is ${vw}×${vh} at ~${Math.round(mbps)} Mbps — over Instagram's API limit (1080×1920, 25 Mbps), and this computer has no converter. Install ffmpeg, or export a 1080×1920 copy for Instagram.`); }
      if (d && (d < 3 || d > 900)) add('err', P.label, 'Reels must be 3 seconds to 15 minutes.');
      if (o === 'horizontal') add('warn', P.label, 'Horizontal Reels show small with black bars.');
      if ($('#igCollab').value.split(',').map(s => s.trim()).filter(Boolean).length > 3) add('err', P.label, 'Up to 3 collaborators only.');
    }
    if (pid === 'facebook') add('info', P.label, o !== 'horizontal' && (!d || d <= 90) ? 'Posts as a Reel.' : 'Posts as a regular video.');
  }
  if (when === 'later') {
    const t = new Date($('#schedAt').value).getTime();
    if (!t || t < Date.now() + 60000) add('err', '', 'Pick a schedule time at least a minute from now.');
    else add('ok', '', `Scheduled for ${new Date(t).toLocaleString([], { weekday:'short', month:'short', day:'numeric', hour:'numeric', minute:'2-digit' })}.`);
  }
  const ic = { ok:'check', warn:'bang', err:'x', info:'info' };
  // Only problems show by default; the rest are one click away.
  const li = i => `<li><span class="ic ${i.lvl}">${icon(ic[i.lvl])}</span><span>${i.p ? `<span class="p">${i.p}</span>` : ''}${esc(i.txt)}</span></li>`;
  const important = items.filter(i => i.lvl === 'err' || i.lvl === 'warn'), rest = items.filter(i => !important.includes(i));
  const shown = checksAll ? items : important;
  $('#checks').innerHTML = shown.length ? shown.map(li).join('') : (items.length ? `<li><span class="ic ok">${icon('check')}</span><span>Nothing to fix.</span></li>` : '');
  $('#checksMore').textContent = rest.length ? (checksAll ? 'Show only problems' : `Show all ${items.length} checks`) : '';
  const errs = items.filter(i => i.lvl === 'err').length, warns = items.filter(i => i.lvl === 'warn').length;
  $('#checkSum').innerHTML = errs ? `<span style="color:var(--err)">${errs} to fix</span>` : warns ? `<span style="color:var(--warn)">${warns} heads-up</span>` : '<span style="color:var(--ok)">All good</span>';
  return { errs };
}

// ================= counts / post state =================
function renderCounts() {
  const sel = selectedPlatforms(), show = PLATFORMS.filter(p => p.id !== 'facebook' && appsFor().includes(p.id) && (!sel.length || sel.includes(p.id)));
  $('#counts').innerHTML = show.map(p => { const n = capLen(p.id, finalCaption(p.id)); return `<span class="${n > p.limit ? 'over' : 'muted'}">${p.label} ${n}/${p.limit}</span>`; }).join('') +
    (appsFor().includes('youtube') && (!sel.length || sel.includes('youtube')) ? `<span class="${ytTitle().length > 100 ? 'over' : 'muted'}">YouTube title ${ytTitle().length}/100</span>` : '');
}
function renderFileInfo() {
  const f = media.file; if (!f) return;
  const [rw, rh] = rotDims();
  const chips = [`<span class="chip ok">${icon('check','sm')}Original quality — not re-encoded</span>`, `<span class="chip">${fmtSize(f.size)}</span>`];
  if (rw) chips.push(`<span class="chip">${rw}×${rh}</span>`, `<span class="chip">${fmtTime(media.duration)}</span>`, `<span class="chip">${orientation() === 'horizontal' ? 'Horizontal' : orientation() === 'square' ? 'Square' : 'Vertical'}</span>`);
  if (media.rotation) chips.push(`<span class="chip">${icon('rotR','sm')}Rotated ${media.rotation}°</span>`);
  if (!media.playable) chips.push(`<span class="chip warn">This browser can't preview this file (often iPhone HEVC). It still uploads in full quality.</span>`);
  $('#fileinfo').innerHTML = chips.join('');
}
function updatePostState(errs) {
  const btn = $('#postBtn'), hint = $('#postHint'), lbl = btn.querySelector('span');
  const verb = when === 'later' ? 'Schedule' : 'Post';
  btn.querySelector('svg').outerHTML = icon(when === 'later' ? 'clock' : 'send');
  if (!hasContent()) { btn.disabled = true; hint.textContent = { video:'Add a video to get started.', photo:'Add photos to get started.', text:'Write your post in the Caption step.' }[media.postType]; lbl.textContent = verb + ' now'; return; }
  const n = activeSel().length, who = (currentClient() || {}).name || '';
  if (!n) { btn.disabled = true; hint.textContent = 'Pick at least one account.'; lbl.textContent = verb; return; }
  btn.disabled = errs > 0;
  hint.textContent = errs ? 'Fix the red items in Checks first.' : `${n} post${n>1?'s':''} ready for ${who}${media.uploading ? ' · finishing file prep…' : ''}`;
  lbl.textContent = `${verb} to ${n} ${who} account${n>1?'s':''}`;
}
let renderQueued = false;
// ================= guided steps =================
// One step is open at a time; the others show a one-line summary. Click any step to open it.
function showStep(key, scroll) {
  $$('#view-create .step').forEach(st => { const on = st.dataset.step === key; st.classList.toggle('open', on); st.querySelector('.stephead').setAttribute('aria-expanded', on); });
  if (key === 'video') requestAnimationFrame(layoutStage);
  if (key === 'cover') requestAnimationFrame(drawScrubThumb);
  if (scroll) { const el = $(`#view-create .step[data-step="${key}"]`); setTimeout(() => el && el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); }
  renderAll();
}
const defaultStep = () => media.postType === 'text' ? (!activeSel().length ? 'accounts' : 'caption') : !hasContent() ? 'video' : !activeSel().length ? 'accounts' : 'caption';
$$('#view-create .stephead').forEach(h => h.onclick = () => {
  const st = h.closest('.step');
  if (st.classList.contains('open')) { st.classList.remove('open'); h.setAttribute('aria-expanded', false); }
  else showStep(st.dataset.step);
});
$$('[data-next]').forEach(b => b.onclick = () => showStep(b.dataset.next, true));
function renderStepSums() {
  const set = (k, txt, done) => { const el = $(`[data-sum="${k}"]`); if (!el) return; el.textContent = txt; el.closest('.step').classList.toggle('done', !!done); };
  const [vw, vh] = media.file && media.w ? rotDims() : [0, 0];
  if (media.postType === 'photo') set('video', media.photos.length ? `${media.photos.length} photo${media.photos.length > 1 ? 's' : ''}` : 'Add photos to start', media.photos.length > 0);
  else if (media.postType === 'text') set('video', 'Text-only post — write it in Caption', true);
  else set('video', media.file ? [media.file.name, vw ? `${vw}×${vh}` : '', media.duration ? fmtTime(media.duration) : ''].filter(Boolean).join(' · ') : 'Add a video to start', !!media.file);
  const sel = activeSel().map(k => (PLATFORMS.find(p => p.id === k.split(':')[1]) || {}).label).filter(Boolean);
  set('accounts', sel.length ? sel.join(', ') : 'No apps picked yet', sel.length > 0);
  const cap = (($('#title').value || $('#caption').value || '').trim().split('\n')[0] || '');
  set('caption', cap ? `“${cap.slice(0, 60)}${cap.length > 60 ? '…' : ''}”` : 'Not written yet', !!cap);
  set('hashtags', tags.length ? tags.slice(0, 4).map(t => '#' + t).join(' ') + (tags.length > 4 ? ` +${tags.length - 4}` : '') : 'None yet · optional', tags.length > 0);
  set('cover', media.frameSet && media.imageBlob ? 'Video frame + uploaded image' : media.frameSet ? `Frame at ${fmtTime(media.coverFrameMs / 1000)}` : media.imageBlob ? 'Uploaded image' : 'Default frame · optional', hasCover());
  const tt = activeSel().some(k => k.endsWith(':tiktok')), needTT = tt && !$('#ttPrivacy').value;
  const yt = activeSel().some(k => k.endsWith(':youtube')) ? `YouTube ${$('#ytPrivacy').value}` : '';
  set('options', needTT ? 'TikTok: choose who can view' : [yt, tt ? 'TikTok ready' : ''].filter(Boolean).join(' · ') || 'Defaults · optional', !needTT && (tt || !!yt));
  const op = $('#view-create .step[data-step="options"]'); if (op) op.classList.toggle('needs', needTT);
  $('#view-create').classList.toggle('novideo', !hasContent());
}
function drawScrubThumb() {
  const c = $('#scrubThumb'); if (!c) return;
  if (!media.file || !media.w || !media.playable) { c.classList.add('hidden'); return; }
  c.classList.remove('hidden');
  const [rw, rh] = rotDims(), H = 200, W = Math.max(1, Math.round(H * rw / rh));
  c.width = W * 2; c.height = H * 2; c.style.width = W + 'px';
  const x = c.getContext('2d'); x.save(); x.scale(2, 2); x.translate(W / 2, H / 2); x.rotate(media.rotation * Math.PI / 180);
  const [dw, dh] = media.rotation % 180 ? [H, W] : [W, H];
  try { x.drawImage(video, -dw / 2, -dh / 2, dw, dh); } catch {}
  x.restore();
}
video.addEventListener('seeked', () => { if ($('#view-create .step[data-step="cover"]').classList.contains('open')) drawScrubThumb(); });
video.addEventListener('loadeddata', () => drawScrubThumb());

function renderAll() {
  if (renderQueued) return; renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    renderTagBox(); renderTagPlan(); renderCounts(); renderFileInfo(); renderPreview(); renderTikTok();
    updatePostState(runChecks().errs);
    renderStepSums();
  });
}

// ================= when =================
$$('#whenSeg button').forEach(b => b.onclick = () => {
  $$('#whenSeg button').forEach(x => x.classList.toggle('on', x === b)); when = b.dataset.v;
  $('#schedAt').classList.toggle('hidden', when !== 'later'); $('#schedNote').classList.toggle('hidden', when !== 'later');
  $('#schedNote').textContent = state.hosted ? 'Your Hub posts it automatically at that time.' : 'Scheduled posts go out from this computer — leave the Hub running and the computer awake. If it\'s off, they post as soon as you start the Hub again.';
  if (when === 'later' && !$('#schedAt').value) { const d = new Date(Date.now() + 3600e3); d.setMinutes(0, 0, 0); $('#schedAt').value = new Date(d - d.getTimezoneOffset()*60000).toISOString().slice(0, 16); }
  renderAll();
});
$('#schedAt').onchange = renderAll;
$('#igCollab').addEventListener('input', renderAll);
$('#ytShorts').addEventListener('change', renderAll);

// ================= posting =================
let audioCtx;
function ding() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    [880, 1318.5].forEach((f, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination);
      const t0 = audioCtx.currentTime + i * 0.18;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.9);
      o.start(t0); o.stop(t0 + 1);
    });
  } catch {}
}
function notify(title, body) {
  ding();
  try { if ('Notification' in window && Notification.permission === 'granted') new Notification(title, { body, icon: '/logo.png' }); } catch {}
  let n = 0; const iv = setInterval(() => { document.title = n++ % 2 ? 'OIM SOCIAL HUB' : '🔔 ' + title; if (n > 12 || document.hasFocus()) { clearInterval(iv); document.title = 'OIM SOCIAL HUB'; } }, 800);
}
function collectOptions() {
  const yp = tagPlan('youtube');
  return {
    youtube: { privacy: $('#ytPrivacy').value, categoryId: $('#ytCat').value, madeForKids: $('#ytKids').checked, notifySubscribers: $('#ytNotify').checked, tags: $('#ytTags').checked ? yp.used.concat(yp.inCap) : [] },
    tiktok: { privacy: $('#ttPrivacy').value, allowComment: $('#ttAllowComment').checked, allowDuet: $('#ttAllowDuet').checked, allowStitch: $('#ttAllowStitch').checked,
      brandOrganic: $('#ttDisclose').checked && $('#ttBrandOrganic').checked, brandContent: $('#ttDisclose').checked && $('#ttBrandContent').checked, aiGenerated: $('#ttAI').checked },
    facebook: { format: orientation() === 'horizontal' ? 'video' : 'reel' },
    instagram: { shareToFeed: $('#igFeed').checked, collaborators: $('#igCollab').value.split(',').map(s => s.trim().replace(/^@/, '')).filter(Boolean) },
  };
}
$('#postBtn').onclick = async () => {
  try { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); } catch {}
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); } catch {}
  const btn = $('#postBtn'); btn.disabled = true; btn.querySelector('span').textContent = 'Starting…';
  try {
    const kind = media.postType;
    const putImg = async (blob, k) => { const r = await fetch(`/api/media?kind=${k}&name=${k}.jpg`, { method:'PUT', headers:{'Content-Type':'image/jpeg'}, body: blob }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Couldn\'t prepare a photo'); return j.id; };
    let videoId = null, photoIds = [];
    if (kind === 'video') {
      videoId = media.videoId || await media.uploadPromise;
      if (!videoId) throw new Error('The video is not ready yet.');
      if (media.frameBlob && !media.frameId) media.frameId = await putImg(media.frameBlob, 'cover');
      if (media.imageBlob && !media.imageId) media.imageId = await putImg(media.imageBlob, 'cover');
    }
    if (kind === 'photo') {
      for (const ph of media.photos) if (!ph.id) { btn.querySelector('span').textContent = 'Preparing photos…'; ph.id = await putImg(ph.blob, 'photo'); }
      photoIds = media.photos.map(ph => ph.id);
    }
    const captions = {}; PLATFORMS.forEach(p => captions[p.id] = finalCaption(p.id));
    const body = {
      postType: kind, videoId, photoIds, altText: $('#altText').value.trim(),
      videoMime: media.file ? guessMime(media.file) : null, duration: media.duration,
      coverFrameId: kind === 'video' && media.frameBlob ? media.frameId : null, coverImageId: kind === 'video' && media.imageBlob ? media.imageId : null, coverFrameMs: media.coverFrameMs,
      coverPick: Object.fromEntries(CP_APPS.map(([pid]) => [pid, coverPickFor(pid)])), coverId: (media.imageBlob && media.imageId) || (media.frameBlob && media.frameId) || null,
      orientation: orientation(), caption: $('#caption').value, captions, title: ytTitle(),
      targets: activeSel().map(k => { const [clientId, platform] = k.split(':'); return { clientId, platform }; }),
      options: collectOptions(),
    };
    if (when === 'later') body.scheduleAt = new Date($('#schedAt').value).getTime();
    const res = await api('/api/publish', body);
    if (res.scheduled) { toast('Scheduled'); refreshQueueCount(); calDate = new Date(res.runAt); show('calendar'); }
    else watchJob(res.jobId);
  } catch (e) { alertBox('Couldn\'t post', e.message); }
  renderAll();
};
const label = p => (PLATFORMS.find(x => x.id === p) || {}).label || p;
const jobRows = targets => targets.map(t => `
  <div class="job ${t.status}">
    <div class="top"><span class="badge b-${t.platform}">${ICONS[t.platform]}</span><b>${esc(t.clientName)} · ${label(t.platform)}</b><span class="st ${t.status}">${t.status}</span></div>
    <div class="muted small" style="margin-top:6px">${esc(t.message)} ${t.url ? `· <a href="${esc(t.url)}" target="_blank" rel="noopener">View post ${icon('external','sm')}</a>` : ''}</div>
    ${(t.warnings || []).map(w => `<div class="warnline">⚠ ${esc(w)}</div>`).join('')}
    <div class="bar"><i style="width:${t.status === 'error' ? 100 : t.progress}%"></i></div>
  </div>`).join('');
const notified = new Set(store.get('notified', []));
function watchJob(jobId) {
  $('#progress').classList.add('show'); $('#progTitle').textContent = 'Posting…';
  const tick = async () => {
    const job = await api(`/api/jobs/${jobId}`).catch(() => null);
    if (!job) return setTimeout(tick, 2000);
    $('#progList').innerHTML = jobRows(job.targets);
    if (job.finished) {
      const ok = job.targets.filter(t => t.status === 'done').length, bad = job.targets.length - ok;
      $('#progTitle').textContent = bad ? `Done — ${ok} posted, ${bad} need attention` : `All ${ok} posted 🎉`;
      if (!notified.has(job.id)) { notified.add(job.id); store.set('notified', [...notified].slice(-300)); notify(bad ? 'Posting needs attention' : 'All posts are live', `${ok} posted${bad ? `, ${bad} failed` : ''}`); }
    } else setTimeout(tick, 1500);
  };
  tick();
}
$('#progClose').onclick = () => $('#progress').classList.remove('show');
$('#progress').addEventListener('click', e => { if (e.target.id === 'progress') $('#progress').classList.remove('show'); });

// ================= calendar & lists =================
let queueData = { scheduled:[], history:[] };
let calDate = new Date();
const targetPills = ts => ts.map(t => `<span class="tp ${t.status || ''}"><span class="badge b-${t.platform}">${ICONS[t.platform]}</span>${esc(t.clientName || '')}${t.url ? ` <a href="${esc(t.url)}" target="_blank" rel="noopener">${icon('external','sm')}</a>` : ''}</span>`).join('');
const fmtWhen = ms => { const d = new Date(ms); return `${d.toLocaleDateString([], { weekday:'short', month:'short', day:'numeric' })}<small>${d.toLocaleTimeString([], { hour:'numeric', minute:'2-digit' })}</small>`; };
const fmtTimeOfDay = ms => new Date(ms).toLocaleTimeString([], { hour:'numeric', minute:'2-digit' }).replace(':00', '').replace(' ', '').toLowerCase();
async function loadQueue() {
  queueData = await api('/api/queue').catch(() => ({ scheduled:[], history:[] }));
  renderCalendar(); renderLists();
}
function renderLists() {
  const q = queueData;
  $('#schedList').innerHTML = q.scheduled.length ? q.scheduled.map(i => `
    <div class="qitem">${i.coverId ? `<img src="/media/${esc(i.coverId)}" alt="">` : ''}
      <div class="when">${fmtWhen(i.runAt)}</div>
      <div class="what"><div class="cap">${esc(i.caption || '(no caption)')}</div>${targetPills(i.targets)}
        <div class="row" style="margin-top:8px;gap:6px"><button class="btn small" data-open-s="${i.id}">Manage</button></div></div>
    </div>`).join('') : `<div class="empty"><div class="eic">${icon('clock')}</div>Nothing scheduled.<br><span class="small">Choose “Schedule” in step 6 when creating a post.</span></div>`;
  $('#histList').innerHTML = q.history.length ? q.history.map(h => {
    const done = h.targets.filter(t => t.status === 'done').length, err = h.targets.filter(t => t.status === 'error').length;
    const st = !h.finished ? '<span class="st uploading">posting…</span>' : err ? `<span class="st error">${err} failed</span>` : `<span class="st done">${done} posted</span>`;
    return `<div class="qitem">${h.coverId ? `<img src="/media/${esc(h.coverId)}" alt="" class="hidecover">` : ''}<div class="when">${fmtWhen(h.created)}</div>
      <div class="what"><div class="row" style="gap:8px">${st}${h.scheduledFor ? '<span class="st scheduled">scheduled</span>' : ''}</div><div class="cap" style="margin-top:4px">${esc(h.caption || '(no caption)')}</div>${targetPills(h.targets)}
      <div style="margin-top:6px"><button class="btn small ghost" data-open-h="${h.id}" style="padding-left:0">Details</button></div></div></div>`;
  }).join('') : `<div class="empty"><div class="eic">${icon('inbox')}</div>No posts yet.</div>`;
  $$('img.hidecover').forEach(img => img.addEventListener('error', () => img.remove()));
  bindOpeners($('#calList'));
}
function bindOpeners(root) {
  root.querySelectorAll('[data-open-h]').forEach(b => b.onclick = () => watchJob(b.dataset.openH));
  root.querySelectorAll('[data-open-s]').forEach(b => b.onclick = () => manageScheduled(b.dataset.openS));
}
async function manageScheduled(id) {
  const i = queueData.scheduled.find(x => x.id === id); if (!i) return;
  const local = new Date(i.runAt - new Date(i.runAt).getTimezoneOffset()*60000).toISOString().slice(0, 16);
  const choice = await new Promise(resolve => {
    dialog({ title:'Scheduled post', ok:'Save time', html:`
      <div class="muted small" style="margin-top:4px">${esc(i.caption || '(no caption)')}</div>
      <div style="margin-top:10px">${targetPills(i.targets)}</div>
      <label class="f" style="margin-top:14px">Post at</label><input type="datetime-local" id="reTime" value="${local}">
      <div class="row" style="margin-top:14px;gap:8px"><button class="btn small" id="reNow">${icon('send','sm')}Post now</button><button class="btn small danger" id="reCancel">${icon('trash','sm')}Cancel this post</button></div>` }).then(v => resolve(v ? 'save' : null));
    $('#reNow').onclick = () => { $('#dlgCancel').click(); resolve('now'); };
    $('#reCancel').onclick = () => { $('#dlgCancel').click(); resolve('cancel'); };
  });
  try {
    if (choice === 'save') { await api('/api/queue', { action:'reschedule', id, runAt: new Date($('#reTime').value).getTime() }); toast('Rescheduled'); }
    if (choice === 'now') { const r = await api('/api/queue', { action:'now', id }); watchJob(r.jobId); }
    if (choice === 'cancel') { if (await confirmBox('Cancel this scheduled post?', 'It won\'t be posted.', 'Cancel post', true)) { await api('/api/queue', { action:'cancel', id }); toast('Scheduled post cancelled'); } }
  } catch (e) { alertBox('Couldn\'t update', e.message); }
  loadQueue(); refreshQueueCount();
}
function renderCalendar() {
  const y = calDate.getFullYear(), m = calDate.getMonth();
  $('#calTitle').textContent = calDate.toLocaleDateString([], { month:'long', year:'numeric' });
  const first = new Date(y, m, 1), start = new Date(first); start.setDate(1 - first.getDay());
  const key = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  const byDay = {};
  queueData.scheduled.forEach(i => (byDay[key(new Date(i.runAt))] ||= []).push({ kind:'scheduled', t:i.runAt, item:i }));
  queueData.history.forEach(h => {
    const err = h.targets.some(t => t.status === 'error');
    (byDay[key(new Date(h.created))] ||= []).push({ kind: !h.finished ? 'running' : err ? 'error' : 'done', t:h.created, item:h });
  });
  const today = key(new Date());
  let html = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => `<div class="dow">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    if (i === 35 && d.getMonth() !== m) break;
    const evs = (byDay[key(d)] || []).sort((a, b) => a.t - b.t);
    html += `<div class="day ${d.getMonth() !== m ? 'other' : ''} ${key(d) === today ? 'today' : ''}"><span class="dn">${d.getDate()}</span>` +
      evs.slice(0, 4).map(e => {
        const plats = [...new Set(e.item.targets.map(t => t.platform))];
        return `<div class="ev ${e.kind}" data-${e.kind === 'scheduled' ? 'open-s' : 'open-h'}="${e.item.id}" title="${esc(e.item.caption || '')}"><span class="t">${fmtTimeOfDay(e.t)}</span><span class="ics">${plats.map(p => `<span class="b-${p}">${ICONS[p]}</span>`).join('')}</span><span class="c">${esc((e.item.caption || '').split('\n')[0])}</span></div>`;
      }).join('') + (evs.length > 4 ? `<span class="muted small" style="padding-left:4px">+${evs.length - 4} more</span>` : '') + '</div>';
  }
  $('#cal').innerHTML = html;
  bindOpeners($('#cal'));
}
$('#calPrev').onclick = () => { calDate = new Date(calDate.getFullYear(), calDate.getMonth() - 1, 1); renderCalendar(); };
$('#calNext').onclick = () => { calDate = new Date(calDate.getFullYear(), calDate.getMonth() + 1, 1); renderCalendar(); };
$('#calToday').onclick = () => { calDate = new Date(); renderCalendar(); };
$$('#calMode button').forEach(b => b.onclick = () => {
  $$('#calMode button').forEach(x => x.classList.toggle('on', x === b));
  $('#calMonth').classList.toggle('hidden', b.dataset.v !== 'month'); $('#calList').classList.toggle('hidden', b.dataset.v !== 'list');
});
$('#clearHist').onclick = async () => { if (await confirmBox('Clear your posting history?', 'Your posts stay live — this only clears the list.', 'Clear history', true)) { await api('/api/history/clear', {}); loadQueue(); } };
async function refreshQueueCount() {
  const q = await api('/api/queue').catch(() => null); if (!q) return;
  $$('[data-qcount]').forEach(p => { p.textContent = q.scheduled.length; p.classList.toggle('hidden', !q.scheduled.length); });
  for (const h of q.history) {
    if (h.finished && h.scheduledFor && !notified.has(h.id)) {
      notified.add(h.id); store.set('notified', [...notified].slice(-300));
      notify('Scheduled post went out', `${h.targets.filter(t => t.status === 'done').length} of ${h.targets.length} posted`);
    }
  }
  if (currentView === 'calendar') { queueData = q; renderCalendar(); renderLists(); }
}
setInterval(refreshQueueCount, 15000);

// ================= auto-lock after 30 minutes of no activity =================
let lastActive = Date.now(), lastPing = 0;
function markActive() {
  lastActive = Date.now();
  if (Date.now() - lastPing > Math.min(60e3, (state.idleLockMin || 30) * 60e3 / 4)) { lastPing = Date.now(); fetch('/api/auth/ping', { method:'POST' }).then(r => { if (r.status === 401) location.href = '/login'; }).catch(() => {}); }
}
['pointerdown','keydown','wheel','touchstart','input'].forEach(ev => document.addEventListener(ev, markActive, { passive:true, capture:true }));
document.addEventListener('mousemove', () => { if (Date.now() - lastActive > 30e3) markActive(); }, { passive:true });
const busy = () => media.uploading || Object.values(workspaces).some(m => m.uploading) || ($('#progress').classList.contains('show') && /Posting…/.test($('#progTitle').textContent));
async function idleCheck() {
  const limit = (state.idleLockMin || 30) * 60e3;
  if (state.hosted || Date.now() - lastActive < limit) return;
  if (busy()) { markActive(); return; } // never lock in the middle of preparing or posting a video
  await fetch('/api/auth/logout', { method:'POST' }).catch(() => {});
  location.href = '/login';
}
setInterval(idleCheck, 20e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden) idleCheck(); });

// ================= accounts =================
function renderAccounts() {
  const c = state.configured, missing = [];
  const inUse = p => state.clients.some(cl => usesP(cl, p));
  if (!c.youtube && inUse('youtube')) missing.push('YouTube'); if (!c.tiktok && inUse('tiktok')) missing.push('TikTok'); if (!c.meta && (inUse('facebook') || inUse('instagram'))) missing.push('Facebook/Instagram');
  if (!c.linkedin && inUse('linkedin')) missing.push('LinkedIn'); if (!c.threads && inUse('threads')) missing.push('Threads'); if (!c.x && inUse('x')) missing.push('X');
  $('#setupNote').innerHTML = missing.length ? `<div class="note warn" style="margin-bottom:16px">Finish <a href="#" data-goto="setup">Setup</a> for <b>${missing.join(', ')}</b> before connecting those accounts.</div>` : '';
  bindGoto($('#setupNote'));
  $('#acctList').innerHTML = state.clients.length ? state.clients.map(cl => `
    <div class="card" data-id="${cl.id}">
      <div class="row" style="margin-bottom:4px;flex-wrap:nowrap">
        <input type="color" value="${esc(cl.color)}" data-act="color" title="Brand color" style="width:28px;height:28px;border:0;background:none;padding:0;cursor:pointer;flex:none">
        <input type="text" value="${esc(cl.name)}" data-act="rename" title="Click to rename" style="background:none;border:1px solid transparent;font-weight:700;font-size:16px;padding:4px 6px">
        <button class="btn small ghost danger icon" data-act="delete" title="Remove brand">${icon('trash','sm')}</button>
      </div>
      ${[['youtube','YouTube','youtube'],['tiktok','TikTok','tiktok'],['meta','Facebook + Instagram','meta'],['linkedin','LinkedIn','linkedin'],['threads','Threads','threads'],['x','X','x']].filter(([key]) => key === 'meta' ? usesP(cl, 'facebook') || usesP(cl, 'instagram') : usesP(cl, key)).map(([key,lab,auth]) => {
        const conn = key === 'meta' ? cl.connections.facebook : cl.connections[key];
        const sub = key === 'meta' && conn.connected ? `FB: ${esc(conn.name)} · IG: ${cl.connections.instagram.connected ? '@' + esc(cl.connections.instagram.name) : '<span style="color:var(--warn)">not linked</span>'}` : (conn.connected ? esc(conn.name) : 'Not connected');
        const badge = key === 'meta' ? `<span class="badge b-facebook">${ICONS.facebook}</span><span class="badge b-instagram" style="margin-left:-14px;border:2px solid var(--panel)">${ICONS.instagram}</span>` : `<span class="badge b-${key}">${ICONS[key]}</span>`;
        const h = conn.connected && (cl.health || {})[key];
        return `<div class="conn">${badge}<div class="name"><span class="status-dot ${conn.connected ? (h && !h.ok ? 'bad' : h ? 'warn' : 'on') : ''}"></span>${lab}<small>${sub}</small>${h ? `<small class="${h.ok ? 'warnline' : 'badline'}">${esc(h.message)}</small>` : ''}</div>
          ${conn.connected ? `<button class="btn small ghost" data-act="disconnect" data-p="${key}">Disconnect</button><button class="btn small" data-act="connect" data-p="${auth}">Reconnect</button>` : `<button class="btn small primary" data-act="connect" data-p="${auth}">Connect</button>`}
        </div>`;
      }).join('')}
      <div class="uses"><span class="small muted">Apps this brand uses:</span>${ORDER.map(p => `<button class="usechip ${usesP(cl, p) ? 'on' : ''}" data-act="use" data-p="${p}" title="${usesP(cl, p) ? 'Click if ' + esc(cl.name) + ' doesn\'t use ' + PLATFORMS.find(x => x.id === p).label : 'Turn ' + PLATFORMS.find(x => x.id === p).label + ' back on'}"><span class="badge b-${p}">${ICONS[p]}</span>${PLATFORMS.find(x => x.id === p).label}${usesP(cl, p) ? icon('check','sm') : ''}</button>`).join('')}</div>
      ${cl.linkedinAuthors.length > 1 && usesP(cl, 'linkedin') ? `<div style="margin-top:8px"><label class="f" style="font-size:12px">LinkedIn: post as</label><select data-act="liauthor">${cl.linkedinAuthors.map(a => `<option value="${esc(a.urn)}" ${a.urn === cl.linkedinAuthor ? 'selected' : ''}>${esc(a.name)}${a.kind === 'org' ? ' (Company Page)' : ' (your profile)'}</option>`).join('')}</select></div>` : ''}
      ${cl.metaPages.length > 1 ? `<div style="margin-top:8px"><label class="f" style="font-size:12px">Facebook Page to post to</label><select data-act="page">${cl.metaPages.map(p => `<option value="${p.id}" ${p.id===cl.selectedPageId?'selected':''}>${esc(p.name)}${p.ig?` (IG @${esc(p.ig)})`:''}</option>`).join('')}</select></div>` : ''}
    </div>`).join('') : `<div class="card empty"><div class="eic">${icon('link')}</div>No brands yet. Click <b>Add client</b> to start.</div>`;
  $$('#acctList [data-act]').forEach(el => {
    const id = el.closest('[data-id]').dataset.id, act = el.dataset.act;
    const after = s => { state = s; renderTargets(); renderAccounts(); renderSetup(); renderAll(); };
    if (act === 'rename') el.onchange = () => api('/api/clients', { action:'rename', id, name: el.value }).then(after);
    if (act === 'color') el.onchange = () => api('/api/clients', { action:'rename', id, color: el.value }).then(after);
    if (act === 'delete') el.onclick = async () => { if (await confirmBox('Remove this brand?', 'Its saved logins are removed from the Hub. Posts already published stay live.', 'Remove', true)) api('/api/clients', { action:'delete', id }).then(after); };
    if (act === 'disconnect') el.onclick = () => api('/api/disconnect', { clientId:id, platform: el.dataset.p }).then(after);
    if (act === 'page') el.onchange = () => api('/api/select-page', { clientId:id, pageId: el.value }).then(after);
    if (act === 'liauthor') el.onchange = () => api('/api/select-author', { clientId:id, urn: el.value }).then(after);
    if (act === 'connect') el.onclick = () => connect(id, el.dataset.p);
    if (act === 'use') el.onclick = () => {
      const cl = state.clients.find(x => x.id === id), p = el.dataset.p;
      const off = usesP(cl, p) ? [...(cl.off || []), p] : (cl.off || []).filter(x => x !== p);
      if (off.length === ORDER.length) return toast('Keep at least one app on', 'info');
      api('/api/clients', { action:'platforms', id, off }).then(s => { after(s); toast(off.includes(p) ? `${PLATFORMS.find(x => x.id === p).label} hidden for ${cl.name} — its login is kept` : `${PLATFORMS.find(x => x.id === p).label} is back on for ${cl.name}`); });
    };
  });
}
let pollConnect;
function connect(clientId, platform) {
  if (!state.configured[platform]) { show('setup'); toast('Finish this platform in Setup first', 'info'); return; }
  window.open(`/auth/${platform}/start?client=${encodeURIComponent(clientId)}`, 'oimauth', 'width=560,height=760');
  clearInterval(pollConnect); let n = 0;
  pollConnect = setInterval(() => { refresh().catch(() => {}); if (++n > 60) clearInterval(pollConnect); }, 3000);
}
window.addEventListener('message', e => { if (e.origin === location.origin && e.data === 'oim-auth-done') refresh(); });
window.addEventListener('focus', () => refresh().catch(() => {}));
$('#addClient').onclick = async () => {
  const name = await promptBox('Add a client', 'Client or brand name'); if (!name) return;
  const colors = ['#3DBCCA','#F28C6B','#8B7CF6','#F5B841','#4CAF7D','#E86A92'];
  state = await api('/api/clients', { action:'add', name, color: colors[state.clients.length % colors.length] });
  renderTargets(); renderAccounts(); renderSetup(); renderAll();
};

// ================= setup wizard =================
let settingsCache = null, notifyCache = null, openStep = null;
async function loadSettingsIntoSetup() {
  [settingsCache, notifyCache] = await Promise.all([api('/api/settings').catch(() => null), api('/api/notify').catch(() => null)]);
  renderSetup();
}
const copyRow = text => `<div class="copyrow"><code>${esc(text)}</code><button class="btn small" data-copy="${esc(text)}">${icon('copy','sm')}Copy</button></div>`;
function stepsDef() {
  const s = settingsCache || { redirectUri: state.redirectUri || '', google:{}, tiktok:{}, meta:{} };
  const R = s.redirectUri || '';
  const anyConn = state.clients.some(c => Object.values(c.connections).some(x => x.connected));
  return [
    { id:'run', title:'Your Hub is running', desc:'You\'re looking at it!', done:true, body:`
      <p>Your Hub lives at ${copyRow(state.baseUrl || location.origin)} Bookmark it. ${state.hosted ? '' : 'To start it again later, double-click <b>Start Social Hub</b> in the Hub folder.'}</p>` },
    { id:'google', title:'Connect YouTube (Google)', desc:'Create a free Google Cloud app and paste 2 keys', done: state.configured.youtube, body:`
      <ol>
        <li>Open <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">Google Cloud → New project</a>. Name it <b>OIM SOCIAL HUB</b> → Create.</li>
        <li>Open <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener">YouTube Data API v3</a> → <b>Enable</b>.</li>
        <li>Open <a href="https://console.cloud.google.com/auth/overview" target="_blank" rel="noopener">Google Auth Platform</a> → <b>Get started</b>. App name: OIM SOCIAL HUB · your email · Audience: <b>External</b>.</li>
        <li>Under <b>Audience</b>, click <b>Publish app</b> (otherwise Google signs you out every 7 days). When connecting you'll see “Google hasn't verified this app” — click <b>Advanced → Go to OIM SOCIAL HUB</b>.</li>
        <li>Under <b>Clients</b> → <b>Create client</b> → <b>Web application</b>. Under <b>Authorized redirect URIs</b>, click <b>Add URI</b> and paste:${copyRow(R)}</li>
        <li>Paste the <b>Client ID</b> and <b>Client secret</b> below.</li>
      </ol>
      <div class="opts" style="margin-top:0"><div><label class="f">Client ID</label><input type="text" autocomplete="off" id="sGId" value="${esc(s.google.clientId || '')}"></div><div><label class="f">Client secret</label><input type="password" autocomplete="new-password" id="sGSec" value="${esc(s.google.clientSecret || '')}"></div></div>
      <button class="btn primary" data-save="google" style="margin-top:12px">Save YouTube keys</button>` },
    { id:'tiktok', title:'Connect TikTok', desc:'Create a free TikTok developer app and paste 2 keys', done: state.configured.tiktok, body:`
      <ol>
        <li>Open <a href="https://developers.tiktok.com/apps" target="_blank" rel="noopener">TikTok for Developers → Manage apps</a> → <b>Connect an app</b>. Name: OIM SOCIAL HUB.</li>
        <li>Fill in the icon, category and description. TikTok also asks for <b>Terms</b> and <b>Privacy Policy</b> links (pages on ocean-in-motion.com).</li>
        <li><b>Add products</b> → <b>Login Kit</b> and <b>Content Posting API</b>. Turn on <b>Direct Post</b>.</li>
        <li>In <b>Login Kit</b>, pick the <b>Desktop</b> platform and add this <b>Redirect URI</b>:${copyRow(R)}</li>
        <li>Under <b>Scopes</b>, turn on <code>user.info.basic</code> and <code>video.publish</code>.</li>
        <li>Paste the <b>Client key</b> and <b>Client secret</b> below.</li>
      </ol>
      <div class="opts" style="margin-top:0"><div><label class="f">Client key</label><input type="text" autocomplete="off" id="sTId" value="${esc(s.tiktok.clientKey || '')}"></div><div><label class="f">Client secret</label><input type="password" autocomplete="new-password" id="sTSec" value="${esc(s.tiktok.clientSecret || '')}"></div></div>
      <label class="check" style="margin-top:10px"><input type="checkbox" id="sTStats" ${(s.tiktok || {}).stats ? 'checked' : ''}> TikTok stats in Analytics <span class="muted">(turn on only after TikTok approves <code>user.info.stats</code> and <code>video.list</code> for your app, then Reconnect TikTok)</span></label>
      <button class="btn primary" data-save="tiktok" style="margin-top:12px">Save TikTok keys</button>
      <p class="muted small">Until TikTok approves the app, posts arrive as “Only me” — submit it for review once everything works.</p>` },
    { id:'meta', title:'Connect Facebook + Instagram (Meta)', desc:'One Meta app covers both — paste 2 keys', done: state.configured.meta, body:`
      <ol>
        <li>Open <a href="https://developers.facebook.com/apps/creation/" target="_blank" rel="noopener">Meta for Developers → Create app</a>. Name: OIM SOCIAL HUB. Pick <b>Manage everything on your Page</b> and <b>Manage messaging &amp; content on Instagram</b> (or app type <b>Business</b>).</li>
        <li><b>App settings → Basic → App domains</b>: add <code>ocean-in-motion.com</code>. Then <b>Facebook Login for Business → Settings → Valid OAuth Redirect URIs</b>: add${copyRow(s.relayUri || 'https://ocean-in-motion.com/auth/relay/')}<span class="muted small">Facebook only sends logins to a secure (https) address, so it goes through this tiny page, which sends you straight back to your Hub.</span></li>
        <li><b>App roles → Testers</b>: add each client's Facebook login (skip any Page you already manage from your own Facebook). They accept at <a href="https://developers.facebook.com/requests" target="_blank" rel="noopener">developers.facebook.com/requests</a>.</li>
        <li>Each Instagram must be a <b>Business or Creator</b> account linked to its Facebook Page.</li>
        <li><b>App settings → Basic</b> → paste the <b>App ID</b> and <b>App secret</b> below.</li>
        <li>If your app shows <b>Facebook Login for Business</b>: open <b>Configurations → Create configuration</b> (User access token, with instagram_basic, instagram_content_publish, pages_manage_posts, pages_read_engagement, pages_show_list, business_management) and paste its <b>Configuration ID</b> below.</li>
      </ol>
      <div class="opts" style="margin-top:0"><div><label class="f">App ID</label><input type="text" autocomplete="off" id="sMId" value="${esc(s.meta.appId || '')}"></div><div><label class="f">App secret</label><input type="password" autocomplete="new-password" id="sMSec" value="${esc(s.meta.appSecret || '')}"></div>
      <div><label class="f">Login configuration ID <span class="muted">(Facebook Login for Business → Configurations)</span></label><input type="text" autocomplete="off" id="sMCfg" value="${esc(s.meta.configId || '')}" placeholder="Optional"></div>
      <div><label class="f">Graph API version <span class="muted">(leave as is)</span></label><input type="text" id="sGraph" value="${esc(s.graphVersion || 'v25.0')}"></div></div>
      <button class="btn primary" data-save="meta" style="margin-top:12px">Save Meta keys</button>` },
    { id:'linkedin', title:'Connect LinkedIn', desc:'A free LinkedIn developer app — paste 2 keys', done: state.configured.linkedin, body:`
      <ol>
        <li>Open <a href="https://www.linkedin.com/developers/apps" target="_blank" rel="noopener">LinkedIn Developers → My apps</a> → your <b>OIM SOCIAL HUB</b> app (or <b>Create app</b>, linked to your Company Page).</li>
        <li><b>Products</b> tab: request <b>Share on LinkedIn</b> and <b>Sign In with LinkedIn using OpenID Connect</b> (both are instant).</li>
        <li><b>Auth</b> tab → <b>Authorized redirect URLs</b> → add:${copyRow(s.relayUri || 'https://ocean-in-motion.com/auth/relay/')}</li>
        <li>Paste the <b>Client ID</b> and <b>Primary Client Secret</b> from the Auth tab below.</li>
      </ol>
      <div class="opts" style="margin-top:0"><div><label class="f">Client ID</label><input type="text" autocomplete="off" id="sLId" value="${esc((s.linkedin || {}).clientId || '')}"></div><div><label class="f">Client secret</label><input type="password" autocomplete="new-password" id="sLSec" value="${esc((s.linkedin || {}).clientSecret || '')}"></div>
      <label class="check" style="grid-column:1/-1"><input type="checkbox" id="sLPages" ${(s.linkedin || {}).pages ? 'checked' : ''}> Also post as Company Pages <span class="muted">(only after LinkedIn approves the Community Management API for this app)</span></label></div>
      <button class="btn primary" data-save="linkedin" style="margin-top:12px">Save LinkedIn keys</button>
      <p class="muted small">LinkedIn logins last 60 days; the Hub reminds you to reconnect.</p>` },
    { id:'threads', title:'Connect Threads', desc:'Add Threads to your Meta app — paste 2 keys', done: state.configured.threads, body:`
      <ol>
        <li>Open your app at <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener">Meta for Developers</a> → <b>Use cases</b> → <b>Add use case</b> → <b>Access the Threads API</b>.</li>
        <li>In that use case, turn on <code>threads_basic</code>, <code>threads_content_publish</code> and <code>threads_manage_insights</code> (for Analytics).</li>
        <li><b>Settings</b> (in the Threads use case) → <b>Redirect Callback URLs</b>, and also the Uninstall and Delete callback boxes → paste:${copyRow(s.relayUri || 'https://ocean-in-motion.com/auth/relay/')}</li>
        <li><b>App roles → Roles → Add people → Threads Tester</b>: add each brand's Threads account, then accept in the Threads app (Settings → Account → Website permissions → Invites).</li>
        <li>Paste the <b>Threads app ID</b> and <b>Threads app secret</b> (shown in the Threads use case settings — they're different from the Facebook ones) below.</li>
      </ol>
      <div class="opts" style="margin-top:0"><div><label class="f">Threads app ID</label><input type="text" autocomplete="off" id="sThId" value="${esc((s.threads || {}).appId || '')}"></div><div><label class="f">Threads app secret</label><input type="password" autocomplete="new-password" id="sThSec" value="${esc((s.threads || {}).appSecret || '')}"></div></div>
      <button class="btn primary" data-save="threads" style="margin-top:12px">Save Threads keys</button>` },
    { id:'x', title:'Connect X', desc:'An X developer app with pay-per-use credits — paste 2 keys', done: state.configured.x, body:`
      <ol>
        <li>Open the <a href="https://console.x.com" target="_blank" rel="noopener">X Developer Console</a> and sign in. Create an app named <b>OIM SOCIAL HUB</b>.</li>
        <li><b>User authentication settings</b> → <b>Set up</b>: permissions <b>Read and write</b>, type <b>Web App (confidential client)</b>, Website <code>https://ocean-in-motion.com</code>, Callback URI:${copyRow(s.relayUri || 'https://ocean-in-motion.com/auth/relay/')}</li>
        <li><b>Keys and tokens</b> → <b>OAuth 2.0 Client ID and Client Secret</b> → paste them below.</li>
        <li><b>Billing</b>: buy credits and set a monthly spending limit. Each post costs about 1.5¢ (20¢ with a link).</li>
      </ol>
      <div class="opts" style="margin-top:0"><div><label class="f">OAuth 2.0 Client ID</label><input type="text" autocomplete="off" id="sXId" value="${esc((s.x || {}).clientId || '')}"></div><div><label class="f">Client secret</label><input type="password" autocomplete="new-password" id="sXSec" value="${esc((s.x || {}).clientSecret || '')}"></div></div>
      <button class="btn primary" data-save="x" style="margin-top:12px">Save X keys</button>` },
    { id:'clients', title:'Connect your accounts', desc:'Name each brand and sign in to its accounts', done: anyConn, body:`
      <ol>
        <li>Go to <a href="#" data-goto="accounts">Accounts</a>. Click a name to rename it and pick a color.</li>
        <li>Click <b>Connect</b> next to each platform and sign in with <b>that brand's</b> login (a private window helps if you're signed into another account).</li>
        <li>Go to <a href="#" data-goto="create">Create post</a>, post a test video, and you're done. 🎉</li>
      </ol>` },
    notifyStep(),
  ];
}
function notifyStep() {
  const n = notifyCache || { events:{} };
  const ev = (k, lab) => `<label class="check"><input type="checkbox" data-nev="${k}" ${n.events[k] ? 'checked' : ''}> ${lab}</label>`;
  return { id:'notify', title:'Get notifications on your iPhone', desc:'A ping for each post that goes live — which brand, which app, and when', done: !!(n.enabled && n.tested), body:`
    <ol>
      <li>On your iPhone, install the free <a href="https://apps.apple.com/app/id1625396347" target="_blank" rel="noopener"><b>ntfy</b> app</a> and allow notifications when it asks.</li>
      <li>In ntfy, tap <b>+</b>, turn off “Use another server”, and type your private topic:${n.topic ? copyRow(n.topic) : '<div class="muted small">Click <b>Create my topic</b> below first.</div>'}</li>
      <li>Click <b>Send a test</b>. When it shows up on your phone, you're set.</li>
    </ol>
    <div class="row" style="gap:8px">${n.topic ? `<button class="btn primary" id="nTest">${icon('send','sm')}Send a test</button>` : `<button class="btn primary" id="nCreate">Create my topic</button>`}
      ${n.topic ? `<label class="check" style="margin-left:6px"><input type="checkbox" id="nOn" ${n.enabled ? 'checked' : ''}> Notifications on</label>` : ''}</div>
    <div class="result" id="nResult">${n.tested ? `<span class="result ok">${icon('check','sm')} Working — test received</span>` : ''}</div>
    ${n.topic ? `<div class="opts" style="margin-top:14px">${ev('live','When each post is fully live (per brand & app)')}${ev('failed','When something fails')}${ev('summary','Summary when a batch finishes')}${ev('scheduled','When a scheduled post starts')}
      <label class="check"><input type="checkbox" id="nHide" ${n.hideCaptions ? 'checked' : ''}> Hide captions in notifications</label></div>
      <p class="muted small" style="margin:12px 0 0">Your topic name works like a password — anyone who knows it could read these notifications, so keep it private. <a href="#" id="nNew">Make a new topic</a></p>` : ''}` };
}
async function saveNotify(patch) { notifyCache = await api('/api/notify', patch); renderSetup(); }
function bindNotifyStep() {
  const c = $('#nCreate'); if (c) c.onclick = () => saveNotify({ enabled: true });
  const t = $('#nTest'); if (t) t.onclick = async () => {
    t.disabled = true; t.lastChild.textContent = 'Sending…';
    const r = await api('/api/notify/test', {}).catch(e => ({ ok:false, error:e.message }));
    notifyCache = await api('/api/notify');
    renderSetup();
    $('#nResult').innerHTML = r.ok ? `<span class="result ok">${icon('check','sm')} Sent! Check your iPhone.</span>` : `<span class="result err">${icon('x','sm')} Couldn't send (${esc(r.error || r.status || 'no internet?')}).</span>`;
  };
  const on = $('#nOn'); if (on) on.onchange = () => saveNotify({ enabled: on.checked });
  const h = $('#nHide'); if (h) h.onchange = () => saveNotify({ hideCaptions: h.checked });
  $$('[data-nev]').forEach(x => x.onchange = () => saveNotify({ events: { [x.dataset.nev]: x.checked } }));
  const nw = $('#nNew'); if (nw) nw.onclick = async e => { e.preventDefault(); if (await confirmBox('Make a new topic?', 'Your phone will need to subscribe to the new topic in the ntfy app.', 'Make new topic')) saveNotify({ newTopic: true }); };
}
function renderSetup() {
  const steps = stepsDef(), done = steps.filter(s => s.done).length;
  $('#ringArc').style.strokeDashoffset = 226.2 * (1 - done / steps.length);
  $('#ringTxt').textContent = `${done}/${steps.length}`;
  $$('[data-setuppill]').forEach(p => { p.textContent = `${done}/${steps.length}`; p.classList.toggle('hidden', done === steps.length); });
  if (openStep === null) openStep = (steps.find(s => !s.done) || {}).id || null;
  const keep = {}; $$('#steps input').forEach(i => { if (i.id) keep[i.id] = i.value; });
  $('#steps').innerHTML = steps.map((s, i) => `
    <div class="step ${s.done ? 'done' : ''} ${openStep === s.id ? 'open' : ''}" data-step="${s.id}">
      <div class="sh"><div class="num">${s.done ? icon('check','sm') : i+1}</div><div><h4>${s.title}</h4><p>${s.desc}</p></div><span class="status">${s.done ? 'Done' : 'To do'}</span></div>
      <div class="sb">${s.body}</div>
    </div>`).join('');
  Object.entries(keep).forEach(([k, v]) => { const el = document.getElementById(k); if (el) el.value = v; });
  $$('#steps .sh').forEach(h => h.onclick = () => { const id = h.parentElement.dataset.step; openStep = openStep === id ? '' : id; renderSetup(); });
  $$('#steps [data-copy]').forEach(b => b.onclick = () => navigator.clipboard.writeText(b.dataset.copy).then(() => toast('Copied')).catch(() => toast('Select and copy it manually', 'info')));
  bindGoto($('#steps'));
  bindNotifyStep();
  $$('#steps [data-save]').forEach(b => b.onclick = async () => {
    const g = b.dataset.save, body = {};
    if (g === 'google') body.google = { clientId: $('#sGId').value, clientSecret: $('#sGSec').value };
    if (g === 'tiktok') body.tiktok = { clientKey: $('#sTId').value, clientSecret: $('#sTSec').value, stats: $('#sTStats').checked };
    if (g === 'linkedin') body.linkedin = { clientId: $('#sLId').value, clientSecret: $('#sLSec').value, pages: $('#sLPages').checked };
    if (g === 'threads') body.threads = { appId: $('#sThId').value, appSecret: $('#sThSec').value };
    if (g === 'x') body.x = { clientId: $('#sXId').value, clientSecret: $('#sXSec').value };
    if (g === 'meta') { body.meta = { appId: $('#sMId').value, appSecret: $('#sMSec').value, configId: $('#sMCfg').value }; body.graphVersion = $('#sGraph').value; }
    await api('/api/settings', body); toast('Saved');
    openStep = null; await refresh(); await loadSettingsIntoSetup();
  });
  const cr = $('#checkRelay');
  if (cr) cr.onclick = async () => {
    cr.disabled = true; cr.textContent = 'Checking…';
    await api('/api/settings', { redirectUri: $('#setRedirect').value });
    const r = await api('/api/check-relay', {});
    $('#relayResult').innerHTML = r.ok ? `<span class="result ok">${icon('check','sm')} Found your login page — nice!</span>` : `<span class="result err">${icon('x','sm')} ${esc(r.reason)}</span>`;
    cr.disabled = false; cr.textContent = 'Save & check';
    if (r.ok) { openStep = null; setTimeout(async () => { await refresh(); await loadSettingsIntoSetup(); }, 900); }
    else settingsCache = await api('/api/settings');
  };
}

// ================= drafts =================
const draftKey = () => 'draft.' + (activeClient || 'none');
function saveDraft(quiet) {
  const caps = {}; PLATFORMS.forEach(p => { const t = $(`#cap-${p.id}`); if (t) caps[p.id] = t.value; });
  store.set(draftKey(), { title: $('#title').value, caption: $('#caption').value, tagOn: $$('.tagOn').map(c => c.checked), tags, perPlatform: $('#perPlatform').checked, caps });
  if (quiet === true) return;
  $('#draftNote').textContent = 'Draft saved';
  clearTimeout(saveDraft.t); saveDraft.t = setTimeout(() => $('#draftNote').textContent = '', 1500);
}
function restoreDraft() {
  const d = store.get(draftKey(), null) || {};
  $('#title').value = d.title || ''; $('#caption').value = d.caption || '';
  $$('.tagOn').forEach((c, i) => { c.checked = d.tagOn ? d.tagOn[i] !== false : true; });
  tags = Array.isArray(d.tags) ? d.tags : [];
  const pp = $('#perPlatform'); pp.checked = !!d.perPlatform; pp.onchange({ target: pp });
  PLATFORMS.forEach(p => { const t = $(`#cap-${p.id}`); if (t) t.value = (d.caps || {})[p.id] || ''; });
}
function migrateOldDraft(cid) { // drafts from before brand tabs go to the first brand, once
  const old = store.get('draft', null); if (!old || store.get('draft.' + cid, null)) return;
  store.set('draft.' + cid, { ...old, tags: store.get('tags', []) });
  try { localStorage.removeItem('oim.draft'); localStorage.removeItem('oim.tags'); } catch {}
}

// ================= boot =================
hydrateIcons();
applyTheme(document.documentElement.dataset.theme);
if (location.hostname === '127.0.0.1') location.replace(location.href.replace('127.0.0.1', 'localhost'));
(async function boot() {
  try { library = await api('/api/library'); } catch {}
  renderTemplates(); renderGroups();
  await refresh().catch(() => {});
  await loadSettingsIntoSetup();
  refreshQueueCount();
  loadTikTokCreators();
  if (!stepsDef().slice(1, 5).some(s => s.done) && !store.get('seenSetup', false)) { store.set('seenSetup', true); show('setup'); }
  if (new URLSearchParams(location.search).has('welcome')) {
    history.replaceState(null, '', '/');
    if (fpSupported || await OIMPasskey.supported()) {
      const yes = await dialog({ title:'Unlock with your fingerprint?', ok:'Set up fingerprint', cancel:'Not now', html:`<div class="fpcard">${icon('fingerprint')}<div>Use Windows Hello (fingerprint, face or your PC's PIN) or Touch ID to get into your Hub, with no typing. Your PIN still works as a backup.</div></div>` });
      if (yes) await setupFingerprint();
    }
  }
  renderAll();
})();


// ================= analytics =================
const AN = { client: null, data: {}, loading: false, sort: 'date', filter: 'all' };
const AN_COLORS = { youtube:'#ff0033', tiktok:'#25f4ee', instagram:'#9b3fd1', facebook:'#1877f2', linkedin:'#0a66c2', threads:'#8a8a8a', x:'#9aa4ad' };
const fmtN = v => v == null ? '—' : v >= 1e6 ? (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + 'M' : v >= 1e4 ? Math.round(v / 1e3) + 'K' : v >= 1e3 ? (v / 1e3).toFixed(1) + 'K' : String(v);
const ago = ts => { const m = Math.round((Date.now() - ts) / 60e3); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; };
function renderAnTabs() {
  if (!AN.client || !state.clients.some(c => c.id === AN.client)) AN.client = activeClient || (state.clients[0] || {}).id;
  $('#anTabs').innerHTML = state.clients.map(c => `<button class="ctab ${c.id === AN.client ? 'on' : ''}" data-an="${c.id}" style="--cc:${esc(c.color)}"><span class="dot" style="background:${esc(c.color)}"></span>${esc(c.name)}</button>`).join('');
  $$('#anTabs [data-an]').forEach(b => b.onclick = () => { AN.client = b.dataset.an; AN.filter = 'all'; renderAnTabs(); loadAnalytics(); });
}
async function loadAnalytics(opts = {}) {
  renderAnTabs();
  const cid = AN.client; if (!cid) { $('#anBody').innerHTML = '<div class="card empty">Add a brand in Accounts first.</div>'; return; }
  if (!AN.data[cid] || opts.refresh || opts.x) $('#anBody').innerHTML = `<div class="card empty"><span class="spin"></span> Reading stats from each app…</div>`;
  if (AN.data[cid] && !opts.refresh && !opts.x) renderAnalytics();
  try {
    const d = await api(`/api/analytics?client=${encodeURIComponent(cid)}${opts.refresh ? '&refresh=1' : ''}${opts.x ? '&x=1' : ''}`);
    AN.data[cid] = d; if (AN.client === cid) renderAnalytics();
  } catch (e) { if (AN.client === cid) $('#anBody').innerHTML = `<div class="card empty">${icon('alert')} ${esc(e.message)}</div>`; }
}
$('#anRefresh').onclick = () => loadAnalytics({ refresh: true });
function growthOf(d, pid) {
  const g = (d.growth || {})[pid] || {}, days = Object.keys(g).sort();
  if (days.length < 2) return null;
  const last = g[days[days.length - 1]], weekAgo = days.filter(x => x <= new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10)).pop() || days[0];
  return { change: last - g[weekAgo], since: weekAgo, series: days.slice(-30).map(k => g[k]) };
}
const spark = (vals, color) => { if (!vals || vals.length < 2) return ''; const mn = Math.min(...vals), mx = Math.max(...vals), w = 90, h = 26; const pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - 2 - (mx === mn ? h / 2 : (v - mn) / (mx - mn) * (h - 4))).toFixed(1)}`).join(' '); return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>`; };
function renderAnalytics() {
  const d = AN.data[AN.client]; if (!d) return;
  $('#anWhen').textContent = 'Updated ' + ago(d.at);
  const apps = ORDER.filter(p => d.apps[p]);
  if (!apps.length) { $('#anBody').innerHTML = `<div class="card empty">No apps connected for this brand yet. Connect them in <a href="#" data-goto="accounts">Accounts</a>.</div>`; $$('[data-goto]').forEach(a => a.onclick = e => { e.preventDefault(); show(a.dataset.goto); }); return; }
  const P_ = pid => PLATFORMS.find(x => x.id === pid);
  // overview cards
  const cards = apps.map(pid => {
    const a = d.apps[pid], g = a.ok ? growthOf(d, pid) : null, t = a.totals || {};
    const followers = a.account && a.account.followers;
    return `<div class="ancard" style="--pc:${AN_COLORS[pid]}">
      <div class="anhead"><span class="badge b-${pid}">${ICONS[pid]}</span><div><b>${esc(P_(pid).label)}</b><small>${esc((a.account && a.account.name) || '')}</small></div></div>
      ${!a.ok ? `<p class="anerr">${icon('alert','sm')} ${esc(a.error)}</p>` : `
      ${followers == null ? '' : `<div class="anbig">${fmtN(followers)}<small>${esc((a.account && a.account.followersLabel) || (followers == null ? '' : 'followers'))}</small>${g && g.change ? `<span class="delta ${g.change > 0 ? 'up' : 'down'}">${g.change > 0 ? '+' : ''}${fmtN(g.change)} this week</span>` : ''}</div>`}
      ${g ? spark(g.series, AN_COLORS[pid]) : ''}
      ${a.posts.length ? `<div class="anstats"><span><b>${fmtN(t.views30)}</b>views</span><span><b>${fmtN(t.likes30)}</b>likes</span><span><b>${fmtN(t.comments30)}</b>comments</span><span><b>${t.posts30}</b>posts</span></div>
      <div class="small muted">Last 30 days${t.engagement30 != null ? ` · ${(t.engagement30 * 100).toFixed(1)}% engagement` : ''}</div>` : ''}
      ${a.note ? `<p class="annote">${esc(a.note)}</p>` : ''}
      ${pid === 'x' ? `<button class="btn small" id="anLoadX" style="margin-top:8px">${a.notLoaded ? 'Load X stats' : 'Reload X stats'} <span class="muted">· uses X credits</span></button>` : ''}`}
    </div>`;
  }).join('');
  // all posts across apps
  const all = apps.flatMap(pid => (d.apps[pid].posts || []).map(p => ({ ...p, pid })));
  const recent = all.filter(p => Date.now() - new Date(p.date) < 30 * 864e5 && p.metrics.views != null).sort((a, b) => new Date(a.date) - new Date(b.date));
  let chart = '';
  if (recent.length) {
    const W = 760, H = 180, mx = Math.max(...recent.map(p => p.metrics.views), 1), bw = Math.max(4, Math.min(28, (W - 40) / recent.length - 4));
    const bars = recent.map((p, i) => { const x = 36 + i * ((W - 40) / recent.length), h = Math.max(2, p.metrics.views / mx * (H - 30)); return `<a href="${esc(p.url || '#')}" target="_blank" rel="noopener"><rect x="${x.toFixed(1)}" y="${(H - 18 - h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${AN_COLORS[p.pid]}"><title>${esc(P_(p.pid).label)} · ${new Date(p.date).toLocaleDateString()} · ${fmtN(p.metrics.views)} views${p.text ? ' · ' + esc(p.text.slice(0, 60)) : ''}</title></rect></a>`; }).join('');
    const yl = [0, 0.5, 1].map(f => `<text x="30" y="${(H - 18 - f * (H - 30) + 4).toFixed(1)}" text-anchor="end" class="axis">${fmtN(Math.round(mx * f))}</text><line x1="34" x2="${W}" y1="${(H - 18 - f * (H - 30)).toFixed(1)}" y2="${(H - 18 - f * (H - 30)).toFixed(1)}" class="grid"/>`).join('');
    const first = new Date(recent[0].date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), last = new Date(recent[recent.length - 1].date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    chart = `<div class="card"><h3>Views per post · last 30 days</h3><div class="legendrow">${[...new Set(recent.map(p => p.pid))].map(pid => `<span><i style="background:${AN_COLORS[pid]}"></i>${esc(P_(pid).label)}</span>`).join('')}</div>
      <svg class="anchart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${yl}${bars}<text x="36" y="${H - 2}" class="axis">${first}</text><text x="${W}" y="${H - 2}" text-anchor="end" class="axis">${last}</text></svg>
      <p class="small muted" style="margin:6px 0 0">Each bar is one post. Click a bar to open it.</p></div>`;
  }
  const filters = ['all', ...apps.filter(pid => (d.apps[pid].posts || []).length)];
  let rows = all.filter(p => AN.filter === 'all' || p.pid === AN.filter);
  const key = { date: p => new Date(p.date).getTime(), views: p => p.metrics.views ?? -1, likes: p => p.metrics.likes ?? -1, comments: p => p.metrics.comments ?? -1 }[AN.sort];
  rows = rows.sort((a, b) => key(b) - key(a)).slice(0, 60);
  const table = rows.length ? `<div class="card"><div class="row" style="flex-wrap:wrap;gap:8px;margin-bottom:10px"><h3 style="margin:0">Posts</h3><span class="spacer"></span>
      <div class="seg sm" id="anFilter">${filters.map(f => `<button data-f="${f}" class="${AN.filter === f ? 'on' : ''}">${f === 'all' ? 'All apps' : esc(P_(f).label)}</button>`).join('')}</div>
      <div class="seg sm" id="anSort">${[['date','Newest'],['views','Most views'],['likes','Most likes'],['comments','Most comments']].map(([k, l]) => `<button data-s="${k}" class="${AN.sort === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="antable">${rows.map(p => `<a class="anrow" href="${esc(p.url || '#')}" target="_blank" rel="noopener">
      <span class="badge xs b-${p.pid}">${ICONS[p.pid]}</span>
      <span class="anthumb">${p.thumb ? `<img src="${esc(p.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : icon(p.type === 'video' || p.type === 'reel' ? 'film' : 'type', 'sm')}</span>
      <span class="antext"><b>${esc((p.text || '(no caption)').split('\n')[0].slice(0, 90))}</b><small>${new Date(p.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</small></span>
      <span class="anm v"><b>${fmtN(p.metrics.views)}</b>views</span><span class="anm"><b>${fmtN(p.metrics.likes)}</b>likes</span><span class="anm"><b>${fmtN(p.metrics.comments)}</b>comments</span><span class="anm hide-sm"><b>${fmtN(p.metrics.shares)}</b>shares</span>
    </a>`).join('')}</div></div>` : '';
  $('#anBody').innerHTML = `<div class="angrid">${cards}</div>${chart}${table}`;
  $$('#anFilter [data-f]').forEach(b => b.onclick = () => { AN.filter = b.dataset.f; renderAnalytics(); });
  $$('#anSort [data-s]').forEach(b => b.onclick = () => { AN.sort = b.dataset.s; renderAnalytics(); });
  const lx = $('#anLoadX'); if (lx) lx.onclick = () => loadAnalytics({ x: true });
}
