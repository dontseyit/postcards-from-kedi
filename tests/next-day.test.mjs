// A cat's day: what it does hour by hour, what it did while you were away, and how it is when you return. Run with
// node tests/run.mjs.

import assert from 'node:assert/strict';
import { hourOf, whileAway, needsNow, shown, waiting, DOINGS } from '../next/js/mind/day.js';
import { dayOf } from '../next/js/travel/record.js';
import { fromJSON, NEEDS_DEFAULT, GIFT_KINDS } from '../js/world/format.js';
import STARTERS from '../js/content/starters.js';
import { createSim } from '../next/js/sim/sim.js';
import { SAMPLES } from '../next/js/travel/samples.js';

const [KEDI, , DUMAN, ZEYTIN] = SAMPLES, HOUR = 3600e3, GARDEN = { hasWater: true, hasFood: true };
const EVENING = new Date(2026, 11, 24, 18, 20).getTime(), DAYS = 400;
const hours = (cat) => Array.from({ length: DAYS * 24 }, (_, i) => ({ hour: i % 24, ...hourOf(cat, Math.floor(i / 24), i % 24) }));
const share = (cat, what) => hours(cat).filter((h) => h.what === what).length / (DAYS * 24);
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const RESTED = { energy: 60, hunger: 40, thirst: 30, fun: 55, love: 50 };

