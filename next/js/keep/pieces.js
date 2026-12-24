// The pieces a garden is made of: its sprites, without those of the old game's cat. Which there are, what they are called,
// what the cat does with them, how they grow and how they are drawn. No page and no storage; whoever changes something
// here lets the garden run on and saves it.

import { catUses, newSprite, renameSprite, deleteSprite, framesOf, addFrame, deleteFrame, setPixel } from '../../../js/world/edit.js';
import { applyRole, roleOf } from '../../../js/world/roles.js';
import { AREA_ROLES, MEADOW_ROLES, MAX_PICKS } from '../../../js/world/recipe.js';
import { sprite, moveOf, isScary } from '../../../js/world/query.js';
import { sideOf } from '../../../js/world/format.js';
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
