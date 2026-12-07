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
function readMoov(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const size = fs.fstatSync(fd).size; let pos = 0; const h = Buffer.alloc(16);
    while (pos + 8 <= size) {
      fs.readSync(fd, h, 0, 16, pos);
      let len = h.readUInt32BE(0); const type = h.toString('latin1', 4, 8);
      if (len === 1) len = Number(h.readBigUInt64BE(8)); else if (len === 0) len = size - pos;
      if (type === 'moov') { const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, pos); return b; }
      if (len < 8) break; pos += len;
    }
  } finally { fs.closeSync(fd); }
  return null;
}
function videoInfo(file) {
  const moov = readMoov(file); if (!moov) throw new Error('Not an MP4/MOV file');
  const top = boxes(moov, 8, moov.length);
  let duration = 0;
  const mvhd = top.find(b => b.type === 'mvhd');
  if (mvhd) { const v = moov[mvhd.s]; duration = v === 1 ? Number(moov.readBigUInt64BE(mvhd.s + 24)) / moov.readUInt32BE(mvhd.s + 20) : moov.readUInt32BE(mvhd.s + 16) / moov.readUInt32BE(mvhd.s + 12); }
  for (const trak of top.filter(b => b.type === 'trak')) {
    const kids = boxes(moov, trak.s, trak.e);
    const mdia = kids.find(b => b.type === 'mdia'); if (!mdia) continue;
    const hdlr = boxes(moov, mdia.s, mdia.e).find(b => b.type === 'hdlr');
    if (!hdlr || moov.toString('latin1', hdlr.s + 8, hdlr.s + 12) !== 'vide') continue;
    const tkhd = kids.find(b => b.type === 'tkhd'); if (!tkhd) continue;
    const v = moov[tkhd.s], m = tkhd.s + (v === 1 ? 52 : 40); // matrix start
    const a = moov.readInt32BE(m) / 65536, b = moov.readInt32BE(m + 4) / 65536;
    const w = Math.round(moov.readUInt32BE(m + 36) / 65536), h = Math.round(moov.readUInt32BE(m + 40) / 65536);
    const rot = ((Math.round(Math.atan2(b, a) * 180 / Math.PI) % 360) + 360) % 360;
    const [dw, dh] = rot % 180 ? [h, w] : [w, h];
    // codec (avc1 = H.264; hvc1/hev1/dvh1 = HEVC/Dolby Vision, which Instagram's API often refuses) and frame rate
    let codec = '', fps = 0;
    try {
      const mk = boxes(moov, mdia.s, mdia.e);
      const mdhd = mk.find(b => b.type === 'mdhd');
      let secs = 0;
      if (mdhd) { const mv = moov[mdhd.s]; secs = mv === 1 ? Number(moov.readBigUInt64BE(mdhd.s + 24)) / moov.readUInt32BE(mdhd.s + 20) : moov.readUInt32BE(mdhd.s + 16) / moov.readUInt32BE(mdhd.s + 12); }
      const minf = mk.find(b => b.type === 'minf'), stbl = minf && boxes(moov, minf.s, minf.e).find(b => b.type === 'stbl');
      const sk = stbl ? boxes(moov, stbl.s, stbl.e) : [];
      const stsd = sk.find(b => b.type === 'stsd');
      if (stsd) codec = moov.toString('latin1', stsd.s + 12, stsd.s + 16);
      const stts = sk.find(b => b.type === 'stts');
      if (stts && secs) { let n = 0; const cnt = moov.readUInt32BE(stts.s + 4); for (let i = 0; i < cnt; i++) n += moov.readUInt32BE(stts.s + 8 + i * 8); fps = n / secs; }
    } catch {}
    return { width: dw, height: dh, rotation: rot, duration, codec, fps };
  }
  throw new Error('No video track found');
}
function tooBig(info, size) {
  const bps = info.duration ? size * 8 / info.duration : 0;
  return info.width > MAX_WIDTH || info.height > MAX_HEIGHT || Math.min(info.width, info.height) > 1920 || bps > MAX_BPS * 0.97;
}
// Instagram's API also chokes on HEVC / Dolby Vision HDR (iPhone's default) and on more than 60 fps.
const badCodec = info => !!info.codec && !/^avc[13]$/.test(info.codec);
const tooFast = info => info.fps > 60.5;
const needsCopy = (info, size) => tooBig(info, size) || badCodec(info) || tooFast(info);
function why(info, size) {
  const r = [];
  if (tooBig(info, size)) r.push(`${info.width}×${info.height}${info.duration ? ` at ${Math.round(size * 8 / info.duration / 1e6)} Mbps` : ''}`);
  if (badCodec(info)) r.push(/^(hvc1|hev1)$/.test(info.codec) ? 'HEVC (H.265)' : /^dv/.test(info.codec) ? 'Dolby Vision HDR' : `${info.codec} format`);
  if (tooFast(info)) r.push(`${Math.round(info.fps)} fps`);
  return r.join(', ');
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
    try { const i = videoInfo(dst), sz = fs.statSync(dst).size; if (!needsCopy(i, sz)) return result(dst, i, sz); } catch {}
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

module.exports = { videoInfo, tooBig, needsCopy, why, findTool, makeCopy };
