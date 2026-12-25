// Families: everyone this device knows, who takes after whom, and the kitten that comes when two cats have grown close.
// Nothing about them is stored: a cat carries whom it takes after, and a kitten is the same one until it is kept.

import { asParent } from '../travel/record.js';
import { isKitten } from '../travel/look.js';
import { kittenOf } from '../travel/kitten.js';
import { newOwn } from './store.js';
import { ROOM } from './mine.js';

/** @typedef {import('../travel/record.js').Cat} Cat */

const CLOSE = ['cuddle', 'play'];                        // a meeting that ends like this brings one

/** My cats, today's guests and friends, each once. @returns {Cat[]} */
export function known(keep) {
  const all = [...keep.me().cats.map((own) => own.cat), ...keep.visits().guests, ...keep.friends().map((f) => f.cat)];
  return all.filter((cat, i) => all.findIndex((c) => c.id === cat.id) === i);
}

/**
 * Whom a cat takes after, and who takes after it. One step each way, so families that strangers made up can't lead in circles.
 * @param {Cat} cat @param {Cat[]} cats from known() @returns {{above: (Cat|null)[], below: Cat[]}} null: one this device doesn't know
 */
export function family(cat, cats) {
  const me = asParent(cat), others = cats.filter((c) => c.id !== cat.id), above = [...new Set(cat.parents)].filter((id) => id && id !== me);
  return { above: above.map((id) => others.find((c) => asParent(c) === id) ?? null), below: me ? others.filter((c) => c.parents?.includes(me)) : [] };
}

/** Whether a kitten waits now: of my cat and a guest, both grown, who cuddled or played today. @param {Cat[]} present the guests in this garden: another tab may have let in more @returns {{kitten: Cat, other: Cat}|null} */
export function kittenHere(keep, myId, day, present) {
  const cats = keep.me().cats.map((own) => own.cat), mine = cats.find((c) => c.id === myId), visits = keep.visits(), friends = keep.friends();
  if (!mine || cats.length >= ROOM || isKitten(mine, day) || visits.day !== day) return null;
  for (const other of visits.guests.toReversed()) {
    const met = friends.find((f) => f.cat.id === other.id)?.met[myId];
    if (!present.some((c) => c.id === other.id) || met?.last !== day || !CLOSE.includes(met.outcome) || isKitten(other, day)) continue;
    const kitten = kittenOf(mine, other, day);
    if (!cats.some((c) => c.id === kitten.id)) return { kitten, other };
  }
  return null;
}

/** Keep it: it is one of my cats now, and the one that is out stays out. @returns {'added'|'full'|'failed'} added also when another tab did it */
export function keepToo(keep, kitten) {
  const { cats, out } = keep.me();
  if (cats.some((own) => own.cat.id === kitten.id)) return 'added';
  if (cats.length >= ROOM) return 'full';
  return keep.saveMe({ cats: [...cats, newOwn(kitten)], out }) ? 'added' : 'failed';
}
