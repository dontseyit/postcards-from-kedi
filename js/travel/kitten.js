// A kitten that takes after two cats. The same two and the same cat of mine always give the same one, so nothing has to be
// stored before it is kept; a friend's phone gives a littermate.

import { asParent } from './record.js';
import { looks } from './newborn.js';
import { COATS, TRAITS } from './tables.js';
import { mulberry32 } from '../core/rng.js';

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
const MORE = 0.7;                                        // how many body parts come from the one it takes after more

/**
 * Coat and outline from one, markings and light colour from the other, or from a good coat when it would be a double.
 * @param {import('./record.js').Cat} mine @param {import('./record.js').Cat} other @param {number} day from dayOf()
 * @returns {import('./record.js').Cat}
 */
export function kittenOf(mine, other, day) {
  const [one, two] = [mine, other].sort((a, b) => a.id - b.id), rnd = mulberry32((Math.imul(one.id, 31) ^ Math.imul(two.id, 17) ^ mine.id) >>> 0);
  const below = (n) => Math.floor(rnd() * n), either = () => (rnd() < 0.5 ? one : two), id = 1 + below(2 ** 32 - 1);   // frozen, and first: by its id a pair has had its kitten
  const more = either(), less = more === one ? two : one;
  const kitten = {
    id, born: clamp(day, 0, 8191), rev: 0, name: 'Kedi',
    parts: one.parts.map((_, i) => (rnd() < MORE ? more : less).parts[i]), accessory: 0, accessoryColour: 0,
    traits: Object.fromEntries(TRAITS.map((t) => [t, clamp(Math.round(one.traits[t] + rnd() * (two.traits[t] - one.traits[t])) + below(3) - 1, 0, 7)])),
    habit: either().habit, style: mine.style, mark: null, parents: [asParent(one), asParent(two)],
  };
  const a = either(), b = a === one ? two : one, first = below(COATS.length), old = [one, two].map(looks);
  Object.assign(kitten, { coat: a.coat, outline: a.outline, markings: b.markings, light: b.light, pattern: either().pattern });
  for (let i = 0; i < COATS.length && old.includes(looks(kitten)); i++) {
    const { markings, light, patterns } = COATS[(first + i) % COATS.length];
    Object.assign(kitten, { markings, light, pattern: patterns[below(patterns.length)] });
  }
  return kitten;
}
