// A new kitten. After a scan it takes after the visitor: about half its look, and traits within two steps. Without one it
// is all chance, from a list of good coats; the cat everybody starts with has the look of the first Kedi. Pure: chance comes in as rnd.

import { COATS, HABITS, STYLES, TRAITS } from './tables.js';
import { catKeys, catHex } from './look.js';
import { asParent } from './record.js';

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

/** A day as a birthday: a clock that is years out still gives one that fits into a cat. */
export const birthday = (day) => clamp(day, 0, 8191);

/** A sitting cat as text, to tell two looks apart. A new kitten has no mark or accessory, so those don't count. */
export function looks(cat) {
  const plain = { ...cat, mark: null, accessory: 0 }, hex = catHex(plain);
  return catKeys(plain, 'sit').map((k) => hex[k]).join();
}

/**
 * @param {() => number} rnd 0 to 1 @param {number} day from dayOf()
 * @param {import('./record.js').Cat|null} visitor the cat it takes after
 * @returns {import('./record.js').Cat}
 */
export function newborn(rnd, day, visitor = null) {
  const below = (n) => Math.floor(rnd() * n), coin = () => rnd() < 0.5;
  const kitten = {
    id: 1 + below(2 ** 32 - 1), born: birthday(day), rev: 0, name: 'Kedi',
    parts: Array.from({ length: 10 }, (_, i) => (visitor && coin() ? visitor.parts[i] : 0)), accessory: 0, accessoryColour: 0,
    traits: Object.fromEntries(TRAITS.map((t) => [t, visitor ? clamp(visitor.traits[t] + below(5) - 2, 0, 7) : below(8)])),
    habit: visitor && coin() ? visitor.habit : below(HABITS.length), style: visitor ? visitor.style : below(STYLES.length),
    mark: null, parents: visitor && [asParent(visitor), 0],
  };
  const first = below(COATS.length), coatIsTheirs = coin(), patternIsTheirs = coin(), n = below(12);
  for (let i = 0; i < COATS.length; i++) {                      // the next coat when it came out as the visitor's double
    const own = COATS[(first + i) % COATS.length], a = visitor && coatIsTheirs ? visitor : own, b = visitor && !coatIsTheirs ? visitor : own;
    Object.assign(kitten, { coat: a.coat, outline: a.outline, markings: b.markings, light: b.light, pattern: visitor && patternIsTheirs ? visitor.pattern : own.patterns[n % own.patterns.length] });
    if (!visitor || looks(kitten) !== looks(visitor)) break;
  }
  return kitten;
}

/** What somebody starts with who comes without a scan: the white Kedi, with a nature of its own. */
export function firstKedi(rnd, day) {
  const { coat, markings, light, outline } = COATS[0];
  return { ...newborn(rnd, day), coat, markings, light, outline, pattern: 0 };
}

/** Another look than a cat has now, as a new kitten could have it. @param {import('./record.js').Cat|null} visitor whom it takes after */
export function chanceLook(rnd, visitor, now) {
  for (;;) {
    const { coat, markings, light, outline, pattern, parts } = newborn(rnd, 0, visitor), look = { coat, markings, light, outline, pattern, parts };
    if (looks({ ...now, ...look }) !== looks(now)) return look;
  }
}
