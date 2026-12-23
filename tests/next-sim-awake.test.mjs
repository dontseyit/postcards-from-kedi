// The first two minutes of a visit, with every test cat in every garden. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { everywhere } from './tools/garden.mjs';
import { SAMPLES } from '../next/js/travel/samples.js';

export default [
  ['nobody sleeps through a visit', () => everywhere(SAMPLES, ({ run }, where) => {
    run(119, ({ cats }) => assert.ok(cats.every((c) => c.pose !== 'sleep'), where));
  })],
];
