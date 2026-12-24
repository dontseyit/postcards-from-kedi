// What stands and lies in a garden: how it is drawn, how high it is, and what a cat does with it. A new thing is one row
// in each table. Each drawing is a list of boxes [colour, x, y, w, h] in the cat's own pixels, 16 to a tile. A level is 8
// of them high, so a thing on level 2 reaches one tile up behind itself.

const LINE = '#3f2a22', DARK = '#5e4638', WOOD = '#9a7556', LIGHT = '#b8946f', PALE = '#d4b591';
const RED = '#c23a2e', ROSE = '#d9604c', DEEP = '#3f6488', BLUE = '#5c8fb8', SKY = '#9cc3d9', GREEN = '#4d7a5d', LEAF = '#7ba05b';

/** @typedef {{kind: string, x: number, y: number}} Thing the vase shares its tile with the shelf it stands on */

/** kind → {level: how high its top is, offers: its uses, boxes} */
export const THINGS = {
  crate: { level: 1, offers: ['perch'], boxes: [[LINE, 0, -8, 16, 24], [LIGHT, 1, -7, 14, 14], [WOOD, 1, -3, 14, 1], [WOOD, 1, 2, 14, 1], [PALE, 1, -7, 14, 1], [WOOD, 1, 8, 14, 7], [DARK, 1, 11, 14, 1], [DARK, 4, 8, 1, 7], [DARK, 11, 8, 1, 7]] },
  shelf: { level: 2, offers: ['perch'], boxes: [[LINE, 0, -13, 16, 29], [LIGHT, 1, -12, 14, 11], [PALE, 1, -12, 14, 1], [WOOD, 1, -7, 14, 1], [DARK, 1, 0, 14, 7], [DARK, 1, 8, 14, 7], [WOOD, 1, 7, 14, 1],
    [RED, 2, 2, 2, 5], [SKY, 4, 1, 2, 6], [PALE, 6, 3, 2, 4], [GREEN, 9, 4, 4, 3], [PALE, 3, 11, 5, 4], [LIGHT, 3, 12, 5, 1], [BLUE, 10, 10, 3, 5]] },
  vase: { level: 0, offers: ['knock'], boxes: [[LINE, 5, 4, 6, 11], [LINE, 4, 7, 8, 6], [BLUE, 6, 5, 4, 9], [BLUE, 5, 8, 6, 4], [SKY, 6, 8, 1, 3], [DEEP, 5, 11, 6, 1], [GREEN, 7, 1, 1, 4], [GREEN, 9, 2, 1, 3], [ROSE, 6, -1, 3, 2], [RED, 9, 0, 2, 2], [PALE, 7, 0, 1, 1]] },
  fallen: { level: 0, offers: [], boxes: [[LINE, 3, 9, 11, 6], [LINE, 5, 8, 6, 8], [BLUE, 4, 10, 9, 4], [BLUE, 6, 9, 4, 6], [SKY, 6, 10, 3, 1], [DEEP, 5, 13, 6, 1], [GREEN, 13, 11, 2, 1], [ROSE, 14, 12, 2, 2], [RED, 12, 14, 2, 1]] },
  yarn: { level: 0, offers: ['bat'], boxes: [[LINE, 5, 7, 5, 9], [LINE, 4, 8, 7, 7], [LINE, 3, 9, 9, 5], [RED, 5, 8, 5, 7], [RED, 4, 9, 7, 5], [ROSE, 5, 9, 2, 1], [ROSE, 7, 10, 2, 1], [ROSE, 9, 11, 2, 1], [ROSE, 4, 11, 2, 1], [ROSE, 6, 12, 2, 1], [ROSE, 8, 13, 2, 1], [RED, 11, 15, 3, 1]] },
  fish: { level: 0, offers: ['eat', 'steal'], boxes: [[LINE, 4, 10, 8, 5], [LINE, 11, 9, 3, 7], [SKY, 5, 11, 6, 3], [BLUE, 5, 11, 6, 1], [SKY, 12, 10, 1, 5], [LINE, 6, 12, 1, 1]] },
  leaf: { level: 0, offers: [], boxes: [[LINE, 5, 9, 6, 6], [LINE, 4, 10, 8, 4], [LINE, 11, 8, 2, 3], [LEAF, 6, 10, 4, 4], [LEAF, 5, 11, 6, 2], [LEAF, 10, 10, 1, 1], [GREEN, 6, 13, 1, 1], [GREEN, 7, 12, 1, 1], [GREEN, 8, 11, 1, 1], [GREEN, 9, 10, 1, 1], [LINE, 11, 9, 1, 1]] },
};

/**
 * use → how it is done and how likely. A cat goes onto the thing, or beside it at the same height, holds the poses for
 * `sec` seconds together, and the effect comes with the last pose, or after it for `eaten`. How much it wants to:
 * base × (1 + the sum of weight × trait / 7) ÷ (1 + steps / 8); hungry counts as a trait. need: it may break off a pastime.
 * moment: when it looks best, in seconds from its first pose.
 */
export const USES = {
  perch: { word: 'climbing', at: 'on', poses: ['loaf'], sec: 14, moment: 0.5, base: 0.07, traits: { bold: 2, curious: 1.5 } },
  knock: { word: 'pushing the vase off', at: 'beside', poses: ['swat'], sec: 1, base: 0.037, traits: { bossy: 6.5, lively: 4 }, effect: 'fall' },
  bat: { word: 'playing', at: 'beside', poses: ['crouch', 'pounce'], sec: 1.6, times: 2, moment: 1, base: 0.05, traits: { lively: 4 }, effect: 'roll' },
  eat: { word: 'eating', at: 'on', poses: ['crouch'], sec: 4, base: 1.6, traits: { hungry: 1 }, effect: 'eaten', need: true },
  steal: { word: 'stealing', at: 'beside', poses: ['pounce'], sec: 0.5, moment: 1.2, base: 0.5, traits: { bossy: 3, bold: 1.5 }, effect: 'take', need: true },
};

/** By garden style: the crate, with the shelves to its left, the vase on the far one; and the yarn. */
const PLACES = [[9, 7, 8, 11], [6, 7, 10, 9], [8, 9, 12, 12]];
/** The things of a starter garden. @returns {Thing[]} */
export function furniture(style) {
  const [x, y, yarnX, yarnY] = PLACES[style] ?? PLACES[0];
  return [{ kind: 'crate', x, y }, { kind: 'shelf', x: x - 1, y }, { kind: 'shelf', x: x - 2, y }, { kind: 'vase', x: x - 2, y }, { kind: 'yarn', x: yarnX, y: yarnY }];
}
