// The pieces a garden is made of: its sprites, without those of the old game's cat. Which there are, and what they are
// called. No page and no storage; whoever changes something here lets the garden run on and saves it.

import { catUses } from '../../../js/world/edit.js';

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
