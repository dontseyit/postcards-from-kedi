// Someone who played the old game finds their Kedi here. Its worlds stay as they are; the cat in them becomes one cat
// of the new kind: the look of the open world's Kedi, the closest bond, and the gifts of them all. Loaded only when no
// cat is stored and the old game's worlds are there.

import { KEDI, KEDI_8 } from '../content/catlib.js';
import STARTERS from '../content/starters.js';
import { fromJSON, activePalette, pxToRows, GIFT_KINDS } from '../world/format.js';
import { closestStarter } from '../world/recipe.js';
import { poseSprite } from '../world/query.js';
import { COLOURS, PATTERNS } from '../travel/tables.js';
import { catKeys, catHex } from '../travel/look.js';
import { dayOf } from '../travel/record.js';
import { newOwn, WORLD } from './store.js';

/** The nature its player knows, and the bond every world of the old game starts with. */
const NATURE = { traits: { curious: 5, lively: 5, bold: 4, friendly: 4, bossy: 3 }, habit: 0 }, FIRST_BOND = 12, GROWN = 3;
const PLAIN = { pattern: 0, parts: Array(10).fill(0), accessory: 0, accessoryColour: 0, mark: null };

/* ---------- the nearest look ---------- */

const linear = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
/** A colour in OKLab, where near means what an eye calls near. */
function lab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16)));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), TABLE = COLOURS.map(lab);
const nearestColour = (hex) => { const at = lab(hex); return TABLE.reduce((best, c, i) => (far(c, at) < far(TABLE[best], at) ? i : best), 0); };
const BLANK = 0.3, STARTS = 6;                           // what a pixel costs that only one of the drawings has; how many looks have their parts searched

/** The Kedi of a world in the choices there are now. @returns {{look: object, exact: boolean}} exact: it is the game's own drawing, so only its colours count */
export function nearestLook(world) {
  const { hex } = activePalette(world), px = world.byId.get(poseSprite(world, 'sit'))?.px ?? [], n = Math.sqrt(px.length);
  if (!px.some(Boolean) || [KEDI.poses.sit, KEDI_8.sit].some((own) => pxToRows(px).join() === own.join())) {
    return { look: { ...PLAIN, coat: nearestColour(hex.w), markings: nearestColour(hex.m), light: nearestColour(hex.h), outline: nearestColour(hex.e) }, exact: true };
  }
  // its colours by how much of the drawing they fill; the one that touches the empty tile most is the outline. The first
  // Kedi, 8 × 8, has none: there it is the colour of its eye, or a white cat would become a black one
  const count = new Map(), edge = new Map(), more = (map, key) => map.set(key, (map.get(key) ?? 0) + 1), at = (x, y) => (x < 0 || y < 0 || x >= n || y >= n ? null : px[y * n + x]);
  px.forEach((key, i) => {
    if (!key) return;
    const x = i % n, y = Math.floor(i / n);
    more(count, key);
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !at(x + dx, y + dy))) more(edge, key);
  });
  const most = (map) => [...map].sort((a, b) => b[1] - a[1]).map(([key]) => key), outline = n === 8 ? 'e' : most(edge)[0], inside = most(count).filter((key) => key !== outline);
  const [coat, second = coat, third = second] = (inside.length ? inside : [outline]).map((key) => nearestColour(hex[key]));
  // which of the three is the coat can't be told from how much it fills, so every order is tried; the likeliest first, for a tie
  const [dark, bright] = TABLE[third][0] >= TABLE[second][0] ? [second, third] : [third, second], outlined = nearestColour(hex[outline]);
  const orders = [[coat, dark, bright], [coat, bright, dark], [dark, coat, bright], [bright, coat, dark], [dark, bright, coat], [bright, dark, coat]];

  const drawn = Array.from({ length: 256 }, (_, i) => { const key = at(Math.floor((i % 16) * n / 16), Math.floor((i >> 4) * n / 16)); return key && lab(hex[key]); });
  const cost = (look) => { const keys = catKeys(look, 'sit'), own = Object.fromEntries(Object.entries(catHex(look)).map(([key, c]) => [key, lab(c)])); return keys.reduce((sum, key, i) => sum + (key && drawn[i] ? far(own[key], drawn[i]) : key || drawn[i] ? BLANK : 0), 0); };
  const starts = orders.flatMap(([c, m, l]) => PATTERNS.map((_, pattern) => { const look = { ...PLAIN, coat: c, markings: m, light: l, outline: outlined, pattern }; return { look, off: cost(look) }; })).sort((x, y) => x.off - y.off).slice(0, STARTS);
  for (const start of starts) for (let part = 0; part < 10; part++) for (const choice of [1, 2, 3]) {
    const look = { ...start.look, parts: start.look.parts.with(part, choice) }, off = cost(look);
    if (off < start.off - 1e-6) Object.assign(start, { look, off });
  }
  const best = starts.reduce((x, y) => (y.off < x.off - 1e-6 ? y : x));
  return { look: best.look, exact: false };
}

/* ---------- moving in ---------- */

/** Every world that can be read, the open one first, also those the old list doesn't name. */
function worldsOf(keep, storage) {
  const { active } = keep.worlds(), keys = Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((key) => key.startsWith(WORLD));
  return keys.sort((a, b) => (b === WORLD + active) - (a === WORLD + active)).flatMap((key) => { try { return [fromJSON(JSON.parse(storage.getItem(key)))]; } catch { return []; } });
}

/**
 * @param {ReturnType<import('./store.js').createKeep>} keep @param {Storage|null} storage @param {number} now
 * @returns {{redrawn: boolean}|null} null when nobody has lived there, or it could not be saved: then the next opening tries again
 */
export function bringOver(keep, storage, now) {
  if (!storage || keep.me().cats.length) return null;
  const worlds = worldsOf(keep, storage);
  if (!worlds.length) return null;
  const lives = worlds.map((w) => w.meta.life), bond = Math.round(Math.max(...lives.map((life) => life.bond)));
  const gifts = GIFT_KINDS.map((kind) => lives.reduce((sum, life) => sum + (life.gifts[kind] ?? 0), 0));
  const style = closestStarter(worlds[0]), { look, exact } = nearestLook(worlds[0]), usual = nearestLook(fromJSON(STARTERS[style])).look;
  if (bond <= FIRST_BOND && !gifts.some(Boolean) && worlds.length <= STARTERS.length && JSON.stringify(look) === JSON.stringify(usual)) return null;
  const cat = { id: 1 + Math.floor(Math.random() * (2 ** 32 - 1)), born: Math.max(0, dayOf(now) - GROWN), rev: 0, name: KEDI.name, ...look, ...NATURE, style, parents: null };
  // changed: it is worth a passport
  return keep.saveMe({ cats: [{ ...newOwn(cat, { bond, gifts }), changed: true }], out: cat.id }) ? { redrawn: !exact } : null;
}
