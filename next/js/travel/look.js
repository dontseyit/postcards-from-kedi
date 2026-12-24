// A cat's record turned into pixels. The drawings come from content/catlib.js and parts.js, the body parts from parts.js;
// the record says how to colour them. Pixels come out as keys (coat w, markings m, light h, outline e, eyes i,
// accessory a), so one frame is worked out once and painted with the cat's colours. Pure: no DOM.

import { KEDI } from '../../../js/content/catlib.js';
import { COLOURS, PARTS } from './tables.js';
import { MAPS, CUT, POSES } from './parts.js';

const N = 16;
const STEPS = ['walk', 'tailup'];             // poses whose frames follow the steps, not the time

/** Frame name → its pose and its drawing. */
const ART = {};
for (const pose of Object.keys({ ...KEDI.poses, ...POSES })) {
  const frames = POSES[pose] ?? [KEDI.poses[pose], ...KEDI.idle[pose]?.draw ?? []];
  frames.forEach((rows, i) => { ART[pose + (STEPS.includes(pose) ? i : i || '')] = { pose, rows }; });
}
export const FRAMES = Object.keys(ART);

/** The frame a pose shows: walking by step, held poses by their idle loop. An unknown pose sits. */
export function poseFrame(pose, step = 0, tick = 0) {
  if (STEPS.includes(pose)) return pose + step % POSES[pose].length;
  const play = pose === 'puff' ? [0, 1] : KEDI.idle[pose]?.play, n = play ? play[tick % play.length] : 0;
  return ART[pose] ? pose + (n || '') : 'sit';
}

/** A kitten until it is three days old. A day ahead is still a kitten (clocks differ); further ahead is a wrong clock. */
export const isKitten = (cat, day) => day - cat.born >= -1 && day - cat.born < 3;

/* ---------- colouring ---------- */

const hash = (x, y) => { const h = Math.imul(x + 99, 2654435761) ^ Math.imul(y + 99, 40503); return (h ^ (h >>> 15)) >>> 0; };
const LIGHT = 'czp';  // chest, muzzle and paws
/** One per entry of PATTERNS: (part, key as drawn, x, y, box of the face) → coat w, markings m or light h. */
const PAINT = [
  (p, a) => a,
  () => 'w',
  (p) => (LIGHT.includes(p) ? 'h' : 'w'),
  (p, a, x, y) => (a === 'w' && 'bsgtf'.includes(p) && (x + (y >> 1)) % 4 === 0 && !(p === 'f' && y > 4) ? 'm' : a),
  (p, a, x, y) => (a === 'w' && hash(x >> 2, (y + 1) >> 2) % 5 < 2 ? 'm' : a),
  (p) => ('LRzpt'.includes(p) ? 'm' : 'w'),
  (p) => ('LRbt'.includes(p) ? 'm' : LIGHT.includes(p) ? 'h' : 'w'),
  (p, a, x, y) => (a === 'w' && 'bsg'.includes(p) && x % 3 === 1 && y % 2 === 0 ? 'm' : a),
  (p) => (p === 'p' ? 'h' : 'w'),                                                             // socks
  (p) => ('czpgs'.includes(p) ? 'h' : 'w'),                                                   // two-tone
  (p, a, x, y, face) => ('LRt'.includes(p) || (p === 'f' && y < face.top + 2) ? 'm' : 'h'),   // van
  (p) => ('LRf'.includes(p) ? 'm' : LIGHT.includes(p) ? 'h' : 'w'),                           // mask
  (p, a, x, y, face) => ('Lt'.includes(p) || ('fz'.includes(p) && x < face.middle) ? 'm' : 'zc'.includes(p) ? 'h' : 'w'),   // half
  (p, a, x, y) => ['w', 'm', 'm', 'h', 'w'][hash(x >> 1, y >> 1) % 5],                        // tortie
  (p, a, x, y) => ('LR'.includes(p) || (a === 'w' && 'bsgt'.includes(p) && (x + 2 * (y >> 1)) % 6 < 3) ? 'm' : a),          // marble
  (p, a, x, y) => (a !== 'w' ? a : hash(x, y) % 5 === 0 ? 'h' : 'w'),                         // snow
];
const LETTERS = 'LRfzcbsgpt';                 // the map's letter for each of PARTS
const KEYS = ['w', 'm', 'h', 'e'];            // the colours a mark can have
const PLACES = ['sbg', 'cs', 'f', 'bs'];      // where a mark may be painted: flank, chest, forehead, back; centred on the first

