// Instagram's publishing API only takes videos up to 1920 px wide (1080x1920 for vertical) and 25 Mbps.
// Everything else gets the original file. For Instagram alone, when a video is bigger than that,
// we make one high-quality copy at the largest size and bitrate Instagram accepts.
// Uses ffmpeg if it's installed, otherwise the converter built into macOS (avconvert).
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

const MAX_SHORT = 1080;       // vertical 1080x1920, horizontal 1920x1080
const MAX_WIDTH = 1920, MAX_HEIGHT = 3600;
const MAX_BPS = 25e6;
const TARGET_MAXRATE = '22M'; // safely under 25 Mbps for the video track

// ---- read width/height/rotation/duration from the MP4/MOV header (no external tools) ----
function boxes(buf, start, end) {
  const out = [];
  let p = start;
  while (p + 8 <= end) {
    let len = buf.readUInt32BE(p); let hdr = 8;
    const type = buf.toString('latin1', p + 4, p + 8);
    if (len === 1) { len = Number(buf.readBigUInt64BE(p + 8)); hdr = 16; } else if (len === 0) len = end - p;
    if (len < 8 || p + len > end) break;
    out.push({ type, s: p + hdr, e: p + len }); p += len;
  }
  return out;
}
// Find the moov box (the file's index) and note whether it sits before or after the video data (mdat).
// Instagram's API wants it first ("fast start"); many exports put it at the end.
function topBoxes(fd, size) {
  const out = []; let pos = 0; const h = Buffer.alloc(16);
  while (pos + 8 <= size) {
    fs.readSync(fd, h, 0, 16, pos);
    let len = h.readUInt32BE(0), hdr = 8; const type = h.toString('latin1', 4, 8);
    if (len === 1) { len = Number(h.readBigUInt64BE(8)); hdr = 16; } else if (len === 0) len = size - pos;
    if (len < 8 || pos + len > size) break;
    out.push({ type, pos, len, hdr }); pos += len;
  }
  return out;
}
function readMoov(file, meta) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size;
    const top = topBoxes(fd, size);
    const mi = top.findIndex(b => b.type === 'moov'); if (mi < 0) return null;
    const m = top[mi];
    if (meta) meta.moovFirst = !top.slice(0, mi).some(b => b.type === 'mdat');
    const b = Buffer.alloc(m.len); fs.readSync(fd, b, 0, m.len, m.pos); return b;
  } finally { fs.closeSync(fd); }
}
function sampleEntry(moov, stbl) {
  const stsd = boxes(moov, stbl.s, stbl.e).find(b => b.type === 'stsd');
  if (!stsd) return null;
  const s = stsd.s + 8; // version/flags + entry count
  return { s, len: moov.readUInt32BE(s), type: moov.toString('latin1', s + 4, s + 8) };
}
function stblOf(moov, trak) {
  const mdia = boxes(moov, trak.s, trak.e).find(b => b.type === 'mdia'); if (!mdia) return {};
  const mk = boxes(moov, mdia.s, mdia.e);
  const hdlr = mk.find(b => b.type === 'hdlr');
  const minf = mk.find(b => b.type === 'minf');
  const stbl = minf && boxes(moov, minf.s, minf.e).find(b => b.type === 'stbl');
  return { mdia, mk, kind: hdlr ? moov.toString('latin1', hdlr.s + 8, hdlr.s + 12) : '', stbl };
}
function videoInfo(file) {
  const meta = {};
  const moov = readMoov(file, meta); if (!moov) throw new Error('Not an MP4/MOV file');
  const top = boxes(moov, 8, moov.length);
  let duration = 0;
  const mvhd = top.find(b => b.type === 'mvhd');
  if (mvhd) { const v = moov[mvhd.s]; duration = v === 1 ? Number(moov.readBigUInt64BE(mvhd.s + 24)) / moov.readUInt32BE(mvhd.s + 20) : moov.readUInt32BE(mvhd.s + 16) / moov.readUInt32BE(mvhd.s + 12); }
  let audio = null, video = null;
  for (const trak of top.filter(b => b.type === 'trak')) {
    const t = stblOf(moov, trak);
    if (t.kind === 'soun' && !audio) {
      // audio sample entry: 8 header + 8 reserved/ref + 8 version/reserved + channels(2) + bits(2) + 4 + rate(16.16)
      try { const e = sampleEntry(moov, t.stbl); audio = e ? { codec: e.type, channels: moov.readUInt16BE(e.s + 24), rate: moov.readUInt32BE(e.s + 32) >>> 16 } : { codec: '' }; } catch { audio = { codec: '' }; }
    }
    if (t.kind !== 'vide' || video) continue;
    const kids = boxes(moov, trak.s, trak.e);
    const tkhd = kids.find(b => b.type === 'tkhd'); if (!tkhd) continue;
    const v = moov[tkhd.s], m = tkhd.s + (v === 1 ? 52 : 40); // matrix start
    const a = moov.readInt32BE(m) / 65536, b = moov.readInt32BE(m + 4) / 65536;
    const w = Math.round(moov.readUInt32BE(m + 36) / 65536), h = Math.round(moov.readUInt32BE(m + 40) / 65536);
    const rot = ((Math.round(Math.atan2(b, a) * 180 / Math.PI) % 360) + 360) % 360;
    const [dw, dh] = rot % 180 ? [h, w] : [w, h];
    // codec (avc1 = H.264; hvc1/hev1/dvh1 = HEVC/Dolby Vision, which Instagram's API often refuses), frame rate,
    // and the H.264 profile (High 10 / 4:2:2 / 4:4:4 are 10-bit or full-color: Instagram's API refuses those)
    let codec = '', fps = 0, profile = 0;
    try {
      const mdhd = t.mk.find(b => b.type === 'mdhd');
      let secs = 0;
      if (mdhd) { const mv = moov[mdhd.s]; secs = mv === 1 ? Number(moov.readBigUInt64BE(mdhd.s + 24)) / moov.readUInt32BE(mdhd.s + 20) : moov.readUInt32BE(mdhd.s + 16) / moov.readUInt32BE(mdhd.s + 12); }
      const sk = t.stbl ? boxes(moov, t.stbl.s, t.stbl.e) : [];
      const e = t.stbl && sampleEntry(moov, t.stbl);
      if (e) {
        codec = e.type;
        const avcC = boxes(moov, e.s + 86, e.s + e.len).find(x => x.type === 'avcC');
        if (avcC) profile = moov[avcC.s + 1];
      }
      const stts = sk.find(b => b.type === 'stts');
      if (stts && secs) { let n = 0; const cnt = moov.readUInt32BE(stts.s + 4); for (let i = 0; i < cnt; i++) n += moov.readUInt32BE(stts.s + 8 + i * 8); fps = n / secs; }
    } catch {}
    video = { width: dw, height: dh, rotation: rot, codec, fps, profile };
  }
  if (!video) throw new Error('No video track found');
  return { ...video, duration, audio, moovFirst: meta.moovFirst !== false };
}
function tooBig(info, size) {
  const bps = info.duration ? size * 8 / info.duration : 0;
  return info.width > MAX_WIDTH || info.height > MAX_HEIGHT || Math.min(info.width, info.height) > 1920 || bps > MAX_BPS * 0.97;
}
// Instagram's API also chokes on HEVC / Dolby Vision HDR (iPhone's default), more than 60 fps,
// 10-bit or 4:2:2 color, and audio that isn't AAC at 48 kHz or less in mono/stereo.
const badCodec = info => !!info.codec && !/^avc[13]$/.test(info.codec);
const tooFast = info => info.fps > 60.5;
const badColor = info => [110, 122, 244].includes(info.profile);
const badAudio = info => !!info.audio && (!!info.audio.codec && info.audio.codec !== 'mp4a' || info.audio.rate > 48000 || info.audio.channels > 2);
const needsCopy = (info, size) => tooBig(info, size) || badCodec(info) || tooFast(info) || badColor(info) || badAudio(info);
function why(info, size) {
  const r = [];
  if (tooBig(info, size)) r.push(`${info.width}×${info.height}${info.duration ? ` at ${Math.round(size * 8 / info.duration / 1e6)} Mbps` : ''}`);
  if (badCodec(info)) r.push(/^(hvc1|hev1)$/.test(info.codec) ? 'HEVC (H.265)' : /^dv/.test(info.codec) ? 'Dolby Vision HDR' : `${info.codec} format`);
  if (tooFast(info)) r.push(`${Math.round(info.fps)} fps`);
  if (badColor(info)) r.push('10-bit / 4:2:2 color');
  if (badAudio(info)) r.push(info.audio.codec && info.audio.codec !== 'mp4a' ? `${info.audio.codec.trim()} audio` : `${info.audio.rate > 48000 ? Math.round(info.audio.rate / 1000) + ' kHz' : info.audio.channels + '-channel'} audio`);
  return r.join(', ');
}
// A short description of the file, for messages.
function describe(info, size) {
  if (!info) return '';
  const p = [`${info.width}×${info.height}`, /^avc/.test(info.codec) ? 'H.264' : /^(hvc1|hev1)$/.test(info.codec) ? 'HEVC' : info.codec];
  if (info.fps) p.push(`${Math.round(info.fps)} fps`);
  if (info.duration && size) p.push(`${Math.round(size * 8 / info.duration / 1e6)} Mbps`);
  if (info.audio) p.push(info.audio.codec === 'mp4a' ? 'AAC audio' : `${(info.audio.codec || '?').trim()} audio`);
  return p.join(', ');
}

