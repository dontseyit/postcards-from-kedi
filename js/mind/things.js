// What stands and lies in a garden: how it is drawn, how high it is, and what a cat does with it. A new thing is one row
// in each table. This is an outdoor world: rocks, stumps and pots, never furniture. Each drawing is a list of boxes
// [colour, x, y, w, h] in the cat's own pixels, 16 to a tile. What stays where it is has the garden's coarse pixels and no
// outline; what a cat can move has one. A level is 8 pixels high.

import { bfs } from '../core/grid.js';
import { sprite, hasTag, isOpenIdx } from '../world/query.js';

const LINE = '#3f2a22', RED = '#c23a2e', ROSE = '#d9604c', BLUE = '#5c8fb8', SKY = '#9cc3d9', GREEN = '#4d7a5d', LEAF = '#7ba05b', PALE = '#ecd9a8';
const CLAY = '#b9653f', RIM = '#d58a60', SOIL = '#6b4636';

/** The garden's coarse pixels as text, from `top` down: a letter is 2 × 2, a dot is nothing. Stone, moss, bark and cut wood. */
const COARSE = { L: '#c2b5a9', A: '#ab9b8e', S: '#847875', F: '#665c5c', M: '#7d8248', C: '#cfa678', R: '#a87f56', B: '#7a5540', D: '#573b30' };
const coarse = (top, ...rows) => rows.flatMap((row, k) => [...row.matchAll(/(\w)\1*/g)].map(({ 0: run, 1: key, index }) => [COARSE[key], index * 2, top + k * 2, run.length * 2, 2]));

/** Small things as text, in the cat's own pixels: L is the outline. */
const FINE = { L: LINE, w: '#f1f1ea', g: '#b9b4a6', r: ROSE, R: RED, p: PALE, G: GREEN, l: LEAF, a: '#ab9b8e', s: '#847875', b: '#a5764a', c: '#d9a066' };
const fine = (left, top, ...rows) => rows.flatMap((row, k) => [...row.matchAll(/(\w)\1*/g)].map(({ 0: run, 1: key, index }) => [FINE[key], left + index, top + k, run.length, 1]));

/** @typedef {{kind: string, x: number, y: number}} Thing the pot shares its tile with the stump it stands on */

/** kind → {level: how high its top is, offers: its uses, boxes} */
export const THINGS = {
  rock: { level: 1, offers: ['perch'], boxes: coarse(-6, '...LAA..', '..LLAAA.', '.LLAAAA.', '.LAAAAAS', 'LAAAAASS', 'AAAAASSS', 'MAASSSSF', 'MMSSSSFF', 'SMSSFSFF', 'SSSSSSFF', 'SFFFFFF.') },
  stump: { level: 1, offers: [], boxes: coarse(-4, '..CCCC..', '.CCRRCC.', '.CRCCRC.', '.CRCCRC.', '.CCRRCC.', '.BCCCCB.', '.BBBBBB.', '.BDBBDB.', 'BBDBBBBB', 'DB.BB.BD') },
  pot: { level: 0, offers: ['knock'], boxes: [[LINE, 3, 6, 10, 5], [LINE, 4, 10, 8, 6], [RIM, 4, 7, 8, 3], [CLAY, 9, 7, 3, 3], [CLAY, 5, 10, 6, 5], [RIM, 5, 10, 2, 4], [SOIL, 5, 10, 6, 1], [GREEN, 7, 1, 1, 5], [GREEN, 10, 2, 1, 4], [LEAF, 5, 4, 2, 1], [LEAF, 8, 4, 2, 1], [ROSE, 6, -2, 3, 3], [PALE, 7, -1, 1, 1], [RED, 9, 0, 3, 3], [PALE, 10, 1, 1, 1]] },
  fallen: { level: 0, offers: [], boxes: [[SOIL, 9, 13, 6, 3], [LINE, 1, 8, 6, 8], [LINE, 6, 7, 5, 9], [CLAY, 2, 9, 5, 6], [RIM, 2, 9, 5, 2], [CLAY, 7, 8, 3, 7], [RIM, 7, 8, 3, 2], [SOIL, 7, 10, 1, 5], [GREEN, 11, 11, 3, 1], [LEAF, 12, 12, 1, 1], [ROSE, 13, 9, 3, 3], [PALE, 14, 10, 1, 1]] },
  yarn: { level: 0, offers: ['bat'], boxes: [[LINE, 5, 7, 5, 9], [LINE, 4, 8, 7, 7], [LINE, 3, 9, 9, 5], [RED, 5, 8, 5, 7], [RED, 4, 9, 7, 5], [ROSE, 5, 9, 2, 1], [ROSE, 7, 10, 2, 1], [ROSE, 9, 11, 2, 1], [ROSE, 4, 11, 2, 1], [ROSE, 6, 12, 2, 1], [ROSE, 8, 13, 2, 1], [RED, 11, 15, 3, 1]] },
  fish: { level: 0, offers: ['eat', 'steal'], boxes: [[LINE, 4, 10, 8, 5], [LINE, 11, 9, 3, 7], [SKY, 5, 11, 6, 3], [BLUE, 5, 11, 6, 1], [SKY, 12, 10, 1, 5], [LINE, 6, 12, 1, 1]] },
  leaf: { level: 0, offers: [], boxes: [[LINE, 5, 9, 6, 6], [LINE, 4, 10, 8, 4], [LINE, 11, 8, 2, 3], [LEAF, 6, 10, 4, 4], [LEAF, 5, 11, 6, 2], [LEAF, 10, 10, 1, 1], [GREEN, 6, 13, 1, 1], [GREEN, 7, 12, 1, 1], [GREEN, 8, 11, 1, 1], [GREEN, 9, 10, 1, 1], [LINE, 11, 9, 1, 1]] },
  feather: { level: 0, offers: [], boxes: fine(3, 5, '......LLL.', '....LLwwwL', '...LwwwgwL', '..LwwwgwL.', '..LwwgwwL.', '.LwwgwwL..', '.LwgwwL...', '.LgLLL....', 'LgL.......', 'LL........') },
  flower: { level: 0, offers: [], boxes: fine(3, 5, '...LLL....', '..LrrrL...', '.LrrprrL..', '.LrpppRL..', '.LrrpRRL..', '..LRRRL...', '...LGLLL..', '...LGllL..', '...LGLL...', '...LGL....', '....L.....') },
  pebble: { level: 0, offers: [], boxes: fine(4, 9, '..LLLL..', '.LwwaaL.', 'LwwaaasL', 'LaaaassL', 'LaasssL.', '.LLLLL..') },
  stick: { level: 0, offers: [], boxes: fine(3, 7, '.......LL.', '......LbbL', '.LL..LbbL.', 'LbbLLbbL..', '.LbbbbL...', '..LbbL....', '.LbbL.....', 'LbbL......', '.LL.......') },
  shell: { level: 0, offers: [], boxes: fine(3, 7, '...LLLL...', '..LppppL..', '.LpccccpL.', '.LpcppcpL.', '.LpcpLcpL.', 'LLppcccpL.', 'LgLpppppLL', '.LgggggggL', '..LLLLLLL.') },
};

