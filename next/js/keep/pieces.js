// The pieces a garden is made of: its sprites, without those of the old game's cat. Which there are, what they are called,
// what the cat does with them, how they grow, how they are drawn and in which colours. No page and no storage; whoever changes something
// here lets the garden run on and saves it.

import STARTERS from '../../../js/content/starters.js';
import { catUses, newSprite, renameSprite, deleteSprite, framesOf, addFrame, deleteFrame, setPixel, uniqueIn } from '../../../js/world/edit.js';
import { addSlot, setSlotColor, usePalette } from '../../../js/world/palette.js';
import { applyRole, roleOf } from '../../../js/world/roles.js';
import { AREA_ROLES, MEADOW_ROLES, MAX_PICKS, SCARY_MAX, roleIds, creatureIds, scaryIds } from '../../../js/world/recipe.js';
import { sprite, moveOf, isScary } from '../../../js/world/query.js';
import { sideOf, fromJSON, activePalette, newPaletteId, MAX_PALETTES } from '../../../js/world/format.js';
import { lineCells } from '../../../js/core/grid.js';
import { settle } from '../mind/things.js';

/** Things that only lie in a garden. No garden owns their drawing. */
export const LAID = ['fish', 'yarn', 'rock', 'stump', 'pot'];

/** All that can be seen, in the file's order, animals last. */
export function piecesOf(world) {
  const seen = world.sprites.filter((s) => !s.hidden && s.actor !== 'cat' && !catUses(world, s.id)), animal = (s) => s.actor === 'creature';
  return [...seen.filter((s) => !animal(s)), ...seen.filter(animal)];
}

const whole = (piece) => piece.name.trim() || 'Piece', lastWord = (piece) => whole(piece).split(/\s+/).at(-1).toLowerCase();
/** What each piece is called, by its id: the last word of its name, for a willow is no pine. The whole name when something else would be called the same. @returns {Map<string, string>} */
export function namesOf(world) {
  const pieces = piecesOf(world), called = [...LAID, ...pieces.map(lastWord)], times = new Map(); for (const word of called) times.set(word, (times.get(word) ?? 0) + 1);
  return new Map(pieces.map((p) => { const word = lastWord(p), name = times.get(word) > 1 ? whole(p) : word; return [p.id, name[0].toUpperCase() + name.slice(1)]; }));
}
export const nameOf = (world, { id }) => namesOf(world).get(id);
/** The piece somebody means: by its whole name, or else by the last word of it. @returns {object|null} */
export function findPiece(world, typed) {
  const all = piecesOf(world), ends = (name) => typed === name || typed.endsWith(` ${name}`);
  return all.find((p) => ends(whole(p).toLowerCase())) ?? all.find((p) => ends(lastWord(p))) ?? null;
}

/* ---------- drawing ---------- */

/** An empty piece the cat walks over. @returns {string|null} its id; null when a garden can't have more */
export function newPiece(world) {
  const made = newSprite(world);
  if (made) renameSprite(world, made.id, 'New piece');
  return made?.id ?? null;
}

/** A line of pixels between two [x, y], which may lie outside. @param {string|null} key the colour's, null for nothing @returns {boolean} whether anything changed */
export function paintLine(piece, [x0, y0], [x1, y1], key) {
  const n = sideOf(piece.px); let changed = false;
  for (const [x, y] of lineCells(x0, y0, x1, y1)) if (x >= 0 && y >= 0 && x < n && y < n && setPixel(piece, y * n + x, key)) changed = true;
  return changed;
}

const PICTURES = 4;                                      // to draw; a file may have more
/** The pictures a piece moves through, by their ids, its own first. */
export function pictures(world, id) { const all = framesOf(world, sprite(world, id)); return all.length ? all : [id]; }
/** One more, a copy of `after` and right behind it. @returns {string|null} */
export const addPicture = (world, id, after) => (pictures(world, id).length < PICTURES ? addFrame(world, after) : null);
/** Every picture but the piece itself can go. @param {string} id of the picture */
export const removePicture = (world, id) => deleteFrame(world, id);

