// What this browser remembers: my cats, and who is visiting today. Cats are stored as the same digits a link carries and
// read by the same decoder, so storage gets the same checks. While the new game lives beside the old one its keys start
// with "next:". Nothing here throws: a save says whether it worked.

import { pack, unpack } from '../travel/record.js';

/** This browser's storage, or null where it is switched off. */
export function openStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

const read = (code) => unpack(code)?.cat ?? null;
const list = (value) => (Array.isArray(value) ? value : []);

export function createKeep(storage, { prefix = 'next:' } = {}) {
  const load = (key) => { try { return JSON.parse(storage.getItem(prefix + key)) ?? {}; } catch { return {}; } };
  const save = (key, data) => { try { storage.setItem(prefix + key, JSON.stringify(data)); return true; } catch { return false; } };
  return {
    /** @returns {{cats: import('../travel/record.js').Cat[], out: number|null}} out is the cat in the garden */
    me() {
      const { cats, out } = load('kedi:me'), mine = list(cats).map((c) => read(c?.code)).filter(Boolean);
      return { cats: mine, out: mine.some((c) => c.id === out) ? out : null };
    },
    /** Cats this page can't read, perhaps from a newer one, stay in the text: an owned cat is never thrown away. */
    saveMe({ cats, out }) {
      const unread = list(load('kedi:me').cats).filter((c) => c?.code && !read(c.code));
      return save('kedi:me', { v: 1, out, cats: [...cats.map((c) => ({ code: pack(c) })), ...unread] });
    },
    /** @returns {{day: number, guests: import('../travel/record.js').Cat[], kitten: import('../travel/record.js').Cat|null}} */
    visits() {
      const { day, guests, kitten } = load('kedi:visits');
      return { day: Number.isInteger(day) ? day : 0, guests: list(guests).map(read).filter(Boolean), kitten: read(kitten) };
    },
    saveVisits: ({ day, guests, kitten }) => save('kedi:visits', { v: 1, day, guests: guests.map((c) => pack(c)), kitten: kitten && pack(kitten) }),
  };
}