/**
 * use → how it is done and how likely. A cat goes onto the thing, or beside it at the same height, holds the poses for
 * `sec` seconds together, and the effect comes with the last pose, or after it for `eaten`. How much it wants to:
 * base × (1 + the sum of weight × trait / 7) ÷ (1 + steps / 8); hungry counts as a trait. need: it may break off a pastime.
 * moment: when it looks best, in seconds from its first pose.
 */
export const USES = {
  perch: { word: 'climbing', at: 'on', poses: ['loaf'], sec: 14, moment: 0.5, base: 0.07, traits: { bold: 2, curious: 1.5 } },
  knock: { word: 'pushing the flowerpot off', at: 'beside', poses: ['swat'], sec: 1, base: 0.037, traits: { bossy: 6.5, lively: 4 }, effect: 'fall' },
  bat: { word: 'playing', at: 'beside', poses: ['crouch', 'pounce'], sec: 1.6, times: 2, moment: 1, base: 0.05, traits: { lively: 4 }, effect: 'roll' },
  eat: { word: 'eating', at: 'on', poses: ['crouch'], sec: 4, base: 1.6, traits: { hungry: 1 }, effect: 'eaten', need: true },
  steal: { word: 'stealing', at: 'beside', poses: ['pounce'], sec: 0.5, moment: 1.2, base: 0.5, traits: { bossy: 3, bold: 1.5 }, effect: 'take', need: true },
};

/** By garden style: the rock, with the stump to its left; and the yarn. In a garden of 20 × 20. */
const PLACES = [[9, 7, 8, 11], [6, 7, 10, 9], [8, 9, 12, 12]];
/** The usual things of a garden, in its middle, where the cat begins. @returns {Thing[]} */
export function thingsOf(style, { width, height } = { width: 20, height: 20 }) {
  const [x, y, yarnX, yarnY] = PLACES[style] ?? PLACES[0], right = Math.floor(width / 2) - 10, down = Math.floor(height / 2) - 10;
  return [['rock', x, y], ['stump', x - 1, y], ['pot', x - 1, y], ['yarn', yarnX, yarnY]].map(([kind, tx, ty]) => ({ kind, x: tx + right, y: ty + down }));
}

/** What is kept with a garden; the rest comes and goes. At most so many. */
const KEPT = ['rock', 'stump', 'pot', 'yarn'], NOT_ON = ['water', 'home', 'food'];
export const MOST = 40;
/** Whether something can lie on tile i of the ground, things aside. */
export const suits = (world, i) => isOpenIdx(world, i) && !NOT_ON.some((tag) => hasTag(sprite(world, world.map[i]), tag));
/**
 * Things as they can be in this world: each on the nearest tile that suits it, one ball of yarn, the pot on a stump. What
 * finds no place is left out, and nothing moves onto a cat. @param {Thing[]} things not to be trusted @param {number[]} cats their tiles @returns {Thing[]} in the same order
 */
export function settle(things, world, cats = []) {
  const { width: w, height: h } = world, within = (v, size) => Number.isInteger(v) && v >= 0 && v < size, yarn = things.find((t) => t.kind === 'yarn' && within(t.x, w) && within(t.y, h));
  const good = things.filter((t) => KEPT.includes(t.kind) && within(t.x, w) && within(t.y, h) && (t.kind !== 'yarn' || t === yarn)).slice(0, MOST);
  const taken = new Set(), stumps = new Set(), at = new Map();
  for (const thing of [...good.filter((t) => t.kind !== 'pot'), ...good.filter((t) => t.kind === 'pot')]) {
    const pot = thing.kind === 'pot', from = thing.y * w + thing.x, i = bfs(w, h, from, () => true).order.find((j) => (pot ? stumps.has(j) : suits(world, j) && !taken.has(j) && (j === from || !cats.includes(j))));
    if (i === undefined) continue;
    at.set(thing, i); taken.add(i);
    if (pot) stumps.delete(i); else if (thing.kind === 'stump') stumps.add(i);
  }
  return good.filter((t) => at.has(t)).map((t) => ({ kind: t.kind, x: at.get(t) % w, y: Math.floor(at.get(t) / w) }));
}
