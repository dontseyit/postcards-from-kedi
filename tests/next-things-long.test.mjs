// An hour with three cats and things to climb, in every garden. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { garden, sound, BONCUK, DUMAN } from './tools/garden.mjs';
import { THINGS, furniture } from '../next/js/mind/things.js';
import STARTERS from '../js/content/starters.js';
import { fromJSON } from '../js/world/format.js';

export default [
  ['an hour with three cats', () => STARTERS.forEach((file, style) => {
    const g = garden([BONCUK, DUMAN], { world: fromJSON(file) }), W = g.world.width, level = new Map(), vase = furniture(style).find((t) => t.kind === 'vase');
    furniture(style).forEach((t) => { if (THINGS[t.kind].level) level.set(`${t.x},${t.y}`, THINGS[t.kind].level); });
    const still = [0, 0, 0], up = [0, 0, 0], before = [], where = file.meta.name; let climbs = 0, longest = 0;
    g.run(3600, (state) => {
      sound(g.world, state, where);
      state.cats.forEach((c, k) => {
        const [x, y] = [Math.floor(c.x), Math.floor(c.y)], was = before[k];
        assert.ok(x !== vase.x || y !== vase.y, `${where}: ${c.cat.name} stands in the vase's place`);
        still[k] = was && was.x === c.x && was.y === c.y ? still[k] + 1 : 0;
        if (level.get(`${x},${y + 1}`) === 2) assert.ok(still[k] < 5, `${where}: ${c.cat.name} stops behind a shelf, ${state.t} s`);
        assert.ok(!was || Math.abs(c.level - was.level) <= 0.75, `${where}: from ${was?.level} to ${c.level}`);
        if (still[k] > 2) assert.equal(c.level, level.get(`${x},${y}`) ?? 0, `${where}: hangs in the air`);
        if (c.level > 0 && !up[k]) climbs++;
        up[k] = c.level > 0 ? up[k] + 0.1 : 0; longest = Math.max(longest, up[k]);
        before[k] = c;
      });
    });
    assert.ok(climbs > 10, `${where}: ${climbs} climbs`);
    assert.ok(longest < 900, `${where}: ${Math.round(longest)} s up there`);
  })],
];