// ---- "fast start": move the index (moov) in front of the video data, without re-encoding ----
// Returns the path of a fixed copy, or null if the file is already fine or can't be fixed this way.
async function fastStart(src) {
  const fd = fs.openSync(src, 'r');
  let top, moovBuf, size;
  try {
    size = fs.fstatSync(fd).size; top = topBoxes(fd, size);
    const mi = top.findIndex(b => b.type === 'moov'), di = top.findIndex(b => b.type === 'mdat');
    if (mi < 0 || di < 0 || mi < di) return null;
    moovBuf = Buffer.alloc(top[mi].len); fs.readSync(fd, moovBuf, 0, moovBuf.length, top[mi].pos);
  } finally { fs.closeSync(fd); }
  const moov = top.find(b => b.type === 'moov'), insertAt = top.find(b => b.type === 'mdat').pos;
  const shift = off => (off >= insertAt && off < moov.pos ? off + moov.len : off); // data between the new and old spot moves down
  // patch every chunk offset table (stco 32-bit, co64 64-bit) inside the moov
  let ok = true;
  const walk = (s, e) => {
    for (const b of boxes(moovBuf, s, e)) {
      if (['trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf'].includes(b.type)) walk(b.s, b.e);
      else if (b.type === 'stco') {
        const n = moovBuf.readUInt32BE(b.s + 4);
        for (let i = 0; i < n; i++) { const at = b.s + 8 + i * 4, v = shift(moovBuf.readUInt32BE(at)); if (v > 0xffffffff) { ok = false; return; } moovBuf.writeUInt32BE(v, at); }
      } else if (b.type === 'co64') {
        const n = moovBuf.readUInt32BE(b.s + 4);
        for (let i = 0; i < n; i++) { const at = b.s + 8 + i * 8; moovBuf.writeBigUInt64BE(BigInt(shift(Number(moovBuf.readBigUInt64BE(at)))), at); }
      }
    }
  };
  walk(8, moovBuf.length);
  if (!ok) return null;
  const dst = src + '.fs.mp4', tmp = dst + '.part';
  const rd = fs.openSync(src, 'r'), wr = fs.openSync(tmp, 'w');
  try {
    const buf = Buffer.alloc(8 * 1048576);
    const copy = (from, len) => { let done = 0; while (done < len) { const n = fs.readSync(rd, buf, 0, Math.min(buf.length, len - done), from + done); if (!n) throw new Error('short read'); fs.writeSync(wr, buf, 0, n); done += n; } };
    for (const b of top) {
      if (b.pos === insertAt) fs.writeSync(wr, moovBuf);
      if (b.type !== 'moov') copy(b.pos, b.len);
      if (b.pos >= insertAt) await new Promise(r => setImmediate(r)); // let the Hub breathe between boxes
    }
  } finally { fs.closeSync(rd); fs.closeSync(wr); }
  fs.renameSync(tmp, dst);
  return dst;
}

