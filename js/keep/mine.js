// Everything that changes my cats and whom they know. Each function reads storage again before it writes, so two open tabs can't undo each
// other, and gives back what is stored now, or null when it could not be saved.

import { pack, asParent } from '../travel/record.js';
import { newOwn } from './store.js';
import { levelOf } from '../mind/day.js';
import { GIFT_KINDS } from '../world/format.js';

/** @typedef {import('./store.js').Own} Own */

export const ROOM = 20;                       // cats one person can have
export const FRIENDS = 100;                   // cats they can know
const LAST_REV = 255, MOST_GIFTS = 1023, OFFER_AGAIN = 3;        // days until an ignored offer comes back

const find = (keep, id) => keep.me().cats.find((own) => own.cat.id === id) ?? null;

/** Put `next(own)` in the place of my cat with this id. @returns {Own|null} */
function put(keep, id, next) {
  const { cats, out } = keep.me(), own = cats.find((o) => o.cat.id === id);
  if (!own) return null;
  try { return keep.saveMe({ cats: cats.map((o) => (o === own ? next(own) : o)), out }) ? find(keep, id) : null; } catch (err) {
    if (err instanceof RangeError) return null;   // pack() refuses what does not fit
    throw err;
  }
}

/**
 * Change what my cat is made of. Its revision goes up with the first change after it was sent, so a friend who scans it
 * again gets the new one. A passport saved before shows the old cat, so it counts no more. @param {object} patch fields of a Cat; traits may hold only some. Never id, born, rev or parents
 */
export const change = (keep, id, patch) => put(keep, id, (own) => {
  const { cat } = own, { born, rev, parents } = cat, next = { ...cat, ...patch, traits: { ...cat.traits, ...patch.traits }, id, born, rev, parents };
  if (pack(next) === pack(cat)) return own;
  return { ...own, cat: { ...next, rev: own.sent ? Math.min(LAST_REV, rev + 1) : rev }, sent: false, changed: true, saved: false };
});

export const markSent = (keep, id) => put(keep, id, (own) => ({ ...own, sent: true }));
export const markSaved = (keep, id) => put(keep, id, (own) => ({ ...own, saved: true }));
/** The page is left: how the cat is, to the tenth. @param {{at: number, needs: object}} rest */
export const leave = (keep, id, { at, needs }) => put(keep, id, (own) => ({ ...own, rest: { at, needs: Object.fromEntries(Object.entries(needs).map(([need, v]) => [need, Math.round(v * 10) / 10])) } }));
/**
 * We did something together: the bond grows by one, once a day for each kind. It never goes down.
 * @param {'stroke'|'call'|'feed'|'play'|'gift'} act @returns {{own: Own, up: number}|null} up: the level just reached, or -1
 */
export function warm(keep, id, act, day) {
  let up = -1;
  const own = put(keep, id, (o) => {
    const did = o.today.day === day ? o.today.did : [], bond = Math.min(100, o.life.bond + 1);
    if (did.includes(act)) return o;
    if (levelOf(bond) > levelOf(o.life.bond)) up = levelOf(bond);
    return { ...o, life: { ...o.life, bond }, today: { day, did: [...did, act] } };
  });
  return own && { own, up };
}
/** One more gift of a kind. @returns {Own|null} */
export const keepGift = (keep, id, kind) => (GIFT_KINDS.includes(kind)
  ? put(keep, id, (own) => ({ ...own, life: { ...own.life, gifts: own.life.gifts.map((n, i) => (GIFT_KINDS[i] === kind ? Math.min(MOST_GIFTS, n + 1) : n)) } })) : null);
/** @param {number} day the day the passport was last offered */
export const markOffered = (keep, id, day) => put(keep, id, (own) => ({ ...own, offered: day }));

/**
 * Bring in a cat from a passport, or a newer version of one of mine. It goes out. A cat I have keeps the higher revision,
 * and the higher bond and gifts. @returns {'added'|'updated'|'full'|'failed'}
 */
