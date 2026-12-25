// The clip: the MP4 file around the encoder's pictures, and which moments of the garden it shows. That a player opens it
// is checked in tests/tools/codes.mjs. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { mp4 } from '../js/core/mp4.js';
import { filmed } from '../js/render/clip.js';

const FRAMES = [[5, true], [9, false], [2, true]].map(([n, key], k) => ({ data: new Uint8Array(n).fill(k + 1), key })), AVCC = Uint8Array.from([1, 0x42, 0xe0, 40, 0xff, 0xe1, 7, 8]);
const FILM = { width: 1080, height: 1350, fps: 30, description: AVCC, frames: FRAMES };
const HOLDS = ['moov', 'trak', 'mdia', 'minf', 'dinf', 'stbl'];

/** The boxes of a file by name, each with where its content begins and that content. */
async function boxes(film) {
  const blob = mp4(film), all = new Uint8Array(await blob.arrayBuffer()), found = {}, order = [];
  assert.equal(blob.type, 'video/mp4');
  (function walk(from, to, top) {
    for (let at = from; at < to;) {
      const size = new DataView(all.buffer).getUint32(at), name = String.fromCharCode(...all.subarray(at + 4, at + 8));
      assert.ok(size >= 8 && at + size <= to, `${name} ends at ${at + size} of ${to}`);
      assert.ok(!(name in found), `${name} twice`);
      found[name] = { at: at + 8, data: all.subarray(at + 8, at + size) }; if (top) order.push(name);
      if (HOLDS.includes(name)) walk(at + 8, at + size, false);
      at += size;
    }
  })(0, all.length, true);
  return { all, found, order };
}
const u32 = ({ data }, at) => new DataView(data.buffer, data.byteOffset).getUint32(at), u16 = ({ data }, at) => new DataView(data.buffer, data.byteOffset).getUint16(at);
const list = (box, from) => Array.from({ length: (box.data.length - from) / 4 }, (_, i) => u32(box, from + 4 * i));

/** Moments of a garden seen so many times a second, as the page keeps them. */
const reelOf = (perSecond, seconds, gone = () => false) => Array.from({ length: perSecond * seconds + 1 }, (_, k) => ({ t: 40 + k / perSecond })).filter(({ t }) => !gone(t - 40));
const times = (reel) => filmed(reel).map(({ t }) => t - 40);

export default [
  ['the parts in order, and nothing left over', async () => {
    const { found, order } = await boxes(FILM);
    assert.deepEqual(order, ['ftyp', 'moov', 'mdat']);   // moov first: a chat can show it before all of it has arrived
    for (const name of ['mvhd', 'tkhd', 'mdhd', 'hdlr', 'vmhd', 'dref', 'stsd', 'stts', 'stss', 'stsc', 'stsz', 'stco']) assert.ok(found[name], name);
    assert.deepEqual([found.mvhd, found.tkhd, found.mdhd, found.vmhd].map(({ data }) => data.length), [100, 84, 24, 12]);   // as long as the format says
  }],
  ['the tables', async () => {
    const { found: { stsz, stss, stts, stsc, mvhd, tkhd, mdhd } } = await boxes(FILM);
    assert.deepEqual(list(stsz, 4), [0, 3, 5, 9, 2]);
    assert.deepEqual(list(stss, 4), [2, 1, 3]);
    assert.deepEqual(list(stts, 4), [1, 3, 3000]);
    assert.deepEqual(list(stsc, 4), [1, 1, 3, 1]);
    assert.deepEqual([u32(mvhd, 12), u32(mvhd, 16), u32(mdhd, 12), u32(mdhd, 16), u32(tkhd, 20)], [90000, 9000, 90000, 9000, 9000]);
  }],
  ['the address leads to the first picture', async () => {
    const { all, found: { stco, mdat } } = await boxes(FILM), at = u32(stco, 8);
    assert.deepEqual([u32(stco, 4), at], [1, mdat.at]);
    assert.deepEqual([...all.subarray(at)], FRAMES.flatMap(({ data }) => [...data]));
  }],
  ['the size of the picture, and how to decode it', async () => {
    const wider = new Uint8Array([9, 9, ...AVCC, 9]);
    for (const description of [AVCC, AVCC.buffer, wider.subarray(2, 10)]) {
      const { found: { tkhd, stsd } } = await boxes({ ...FILM, description });
      assert.deepEqual([u32(tkhd, 76), u32(tkhd, 80)], [1080 * 65536, 1350 * 65536]);
      const avc1 = { data: stsd.data.subarray(8) };
      assert.deepEqual([u32(stsd, 4), u32(avc1, 0), String.fromCharCode(...avc1.data.subarray(4, 8)), u16(avc1, 32), u16(avc1, 34)], [1, avc1.data.length, 'avc1', 1080, 1350]);
      const avcC = avc1.data.subarray(86);
      assert.equal(String.fromCharCode(...avcC.subarray(4, 8)), 'avcC'); assert.deepEqual([...avcC.subarray(8)], [...AVCC]);
    }
  }],
  ['without pictures there is no film', () => {
    assert.throws(() => mp4({ ...FILM, frames: [] }), RangeError);
    assert.throws(() => mp4({ ...FILM, description: undefined }), RangeError);
  }],
  ['30 pictures a second, however fast the screen is', () => {
    for (const perSecond of [24, 30, 60, 120, 144]) {
      const reel = reelOf(perSecond, 6), film = times(reel);
      assert.equal(film.length, 181, `${perSecond} a second`);
      film.forEach((t, k) => assert.ok(t <= k / 30 + 1e-3 && t > k / 30 - 1 / perSecond - 1e-3, `${perSecond} a second, picture ${k}: ${t}`));
      assert.deepEqual([filmed(reel)[0], filmed(reel).at(-1)], [reel[0], reel.at(-1)]);
    }
  }],
  ['a gap holds the picture before it', () => {
    const film = times(reelOf(30, 6, (t) => t > 2.01 && t < 2.99));
    assert.equal(film.length, 181);
    assert.ok(film.slice(61, 90).every((t) => Math.abs(t - 2) < 1e-3), film.slice(58, 93).join(' '));
  }],
  ['one moment is a film of one picture', () => { assert.equal(filmed(reelOf(30, 0)).length, 1); }],
];
