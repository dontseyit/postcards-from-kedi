// Ten minutes with two cats in every garden. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { everywhere, sound, cell, BONCUK, DUMAN } from './tools/garden.mjs';

export default [
  ['ten quiet minutes', () => {
    let together = 0, steps = 0;
    everywhere([BONCUK, DUMAN], ({ world, run }, where) => run(600, (state) => {
      sound(world, state, where);
      steps++; if (cell(state.cats[0]) === cell(state.cats[1])) together++;
    }));
    assert.ok(together / steps < 0.01, `${(100 * together / steps).toFixed(1)}% of the time in one tile`);
  }],
];
