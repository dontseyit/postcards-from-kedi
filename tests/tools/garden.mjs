// A garden with cats in it, for the simulation tests.

import assert from 'node:assert/strict';
import { createSim } from '../../next/js/sim/sim.js';
import { createKeep } from '../../next/js/keep/store.js';
import { goods, place, takeAway } from '../../next/js/keep/garden.js';
import { thingsOf, suits } from '../../next/js/mind/things.js';
import { newborn } from '../../next/js/travel/newborn.js';
import { SAMPLES } from '../../next/js/travel/samples.js';
import STARTERS from '../../js/content/starters.js';
import { fromJSON, toJSON } from '../../js/world/format.js';
import { isOpen, catActor } from '../../js/world/query.js';
import { mulberry32 } from '../../js/core/rng.js';
import { memoryStorage } from './storage.mjs';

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

/** A garden of one of the three kinds with my cat in it, to build in. What to build is a good, or its word. */
export function site(style, { seed = 1, ...more } = {}) {
  const garden = createKeep(memoryStorage()).garden(style), { world } = garden, W = world.width;
  const sim = createSim(world, [{ cat: SAMPLES[0], role: 'mine' }], { now: () => NOON, random: mulberry32(seed), things: garden.things, ...more });
  const xy = (i) => [i % W, Math.floor(i / W)], built = (done) => { if (done === true) sim.survey(garden.things); return done; };
  return { garden, world, W, sim, xy,
    good: (word) => goods(world).find((g) => g.word === word) ?? { word, tile: null },
    at: () => { const c = sim.state.cats[0]; return Math.floor(c.y) * W + Math.floor(c.x); },
    put(what, i) { return built(place(garden, typeof what === 'string' ? this.good(what) : what, ...xy(i), sim.taken())); },
    away: (entry) => built(takeAway(garden, entry)),
    /** Tiles with nothing on them and nobody near, the farthest from the cat last. */
    free() { const busy = new Set([...garden.things.map((t) => t.y * W + t.x), ...sim.taken()]); return world.map.flatMap((id, i) => (id === null && !busy.has(i) && suits(world, i) ? [i] : [])); },
    run(seconds, each = () => {}) { for (let k = 0; k < seconds * 10; k++) { sim.update(0.1); each(sim.state); } } };
}
export const lying = ({ sim, W }, i) => sim.state.things.filter((t) => t.y * W + t.x === i).map((t) => t.kind).sort().join();
export const textOf = ({ garden, world }) => JSON.stringify([toJSON(world), garden.things]);