export default [
  ['the same hour is always the same, and days differ', () => {
    const day = (d) => Array.from({ length: 24 }, (_, h) => hourOf(KEDI, d, h));
    assert.deepEqual(day(300), day(300));
    assert.notDeepEqual(day(300), day(301));
    for (const { what, level } of day(300)) { assert.ok(what in DOINGS, what); assert.ok(Number.isInteger(level) && level >= 0 && level <= 7, level); }
  }],
  ['cats sleep, and dawn and dusk are lively', () => {
    for (const cat of SAMPLES) {
      const nap = share(cat, 'nap'), at = (...list) => mean(hours(cat).filter((h) => list.includes(h.hour)).map((h) => h.level));
      assert.ok(nap >= 0.2 && nap <= 0.4, `${cat.name} naps ${nap}`);
      const [dawn, dusk, noon, night] = [at(6, 7, 8), at(18, 19, 20), at(11, 12, 13, 14, 15), at(0, 1, 2, 3, 4)];
      assert.ok(Math.min(dawn, dusk) > Math.max(noon, night) + 1, [cat.name, dawn, dusk, noon, night].join(' '));
    }
  }],
  ['its nature shows in its days', () => {
    assert.ok(share(ZEYTIN, 'dash') > 0.05 && share(ZEYTIN, 'dash') >= 5 * share(DUMAN, 'dash'));
    assert.ok(share(DUMAN, 'hide') > 0.05 && share(DUMAN, 'hide') >= 5 * share(ZEYTIN, 'hide'));
  }],
  ['what happened while you were away', () => {
    assert.deepEqual(whileAway(KEDI, EVENING - 29 * 60e3, EVENING), []);
    for (const cat of SAMPLES) for (const away of [0.6, 2, 9, 30, 500]) {
      const from = EVENING - away * HOUR, list = whileAway(cat, from, EVENING);
      assert.ok(list.length >= 1 && list.length <= 3, `${away} hours: ${list.length}`);
      assert.equal(new Set(list.map((x) => x.what)).size, list.length, 'nothing twice');
      list.forEach(({ at, what }, i) => {
        assert.ok(at >= Math.max(from, EVENING - 24 * HOUR) && at <= EVENING, `${away} hours`);
        assert.ok(!i || at > list[i - 1].at, 'in order');
        assert.equal(hourOf(cat, dayOf(at), new Date(at).getHours()).what, what, 'the same as the chart says');
      });
      assert.deepEqual(whileAway(cat, from, EVENING), list);
    }
  }],
  ['what waits: one thing at most, and not at once', () => {
    const friends = SAMPLES.slice(1).map((cat, i) => ({ id: cat.id, last: 10 + i })), kinds = (list) => {
      const found = Array.from({ length: DAYS }, (_, day) => waiting({ cat: KEDI, day, hours: 9, friends: list }));
      return Object.fromEntries(['gift', 'fallen', 'friend', 'nothing'].map((kind) => [kind, found.filter((w) => w.kind === kind).length / DAYS]));
    };
    assert.equal(waiting({ cat: KEDI, day: 5, hours: 3.9, friends }), null);
    const all = kinds(friends), none = kinds([]);
    assert.ok(all.gift > 0.3 && all.fallen > 0.08 && all.friend > 0.2 && all.nothing >= 0.1 && all.nothing <= 0.25, JSON.stringify(all));
    assert.ok(!none.friend && none.gift > 0.4 && none.nothing >= 0.1 && none.nothing <= 0.25, JSON.stringify(none));
    const gifts = new Set(Array.from({ length: DAYS }, (_, day) => waiting({ cat: KEDI, day, hours: 9, friends: [] })?.gift).filter(Boolean));
    assert.deepEqual([...gifts].sort(), [...GIFT_KINDS].sort());
  }],
  ['the friend who drops by is one you have not seen for long', () => {
    const friends = Array.from({ length: 12 }, (_, i) => ({ id: 100 + i, last: 50 - i })), came = new Set(Array.from({ length: DAYS }, (_, day) => waiting({ cat: KEDI, day, hours: 9, friends })?.id).filter(Boolean));
    assert.deepEqual([...came].sort(), [107, 108, 109, 110, 111]);
  }],
  ['a clock that went back', () => {
    assert.deepEqual(whileAway(KEDI, EVENING + 5 * HOUR, EVENING), []);
    assert.deepEqual(needsNow(KEDI, { at: EVENING + 5 * HOUR, needs: RESTED }, EVENING, GARDEN), RESTED);
  }],
  ['how it is when you return', () => {
    for (const cat of SAMPLES) for (const away of [1, 8, 500]) for (const garden of [GARDEN, { hasWater: false, hasFood: false }]) {
      const needs = needsNow(cat, { at: EVENING - away * HOUR, needs: RESTED }, EVENING, garden);
      assert.ok(needs.fun >= 30 && needs.love >= 30, JSON.stringify(needs));
      for (const [need, steps] of Object.entries(shown(needs))) assert.ok(Number.isInteger(steps) && steps >= 2 && steps <= 7, `${need} ${steps}`);
    }
    assert.deepEqual(needsNow(KEDI, { at: EVENING - 500 * HOUR, needs: RESTED }, EVENING, GARDEN), needsNow(KEDI, { at: EVENING - 9 * HOUR, needs: RESTED }, EVENING, GARDEN), 'longer than a night makes no difference');
    assert.deepEqual(needsNow(KEDI, null, EVENING, GARDEN), NEEDS_DEFAULT);
    assert.equal(RESTED.energy, 60, 'what was saved is not changed');
  }],
  ['a garden starts with them, and nobody gets bored for good', () => {
    const start = { energy: 70, hunger: 10, thirst: 10, fun: 31, love: 30.5 };
    const sim = createSim(fromJSON(STARTERS[0]), [{ cat: ZEYTIN, role: 'mine' }], { now: () => EVENING, needs: start });
    assert.deepEqual(sim.needs(), start);
    let low = 100;
    for (let t = 0; t < 180; t += 0.5) { sim.update(0.5); low = Math.min(low, sim.needs().fun, sim.needs().love); }
    assert.equal(low, 30);
    assert.equal(start.fun, 31, 'its own copy');
  }],
  ['four needs are shown', () => {
    assert.deepEqual(shown({ energy: 100, hunger: 0, thirst: 0, fun: 100, love: 100 }), { food: 7, play: 7, rest: 7, company: 7 });
    assert.deepEqual(shown({ energy: 0, hunger: 0, thirst: 100, fun: 0, love: 40 }), { food: 2, play: 2, rest: 2, company: 4 });
  }],
];
