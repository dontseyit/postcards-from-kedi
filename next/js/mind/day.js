// A cat's day, hour by hour: one pure function of the cat and the date. The chart of the day and the log of what happened
// while you were away both read it, so they agree, and none of it is stored. Below it, how a cat is when you come back.
// Coming back late never costs it anything.

import { AWAY, BOND } from '../../../js/sim/cat/tuning.js';
import { catchUp } from '../../../js/sim/cat/needs.js';
import { NEEDS_DEFAULT, GIFT_KINDS } from '../../../js/world/format.js';
import { oldTraits } from './visit.js';

const HOUR = 3600e3, LINES = 3;
/** ms. Away for less than this, nothing is told. */
export const MISSED = 30 * 60e3;
/** Being with nobody and doing nothing never makes a cat unhappier than this. */
export const FLOOR = 30;

/** How awake cats are, by the hour: up at dawn and dusk. */
const RHYTHM = [1, 1, 0, 0, 1, 3, 6, 7, 5, 4, 3, 2, 2, 1, 1, 2, 3, 5, 6, 7, 6, 4, 3, 2], ASLEEP = 1;
/** what → [the word for it, how much a cat with these traits is drawn to it] */
export const DOINGS = {
  nap: ['Napping', () => 0], eat: ['Eating', () => 1.2], drink: ['Drinking', () => 1], groom: ['Grooming', () => 0.8],
  watch: ['Watching', (t) => 0.4 + t.curious / 7], explore: ['Exploring', (t) => 0.3 + t.curious / 5], dash: ['Zoomies', (t) => (t.lively / 7) ** 2 * 1.4],
  climb: ['Climbing', (t) => t.bold / 8], hide: ['Hiding', (t) => (1 - t.bold / 7) ** 2], loaf: ['Loafing', (t) => 1 - t.lively / 7],
};

/** Two whole numbers, well mixed, as one from 0 to 1. */
export function dice(a, b) {
  let h = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 0x7f4a7c15, 1597334677);
  h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

/** One of these by their weights. @param {[string, number][]} list @param {number} chance 0 to 1 */
export function pick(list, chance) {
  let rest = chance * list.reduce((sum, [, weight]) => sum + weight, 0);
  return (list.find(([, weight]) => (rest -= weight) < 0) ?? list.at(-1))[0];
}

/** @param {number} day from dayOf() @param {number} hour 0 to 23 @returns {{what: string, level: number}} level: how lively that hour is, 0 to 7 */
export function hourOf(cat, day, hour) {
  const at = day * 24 + hour, level = Math.max(0, Math.min(7, Math.round(RHYTHM[hour] * (0.7 + cat.traits.lively / 12) + (dice(cat.id, at) - 0.5) * 2.4)));
  if (level <= ASLEEP) return { what: 'nap', level };
  return { what: pick(Object.entries(DOINGS).map(([what, [, wants]]) => [what, wants(cat.traits)]), dice(cat.id ^ 0x5bd1e995, at)), level };
}

/** The local day and hour of a time, as hourOf wants them; days as in dayOf(). */
function clockOf(ms) {
  const d = new Date(ms);
  return [Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 0, 1)) / 864e5), d.getHours()];
}

/** The liveliest hours between two times, none twice, from the last day at most. @returns {{at: number, what: string}[]} in order */
export function whileAway(cat, from, to) {
  if (!(to - from >= MISSED)) return [];
  const first = Math.max(from, to - 24 * HOUR), hours = [];
  for (let start = new Date(first).setMinutes(0, 0, 0); start < to; start += HOUR) {
    const early = Math.max(first, start), late = Math.min(to, start + HOUR), [day, hour] = clockOf(early), { what, level } = hourOf(cat, day, hour);
    hours.push({ at: Math.floor(early + (late - early) * dice(cat.id, start / 60e3)), what, level });
  }
  const told = hours.sort((a, b) => b.level - a.level).filter((h, i) => hours.findIndex((o) => o.what === h.what) === i).slice(0, LINES);
  return told.sort((a, b) => a.at - b.at).map(({ at, what }) => ({ at, what }));
}

const WAITS_AFTER = 4, OLDEST = 5;                       // hours away; how many of the friends not seen for longest may drop by
/** How often each thing waits, out of 100: with friends who could come, and without. */
const WAITS = [[['friend', 30], ['gift', 40], ['fallen', 15], ['nothing', 15]], [['gift', 55], ['fallen', 25], ['nothing', 20]]];
/**
 * The one small thing that waits for you that day. The cat and the day decide, so asking again gives the same.
 * @param {{cat: object, day: number, hours: number, friends: {id: number, last: number}[]}} o hours: how long you were away; friends: those not met today, last: the day they were
 * @returns {{kind: 'gift', gift: string}|{kind: 'fallen'}|{kind: 'friend', id: number}|{kind: 'nothing'}|null} null: too early to say
 */
export function waiting({ cat, day, hours, friends }) {
  if (!(hours >= WAITS_AFTER)) return null;
  const one = (list, n) => list[Math.floor(dice(cat.id ^ n, day) * list.length)], kind = pick(WAITS[friends.length ? 0 : 1], dice(cat.id ^ 0x1b873593, day));
  if (kind === 'gift') return { kind, gift: one(GIFT_KINDS, 0x3c6ef372) };
  if (kind === 'friend') return { kind, id: one([...friends].sort((a, b) => a.last - b.last).slice(0, OLDEST), 0x510e527f).id };
  return { kind };
}

/** @typedef {{energy: number, hunger: number, thirst: number, fun: number, love: number}} Needs 0 to 100, as the live game's behaviours read them */
/**
 * How a cat is now that was left like this. It has slept, eaten and drunk as the hours and the garden allowed.
 * @param {{at: number, needs: Needs}|null} rest @returns {Needs}
 */
export function needsNow(cat, rest, now, { hasWater, hasFood }) {
  if (!rest) return { ...NEEDS_DEFAULT };
  const needs = { ...rest.needs }, seconds = Math.min(AWAY.cap, Math.max(0, (now - rest.at) / 1000));
  catchUp(needs, seconds, { traits: oldTraits(cat), hasWater, hasFood, bowl: Infinity, startMs: now - seconds * 1000 });
  return comfortable(needs);
}

/** In place. */
export function comfortable(needs) {
  needs.fun = Math.max(FLOOR, needs.fun); needs.love = Math.max(FLOOR, needs.love);
  return needs;
}

/** How close the two of you are, by the bond: 0 to 3, the entries of BOND. */
export const levelOf = (bond) => BOND.findLastIndex(({ at }) => bond >= at);

/** The four needs as the page shows them, in steps from 2 to 7. */
export function shown({ energy, hunger, thirst, fun, love }) {
  const steps = (v) => 2 + Math.round(v / 20);
  return { food: steps(100 - Math.max(hunger, thirst)), play: steps(fun), rest: steps(energy), company: steps(love) };
}
