// Heights, ways around water, and things a cat can use. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { reach, route } from '../next/js/sim/nav.js';
import * as copy from '../next/js/sim/creatures.js';
import STARTERS from '../js/content/starters.js';
import { fromJSON } from '../js/world/format.js';
import { isOpenIdx, catActor } from '../js/world/query.js';
import { bfs } from '../js/core/grid.js';
import { mulberry32 } from '../js/core/rng.js';
import * as live from '../js/sim/nav.js';
import * as creatures from '../js/sim/creatures.js';

/** Ground drawn with text: a digit is a level, # a wall, ~ water, and . is flat. near: what a tile beside water costs. */
function ground(rows, near = 1) {
  const w = rows[0].length, h = rows.length, at = (x, y) => rows[y]?.[x], sides = (i) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => at(i % w + dx, Math.floor(i / w) + dy));
  const tile = (i) => at(i % w, Math.floor(i / w)), wet = (i) => tile(i) !== '~' && sides(i).includes('~');
  return { w, h, open: (i) => !'#~'.includes(tile(i)), level: (i) => Number(tile(i)) || 0, cost: (i) => (wet(i) ? near : 1), wet };
}
const gardenOf = (file, heights = {}) => {
  const world = fromJSON(file), { width: w, height: h } = world;
  return { world, w, h, open: (i) => isOpenIdx(world, i), level: (i) => heights[`${i % w},${Math.floor(i / w)}`] ?? 0, cost: () => 1 };
};
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];
/** The tiles under a way, in order, looked at every 0.05 tiles. */
function tilesOf({ w }, x, y, points) {
  const out = [];
  for (const [tx, ty] of points) {
    const n = Math.max(1, Math.ceil(Math.hypot(tx - x, ty - y) / 0.05));
    for (let k = 0; k <= n; k++) { const i = Math.floor(y + (ty - y) * k / n) * w + Math.floor(x + (tx - x) * k / n); if (out.at(-1) !== i) out.push(i); }
    [x, y] = [tx, ty];
  }
  return out;
}

export default [
  ['nothing changes on flat ground', () => STARTERS.forEach((file) => {
    const g = gardenOf(file), rnd = mulberry32(4), { width: w, height: h } = g.world, cat = catActor(g.world);
    const free = bfs(w, h, cat.y * w + cat.x, g.open).order;
    for (let k = 0; k < 500; k++) {
      const from = pick(rnd, free), to = Math.floor(rnd() * w * h), x = from % w + rnd(), y = Math.floor(from / w) + rnd();
      assert.deepEqual(route(g, x, y, to), live.route(w, h, g.open, x, y, to), `${file.meta.name}: ${from} to ${to}`);
      if (k % 10) continue;
      const { dist, order } = bfs(w, h, from, g.open);
      assert.deepEqual(reach(g, from), { dist, order });
    }
  })],
  ['a shelf needs a crate beside it', () => {
    const shelf = (rows) => { const g = ground(rows), i = rows.join('').indexOf('2'); return [reach(g, 0).dist[i], route(g, 0.5, 0.5, i)?.length ?? null]; };
    assert.deepEqual(shelf(['.....', '..2..', '.....']), [-1, null], 'alone');
    const [steps, points] = shelf(['.....', '..21.', '.....']);
    assert.ok(steps === 5 && points >= 2, 'beside a crate');
    assert.deepEqual(shelf(['...1.', '..2..', '.....']), [-1, null], 'the crate at a corner');
  }],
  ['no shortcut through a height', () => {
    const g = gardenOf(STARTERS[0], { '9,7': 1, '8,7': 2, '7,7': 2 }), rnd = mulberry32(5), { order } = reach(g, 9 + 8 * g.w);
    const near = order.filter((i) => Math.abs(i % g.w - 8) <= 4 && Math.abs(Math.floor(i / g.w) - 7) <= 4);
    let climbs = 0;
    for (let k = 0; k < 200; k++) {
      const from = pick(rnd, near), to = k % 4 ? pick(rnd, near) : 8 + 7 * g.w, x = from % g.w + 0.5, y = Math.floor(from / g.w) + 0.5;
      tilesOf(g, x, y, route(g, x, y, to)).forEach((i, n, all) => {
        const before = all[n - 1] ?? i, step = Math.abs(i % g.w - before % g.w) + Math.abs(Math.floor(i / g.w) - Math.floor(before / g.w)), up = Math.abs(g.level(i) - g.level(before));
        assert.ok(g.open(i) && up <= 1 && (!up || step === 1), `from ${from} to ${to}: ${before} to ${i}`);
        climbs += up;
      });
    }
    assert.ok(climbs > 50, `${climbs}`);
  }],
  ['around the pond', () => {
    const rows = ['...............', '...............', '...............', '......~~~......', '......~~~......', '......~~~......', '...............', '...............', '...............'];
    const way = (near, y) => { const g = ground(rows, near); return tilesOf(g, 2.5, y + 0.5, route(g, 2.5, y + 0.5, y * g.w + 12)); };
    const wet = ground(rows).wet;
    for (const y of [2, 3, 4, 5, 6]) {
      assert.ok(!way(2.5, y).some(wet), `row ${y}: a careful cat keeps off`);
      assert.deepEqual(way(1, y), tilesOf(ground(rows), 2.5, y + 0.5, live.route(15, 9, ground(rows).open, 2.5, y + 0.5, y * 15 + 12)), `row ${y}: a curious one goes straight`);
    }
    assert.ok(way(1, 2).some(wet), 'which leads along the water');
    const shore = ground(rows, 2.5);
    assert.ok(route(shore, 2.5, 4.5, 4 * 15 + 5), 'and the shore itself can be reached');
  }],
  ['creatures are the same', () => STARTERS.forEach((file) => {
    const places = ({ createCreatures, habitatFields, stepCreatures }) => {
      const world = fromJSON(file), rnd = mulberry32(9), list = createCreatures(world, rnd), hab = habitatFields(world), a = catActor(world), said = [];
      const host = { world, rnd, hab, open: (i) => isOpenIdx(world, i), catScared: () => false, scare: (c) => said.push(['scare', c.sprite]), say: (...s) => said.push(s) };
      for (let k = 0; k < 3000; k++) { host.cat = k % 1000 < 100 ? null : { x: a.x + Math.floor(k / 300) % 3, y: a.y }; stepCreatures(host, list, 0.1); }
      return { said, list };
    };
    const now = places(copy);
    assert.deepEqual(now, places(creatures));
    assert.ok(now.list.length > 0, file.meta.name);
  })],
];
