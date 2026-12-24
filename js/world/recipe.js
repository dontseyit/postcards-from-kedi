// The recipe model: what a world is grown from. The generator that grows it is in generator.js, which exports all of
// this again. It is a file of its own because opening a world needs the recipe but not the generator.

import STARTERS from '../content/starters.js';
import { hasTag } from './query.js';

/**
 * Recipe roles. area: what the abundance is a share of; ab: default abundance %; cl: default clustering
 * (0 = scattered, 100 = clumped). home and food have no area: always one, placed by the generator.
 */
export const GEN_ROLES = [
  { key: 'water', name: 'Water', hint: 'The lowest ground becomes ponds and lakes.', area: 'map', ab: 14, max: 60, cl: 75 },
  { key: 'edge', name: 'Forest', hint: 'The highest ground, kept a step back from the water.', area: 'map', ab: 12, max: 60, cl: 75 },
  { key: 'grove', name: 'Groves', hint: 'Patches mixed into the forest.', area: 'map', ab: 10, max: 60, cl: 55 },
  { key: 'flower', name: 'Flowers', hint: 'Patches in the meadow.', area: 'meadow', ab: 8, max: 100, cl: 60 },
  { key: 'grass', name: 'Grass', hint: 'Tufts across the meadow.', area: 'meadow', ab: 10, max: 100, cl: 45 },
  { key: 'speck', name: 'Specks', hint: 'Small details filling the meadow.', area: 'meadow', ab: 16, max: 100, cl: 15 },
  { key: 'rock', name: 'Rocks', hint: 'A few, here and there.', area: 'meadow', ab: 2, max: 100, cl: 45 },
  { key: 'home', name: "Cat's home", hint: 'In a sunny clearing near the middle, a few steps from water, with the cat just below it. Always one.' },
  { key: 'food', name: 'Food', hint: 'Right beside the cat, so it never goes hungry.' },
];
/** Water + forest + groves never take more than this % of the map. */
export const MAP_CAP = 90;
export const CREATURES_DEFAULT = 3, CREATURES_MAX = 30, SCARY_MAX = 10;
/** Sprites one recipe role can pick. */
export const MAX_PICKS = 64;
/** Meadow roles a "plant" may be picked for (specks are ground detail). */
export const MEADOW_ROLES = ['flower', 'grass', 'rock'];

export const AREA_ROLES = GEN_ROLES.filter((r) => r.area);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Words for a clustering value. */
export const clusterWord = (v) => (v <= 15 ? 'Scattered' : v <= 40 ? 'Loose patches' : v <= 70 ? 'Patches' : v <= 90 ? 'Clumps' : 'Tight clumps');

/**
 * A clean recipe from anything (file, storage, starter); missing or odd values fall back to the defaults.
 * @returns {{water:string[], edge:string[], grove:string[], flower:string[], grass:string[], speck:string[], rock:string[],
 *   home:string[], food:string[], creatureCount:number, scaryCount:number, abundance:Object, clustering:Object}}
 */
export function normRecipe(saved) {
  saved = saved && typeof saved === 'object' ? saved : {};
  const r = {};
  GEN_ROLES.forEach(({ key }) => { const v = saved[key]; r[key] = Array.isArray(v) ? v.slice(0, MAX_PICKS).map(String) : []; });
  const n = Number(saved.creatureCount), sc = Number(saved.scaryCount);
  r.creatureCount = Number.isFinite(n) ? clamp(Math.round(n), 0, CREATURES_MAX) : CREATURES_DEFAULT;
  r.scaryCount = Number.isFinite(sc) ? clamp(Math.round(sc), 0, SCARY_MAX) : 0;
  const ab = saved.abundance && typeof saved.abundance === 'object' ? saved.abundance : {};
  const cl = saved.clustering && typeof saved.clustering === 'object' ? saved.clustering : {};
  const num = (v) => typeof v === 'number' && Number.isFinite(v);
  r.abundance = Object.fromEntries(AREA_ROLES.map((x) => [x.key, num(ab[x.key]) ? clamp(Math.round(ab[x.key]), 0, x.max) : x.ab]));
  r.clustering = Object.fromEntries(AREA_ROLES.map((x) => [x.key, num(cl[x.key]) ? clamp(Math.round(cl[x.key]), 0, 100) : x.cl]));
  return r;
}

/** Index of the starter whose recipe names the most sprites this world has (first wins a tie). */
export function closestStarter(world) {
  const has = (id) => (world.byId ? world.byId.has(id) : world.sprites.some((s) => s.id === id));
  const score = (st) => Object.values(st.recipe).flat().filter((id) => typeof id === 'string' && has(id)).length;
  let best = 0;
  STARTERS.forEach((st, i) => { if (score(st) > score(STARTERS[best])) best = i; });
  return best;
}

/** The starter recipe that fits this world best, as a fresh recipe object. */
export const starterRecipe = (world) => normRecipe(JSON.parse(JSON.stringify(STARTERS[closestStarter(world)].recipe)));

/** Sprite ids picked for a role that exist, are visible and are not actors (a creature is never terrain). */
export function roleIds(world, key) {
  return (world.recipe[key] || []).filter((id) => { const s = world.byId.get(id); return s && !s.hidden && !s.actor; });
}
export const creatureIds = (world) => world.sprites.filter((s) => s.actor === 'creature' && !s.hidden && !hasTag(s, 'scary')).map((s) => s.id);
export const scaryIds = (world) => world.sprites.filter((s) => s.actor === 'creature' && !s.hidden && hasTag(s, 'scary')).map((s) => s.id);
/** True when no recipe role has anything picked (generation then only places the cat and creatures). */
export const recipeEmpty = (world) => GEN_ROLES.every((r) => !roleIds(world, r.key).length);
