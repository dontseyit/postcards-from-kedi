// Several cats in one garden: a visitor walks in, a kitten notices. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { garden, everywhere, sound, cell, BONCUK, DUMAN } from './tools/garden.mjs';
import { SAMPLES } from '../next/js/travel/samples.js';
import STARTERS from '../js/content/starters.js';
import { fromJSON } from '../js/world/format.js';
import { isOpen, catActor } from '../js/world/query.js';
import { bfs } from '../js/core/grid.js';
import { oldTraits } from '../next/js/mind/visit.js';

export default [
  ['the visitor is in sight from the start', () => everywhere(SAMPLES, ({ sim, world }, where) => {
    const [mine, guest] = sim.state.cats, W = world.width, at = (c) => Math.floor(c.y) * W + Math.floor(c.x);
    const steps = bfs(W, world.height, at(mine), (i) => isOpen(world, i % W, Math.floor(i / W))).dist[at(guest)];
    assert.equal(sim.state.t, 0);
    assert.ok(steps >= 3 && steps <= 6, `${where}: ${steps} steps`);
    assert.ok(Math.abs(mine.x - guest.x) <= 3 && Math.abs(mine.y - guest.y) <= 3, where);
  })],
  ['the kitten notices', () => everywhere(SAMPLES, ({ sim, met, run }, where) => {
    run(2);
    const [mine, guest] = sim.state.cats, side = guest.x - mine.x;
    if (Math.abs(side) > 0.05) assert.equal(mine.face, Math.sign(side), `${where}: facing away`);
    run(18);
    assert.equal(met.length, 1, `${where}: met ${met.length} times`);
    assert.ok(met[0] > 3 && met[0] < 15, `${where}: met at ${met[0]}`);
  })],
  ['a visitor comes closer and sits', () => everywhere([BONCUK, DUMAN], ({ sim, run }, where) => {
    const start = cell(sim.state.cats[1]); let sat = false;
    run(8, ({ cats: [mine, guest] }) => { sat ||= guest.pose === 'sit' && cell(guest) !== start && Math.abs(mine.x - guest.x) + Math.abs(mine.y - guest.y) <= 2.1; });
    assert.ok(sat, where);
  })],
  ['a background tab does not skip the meeting', () => {
    const { sim } = garden([BONCUK]);
    sim.update(60);
    assert.ok(sim.state.t > 0 && sim.state.t <= 0.5 + 1e-9, `${sim.state.t}`);
  }],
  ['nowhere to stand', () => {
    const world = fromJSON(STARTERS[0]), a = catActor(world), only = a.y * world.width + a.x;
    world.map.fill(world.sprites.find((s) => s.solid).id); world.map[only] = null;
    const { sim, met, run } = garden([BONCUK, DUMAN], { world });
    run(60, (state) => state.cats.forEach((c) => assert.equal(cell(c), `${a.x},${a.y}`)));
    assert.equal(sim.state.cats.length, 3);
    assert.equal(met.length, 1);
  }],
  ['two cats named Kedi', () => {
    let frights = 0;
    for (const file of STARTERS) for (const seed of [1, 2, 3]) {
      const { sim, kitten, said, run } = garden([SAMPLES[0]], { world: fromJSON(file), seed });
      run(300);
      const of = (id) => said.filter((s) => s.id === id).map((s) => s.text), guest = of(sim.state.cats[1].cat.id), mine = of(kitten.id);
      assert.ok(guest.length > 3 && mine.length > 3);
      frights += guest.filter((t) => t.includes('fright!')).length;
      guest.filter((t) => t.includes('Kedi')).forEach((t) => assert.match(t, /^The other Kedi|^The .*[a-z,] the other Kedi/));
      mine.forEach((t) => assert.doesNotMatch(t, /other Kedi/));
      [...guest, ...mine].forEach((t) => assert.doesNotMatch(t, /(^|[.!?] )[a-z]/, 'sentences start with a capital'));
    }
    assert.ok(frights > 0, 'the lines with two sentences were heard');
  }],
  ['a changed nature counts at once', () => {
    const cat = { ...SAMPLES[0], traits: { curious: 7, lively: 0, bold: 0, friendly: 0, bossy: 0 } }, traits = oldTraits(cat);
    assert.deepEqual([traits.curious, traits.playful, traits.lazy, traits.affectionate], [1, 0, 1, 0]);
    cat.traits = { ...cat.traits, curious: 0, lively: 7, friendly: 7 };
    assert.deepEqual([traits.curious, traits.playful, traits.lazy, traits.affectionate], [0, 1, 0, 1]);
  }],
  ['one cat alone is fine', () => STARTERS.forEach((file) => {
    const { sim, world, met, run } = garden([], { world: fromJSON(file) }), poses = new Set();
    run(600, (state) => { sound(world, state, file.meta.name); state.cats.forEach((c) => poses.add(c.pose)); });
    assert.equal(sim.state.cats.length, 1);
    assert.equal(met.length, 0);
    assert.ok(poses.has('walk') && poses.size > 3, `${file.meta.name}: ${[...poses]}`);
  })],
  ['two visitors', () => STARTERS.forEach((file) => {
    const { sim, world, met, run } = garden([BONCUK, DUMAN], { world: fromJSON(file) }), [mine, , late] = sim.state.cats;
    run(3);
    const [, , after] = sim.state.cats;
    assert.ok(Math.hypot(after.x - mine.x, after.y - mine.y) < Math.hypot(late.x - mine.x, late.y - mine.y), 'the new one walks in');
    run(597, (state) => sound(world, state, file.meta.name));
    assert.equal(met.length, 1);
    assert.equal(new Set(sim.state.cats.map((c) => c.cat.id)).size, 3);
  })],
];
