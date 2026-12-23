// What this browser remembers: my cats, and who is visiting today. Cats are stored as the same digits a link carries, my own
// as passports, which also hold their life with me. The same decoder reads them, so storage gets the same checks. While the new game lives beside the old one its keys start
// with "next:". Nothing here throws: a save says whether it worked.

import { pack, unpack, PASSPORT } from '../travel/record.js';

/** This browser's storage, or null where it is switched off. */
export function openStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/**
 * One of my cats. sent: this version has been sent; changed: I made it mine; saved: it has a passport; offered: the day
 * a passport was last offered.
 * @typedef {{cat: import('../travel/record.js').Cat, life: {bond:number, gifts:number[]}, sent:boolean, changed:boolean, saved:boolean, offered:number|null}} Own
 */
/** @returns {Own} a cat that has just become mine */
export const newOwn = (cat, life = { bond: 0, gifts: [0, 0, 0, 0, 0, 0] }) => ({ cat, life, sent: false, changed: false, saved: false, offered: null });

const read = (code) => unpack(code)?.cat ?? null;
/** @returns {Own|null} */
function readOwn(entry) {
  const found = unpack(entry?.code), is = (mark) => entry[mark] === true;
  return found && { ...newOwn(found.cat, found.life ?? undefined), sent: is('sent'), changed: is('changed'), saved: is('saved'), offered: Number.isInteger(entry.offered) ? entry.offered : null };
}
const list = (value) => (Array.isArray(value) ? value : []);

export function createKeep(storage, { prefix = 'next:' } = {}) {
  const load = (key) => { try { return JSON.parse(storage.getItem(prefix + key)) ?? {}; } catch { return {}; } };
  const save = (key, data) => { try { storage.setItem(prefix + key, JSON.stringify(data)); return true; } catch { return false; } };
  return {
    /** @returns {{cats: Own[], out: number|null}} out is the id of the cat in the garden */
    me() {
      const { cats, out } = load('kedi:me'), mine = list(cats).map(readOwn).filter(Boolean);
      return { cats: mine, out: mine.some((own) => own.cat.id === out) ? out : null };
    },
    /** Cats this page can't read, perhaps from a newer one, stay in the text: an owned cat is never thrown away. */
    saveMe({ cats, out }) {
      const unread = list(load('kedi:me').cats).filter((entry) => entry?.code && !readOwn(entry));
      return save('kedi:me', { v: 1, out, cats: [...cats.map(({ cat, life, ...marks }) => ({ code: pack(cat, PASSPORT, life), ...marks })), ...unread] });
    },
    /** @returns {{day: number, guests: import('../travel/record.js').Cat[], kitten: import('../travel/record.js').Cat|null}} */
    visits() {
      const { day, guests, kitten } = load('kedi:visits');
      return { day: Number.isInteger(day) ? day : 0, guests: list(guests).map(read).filter(Boolean), kitten: read(kitten) };
    },
    saveVisits: ({ day, guests, kitten }) => save('kedi:visits', { v: 1, day, guests: guests.map((c) => pack(c)), kitten: kitten && pack(kitten) }),
  };
}
