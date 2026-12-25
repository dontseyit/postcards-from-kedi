// Heights, ways around water, and things a cat can use. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { route } from '../next/js/sim/nav.js';
import { createCreatures, habitatFields, stepCreatures } from '../next/js/sim/creatures.js';
import { THINGS, thingsOf } from '../next/js/mind/things.js';
import { garden, walled, NIGHT, BONCUK, DUMAN } from './tools/garden.mjs';
import { tellings } from './tools/strip.mjs';
import STARTERS from '../js/content/starters.js';
import { SAMPLES } from '../next/js/travel/samples.js';
import { fromJSON } from '../js/world/format.js';
import { isOpenIdx, catActor } from '../js/world/query.js';
import { bfs } from '../js/core/grid.js';
import { mulberry32 } from '../js/core/rng.js';
import { fnv } from './tools/png.mjs';

/** Ground drawn with text: a digit is a level, # a wall, ~ water, and . is flat. near: what a tile beside water costs. */
function ground(rows, near = 1) {
  const w = rows[0].length, h = rows.length, at = (x, y) => rows[y]?.[x], sides = (i) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => at(i % w + dx, Math.floor(i / w) + dy));
  const tile = (i) => at(i % w, Math.floor(i / w)), wet = (i) => tile(i) !== '~' && sides(i).includes('~');
  return { w, h, open: (i) => !'#~'.includes(tile(i)), level: (i) => Number(tile(i)) || 0, cost: (i) => (wet(i) ? near : 1), wet };
}
/** A hash of anything made of plain data, its numbers to a thousandth. */
const hashOf = (data) => fnv(Buffer.from(JSON.stringify(data, (_, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v))));
/** In each garden, 200 ways over flat ground and five minutes of its creatures, as they were in the first game. */
const WAYS = ['708b899e', '49c3c40b', 'a4596502'], CREATURES = ['7fe95b9d', 'c0e8ecb5', '71f423c3'];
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
  ['nothing changes on flat ground', () => assert.deepEqual(STARTERS.map((file) => {
    const g = gardenOf(file), rnd = mulberry32(4), { width: w, height: h } = g.world, cat = catActor(g.world);
    const free = bfs(w, h, cat.y * w + cat.x, g.open).order;
    return hashOf(Array.from({ length: 200 }, () => { const from = pick(rnd, free), to = Math.floor(rnd() * w * h), x = from % w + rnd(), y = Math.floor(from / w) + rnd(); return route(g, x, y, to); }));
  }), WAYS)],
  ['no shortcut through a height', () => {
    const g = gardenOf(STARTERS[0], { '9,7': 1, '8,7': 1 }), rnd = mulberry32(5), { order } = bfs(g.w, g.h, 9 + 8 * g.w, g.open);
    const near = order.filter((i) => Math.abs(i % g.w - 8) <= 4 && Math.abs(Math.floor(i / g.w) - 7) <= 4);
    let climbs = 0;
    for (let k = 0; k < 200; k++) {
      const from = pick(rnd, near), to = k % 4 ? pick(rnd, near) : 8 + 7 * g.w, x = from % g.w + 0.5, y = Math.floor(from / g.w) + 0.5;
      tilesOf(g, x, y, route(g, x, y, to)).forEach((i, n, all) => {
        const before = all[n - 1] ?? i, step = Math.abs(i % g.w - before % g.w) + Math.abs(Math.floor(i / g.w) - Math.floor(before / g.w)), up = Math.abs(g.level(i) - g.level(before));
        assert.ok(g.open(i) && (!up || step === 1), `from ${from} to ${to}: ${before} to ${i}`);
        climbs += up;
      });
    }
    assert.ok(climbs > 50, `${climbs}`);
  }],
  ['around the pond', () => {
    const rows = ['...............', '...............', '...............', '......~~~......', '......~~~......', '......~~~......', '...............', '...............', '...............'];
    const way = (near, y) => { const g = ground(rows, near); return tilesOf(g, 2.5, y + 0.5, route(g, 2.5, y + 0.5, y * g.w + 12)); };
    const wet = ground(rows).wet, STRAIGHT = [[32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42], [47, 48, 49, 34, 35, 36, 37, 38, 39, 40, 56, 57], [62, 63, 48, 49, 34, 35, 36, 37, 38, 39, 40, 56, 72], [77, 78, 79, 94, 95, 96, 97, 98, 99, 100, 101, 86, 87], [92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102]];   // as in the first game
    for (const y of [2, 3, 4, 5, 6]) {
      assert.ok(!way(2.5, y).some(wet), `row ${y}: a careful cat keeps off`);
      assert.deepEqual(way(1, y), STRAIGHT[y - 2], `row ${y}: a curious one goes straight`);
    }
    assert.ok(way(1, 2).some(wet), 'which leads along the water');
    const shore = ground(rows, 2.5);
    assert.ok(route(shore, 2.5, 4.5, 4 * 15 + 5), 'and the shore itself can be reached');
  }],
  ['creatures are the same', () => assert.deepEqual(STARTERS.map((file) => {
    const world = fromJSON(file), rnd = mulberry32(9), list = createCreatures(world, rnd), hab = habitatFields(world), a = catActor(world), said = [];
    const host = { world, rnd, hab, open: (i) => isOpenIdx(world, i), catScared: () => false, scare: (c) => said.push(['scare', c.sprite]), say: (...s) => said.push(s) };
    for (let k = 0; k < 3000; k++) { host.cat = k % 1000 < 100 ? null : { x: a.x + Math.floor(k / 300) % 3, y: a.y }; stepCreatures(host, list, 0.1); }
    assert.ok(list.length > 0, file.meta.name);
    return hashOf({ said, list: list.map(({ from, ...c }) => c) });
  }), CREATURES)],
  ['only things of the outdoors, and they fit', () => STARTERS.forEach((file, style) => {
    const world = fromJSON(file), things = thingsOf(style), { width: w, height: h } = world, at = ({ x, y }) => y * w + x, open = (i) => isOpenIdx(world, i), a = catActor(world);
    assert.deepEqual(things.map((t) => t.kind).sort(), ['pot', 'rock', 'stump', 'yarn'], file.meta.name);
    const heights = Object.fromEntries(things.filter((t) => THINGS[t.kind].level).map((t) => [at(t), THINGS[t.kind].level])), pot = at(things.find((t) => t.kind === 'pot'));
    things.forEach((t) => assert.ok(open(at(t)), `${file.meta.name}: ${t.kind}`));
    assert.equal(pot, at(things.find((t) => t.kind === 'stump')), 'the pot stands on the stump');
    const from = bfs(w, h, at(a), (i) => open(i) && !heights[i]).order.find((i) => open(i) && !heights[i]);
    const { dist } = bfs(w, h, from, (i) => open(i) && i !== pot);
    assert.ok([pot - 1, pot + 1].some((i) => dist[i] > 0 && heights[i]), 'and can be reached from the rock beside it');
    bfs(w, h, from, open).order.forEach((i) => assert.ok(i === pot || dist[i] >= 0, `${file.meta.name}: ${i % w},${Math.floor(i / w)} is cut off`));
  })],
  ['it falls and comes back', () => {
    const kinds = (g) => g.sim.state.things.map((t) => t.kind).sort().join(), find = (g, kind) => g.sim.state.things.find((t) => t.kind === kind);
    const pusher = { habit: 0, traits: { curious: 0, lively: 7, bold: 4, friendly: 4, bossy: 7 } };
    for (const style of [0, 1, 2]) for (const how of ['tap', 'tidy', 'morning', 'a day later']) {
      let now = NIGHT;
      const g = garden([], { world: fromJSON(STARTERS[style]), mine: pusher, now: () => now }), before = structuredClone(g.sim.state.things), pot = find(g, 'pot');
      assert.equal(pot.level, 1);
      for (let k = 0; k < 60 && !find(g, 'fallen'); k++) g.run(10);
      g.run(1);
      const down = find(g, 'fallen');
      assert.ok(down && !find(g, 'pot') && down.level === 0, `garden ${style}: ${kinds(g)}`);
      assert.ok(Math.abs(down.x - pot.x) + Math.abs(down.y - pot.y) <= 2 && isOpenIdx(g.world, down.y * g.world.width + down.x) && !before.some((t) => t.x === down.x && t.y === down.y), JSON.stringify(down));
      if (how === 'tap') { g.sim.touch(down.x + 2.6, down.y + 0.5); assert.ok(find(g, 'fallen'), 'too far off'); g.sim.touch(down.x + 1.4, down.y + 0.5); }
      if (how === 'tidy') { assert.equal(g.sim.tidy(), true); assert.equal(g.sim.tidy(), false); }
      if (how === 'morning') now = NIGHT + 11 * 3600e3;
      if (how === 'a day later') now = NIGHT + 24 * 3600e3;   // the same hour: a tab that slept through the morning
      g.run(0.5);
      const back = find(g, 'pot');
      assert.ok(back && !find(g, 'fallen') && back.x === pot.x && back.y === pot.y && back.level === 1, `${how}: ${kinds(g)}`);
    }
  }],
  ['who pushes the pot off', () => {
    const falls = (mine) => Array.from({ length: 40 }, (_, seed) => {
      const g = garden([], { seed, mine: { ...mine, traits: { curious: 4, lively: 4, bold: 4, friendly: 4, bossy: 4, ...mine.traits } } });
      for (let k = 0; k < 600; k++) { g.run(1); if (g.sim.state.things.some((t) => t.kind === 'fallen')) return k; }
      return null;
    }).filter((t) => t !== null).sort((a, b) => a - b);
    const bossy = falls({ habit: 8, traits: { bossy: 7, lively: 6 } }), meek = falls({ habit: 8, traits: { bossy: 0, lively: 1 } }), habit = falls({ habit: 0 });
    assert.ok(bossy.length >= 30 && bossy[bossy.length >> 1] > 45, `bossy and lively: ${bossy.length} of 40, median ${bossy[bossy.length >> 1]} s`);
    assert.equal(meek.length, 0, 'meek and calm');
    assert.ok(habit.length >= 35, `its habit: ${habit.length} of 40`);
  }],
  ['fish and yarn', () => {
    for (const file of STARTERS) for (const guests of [[], [BONCUK], [SAMPLES[3], DUMAN]]) for (const seed of [1, 2]) {
      const g = garden(guests, { world: fromJSON(file), seed }), where = `${file.meta.name}, ${guests.length} guests, seed ${seed}`, W = g.world.width;
      const fish = () => g.sim.state.things.find((t) => t.kind === 'fish') ?? g.sim.state.cats.find((c) => c.holds === 'fish');
      g.run(guests.length ? 40 : 5);
      const at = (c) => Math.floor(c.y) * W + Math.floor(c.x), steps = (t) => bfs(W, g.world.height, at(g.sim.state.cats[0]), (i) => isOpenIdx(g.world, i)).dist[at(t)];
      assert.equal(g.sim.feed(), 'here', where);
      assert.ok(fish() && steps(fish()) <= 4, where);   // 3, and the cat may have taken a step since the picture
      assert.equal(g.sim.feed(), 'already', where);
      let k = 0;
      while (fish() && k++ < 60) g.run(1);
      assert.ok(!fish(), `${where}: still there after a minute`);
      const answer = g.sim.play();
      assert.ok(['here', 'already'].includes(answer) && g.sim.play() === 'already', `${where}: ${answer}`);
      assert.equal(g.sim.state.things.filter((t) => t.kind === 'yarn').length + g.sim.state.cats.filter((c) => c.holds === 'yarn').length, 1, 'there is one ball of yarn');
      g.run(20);
      assert.ok(g.sim.state.things.some((t) => t.kind === 'yarn'), where);
    }
    const g = garden([], walled());
    assert.deepEqual([g.sim.feed(), g.sim.play(), g.sim.state.things.length], ['nowhere', 'nowhere', 0]);
  }],
  ['fed while asleep: it wakes for a fish', () => {
    const g = garden([], { now: NIGHT });
    let k = 0;
    while (!g.sim.state.cats[0].marks.includes('zzz') && k++ < 1200) g.run(1);
    g.run(5); assert.equal(g.sim.feed(), 'here'); g.run(20);
    assert.ok(!g.sim.state.things.some((t) => t.kind === 'fish'));
  }],
  ['the first habits', () => STARTERS.forEach((file) => [0, 1, 2].forEach((habit) => {
    const guest = { ...DUMAN, habit, traits: { curious: 4, lively: 4, bold: 4, friendly: 4, bossy: 4 } }; let shown = 0, leaves = 0;
    for (let seed = 0; seed < 20; seed++) {
      const g = garden([guest], { world: fromJSON(file), seed });
      g.sim.on('did', (e) => { if (e.what === 'habit') shown++; });
      g.run(30);
      if (g.sim.state.things.some((t) => t.kind === 'leaf')) leaves++;
    }
    assert.ok(shown >= 18, `${file.meta.name}, habit ${habit}: ${shown} of 20`);
    if (habit === 2) assert.ok(leaves >= 18, `${file.meta.name}: ${leaves} leaves`);
  }))],
  ['a line by the owner, or else the word', () => {
    const g = garden([], { mine: { habit: 0 } });
    g.run(600);
    const may = tellings('use.knock', { name: 'Kedi' }, 'Kedi: pushing the flowerpot off');
    assert.ok(g.said.some((s) => may.includes(s.text)), g.said.map((s) => s.text).join(' / '));
  }],
];