// ---- which converter is available ----
let toolCache = null;
function findTool() {
  if (toolCache) return toolCache; // found earlier (if not found, look again: it may have been installed since)
  const win = process.platform === 'win32', exe = win ? 'ffmpeg.exe' : 'ffmpeg';
  const la = process.env.LOCALAPPDATA || '', pf = process.env.ProgramFiles || 'C:\\Program Files';
  const dirs = [...(process.env.PATH || '').split(path.delimiter), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin',
    ...(win ? [path.join(la, 'Microsoft', 'WinGet', 'Links'), path.join(pf, 'ffmpeg', 'bin'), 'C:\\ffmpeg\\bin', path.join(process.env.USERPROFILE || '', 'scoop', 'shims'), 'C:\\ProgramData\\chocolatey\\bin'] : [])];
  for (const d of dirs) {
    const p = d && path.join(d, exe);
    if (p && fs.existsSync(p)) { try { execFileSync(p, ['-hide_banner', '-version'], { stdio: 'ignore', timeout: 8000 }); return (toolCache = { kind: 'ffmpeg', path: p }); } catch {} }
  }
  if (process.platform === 'darwin' && fs.existsSync('/usr/bin/avconvert')) return (toolCache = { kind: 'avconvert', path: '/usr/bin/avconvert' });
  return null;
}

