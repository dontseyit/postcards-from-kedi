// A cat as it travels: a list of choices packed into bits, a check sum, and the whole written as decimal digits after
// the # of a link. One encoder and one decoder serve the QR code, the copied link and the passport. The table of fields
// is in docs/superpowers/specs/2026-12-23-travelling-cats-design.md, section 6. Links come from strangers: unpack()
// never throws and never lets anything through that pack() could not have made. Pure: no DOM.

import { PATTERNS, ACCESSORIES, TRAITS, HABITS, STYLES } from './tables.js';

/**
 * @typedef {{id:number, born:number, rev:number, name:string, coat:number, markings:number, light:number, outline:number,
 *   pattern:number, parts:number[], accessory:number, accessoryColour:number,
 *   traits:{curious:number, lively:number, bold:number, friendly:number, bossy:number}, habit:number, style:number,
 *   mark:{pixels:string, colour:number, place:number}|null, parents:[number, number]|null}} Cat
 * Colours are positions in COLOURS; born is dayOf(); mark.pixels is 36 characters of 0 and 1, row by row;
 * parents are the low 24 bits of two ids, 0 when unknown.
 */
/** What a cat is called in its kitten's parents. @param {Cat} cat */
export const asParent = (cat) => cat.id % 2 ** 24;

const VERSION = 1;
/** Kinds of record: a visit by QR code, the owner's passport, a visit by link. */
export const QR = 0, PASSPORT = 1, LINK = 2;
export const SITE = 'https://postcardsfromkedi.com/';
const GIFTS = 6, NAME_LETTERS = 12, NAME_BYTES = 24;

/** Fields of a fixed size between the kind and the name: [bits, read from a cat, write to a cat]. */
const field = (key, bits) => [bits, (c) => c[key], (c, v) => { c[key] = v; }];
const choice = (key, bits, list) => [bits, (c) => c[key], (c, v) => { c[key] = v < list.length ? v : 0; }];  // unknown: the first, so an older page can show a newer cat
const FIXED = [
  field('id', 32), field('born', 13), field('rev', 8), field('coat', 6), field('markings', 6), field('light', 6), field('outline', 6),
  choice('pattern', 4, PATTERNS),
  ...Array.from({ length: 10 }, (_, i) => [2, (c) => c.parts[i], (c, v) => { c.parts[i] = v; }]),
  choice('accessory', 4, ACCESSORIES), field('accessoryColour', 6),
  ...TRAITS.map((t) => [3, (c) => c.traits[t], (c, v) => { c.traits[t] = v; }]),
  choice('habit', 4, HABITS), choice('style', 2, STYLES),
];

