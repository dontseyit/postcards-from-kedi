// What this browser remembers: my cats, who is visiting today, whom they have met, and the garden they are in. Cats are stored as the same digits a
// link carries, my own as passports, which also hold their life with me. The same decoder reads them, so storage gets the
// same checks. Nothing here throws: a save says whether it worked.
// A garden is a world of the old game, under that game's own keys, which are only read here; garden.js changes them. What
// the old game doesn't know, the things and the favourite spots, lies beside.

import { pack, unpack, PASSPORT } from '../travel/record.js';
import { thingsOf, settle } from '../mind/things.js';
import STARTERS from '../../../js/content/starters.js';
import { GIFT_KINDS, fromJSON } from '../../../js/world/format.js';
import { closestStarter } from '../../../js/world/recipe.js';

/** This browser's storage, or null where it is switched off. */
export function openStorage() {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

/** While the game was tried out at /next/ its keys began with "next:". What lies there moves, unless something is in its place already. */
export function moveKeys(storage) {
  for (const key of ['kedi:me', 'kedi:visits', 'kedi:friends', 'kedi:gardens']) try {
    const text = storage.getItem(`next:${key}`);
    if (text === null || storage.getItem(key) !== null) continue;
    storage.setItem(key, text); storage.removeItem(`next:${key}`);   // in this order: without room it stays where it is
  } catch { /* the next opening tries again */ }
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

/** Where the old game keeps its worlds; and the name of a garden of the game that nobody has changed yet, with its kind. */
const SPOTS = 3;
export const WORLDS = 'garden-cat:worlds', WORLD = 'garden-cat:world:', STARTER = 'starter-';
/** What lies in a garden, from storage or a file. Without a list, the usual things. @returns {{things: import('../mind/things.js').Thing[], spots: number[]}} */
export function readBeside({ things, spots }, world) {
  const lying = Array.isArray(things) ? things.map((t) => ({ kind: t?.[0], x: t?.[1], y: t?.[2] })) : thingsOf(closestStarter(world));
  return { things: settle(lying, world), spots: list(spots).filter((i) => Number.isInteger(i) && i >= 0 && i < world.map.length).slice(0, SPOTS) };
}

export function createKeep(storage) {
  const load = (key) => { try { return JSON.parse(storage.getItem(key)) ?? {}; } catch { return {}; } };
  const save = (key, data) => { try { storage.setItem(key, JSON.stringify(data)); return true; } catch { return false; } };
  const keep = {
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

    /** @returns {{active: string, list: {id: string, name: string}[]}} */
    worlds() {
      const { active, list: all } = load(WORLDS);
      return { active: String(active), list: list(all).filter((w) => w?.id).map(({ id, name }) => ({ id: String(id), name: String(name || 'Untitled world') })) };
    },
    /**
     * The open garden, or the next one that can be read, or else one of the game's own by the cat's style, which has no id yet.
     * text and lying: the world and its things as they were stored, to see later whether another tab has changed them. beside: the name to save things and spots under.
     * @returns {{id: string|null, beside: string, text: string|null, lying: string, world: object, things: import('../mind/things.js').Thing[], spots: number[]}}
     */
    garden(style) {
      const { active, list: all } = keep.worlds();
      for (const { id } of [...all].sort((a, b) => (b.id === active) - (a.id === active))) {
        try {
          const text = storage.getItem(WORLD + id), world = fromJSON(JSON.parse(text));
          return { id, beside: id, text, lying: keep.lying(id), world, ...readBeside(keep.beside(id), world) };
        } catch { /* the next one */ }
      }
      const world = fromJSON(STARTERS[style]), beside = STARTER + style;
      return { id: null, beside, text: null, lying: keep.lying(beside), world, ...readBeside(keep.beside(beside), world) };
    },
    /** What is stored beside a garden, as it is. @returns {{things?: [string, number, number][], spots?: number[]}} */
    beside: (id) => Object(Object(load('kedi:gardens').byId)[id]),
    /** The things in a garden, as they are stored. */
    lying: (id) => JSON.stringify(keep.beside(id).things ?? null),
    /** Whether another tab has saved this garden since it was opened, or last saved, here. A cat's favourite spots don't count. */
    changedElsewhere: ({ id, text, lying }) => (id === null ? keep.garden(0).id !== null : storage.getItem(WORLD + id) !== text || keep.lying(id) !== lying),
    /** Things, spots or both; null forgets them. */
    saveBeside(id, more) {
      const { [id]: was, ...byId } = Object(load('kedi:gardens').byId);
      if (more) byId[id] = { ...was, ...more.things && { things: more.things.map(({ kind, x, y }) => [kind, x, y]) }, ...more.spots && { spots: more.spots } };
      return save('kedi:gardens', { v: 1, byId });
    },
  };
  return keep;
}
