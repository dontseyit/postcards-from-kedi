// A garden with cats in it, for the simulation tests.

import assert from 'node:assert/strict';
import { createSim } from '../../next/js/sim/sim.js';
import { thingsOf } from '../../next/js/mind/things.js';
import { newborn } from '../../next/js/travel/newborn.js';
import { SAMPLES } from '../../next/js/travel/samples.js';
import STARTERS from '../../js/content/starters.js';
import { fromJSON } from '../../js/world/format.js';
import { isOpen, catActor } from '../../js/world/query.js';
import { mulberry32 } from '../../js/core/rng.js';

export const NOON = new Date(2026, 11, 23, 13).getTime(), NIGHT = new Date(2026, 11, 23, 23).getTime();
export const [, BONCUK, DUMAN] = SAMPLES;
/** Which of the starter gardens a world was made from. */
export const styleOf = (world) => STARTERS.findIndex((file) => file.meta.name === world.meta.name);
export const cell = (c) => `${Math.floor(c.x)},${Math.floor(c.y)}`;

/** A garden with a new kitten and these guests, with the things of the game in it. `each` sees the state after every step. */
export function garden(guests, { world = fromJSON(STARTERS[0]), now = NOON, seed = 1, name = 'Kedi', mine = {}, meeting = 1, things = thingsOf(styleOf(world)) } = {}) {
  const rnd = mulberry32(seed), kitten = { ...newborn(rnd, 356, guests.at(-1) ?? null), name, ...mine };
  const sim = createSim(world, [{ cat: kitten, role: 'mine' }, ...guests.map((cat) => ({ cat, role: 'guest' }))], { now: typeof now === 'function' ? now : () => now, random: rnd, things, meeting });
  const said = [], met = [];
  sim.on('say', (s) => said.push(s)); sim.on('met', () => met.push(sim.state.t));
  return { sim, world, kitten, said, met, run(seconds, each = () => {}) { for (let k = 0; k < seconds * 10; k++) { sim.update(0.1); each(sim.state); } } };
}
/** Every guest in every starter garden, by day and by night, with two seeds. */
export function everywhere(guests, fn, more = {}) {
  for (const guest of guests) for (const file of STARTERS) for (const now of [NOON, NIGHT]) for (const seed of [1, 2]) {
    fn(garden([guest], { world: fromJSON(file), now, seed, ...more }), `${guest.name} in ${file.meta.name}, ${now === NOON ? 'day' : 'night'}, seed ${seed}`);
  }
}
export const sound = (world, state, where) => state.cats.forEach((c) => {
  assert.ok(Number.isFinite(c.x) && Number.isFinite(c.y) && isOpen(world, Math.floor(c.x), Math.floor(c.y)), `${where}: ${c.cat.name} at ${c.x},${c.y}, ${state.t} s`);
});
/** The first garden with a wall on every tile but the cat's. */
export function walled() {
  const world = fromJSON(STARTERS[0]), a = catActor(world), wall = world.sprites.find((s) => s.solid).id;
  world.map.fill(wall); world.map[a.y * world.width + a.x] = null;
  return { world, at: `${a.x},${a.y}`, things: [] };
}