export function adopt(keep, { cat, life }) {
  const { cats } = keep.me(), own = cats.find((o) => o.cat.id === cat.id);
  if (!own && cats.length >= ROOM) return 'full';
  const added = { ...newOwn(cat, life ?? undefined), sent: true, saved: true };   // others may know it, and there is a picture of it
  const updated = own && {
    ...own, ...(cat.rev > own.cat.rev ? { cat, sent: true } : {}),
    life: life ? { bond: Math.max(life.bond, own.life.bond), gifts: own.life.gifts.map((n, i) => Math.max(n, life.gifts[i])) } : own.life,
  };
  if (!keep.saveMe({ cats: own ? cats.map((o) => (o === own ? updated : o)) : [...cats, added], out: cat.id })) return 'failed';
  return own ? 'updated' : 'added';
}

/** Let another of my cats out into the garden. */
export function letOut(keep, id) {
  const { cats } = keep.me();
  return cats.some((o) => o.cat.id === id) && keep.saveMe({ cats, out: id });
}

/** Take a visitor out of today's visits. */
export function sendHome(keep, id) {
  const visits = keep.visits();
  return keep.saveVisits({ ...visits, guests: visits.guests.filter((c) => c.id !== id) });
}

/** What waited today has been taken, or put back. */
export function take(keep) {
  const visits = keep.visits();
  return !!visits.waits && keep.saveVisits({ ...visits, waits: { ...visits.waits, done: true } });
}

/**
 * How far two cats are with each other. A day counts once, however often they meet.
 * @returns {{n: number, today: boolean}} n: which meeting it is, for meet(); today: they have had it already
 */
export function story(keep, myId, friendId, day) {
  const past = keep.friends().find((f) => f.cat.id === friendId)?.met[myId], today = past?.last === day;
  return { n: (past?.times ?? 0) + (today ? 0 : 1), today };
}

/** Whether a cat is still among the guests of that day. Another tab may have forgotten it, or be a day ahead. */
export function isHere(keep, id, day) {
  const visits = keep.visits();
  return visits.day === day && visits.guests.some((c) => c.id === id);
}

/** They have met today: `cat` is a friend, as it is now. The one not seen for the longest time makes room, but never one that a cat of mine takes after. @returns {boolean} whether it is stored */
export function befriend(keep, myId, cat, outcome, day) {
  const friends = keep.friends(), old = friends.find((f) => f.cat.id === cat.id), { n } = story(keep, myId, cat.id, day);
  const friend = { cat: old?.cat.rev > cat.rev ? old.cat : cat, first: old?.first ?? day, met: { ...old?.met, [myId]: { times: n, last: day, outcome } } };
  const seen = ({ met }) => Math.max(0, ...Object.values(met).map((m) => m.last));
  const all = [friend, ...friends.filter((f) => f !== old).sort((a, b) => seen(b) - seen(a))], kin = keep.me().cats.flatMap((own) => own.cat.parents ?? []);
  const others = all.filter((f) => !kin.includes(asParent(f.cat))), gone = others.slice(others.length - Math.max(0, all.length - FRIENDS));
  return keep.saveFriends(all.filter((f) => !gone.includes(f)));
}

/** As if they had never met. */
export function forget(keep, id) {
  return keep.saveFriends(keep.friends().filter((f) => f.cat.id !== id)) && sendHome(keep, id);
}

/** Everything the game knows, the gardens too. */
export function forgetAll(storage) {
  try {
    Array.from({ length: storage.length }, (_, i) => storage.key(i)).filter((key) => /^(kedi|next|garden-cat):/.test(key)).forEach((key) => storage.removeItem(key));
    return true;
  } catch { return false; }
}

/** Whether to offer a passport today: for a cat worth keeping that has none as it is now, and not again right after it was ignored. */
export const offerPassport = ({ changed, saved, offered }, day) => changed && !saved && (offered === null || offered === day || Math.abs(day - offered) >= OFFER_AGAIN);
