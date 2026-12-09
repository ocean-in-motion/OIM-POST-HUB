// Phone notifications through ntfy (free iPhone/Android app). The Hub posts a message to your private
// ntfy topic and ntfy pushes it to your phone, wherever you are.
const https = require('https');
const http = require('http');
const crypto = require('crypto');
const { URL } = require('url');

const DEFAULTS = { enabled: false, tested: false, server: 'https://ntfy.sh', topic: '', hideCaptions: false, events: { live: true, failed: true, summary: true, scheduled: true } };
const LABEL = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', threads: 'Threads', x: 'X' };

function config(settings) {
  const n = { ...DEFAULTS, ...(settings.notify || {}) };
  n.events = { ...DEFAULTS.events, ...((settings.notify || {}).events || {}) };
  return n;
}
const newTopic = () => 'oim-hub-' + crypto.randomBytes(12).toString('base64url').replace(/[-_]/g, '').toLowerCase().slice(0, 18);

function publish(n, { title, message, tags = [], click, priority = 3 }) {
  return new Promise(resolve => {
    try {
      const u = new URL(n.server || DEFAULTS.server);
      const body = JSON.stringify({ topic: n.topic, title, message, tags, click: click || undefined, priority });
      const lib = u.protocol === 'http:' ? http : https;
      const req = lib.request({ method: 'POST', hostname: u.hostname, port: u.port || undefined, path: (u.pathname.replace(/\/$/, '') || '') + '/', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } }, res => {
        res.resume(); res.on('end', () => resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode }));
      });
      req.on('error', e => resolve({ ok: false, error: e.message }));
      req.setTimeout(10000, () => { req.destroy(); resolve({ ok: false, error: 'timeout' }); });
      req.end(body);
    } catch (e) { resolve({ ok: false, error: e.message }); }
  });
}

const timeNow = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const snippet = (n, caption) => n.hideCaptions ? '' : (String(caption || '').split('\n')[0].slice(0, 90) || '');

async function send(settings, type, data) {
  const n = config(settings);
  if (!n.topic) return { ok: false, error: 'No topic set' };
  if (type !== 'test' && (!n.enabled || (type !== 'login' && !n.events[type]))) return;
  const cap = snippet(n, data.caption);
  if (type === 'live') {
    return publish(n, { title: `${data.clientName} · ${LABEL[data.platform]} is live`, message: [cap && `“${cap}”`, `Finished ${timeNow()}${data.note ? ' · ' + data.note : ''}`].filter(Boolean).join('\n'), tags: ['white_check_mark'], click: data.url });
  }
  if (type === 'failed') {
    return publish(n, { title: `${data.clientName} · ${LABEL[data.platform]} didn't post`, message: [cap && `“${cap}”`, String(data.message || '').slice(0, 200)].filter(Boolean).join('\n'), tags: ['warning'], priority: 4 });
  }
  if (type === 'summary') {
    const ok = data.targets.filter(t => t.status === 'done'), bad = data.targets.filter(t => t.status !== 'done');
    const byClient = {};
    data.targets.forEach(t => { (byClient[t.clientName] ||= []).push((t.status === 'done' ? '✓ ' : '✕ ') + LABEL[t.platform]); });
    return publish(n, {
      title: bad.length ? `${ok.length} live, ${bad.length} need attention` : `All ${ok.length} posts are live`,
      message: [cap && `“${cap}”`, ...Object.entries(byClient).map(([c, l]) => `${c}: ${l.join(', ')}`)].filter(Boolean).join('\n'),
      tags: [bad.length ? 'warning' : 'tada'], priority: bad.length ? 4 : 3,
    });
  }
  if (type === 'scheduled') {
    const clients = [...new Set(data.targets.map(t => t.clientName))].join(', ');
    return publish(n, { title: 'Scheduled post is going out now', message: [cap && `“${cap}”`, `${clients} · ${[...new Set(data.targets.map(t => LABEL[t.platform]))].join(', ')}`].filter(Boolean).join('\n'), tags: ['alarm_clock'] });
  }
  if (type === 'login') {
    return publish(n, { title: `${data.clientName} · ${data.label} ${data.urgent ? 'needs you' : 'heads-up'}`, message: String(data.message || '').slice(0, 220), tags: [data.urgent ? 'key' : 'hourglass'], priority: data.urgent ? 4 : 3 });
  }
  if (type === 'test') {
    return publish(n, { title: 'OIM SOCIAL HUB notifications are on', message: `You'll get a ping when each post is live, if one fails, and a summary when a batch finishes. Sent ${timeNow()}.`, tags: ['wave'] });
  }
}

module.exports = { send, config, newTopic, DEFAULTS };
