// What this browser remembers: my cats, who is visiting today, and whom they have met. Cats are stored as the same digits a
// link carries, my own as passports, which also hold their life with me. The same decoder reads them, so storage gets the
// same checks. While the new game lives beside the old one its keys start with "next:". Nothing here throws: a save says whether it worked.

import { pack, unpack, PASSPORT } from '../travel/record.js';
import { GIFT_KINDS } from '../../../js/world/format.js';

/** This browser's storage, or null where it is switched off. */
export function openStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/**
 * One of my cats. sent: this version has been sent; changed: I made it mine; saved: it has a passport; offered: the day
 * a passport was last offered. rest: how it was when the page was last left; today: what we have done together that day.
 * @typedef {{cat: import('../travel/record.js').Cat, life: {bond:number, gifts:number[]}, sent:boolean, changed:boolean, saved:boolean, offered:number|null,
 *   rest: {at: number, needs: import('../mind/day.js').Needs}|null, today: {day: number, did: string[]}}} Own
 */
/** @returns {Own} a cat that has just become mine */
export const newOwn = (cat, life = { bond: 0, gifts: [0, 0, 0, 0, 0, 0] }) => ({ cat, life, sent: false, changed: false, saved: false, offered: null, rest: null, today: { day: 0, did: [] } });

const read = (code) => unpack(code)?.cat ?? null;
const NEEDS = ['energy', 'hunger', 'thirst', 'fun', 'love'], list = (value) => (Array.isArray(value) ? value : []);
const readRest = (rest) => (Number.isFinite(rest?.at) && NEEDS.every((need) => Number.isFinite(rest.needs?.[need]) && rest.needs[need] >= 0 && rest.needs[need] <= 100)
  ? { at: rest.at, needs: Object.fromEntries(NEEDS.map((need) => [need, rest.needs[need]])) } : null);
const readToday = (today) => (Number.isInteger(today?.day) ? { day: today.day, did: list(today.did).filter((act) => typeof act === 'string') } : { day: 0, did: [] });
/** @returns {Own|null} */
function readOwn(entry) {
  const found = unpack(entry?.code), is = (mark) => entry[mark] === true;
  return found && { ...newOwn(found.cat, found.life ?? undefined), sent: is('sent'), changed: is('changed'), saved: is('saved'), offered: Number.isInteger(entry.offered) ? entry.offered : null, rest: readRest(entry.rest), today: readToday(entry.today) };
}
/** What waited that day, and whether it was taken. @typedef {{day: number, kind: string, gift?: string, done: boolean}} Waits */
const readWaits = (w) => (Number.isInteger(w?.day) && ['gift', 'fallen', 'friend', 'nothing'].includes(w.kind) && (w.kind !== 'gift' || GIFT_KINDS.includes(w.gift)) ? { ...w, done: w.done === true } : null);
/**
 * A cat that mine have met. first and last are days; met: by the id of my cat, how often, when last and how it went.
 * @typedef {{cat: import('../travel/record.js').Cat, first: number, met: Record<string, {times: number, last: number, outcome: string}>}} Friend
 */
/** @returns {Friend|null} */
function readFriend(entry) {
  const cat = read(entry?.code), sound = ([id, m]) => /^\d+$/.test(id) && Number.isInteger(m?.times) && m.times > 0 && Number.isInteger(m.last) && typeof m.outcome === 'string';
  return cat && { cat, first: Number.isInteger(entry.first) ? entry.first : 0, met: Object.fromEntries(Object.entries(entry.met ?? {}).filter(sound)) };
}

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
    /** @returns {{day: number, guests: import('../travel/record.js').Cat[], kitten: import('../travel/record.js').Cat|null, waits: Waits|null}} */
    visits() {
      const { day, guests, kitten, waits } = load('kedi:visits');
      return { day: Number.isInteger(day) ? day : 0, guests: list(guests).map(read).filter(Boolean), kitten: read(kitten), waits: readWaits(waits) };
    },
    /** @returns {Friend[]} */
    friends: () => list(load('kedi:friends').list).map(readFriend).filter(Boolean),
    /** As with my cats: friends this page can't read stay in the text. @param {Friend[]} friends */
    saveFriends(friends) {
      const unread = list(load('kedi:friends').list).filter((entry) => entry?.code && !readFriend(entry));
      return save('kedi:friends', { v: 1, list: [...friends.map(({ cat, ...more }) => ({ code: pack(cat), ...more })), ...unread] });
    },
    saveVisits: ({ day, guests, kitten, waits = null }) => save('kedi:visits', { v: 1, day, guests: guests.map((c) => pack(c)), kitten: kitten && pack(kitten), waits }),
  };
}