const xOf = (i) => i % N, yOf = (i) => (i / N) | 0;
/** The pixels of some parts, and the box around them. */
function area(map, letters) {
  const cells = [...map].flatMap((p, i) => (letters.includes(p) ? [i] : [])), xs = cells.map(xOf), ys = cells.map(yOf);
  const left = Math.min(...xs), right = Math.max(...xs);
  return { cells, left, right, top: Math.min(...ys), bottom: Math.max(...ys), middle: (left + right + 1) / 2 };
}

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
  const face = area(map, 'f'), colour = (part, drawn, x, y) => [PAINT[cat.pattern](part, drawn, x, y, face), 'w', 'm', 'h'][cat.parts[LETTERS.indexOf(part)]];
  const out = Array.from(art, (drawn, i) => {
    const part = map[i], x = xOf(i), y = yOf(i);
    if (drawn === '.') return null;
    if (part === 'y') return 'i';
    if (drawn === 'e') return 'e';
    if (part === 'z' && drawn === 'm') return colour('z', 'h', x, y) === 'm' ? 'e' : 'm';  // the nose stays visible
    return colour(part, drawn, x, y);
  });
  if (cat.mark) paintMark(out, map, cat.mark);
  if (cat.accessory) {
    WEAR[cat.accessory]({ out, map, face, set: (x, y, key = 'a') => { if (x >= 0 && x < N && y >= 0 && y < N) out[y * N + x] = key; } });
    area(map, 'y').cells.forEach((i) => { out[i] = 'i'; });   // last: nothing worn hides an eye
  }
  return out;
}

/* ---------- things to wear ----------
   Each paints with set(x, y, key): on a part of the body, or in the empty room above the head. Without a key it is the
   accessory's own colour. */

/** The four columns of the chest beside the head, each from the top down. */
const neck = (map) => {
  const { cells } = area(map, 'c'), columns = [...new Set(cells.map(xOf))].sort((a, b) => a - b).slice(-4);
  return columns.map((x) => cells.filter((i) => xOf(i) === x).map(yOf).map((y) => [x, y]));
};
const roundNeck = (deep) => ({ map, set }) => neck(map).forEach((column) => column.slice(0, deep).forEach((at) => set(...at)));
const allOf = (letters) => ({ map, set }) => area(map, letters).cells.forEach((i) => set(xOf(i), yOf(i)));
/** A small drawing that stands on the head's top edge. */
const onHead = (...rows) => ({ face, set }) => {
  const left = Math.round(face.middle - rows[0].length / 2), top = face.top - rows.length + 1;
  rows.forEach((row, y) => [...row].forEach((key, x) => { if (key !== '.') set(left + x, top + y, key); }));
};
/** One per entry of ACCESSORIES. */
const WEAR = [
  null, roundNeck(1), roundNeck(2),
  ({ map, set }) => neck(map).forEach((column, k, all) => column.slice(0, k === all.length >> 1 ? 3 : k && k < all.length - 1 ? 2 : 1).forEach((at) => set(...at))),   // bandana: a point below the chin
  allOf('b'),
  ({ map, set }) => area(map, 'bsc').cells.forEach((i) => set(xOf(i), yOf(i), yOf(i) % 3 ? 'a' : 'h')),   // jumper: striped
  allOf('p'),
  ({ out, map, set }) => {                                                                                // backpack: 3 by 4, a buckle in it
    const side = area(map, 's'), left = Math.round((side.left + side.right) / 2) - 1, top = area(map, 'b').top;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) if (out[(top + y) * N + left + x]) set(left + x, top + y, x === 1 && y === 1 ? 'h' : 'a');
  },
  ({ map, face, set }) => { const y = area(map, 'y').top; for (let x = face.left; x <= face.right; x++) set(x, y); },   // glasses
  ({ map, set }) => {                                                                                     // flower: behind the right ear
    const ear = area(map, 'R'), x = ear.left - 1, y = ear.bottom;
    [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].forEach((at) => set(...at)); set(x, y, 'h');
  },
  onHead('..hh..', '.aaaa.', 'aaaaaa'), onHead('a.aa.a', 'aaaaaa'), onHead('..h..', '..a..', '.aaa.', 'aaaaa'), onHead('.aaaa.', '.aaaa.', '.hhhh.', 'aaaaaa'),
  onHead('aa.aa', 'aaeaa', 'aa.aa'), onHead('aa.aa', '..a..', '..a..'),
];

function paintMark(out, map, { pixels, colour, place }) {
  const allowed = PLACES[place], cells = [...map].flatMap((p, i) => (p === allowed[0] ? [i] : []));
  if (!cells.length) return;
  const middle = (list) => Math.floor((Math.min(...list) + Math.max(...list) + 1) / 2) - 3;
  const left = middle(cells.map(xOf)), top = middle(cells.map(yOf));
  [...pixels].forEach((on, k) => {
    const x = left + k % 6, y = top + ((k / 6) | 0), i = y * N + x;
    if (on === '1' && x >= 0 && x < N && allowed.includes(map[i])) out[i] = KEYS[colour];
  });
}

/** Which part a touch on the grown sitting cat means: its position in PARTS, or -1. The outline belongs to the part beside it, unless `edge` is false. */
export function partAt(x, y, edge = true) {
  const at = (px, py) => { const p = MAPS.sit[py]?.[px]; return p === 'y' ? PARTS.indexOf('face') : LETTERS.indexOf(p ?? '.'); };
  if (at(x, y) >= 0 || !edge || ART.sit.rows[y]?.[x] !== 'e') return at(x, y);
  return [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].map(([px, py]) => at(px, py)).find((part) => part >= 0) ?? -1;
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
