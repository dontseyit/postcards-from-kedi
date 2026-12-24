// The things in a garden while it runs: where each one is, what fell and what was carried off. Only this page knows it:
// opening the game again is a new morning, with everything in its place. Tiles are numbered as in the map.

import { bfs } from '../../../js/core/grid.js';
import { THINGS } from '../mind/things.js';

const GLIDE = 0.35;                                      // seconds a thing takes to fall or roll

/** @param {import('../mind/things.js').Thing[]} list @param {{w:number, h:number, open:(i:number) => boolean, time:() => number}} garden open: nothing solid is there */
export function createThings(list, { w, h, open, time }) {
  const tile = ({ x, y }) => y * w + x, levels = new Uint8Array(w * h);
  for (const t of list) levels[tile(t)] = Math.max(levels[tile(t)], THINGS[t.kind].level);
  const all = list.map((t) => ({ ...t, home: tile(t), level: THINGS[t.kind].level ? 0 : levels[tile(t)] }));
  const closed = new Set(all.filter((t) => t.kind === 'vase').map(tile));   // also while it is down, so that nobody stands there when it comes back
  const things = {
    get list() { return all; },
    tile,
    /** How high a cat stands there. */
    level: (i) => levels[i],
    closed: (i) => closed.has(i),
    /** The tile a shelf hides from view. */
    hidden: (i) => levels[i + w] === 2,
    has: (thing) => all.includes(thing),
    /** Room to put something down: flat, in sight and empty. */
    free: (i) => open(i) && !levels[i] && !closed.has(i) && !things.hidden(i) && !all.some((t) => tile(t) === i),

    /** Off the shelf, onto the nearest free tile. */
    fall(vase) { const i = nearestFree(tile(vase)); if (i >= 0) { put(vase, i); vase.kind = 'fallen'; } },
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
    putBack(thing) { if (thing.kind === 'fallen') thing.kind = 'vase'; put(thing, thing.home); thing.level = levels[thing.home]; },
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
  function put(thing, i, glide = GLIDE) {
    const { x, y, level } = thing;
    return Object.assign(thing, { from: glide ? { x, y, level } : null, since: time(), x: i % w, y: Math.floor(i / w), level: 0 });
  }
  return things;
}
