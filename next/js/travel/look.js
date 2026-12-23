// A cat's record turned into pixels. The drawing comes from content/catlib.js, the body parts from parts.js; the record
// says how to colour them. Pixels come out as keys (coat w, markings m, light h, outline e, eyes i, accessory a), so one
// frame is worked out once and painted with the cat's colours. Pure: no DOM.

import { KEDI } from '../../../js/content/catlib.js';
import { COLOURS } from './tables.js';
import { MAPS, CUT } from './parts.js';

const N = 16;

/** Frame name → its pose and its drawing. */
const ART = {};
for (const [pose, rows] of Object.entries(KEDI.poses)) {
  if (pose === 'walk') rows.forEach((r, i) => { ART[pose + i] = { pose, rows: r }; });
  else ART[pose] = { pose, rows };
  KEDI.idle[pose]?.draw.forEach((r, i) => { ART[pose + (i + 1)] = { pose, rows: r }; });
}
export const FRAMES = Object.keys(ART);

/** The frame a pose shows: walking by step, held poses by their idle loop. An unknown pose sits. */
export function poseFrame(pose, step = 0, tick = 0) {
  if (pose === 'walk') return `walk${step % KEDI.poses.walk.length}`;
  const play = KEDI.idle[pose]?.play, n = play ? play[tick % play.length] : 0;
  return ART[pose] ? pose + (n || '') : 'sit';
}

/** A kitten until it is three days old. A day ahead is still a kitten (clocks differ); further ahead is a wrong clock. */
export const isKitten = (cat, day) => day - cat.born >= -1 && day - cat.born < 3;

/* ---------- colouring ---------- */

const hash = (x, y) => { const h = Math.imul(x + 99, 2654435761) ^ Math.imul(y + 99, 40503); return (h ^ (h >>> 15)) >>> 0; };
const LIGHT = 'czp';  // chest, muzzle and paws
/** One per entry of PATTERNS: (part, key as drawn, x, y) → coat w, markings m or light h. */
const PAINT = [
  (p, a) => a,
  () => 'w',
  (p) => (LIGHT.includes(p) ? 'h' : 'w'),
  (p, a, x, y) => (a === 'w' && 'bsgtf'.includes(p) && (x + (y >> 1)) % 4 === 0 && !(p === 'f' && y > 4) ? 'm' : a),
  (p, a, x, y) => (a === 'w' && hash(x >> 2, (y + 1) >> 2) % 5 < 2 ? 'm' : a),
  (p) => ('LRzpt'.includes(p) ? 'm' : 'w'),
  (p) => ('LRbt'.includes(p) ? 'm' : LIGHT.includes(p) ? 'h' : 'w'),
  (p, a, x, y) => (a === 'w' && 'bsg'.includes(p) && x % 3 === 1 && y % 2 === 0 ? 'm' : a),
];
const LETTERS = 'LRfzcbsgpt';                 // the map's letter for each of PARTS
const KEYS = ['w', 'm', 'h', 'e'];            // the colours a mark can have
const PLACES = ['sbg', 'cs', 'f', 'bs'];      // where a mark may be painted: flank, chest, forehead, back; centred on the first

/** Leave rows and columns out; the room goes to the top and the left, so the cat keeps standing on the ground. */
const cut = (rows, [outRows, outCols]) => [
  ...outRows.map(() => '.'.repeat(N)),
  ...rows.filter((_, y) => !outRows.includes(y)).map((r) => '.'.repeat(outCols.length) + [...r].filter((_, x) => !outCols.includes(x)).join('')),
];

/**
 * A frame of a cat as 256 keys (w m h e i a) or null.
 * @param {import('./record.js').Cat} cat @param {string} frame one of FRAMES
 */
export function catKeys(cat, frame, kitten = false) {
  const { pose, rows } = ART[frame], trim = (r) => (kitten ? cut(r, CUT[pose]) : r);
  const art = trim(rows).join(''), map = trim(MAPS[frame]).join('');
  const colour = (part, drawn, x, y) => [PAINT[cat.pattern](part, drawn, x, y), 'w', 'm', 'h'][cat.parts[LETTERS.indexOf(part)]];
  const out = Array.from(art, (drawn, i) => {
    const part = map[i], x = i % N, y = (i / N) | 0;
    if (drawn === '.') return null;
    if (part === 'y') return 'i';
    if (drawn === 'e') return 'e';
    if (part === 'z' && drawn === 'm') return colour('z', 'h', x, y) === 'm' ? 'e' : 'm';  // the nose stays visible
    return colour(part, drawn, x, y);
  });
  if (cat.mark) paintMark(out, map, cat.mark);
  if (cat.accessory) {                         // a collar is the top chest pixel of a column, a scarf the top two; the neck is the four columns by the head
    const columns = Array.from({ length: N }, (_, x) => Array.from({ length: N }, (_, y) => y * N + x).filter((i) => map[i] === 'c')).filter((c) => c.length);
    columns.slice(-4).forEach((c) => c.slice(0, cat.accessory).forEach((i) => { out[i] = 'a'; }));
  }
  return out;
}

function paintMark(out, map, { pixels, colour, place }) {
  const allowed = PLACES[place], cells = [...map].flatMap((p, i) => (p === allowed[0] ? [i] : []));
  if (!cells.length) return;
  const middle = (list) => Math.floor((Math.min(...list) + Math.max(...list) + 1) / 2) - 3;
  const left = middle(cells.map((i) => i % N)), top = middle(cells.map((i) => (i / N) | 0));
  [...pixels].forEach((on, k) => {
    const x = left + k % 6, y = top + ((k / 6) | 0), i = y * N + x;
    if (on === '1' && x >= 0 && x < N && allowed.includes(map[i])) out[i] = KEYS[colour];
  });
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luma = (hex) => { const [r, g, b] = rgb(hex); return 0.299 * r + 0.587 * g + 0.114 * b; };

/** The colour behind each key. Eyes are the outline or the light colour, whichever stands out more from the coat. */
export function catHex(cat) {
  const [w, m, h, e, a] = [cat.coat, cat.markings, cat.light, cat.outline, cat.accessoryColour].map((i) => COLOURS[i]);
  const far = (c) => Math.abs(luma(c) - luma(w));
  return { w, m, h, e, a, i: far(e) >= far(h) ? e : h };
}

/**
 * The sitting cat at half size for the middle of a code, which draws its own edge: 64 of [r, g, b] or null.
 * A block with an eye in it is all eye, or the face would be lost.
 */
export function catSmall(cat) {
  const px = catKeys(cat, 'sit'), hex = catHex(cat);
  return Array.from({ length: 64 }, (_, i) => {
    const j = ((i / 8) | 0) * 2 * N + (i % 8) * 2, four = [px[j], px[j + 1], px[j + N], px[j + N + 1]].filter((k) => k && k !== 'e');
    if (!four.length) return null;
    const many = (k) => four.filter((o) => o === k).length;
    return rgb(hex[four.includes('i') ? 'i' : four.reduce((a, k) => (many(k) > many(a) ? k : a))]);
  });
}
