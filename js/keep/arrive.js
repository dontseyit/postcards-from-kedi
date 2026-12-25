// Opening the page: read the link, and decide who is in the garden. A visit is stored at once, so a reload shows the same
// cats. A passport stores nothing: it asks first.

import { unpack, dayOf, PASSPORT } from '../travel/record.js';
import { newborn, firstKedi, birthday } from '../travel/newborn.js';
import { newOwn } from './store.js';
import { story } from './mine.js';
import { waiting } from '../mind/day.js';

const CAT_LINK = /^#\d{20}/, ROOM = 2;   // room for two guests

/**
 * @typedef {import('../travel/record.js').Cat} Cat
 * @typedef {{cat: Cat, life: {bond:number, gifts:number[]}|null}} Sent
 * @param {{hash:string, keep:ReturnType<import('./store.js').createKeep>, rnd:() => number, now:number}} o
 * @returns {{mine: Cat, guests: Cat[], owner: boolean, news: 'visit'|'friend'|'passport'|'unread'|'home'|null, waits: import('./store.js').Waits|null, saved: boolean, asked: Sent|null, known: Cat|null, newer: Sent|null, kind: number|null}}
 *   news 'friend': an old friend drops by, with nothing scanned. waits: the gift or the fallen pot that waits today.
 *   guests: last the one that has a story now, which is the newest after a scan. owner: mine is kept, not a kitten just met or a passport's cat. asked: the cat of a passport,
 *   which may be mine. known: the one of my own cats that the link is about. newer: a later version of it. asked and newer
 *   go to adopt() when the person says so. kind: that of the record in the link, if it could be read
 */
export function arrive({ hash, keep, rnd, now }) {
  const { cats: owned, out } = keep.me(), cats = owned.map((own) => own.cat), visits = keep.visits(), owner = cats.length > 0;
  const isLink = CAT_LINK.test(hash), sent = isLink ? unpack(hash) : null, kind = sent?.kind ?? null, day = dayOf(now), met = owner ? null : visits.kitten;
  const known = sent && [...cats, met].find((c) => c?.id === sent.cat.id), first = cats.find((c) => c.id === out) ?? cats[0];
  const today = day > visits.day ? [] : visits.guests.filter((g) => !cats.some((c) => c.id === g.id));
  /** Today's guests with the cat of the link as the newest: the later version, if it was here before. */
  const joined = () => {
    const before = today.find((c) => c.id === sent.cat.id);
    return [...today.filter((c) => c !== before), before?.rev > sent.cat.rev ? before : sent.cat].slice(-ROOM);
  };
  if (sent?.kind === PASSPORT && !known) {
    const { cat, life } = sent;
    return { mine: first ?? cat, guests: owner ? joined() : today.filter((c) => c.id !== cat.id), owner, news: 'passport', saved: true, asked: { cat, life }, known: null, newer: null, waits: null, kind };
  }
  const visit = sent && !known, stays = met && (met.parents || !visit);   // the white Kedi makes room for one that takes after the visitor
  const kitten = owner ? null : stays ? { ...met, born: birthday(day) } : visit ? newborn(rnd, day, sent.cat) : firstKedi(rnd, day), mine = first ?? kitten;
  /** One at a time: without a scan, a guest that mine hasn't met today has its turn. */
  const inTurn = [true, false].flatMap((done) => today.filter((c) => story(keep, mine.id, c.id, day).today === done));
  const waits = visits.waits?.day === day ? visits.waits : owner && !isLink && !today.length ? somethingWaits(keep, mine, day, now) : null;
  const friend = waits?.kind === 'friend' && !waits.done ? keep.friends().find((f) => f.cat.id === waits.id)?.cat : null, guests = visit ? joined() : friend ? [...inTurn, friend] : inTurn;
  if (friend) waits.done = true;
  return {
    mine, guests, owner, news: known ? 'home' : visit ? 'visit' : isLink ? 'unread' : friend ? 'friend' : null, saved: keep.saveVisits({ day, guests, kitten, waits }),
    waits: !visit && waits && !waits.done && waits.kind !== 'nothing' ? waits : null,
    kind, asked: null, known: known || null, newer: known && sent.cat.rev > known.rev ? { cat: sent.cat, life: sent.life } : null,
  };
}

/** Decided once a day, when you come back after some hours. */
function somethingWaits(keep, mine, day, now) {
  const { cats } = keep.me(), rest = cats.find((own) => own.cat.id === mine.id)?.rest;
  const friends = keep.friends().filter(({ cat }) => !cats.some((own) => own.cat.id === cat.id)).map(({ cat, met }) => ({ id: cat.id, last: Math.max(0, ...Object.values(met).map((m) => m.last)) })).filter(({ last }) => last !== day);
  const found = rest && waiting({ cat: mine, day, hours: (now - rest.at) / 3600e3, friends });
  return found && { day, ...found, done: false };
}

/**
 * Keep the kitten on the screen: it becomes my cat and goes out. It leaves the visits only once it is safely stored.
 * @returns {boolean} whether it is stored, also when another tab did it
 */
export function keepKitten(keep, kitten) {
  const { cats } = keep.me();
  if (!cats.some((own) => own.cat.id === kitten.id) && !keep.saveMe({ cats: [...cats, newOwn(kitten)], out: kitten.id })) return false;
  keep.saveVisits({ ...keep.visits(), kitten: null });
  return true;
}