/** CRC-16 (0x1021, starting at 0xffff) of `bytes` bytes held in a BigInt. */
function crc16(value, bytes) {
  let crc = 0xffff;
  for (let i = bytes - 1; i >= 0; i--) {
    crc ^= Number((value >> BigInt(i * 8)) & 255n) << 8;
    for (let k = 0; k < 8; k++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
  }
  return crc;
}

/** Digits for a cat. Throws a RangeError when something does not fit its field. @param {{bond:number, gifts:number[]}|null} life for a passport */
export function pack(cat, kind = QR, life = null) {
  let value = 0n, size = 0;
  const put = (v, bits) => {
    if (!Number.isInteger(v) || v < 0 || v >= 2 ** bits) throw new RangeError(`${v} does not fit in ${bits} bits.`);
    value = (value << BigInt(bits)) | BigInt(v); size += bits;
  };
  const name = cleanName(cat.name);
  if (!name) throw new RangeError('A cat needs a name of 1 to 12 characters.');
  const bytes = new TextEncoder().encode(name);
  put(VERSION, 4); put(kind, 2);
  for (const [bits, read] of FIXED) put(read(cat), bits);
  put(bytes.length, 5); bytes.forEach((b) => put(b, 8));
  put(cat.mark ? 1 : 0, 1);
  if (cat.mark) { put(parseInt(cat.mark.pixels, 2), 36); put(cat.mark.colour, 2); put(cat.mark.place, 2); }
  put(cat.parents ? 1 : 0, 1);
  if (cat.parents) cat.parents.forEach((id) => put(id, 24));
  if (kind === PASSPORT) { put(life.bond, 7); for (let i = 0; i < GIFTS; i++) put(Math.min(1023, life.gifts[i]), 10); }
  put(0, (8 - size % 8) % 8);
  put(crc16(value, size / 8), 16);
  return value.toString();
}

/**
 * Read the part of a link after the #, with or without it.
 * @returns {{cat:Cat, kind:number, life:{bond:number, gifts:number[]}|null}|null} null for anything that is not a cat
 */
export function unpack(text) {
  const digits = typeof text === 'string' && text.replace(/^#/, '');
  if (!digits || !/^[1-9]\d{40,169}$/.test(digits)) return null;
  const all = BigInt(digits), bytes = Math.ceil(all.toString(2).length / 8) - 2, value = all >> 16n;  // the last two bytes are the sum
  if (crc16(value, bytes) !== Number(all & 0xffffn)) return null;
  let left = bytes * 8, short = false;
  const get = (bits) => { left -= bits; if (left < 0) { short = true; return 0; } return Number((value >> BigInt(left)) & ((1n << BigInt(bits)) - 1n)); };
  const version = get(4), kind = get(2);
  if (version !== VERSION || kind > LINK) return null;
  const cat = { parts: [], traits: {} };
  for (const [bits, , write] of FIXED) write(cat, get(bits));
  const length = get(5), raw = Uint8Array.from({ length }, () => get(8));
  if (short) return null;
  try { cat.name = cleanName(new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(raw)); } catch { return null; }
  if (!cat.name) return null;
  cat.mark = get(1) ? { pixels: get(36).toString(2).padStart(36, '0'), colour: get(2), place: get(2) } : null;
  cat.parents = get(1) ? [get(24), get(24)] : null;
  const life = kind === PASSPORT ? { bond: Math.min(100, get(7)), gifts: Array.from({ length: GIFTS }, () => get(10)) } : null;
  if (short || left > 7 || get(left) !== 0) return null;  // only the padding may be left, and it is zero
  return { cat, kind, life };
}

/** The link to send: opens the site with this cat visiting. */
export const linkFor = (cat, site = SITE) => `${site}#${pack(cat, LINK)}`;

/** The same for a QR code, in the segments that make it smallest (see qr.js). */
export const codeFor = (cat, { kind = QR, life = null, site = SITE } = {}) => [['alpha', site.toUpperCase()], ['byte', '#'], ['digits', pack(cat, kind, life)]];

/**
 * A name as it is stored: trimmed, 1 to 12 characters and at most 24 bytes, at least one of them visible, with no control
 * or direction characters. The two joiners are allowed: emoji such as a black cat and ordinary Persian spelling need them.
 * Not \p{C}: that also refuses emoji newer than this browser, and a friend with a newer phone may use one.
 * @returns {string|null} null when it can't be a name
 */
export function cleanName(text) {
  if (typeof text !== 'string') return null;
  const name = text.normalize('NFC').trim();
  if (!name || [...name].length > NAME_LETTERS || new TextEncoder().encode(name).length > NAME_BYTES) return null;
  if (/(?![\u200c\u200d])[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Zl}\p{Zp}]/u.test(name)) return null;
  return name.replace(/[\p{Default_Ignorable_Code_Point}\s]/gu, '') ? name : null;
}

/** How a cat is called on the strip: a visitor with my own cat's name is "the other Kedi". */
export const shownName = (cat, mine) => (cat !== mine && cat.name === mine?.name ? `the other ${cat.name}` : cat.name);

/** Whole days since 1 January 2026, by the local calendar. */
export function dayOf(ms = Date.now()) {
  const d = new Date(ms);
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 864e5);
}
