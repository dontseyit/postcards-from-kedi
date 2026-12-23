// A PNG writer for the tools here: png(width, height, (x, y) => [r, g, b]) → Buffer.

import zlib from 'node:zlib';

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length); body.copy(out, 4); out.writeUInt32BE(zlib.crc32(body), body.length + 4);
  return out;
}

export function png(w, h, rgbAt) {
  const row = w * 3 + 1, raw = Buffer.alloc(row * h), head = Buffer.alloc(13);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(rgbAt(x, y), y * row + 1 + x * 3);
  head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** FNV-1a of some bytes, for pinning a picture in a test. */
export const fnv = (data) => { let h = 0x811c9dc5; for (const b of data) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };
