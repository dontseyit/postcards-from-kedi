// Opening the page: read the link, and decide who is in the garden. It is stored at once, so a reload shows the same cats.

import { unpack, dayOf } from '../travel/record.js';
import { newborn } from '../travel/newborn.js';
import { newOwn } from './store.js';

const CAT_LINK = /^#\d{20}/, ROOM = 2;   // room for two guests

/**
 * @param {{hash:string, keep:ReturnType<import('./store.js').createKeep>, rnd:() => number, now:number}} o
 * @returns {{mine: import('../travel/record.js').Cat, guests: import('../travel/record.js').Cat[], owner: boolean,
 *   news: 'visit'|'unread'|'home'|null, saved: boolean}} guests: the newest last. owner: mine is kept, not a kitten just met
 */
export function arrive({ hash, keep, rnd, now }) {
  const day = dayOf(now), { cats: owned, out } = keep.me(), cats = owned.map((own) => own.cat), visits = keep.visits(), owner = cats.length > 0;
  const visitor = CAT_LINK.test(hash) ? unpack(hash)?.cat : null;   // undefined: a cat link that can't be read
  let guests = day > visits.day ? [] : visits.guests, news = visitor === undefined ? 'unread' : null;
  const kitten = owner ? null : visits.kitten ?? newborn(rnd, day, visitor ?? null);
  if (visitor) {
    if ([...cats, kitten].some((c) => c?.id === visitor.id)) news = 'home';
    else {
      const before = guests.find((c) => c.id === visitor.id);
      guests = [...guests.filter((c) => c !== before), before?.rev > visitor.rev ? before : visitor].slice(-ROOM);
      news = 'visit';
    }
  }
  return { mine: cats.find((c) => c.id === out) ?? cats[0] ?? kitten, guests, owner, news, saved: keep.saveVisits({ day, guests, kitten }) };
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