/** @returns {string} the name it has now */
export const rename = (world, id, name) => (name.trim() ? renameSprite(world, id, name.replace(/\s+/g, ' ')) : sprite(world, id).name);

/* ---------- what the cat does with it, and how it grows ---------- */

const NOBODY = 'Not here', HOME = 'The cat lives here', FIXED = 'This one stays as it is', CAT_HERE = 'A cat is here', NO_ROOM = 'There is no room for it';

/** The label ends the sentence "The cat …". role: what the world file calls it. */
export const PIECE_USES = [
  { id: 'over', label: 'walks over it', role: 'ground' },
  { id: 'play', label: 'plays with it', role: 'toy' },
  { id: 'hide', label: 'hides beside it', role: 'cover' },
  { id: 'around', label: 'goes around it', role: 'obstacle' },
  { id: 'drink', label: 'drinks from it', role: 'water' },
  { id: 'eat', label: 'eats from it', role: 'food' },
  { id: 'nap', label: 'naps on it', role: 'bed' },
  { id: 'fly', label: 'chases it, it flies', role: 'creature' },
  { id: 'hop', label: 'chases it, it hops', role: 'creature' },
  { id: 'walk', label: 'chases it, it walks', role: 'creature' },
  { id: 'away', label: 'runs away from it', role: 'creature' },
];
const SOLID = ['hide', 'around', 'drink'];
/** @returns {string} the id of a use, or 'home' */
export function useOf(world, id) {
  const piece = sprite(world, id), role = roleOf(world, piece);
  if (role === 'creature') return isScary(piece) ? 'away' : moveOf(piece);
  return PIECE_USES.find((use) => use.role === role)?.id ?? (role === 'home' ? 'home' : 'over');   // the file knows two kinds of ground: a plant and a detail
}

/** What it grows as in a new garden: a part of the recipe, or nothing. */
export const PIECE_GROWS = [[null, 'nothing'], ['water', 'water'], ['edge', 'forest'], ['grove', 'groves'], ['flower', 'flowers'], ['grass', 'grass'], ['speck', 'specks'], ['rock', 'rocks']].map(([id, label]) => ({ id, label }));
export const growsAs = (world, id) => AREA_ROLES.find(({ key }) => world.recipe[key].includes(id))?.key ?? null;
const forgetIn = (recipe, id) => { for (const [key, ids] of Object.entries(recipe)) if (Array.isArray(ids)) recipe[key] = ids.filter((other) => other !== id); };
/** @returns {true|string} or why not */
export function setGrows(world, id, as) {
  if (as && world.recipe[as].length >= MAX_PICKS) return NO_ROOM;
  forgetIn(world.recipe, id);
  if (as) world.recipe[as].push(id);
  if (useOf(world, id) === 'over') tread(world, id);
  return true;
}
const tread = (world, id) => applyRole(world, sprite(world, id), MEADOW_ROLES.includes(growsAs(world, id)) ? 'plant' : 'ground');

/**
 * Give every one of a piece another use. What lies on it moves, when it can't lie there any more.
 * @param {{world: object, things: import('../mind/things.js').Thing[]}} garden @param {string} use one of PIECE_USES @param {number[]} taken tiles of the cats
 * @returns {true|string} or why not
 */
export function setUse(garden, id, use, taken) {
  const { world } = garden, piece = sprite(world, id), to = PIECE_USES.find((u) => u.id === use);
  if (!piece || !to) return NOBODY;
  if (roleOf(world, piece) === 'home') return HOME;
  if (SOLID.includes(use) && taken.some((i) => world.map[i] === id)) return CAT_HERE;
  const move = use === 'away' ? undefined : use;
  if (!(use === 'over' ? tread(world, id) : applyRole(world, piece, to.role, { move, scary: use === 'away' }))) return FIXED;
  if (to.role === 'creature') forgetIn(world.recipe, id);
  garden.things = settle(garden.things, world);
  return true;
}

/** Away with all of them, here and in the recipe. @returns {true|string} or why not */
export function removePiece({ world }, id) {
  if (roleOf(world, sprite(world, id)) === 'home') return HOME;
  if (!deleteSprite(world, id)) return FIXED;
  forgetIn(world.recipe, id);
  return true;
}

