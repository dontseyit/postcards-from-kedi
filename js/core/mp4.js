// An MP4 file around the pictures of an H.264 encoder: one track, no sound, every picture shown equally long and in the
// order it was made. The tables come before the pictures, so a player can begin before it has the whole file.

const PER_SECOND = 90000;                                // the file's own clock
const u32 = (...all) => all.flatMap((n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
const u16 = (...all) => all.flatMap((n) => [(n >> 8) & 255, n & 255]);
const text = (letters) => [...letters].map((c) => c.charCodeAt(0)), none = (n) => Array(n).fill(0);
const UPRIGHT = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);

/** Everything in the file is a box: its length, four letters, and what is in it. */
function box(name, ...parts) {
  const size = 8 + parts.reduce((sum, part) => sum + part.length, 0), out = new Uint8Array(size);
  out.set(u32(size)); out.set(text(name), 4);
  let at = 8;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

/**
 * @param {{width: number, height: number, fps: number, description: BufferSource, frames: {data: Uint8Array, key: boolean}[]}} film
 *   description: how to decode it, from the encoder (avcC). frames: in order; key: it can be shown without the ones before it
 * @returns {Blob}
 */
export function mp4({ width, height, fps, description, frames }) {
  if (!frames.length || !description) throw new RangeError('A film needs pictures, and how to decode them.');
  const n = frames.length, each = PER_SECOND / fps, long = n * each, keys = frames.flatMap(({ key }, i) => (key ? [i + 1] : []));
  const avcC = ArrayBuffer.isView(description) ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength) : new Uint8Array(description);
  const picture = box('avc1', none(6), u16(1), none(16), u16(width, height), u32(72 << 16, 72 << 16, 0), u16(1), none(32), u16(24, 0xffff), box('avcC', avcC));
  /** @param {number} first where the first picture begins in the file */
  const tables = (first) => box('moov',
    box('mvhd', u32(0, 0, 0, PER_SECOND, long, 0x10000), u16(0x100), none(10), UPRIGHT, none(24), u32(2)),
    box('trak',
      box('tkhd', u32(3, 0, 0, 1, 0, long), none(16), UPRIGHT, u32(width << 16, height << 16)),
      box('mdia', box('mdhd', u32(0, 0, 0, PER_SECOND, long), u16(0x55c4, 0)), box('hdlr', u32(0, 0), text('vide'), none(12), text('Kedi\0')),   // 0x55c4: no language
        box('minf', box('vmhd', u32(1), none(8)), box('dinf', box('dref', u32(0, 1), box('url ', u32(1)))),
          box('stbl', box('stsd', u32(0, 1), picture), box('stts', u32(0, 1, n, each)), box('stss', u32(0, keys.length, ...keys)),
            box('stsc', u32(0, 1, 1, n, 1)), box('stsz', u32(0, 0, n, ...frames.map(({ data }) => data.length))), box('stco', u32(0, 1, first)))))));
  const kind = box('ftyp', text('isom'), u32(512), text('isomiso2avc1mp41'));
  return new Blob([kind, tables(kind.length + tables(0).length + 8), box('mdat', ...frames.map(({ data }) => data))], { type: 'video/mp4' });
}
