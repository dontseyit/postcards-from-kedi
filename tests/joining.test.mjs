// A kitten comes into a garden that is running, and sits down between the two it takes after. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { garden, walled, sound } from './tools/garden.mjs';
import { SAMPLES } from './samples.js';
import { kittenOf } from '../js/travel/kitten.js';
import { thingsOf } from '../js/mind/things.js';
import STARTERS from '../js/content/starters.js';
import { fromJSON } from '../js/world/format.js';

/** Mine, the guests, and a kitten of mine and the newest guest, which comes when their meeting is over, or somewhat later, in the middle of anything, when they have met before. */
function withKitten({ style = 0, seed = 1, guests = [SAMPLES[(seed + 1) % 5]], other = guests.at(-1), world = fromJSON(STARTERS[style]), meeting = 6, after = seed / 3, then = () => {}, ...more } = {}) {
  if (meeting === null) world.actors = world.actors.filter((a) => a.type === 'cat');   // nobody hides from an animal at that very moment
  const mine = SAMPLES[seed % 5], kitten = kittenOf(mine, other, 356), g = garden(guests, { world, seed, mine, meeting, ...more }), out = { ...g, kitten, joined: null, came: null, family: [] };
  const join = () => { out.joined = g.sim.join(kitten, other.id); out.came = g.sim.state.t; then(out); };
  g.sim.on('family', (state) => out.family.push(state));
  if (meeting === null) { g.run(after); join(); } else g.sim.on('over', join);
  return out;
}
/** Where a cat is, as a tile. */
const tileOf = ({ x, y }) => [Math.floor(x), Math.floor(y)];

export default [
  ['a kitten and the two it takes after sit side by side', () => STARTERS.forEach((_, style) => {
    for (let seed = 1; seed <= 40; seed++) for (const meeting of [6, null]) {
      const where = `garden ${style}, seed ${seed}, meeting ${meeting}`, g = withKitten({ style, seed, meeting });
      g.run(meeting ? 40 : 10, (state) => sound(g.world, state, where));
      assert.equal(g.joined, true, where); assert.equal(g.family.length, 1, `${where}: ${g.family.length} times`);
      const [{ t, cats, things }] = g.family, [mine, other, kitten] = cats.map(tileOf);
      assert.ok(t - g.came < (meeting ? 6 : 9), `${where}: after ${t - g.came} s`); assert.equal(cats[2].cat, g.kitten);
      assert.deepEqual([mine[1], other[1]], [kitten[1], kitten[1]], `${where}: one row`); assert.deepEqual([mine[0] - kitten[0], other[0] - kitten[0]].sort((a, b) => a - b), [-1, 1], `${where}: the kitten in the middle`);
      assert.ok(cats.every((c) => c.level === 0 && c.pose === 'sit'), where); assert.ok(cats.every((c) => Math.abs(c.x % 1 - 0.5) + Math.abs(c.y % 1 - 0.5) < 0.05), `${where}: not in the middle of its tile`); assert.ok(!things.some((thing) => [mine, other, kitten].some(([x, y]) => thing.x === x && thing.y === y)), `${where}: on a thing`);
    }
  })],
  ['a second guest keeps its place', () => STARTERS.forEach((_, style) => {
    for (let seed = 1; seed <= 10; seed++) {
      const g = withKitten({ style, seed, guests: [SAMPLES[(seed + 2) % 5], SAMPLES[(seed + 1) % 5]] }); g.run(40);
      assert.equal(g.family.length, 1, `garden ${style}, seed ${seed}`);
      const [mine, second, other, kitten] = g.family[0].cats.map((c) => tileOf(c).join()); assert.equal(new Set([mine, second, other, kitten]).size, 4);
    }
  })],
  ['with a guest from earlier, at any moment: nobody is in the way of another, and one from far away is waited for', () => {
    const apart = [[0, 35], [0, 111], [0, 238], [0, 239], [0, 265], [0, 336], [0, 354], [0, 397], [1, 302], [1, 367], [2, 190]].filter(([style, seed]) => {   // found among 1200
      const guests = [SAMPLES[(seed + 2) % 5], SAMPLES[(seed + 1) % 5]], g = withKitten({ style, seed, guests, other: guests[0], meeting: null, after: seed / 4 }); g.run(18);
      return !g.joined || g.family.length !== 1;
    });
    assert.deepEqual(apart, []);
  }],
  ['no room for three', () => {
    const { world, at } = walled(), none = withKitten({ world, things: [] }); none.run(45);
    assert.deepEqual([none.joined, none.sim.state.cats.length, none.family.length], [false, 2, 0], 'no free tile: it is not drawn'); assert.deepEqual(none.sim.state.cats.map((c) => tileOf(c).join()), [at, at]);
    const lane = walled(), [x] = at.split(',').map(Number); for (let y = 0; y < lane.world.height; y++) lane.world.map[y * lane.world.width + x] = null;
    const g = withKitten({ world: lane.world, things: [] }), seen = [new Set(), new Set(), new Set()];
    g.run(110, (state) => { sound(g.world, state, 'a lane'); if (g.came) state.cats.forEach((c, i) => seen[i].add(tileOf(c).join())); });
    assert.deepEqual([g.joined, g.family.length, g.sim.state.cats.length], [false, 0, 3], 'no row: it is there all the same'); assert.ok(seen.every((tiles) => tiles.size > 1), 'and nobody is stuck');
  }],
  ['something happens while they walk', () => {
    const scary = (g) => {
      const { world, sim } = g, wild = world.sprites.find((s) => s.actor === 'creature'), [mine] = sim.state.cats, W = world.width; wild.tags = ['walk', 'scary'];
      const near = world.map.map((id, i) => [id, i]).filter(([id, i]) => id === null && Math.hypot(i % W - mine.x, Math.floor(i / W) - mine.y) < 6).map(([, i]) => i);
      world.actors.push(...near.filter((_, k) => k % 5 === 0).map((i) => ({ type: 'creature', sprite: wild.id, x: i % W, y: Math.floor(i / W) }))); sim.survey(g.things);
    };
    const pond = (g) => {
      const { world, sim } = g, busy = sim.taken(), W = world.width, solid = world.sprites.find((s) => s.solid).id;
      const middle = sim.state.cats.map(tileOf); for (let x = Math.min(...middle.map(([a]) => a)) - 1; x < W; x++) { const i = middle[0][1] * W + x; if (x >= 0 && !busy.includes(i)) world.map[i] = solid; }
      sim.survey(g.things);
    };
    for (const [what, happens] of Object.entries({ scary, call: ({ sim }) => sim.call(2, 2), fish: ({ sim }) => sim.feed(), pond })) for (let seed = 1; seed <= 8; seed++) {
      const things = thingsOf(seed % 3), g = withKitten({ style: seed % 3, seed, things, then: (all) => { all.things = things; } }), seen = [new Set(), new Set(), new Set()]; let done = false;
      g.run(66, (state) => {
        if (g.came && !done && state.t > g.came + 0.5) { done = true; happens(g); }
        if (done && state.t > g.came + 1.5) state.cats.forEach((c, i) => seen[i].add(`${c.x.toFixed(1)},${c.y.toFixed(1)} ${c.pose}`));
      });
      assert.ok(done && seen.every((doing) => doing.size > 1), `${what}, seed ${seed}: ${seen.map((s) => s.size)}`); assert.ok(g.family.length <= 1);
      g.family.forEach(({ cats }) => assert.equal(new Set(cats.map((c) => tileOf(c)[1])).size, 1, `${what}: together only when all three are there`));
    }
  }],
];
