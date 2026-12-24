// The things in a garden while it runs: where each one is, what fell and what was carried off. Only this page knows it:
// opening the game again is a new morning, with everything in its place. Tiles are numbered as in the map.

import { bfs } from '../../../js/core/grid.js';
import { THINGS } from '../mind/things.js';

const GLIDE = 0.35;                                      // seconds a thing takes to fall or roll

/** @param {import('../mind/things.js').Thing[]} list the garden's own @param {{w:number, h:number, open:(i:number) => boolean, time:() => number}} garden open: nothing solid is there */
export function createThings(list, { w, h, open, time }) {
  const tile = ({ x, y }) => y * w + x, levels = new Uint8Array(w * h), all = [];
  let closed;                                            // where the pots belong; also while one is down, so that nobody stands there when it comes back
  const flat = (i) => open(i) && !levels[i] && !closed.has(i);
  const things = {
    get list() { return all; },
    tile,
    /** How high a cat stands there. */
    level: (i) => levels[i],
    closed: (i) => closed.has(i),
    has: (thing) => all.includes(thing),
    /** Room to put something down: flat and empty. */
    free: (i) => flat(i) && !all.some((t) => tile(t) === i),
    /** The garden or its own things have changed: what is new comes, what is gone goes, and the rest stays where it is by now. Nobody may hold anything. */
    renew(list) {
      const key = (kind, i) => `${kind === 'fallen' ? 'pot' : kind} ${i}`, wanted = new Map(list.map((t) => [key(t.kind, tile(t)), t]));
      levels.fill(0);
      for (const t of list) levels[tile(t)] = Math.max(levels[tile(t)], THINGS[t.kind].level);
      closed = new Set(list.filter((t) => t.kind === 'pot').map(tile));
      for (const t of [...all]) if (t.own ? !wanted.delete(key(t.kind, t.home)) : t.kind === 'yarn' && list.some((o) => o.kind === 'yarn')) things.take(t);
      for (const t of wanted.values()) all.push({ ...t, own: true, home: tile(t), level: THINGS[t.kind].level ? 0 : levels[tile(t)] });
      for (const t of all) if (!THINGS[t.kind].level && t.kind !== 'pot' && !flat(tile(t))) { const i = nearestFree(tile(t)); if (i >= 0) put(t, i); }
    },

    /** Off the stump, onto the nearest free tile. */
    fall(pot) { const i = nearestFree(tile(pot)); if (i >= 0) { put(pot, i); pot.kind = 'fallen'; } },
    /** Up to n tiles in one direction. @returns {boolean} whether it moved */
    roll(thing, dx, dy, n) {
      let i = tile(thing);
      for (; n > 0; n--) { const x = i % w + dx, y = Math.floor(i / w) + dy; if (x < 0 || y < 0 || x >= w || y >= h || !things.free(y * w + x)) break; i = y * w + x; }
      if (i === tile(thing)) return false;
      put(thing, i);
      return true;
    },
    /** Off the ground: into a cat's mouth, or eaten. */
    take(thing) { if (all.includes(thing)) all.splice(all.indexOf(thing), 1); },
    /** Onto tile i, or the nearest free one. */
    drop(thing, i) { const at = things.free(i) ? i : nearestFree(i); all.push(put(thing, at < 0 ? i : at, 0)); },
    add(kind, i) { const thing = { kind }; things.drop(thing, i); thing.home = tile(thing); return thing; },
    putBack(thing) { if (thing.kind === 'fallen') thing.kind = 'pot'; put(thing, thing.home); thing.level = levels[thing.home]; },
    /** Everything back in its place, and the leaves away. @returns {boolean} whether there was anything to do */
    tidy() {
      const leaves = all.filter((t) => t.kind === 'leaf'), moved = all.filter((t) => ['fallen', 'yarn'].includes(t.kind) && t.home !== tile(t));
      leaves.forEach(things.take); moved.forEach(things.putBack);
      return leaves.length + moved.length > 0;
    },
    /** For drawing: on its way when it has just moved. */
    drawn: () => all.map((t) => {
      const left = t.from ? Math.max(0, 1 - (time() - t.since) / GLIDE) : 0, mid = (key) => (left ? t[key] + (t.from[key] - t[key]) * left : t[key]);
      return { kind: t.kind, x: mid('x'), y: mid('y'), level: mid('level') };
    }),
  };
  const nearestFree = (i) => bfs(w, h, i, () => true).order.find(things.free) ?? -1;
  things.renew(list);
  function put(thing, i, glide = GLIDE) {
    const { x, y, level } = thing;
    return Object.assign(thing, { from: glide ? { x, y, level } : null, since: time(), x: i % w, y: Math.floor(i / w), level: 0 });
  }
  return things;
}
