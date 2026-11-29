// Lossless rotation for MP4 / MOV files.
// Rotating normally means re-encoding (quality loss). Instead, this edits only the tiny
// "display matrix" in the file's header (the same flag phones use for portrait video),
// so every video frame stays byte-for-byte identical.

const fs = require('fs');

async function readAt(fh, pos, len) {
  const b = Buffer.alloc(len);
  const { bytesRead } = await fh.read(b, 0, len, pos);
  return b.subarray(0, bytesRead);
}

async function findTopBox(fh, size, wanted) {
  let pos = 0;
  while (pos + 8 <= size) {
    const h = await readAt(fh, pos, 16);
    let len = h.readUInt32BE(0);
    const type = h.toString('latin1', 4, 8);
    if (len === 1) len = Number(h.readBigUInt64BE(8));
    else if (len === 0) len = size - pos;
    if (type === wanted) return { pos, len };
    if (len < 8) break;
    pos += len;
  }
  return null;
}

function children(buf, start, end) {
  const out = [];
  let p = start;
  while (p + 8 <= end) {
    let len = buf.readUInt32BE(p);
    const type = buf.toString('latin1', p + 4, p + 8);
    let hdr = 8;
    if (len === 1) { len = Number(buf.readBigUInt64BE(p + 8)); hdr = 16; }
    else if (len === 0) len = end - p;
    if (len < 8 || p + len > end) break;
    out.push({ type, start: p, hdr, end: p + len });
    p += len;
  }
  return out;
}

function videoMatrixOffsets(moov) {
  const hdr = moov.readUInt32BE(0) === 1 ? 16 : 8;
  const offsets = [];
  for (const trak of children(moov, hdr, moov.length).filter(b => b.type === 'trak')) {
    const kids = children(moov, trak.start + trak.hdr, trak.end);
    const tkhd = kids.find(k => k.type === 'tkhd');
    const mdia = kids.find(k => k.type === 'mdia');
    if (!tkhd || !mdia) continue;
    const hdlr = children(moov, mdia.start + mdia.hdr, mdia.end).find(k => k.type === 'hdlr');
    if (!hdlr || moov.toString('latin1', hdlr.start + hdlr.hdr + 8, hdlr.start + hdlr.hdr + 12) !== 'vide') continue;
    const version = moov[tkhd.start + tkhd.hdr];
    offsets.push(tkhd.start + tkhd.hdr + (version === 1 ? 52 : 40));
  }
  return offsets;
}

function angleOf(m, off) {
  const a = m.readInt32BE(off), b = m.readInt32BE(off + 4), c = m.readInt32BE(off + 12), d = m.readInt32BE(off + 16);
  if (a === 0 && b > 0 && c < 0) return 90;
  if (a < 0 && d < 0) return 180;
  if (a === 0 && b < 0 && c > 0) return 270;
  return 0;
}

const MATRICES = { // a, b, u, c, d, v, x, y, w  (clockwise rotation, QuickTime convention)
  0: [1, 0, 0, 0, 1, 0],
  90: [0, 1, 0, -1, 0, 0],
  180: [-1, 0, 0, 0, -1, 0],
  270: [0, -1, 0, 1, 0, 0],
};

async function withMoov(file, fn) {
  const fh = await fs.promises.open(file, 'r+');
  try {
    const { size } = await fh.stat();
    const box = await findTopBox(fh, size, 'moov');
    if (!box) throw new Error('Rotation works on MP4 and MOV files only.');
    const moov = await readAt(fh, box.pos, box.len);
    const offs = videoMatrixOffsets(moov);
    if (!offs.length) throw new Error('No video track found in this file.');
    return await fn({ fh, moov, offs, pos: box.pos });
  } finally { await fh.close(); }
}

async function getRotation(file) {
  return withMoov(file, async ({ moov, offs }) => angleOf(moov, offs[0]));
}

async function setRotation(file, degrees) {
  const deg = ((Math.round(degrees / 90) * 90) % 360 + 360) % 360;
  return withMoov(file, async ({ fh, moov, offs, pos }) => {
    const [a, b, u, c, d, v] = MATRICES[deg];
    for (const off of offs) {
      moov.writeInt32BE(a * 0x10000, off); moov.writeInt32BE(b * 0x10000, off + 4); moov.writeInt32BE(u, off + 8);
      moov.writeInt32BE(c * 0x10000, off + 12); moov.writeInt32BE(d * 0x10000, off + 16); moov.writeInt32BE(v, off + 20);
      moov.writeInt32BE(0, off + 24); moov.writeInt32BE(0, off + 28); moov.writeInt32BE(0x40000000, off + 32);
    }
    await fh.write(moov, 0, moov.length, pos); // same length, written in place — video data untouched
    return deg;
  });
}

module.exports = { getRotation, setRotation };