/* ---------- how much of it grows ---------- */

const SHARES = [0, 2, 4, 7, 12, 20, 33, 55], HERDS = [0, 1, 2, 3, 5, 8, 12, 20];   // step 0 to 7: percent of the ground, and animals
/** The step a number is nearest to: from 2 to 4 is as far as from 20 to 40. */
const stepOf = (steps, n) => { const off = (step) => Math.abs(Math.log((step + 1) / (n + 1))); return steps.reduce((best, step, i) => (off(step) < off(steps[best]) ? i : best), 0); };
/** What a new garden of these pieces can have more or less of. @returns {{key: string, label: string, value: number}[]} value: 0 to 7 */
export function amounts(world) {
  const { recipe } = world, tame = creatureIds(world).length, scary = scaryIds(world).length;
  return [
    ...AREA_ROLES.filter(({ key }) => roleIds(world, key).length).map(({ key, name }) => ({ key, label: name, value: stepOf(SHARES, recipe.abundance[key]) })),
    ...(tame + scary ? [{ key: 'creatures', label: 'Animals', value: stepOf(HERDS, (tame && recipe.creatureCount) + (scary && recipe.scaryCount)) }] : []),
  ];
}
/** @param {string} key of amounts() @param {number} step 0 to 7 */
export function setAmount(world, key, step) {
  const { recipe } = world;
  if (key !== 'creatures') { recipe.abundance[key] = SHARES[step]; return; }
  const tame = creatureIds(world).length, scary = scaryIds(world).length, n = HERDS[step];
  recipe.scaryCount = Math.min(SCARY_MAX, Math.round(n * scary / (tame + scary))); recipe.creatureCount = n - recipe.scaryCount;
}

/* ---------- colours ---------- */

let games = null;                                        // the palettes of the game's own gardens, once somebody asks
/** All a garden can take: its own, then the game's that fit its colours and aren't among its own with the same ones. */
function palettes(world) {
  games ??= STARTERS.flatMap((file) => fromJSON(file).palettes);
  const fits = ({ hex }) => Object.keys(hex).every((key) => world.slots.some((slot) => slot.key === key)), same = (a, b) => Object.keys(a.hex).every((key) => a.hex[key] === b.hex[key]);
  return [...world.palettes, ...games.filter((game) => fits(game) && !world.palettes.some((own) => same(game, own)))];
}
/** The strips of colours to choose from. A colour one doesn't know stays as it is now. @returns {{name: string, colours: string[], on: boolean}[]} */
export function sets(world) {
  const now = activePalette(world);
  return palettes(world).map((p) => ({ name: p.name, colours: world.slots.map(({ key }) => p.hex[key] ?? now.hex[key]), on: p === now }));
}
/** @param {number} i of sets() @returns {boolean} false: it is on already, or there is no room for one more */
export function useSet(world, i) {
  const wanted = palettes(world)[i], now = activePalette(world); let own = wanted;
  if (!wanted || wanted === now) return false;
  if (!world.palettes.includes(wanted)) {
    if (world.palettes.length >= MAX_PALETTES) return false;
    own = { id: newPaletteId(world), name: uniqueIn((name) => world.palettes.some((p) => p.name === name), wanted.name, 24), hex: { ...wanted.hex } };
    world.palettes.push(own);
  }
  own.hex = { ...now.hex, ...own.hex };                  // or what it lacks would be magenta
  return usePalette(world, own.id);
}
/** @param {string} hex "#rrggbb" @returns {boolean} whether anything changed */
export function setColour(world, key, hex) {
  const now = activePalette(world).hex;
  if (!/^#[0-9a-f]{6}$/i.test(hex) || !world.slots.some((slot) => slot.key === key) || now[key] === hex.toLowerCase()) return false;
  setSlotColor(world, key, hex);
  return true;
}
/** One more colour, which begins as `from`. @returns {string|null} its key; null when there can't be more */
export const addColour = (world, from) => addSlot(world, from);