function run(cmd, args, onLine) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let tail = '';
    const feed = d => { const s = d.toString(); tail = (tail + s).slice(-2000); s.split(/[\r\n]+/).forEach(l => onLine && onLine(l)); };
    p.stdout.on('data', feed); p.stderr.on('data', feed);
    p.on('error', reject);
    p.on('close', code => code === 0 ? resolve() : reject(new Error(tail.trim().split('\n').slice(-3).join(' ') || `exit ${code}`)));
  });
}

// Make (or reuse) the Instagram copy. onProgress gets 0..1.
async function makeCopy(src, info, onProgress = () => {}) {
  const dst = src + '.ig.mp4';
  if (fs.existsSync(dst) && fs.statSync(dst).mtimeMs >= fs.statSync(src).mtimeMs) {
    try { const i = videoInfo(dst), sz = fs.statSync(dst).size; if (!needsCopy(i, sz) && i.moovFirst) return result(dst, i, sz); } catch {}
  }
  const tool = findTool();
  if (!tool) throw new Error('Instagram\'s API can\'t take this video as it is (it takes H.264 up to 1080×1920, 25 Mbps, 60 fps), and this computer has no video converter. Install ffmpeg (Mac: `brew install ffmpeg` · Windows: `winget install ffmpeg`), then restart the Hub. Or export a 1080×1920 copy and post it to Instagram on its own.');
  const tmp = dst + '.part.mp4';
  try { fs.unlinkSync(tmp); } catch {}
  const portrait = info.height >= info.width;
  const scale = portrait ? (info.width > MAX_SHORT ? `scale=${MAX_SHORT}:-2:flags=lanczos,` : '') : (info.height > MAX_SHORT ? `scale=-2:${MAX_SHORT}:flags=lanczos,` : '');
  if (tool.kind === 'ffmpeg') {
    const prog = l => { const m = /time=(\d+):(\d+):([\d.]+)/.exec(l); if (m && info.duration) onProgress(Math.min(1, (m[1] * 3600 + m[2] * 60 + +m[3]) / info.duration)); };
    // HDR → standard color, frame rate capped at 60, 8-bit 4:2:0 H.264: what Instagram's API reliably accepts
    const fpsCap = tooFast(info) ? 'fps=60,' : '';
    const common = ['-hide_banner', '-y', '-i', src, '-map', '0:v:0', '-map', '0:a:0?', '-vf', `${fpsCap}${scale}format=yuv420p`, '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709'];
    const audio = ['-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', tmp];
    try { // best quality: x264, high-quality constant quality, capped at Instagram's bitrate
      await run(tool.path, [...common, '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-maxrate', TARGET_MAXRATE, '-bufsize', '44M', '-profile:v', 'high', ...audio], prog);
    } catch { // ffmpeg without x264 (e.g. some builds): Apple's hardware encoder
      await run(tool.path, [...common, '-c:v', process.platform === 'darwin' ? 'h264_videotoolbox' : process.platform === 'win32' ? 'h264_mf' : 'libopenh264', '-b:v', '20M', '-maxrate', TARGET_MAXRATE, '-bufsize', '44M', ...audio], prog);
    }
  } else {
    onProgress(0.1);
    await run(tool.path, ['--source', src, '--output', tmp, '--preset', 'Preset1920x1080', '--replace']);
    onProgress(1);
  }
  fs.renameSync(tmp, dst);
  const i = videoInfo(dst), sz = fs.statSync(dst).size;
  if (Math.min(i.width, i.height) < Math.min(MAX_SHORT, Math.min(info.width, info.height)) * 0.9) {
    try { fs.unlinkSync(dst); } catch {}
    throw new Error(`The Instagram copy came out too small (${i.width}×${i.height}), so it wasn't posted. Install ffmpeg for full-quality copies (Mac: \`brew install ffmpeg\`), or export a 1080×1920 copy and post it to Instagram on its own.`);
  }
  if (needsCopy(i, sz) && !tooFast(i) && tooBig(i, sz)) throw new Error(`The Instagram copy came out ${i.width}×${i.height} at ${Math.round(sz * 8 / i.duration / 1e6)} Mbps — still over Instagram's limit. Export a 1080×1920 copy and post it to Instagram on its own.`);
  return result(dst, i, sz);
}
const result = (p, i, sz) => ({ path: p, size: sz, width: i.width, height: i.height, mbps: i.duration ? Math.round(sz * 8 / i.duration / 1e5) / 10 : 0 });

module.exports = { videoInfo, tooBig, needsCopy, why, describe, findTool, makeCopy, fastStart };
