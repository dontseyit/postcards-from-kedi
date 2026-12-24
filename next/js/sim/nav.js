// Ways through the garden for a cat: as in js/sim/nav.js, and it knows heights and tiles that a cat would rather not walk
// on. A cat steps up or down one level at a time, and only straight ahead, never across a corner. On flat ground where
// every tile costs the same it finds the very same ways.

import { N4 } from '../../../js/core/grid.js';
import { clearLine } from '../../../js/sim/nav.js';

/** @typedef {{w:number, h:number, open:(i:number) => boolean, level:(i:number) => 0|1|2, cost:(i:number) => number}} Ground cost is 1 or more */

const SQRT2 = Math.SQRT2;
const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, SQRT2], [1, -1, SQRT2], [-1, 1, SQRT2], [-1, -1, SQRT2]];

/**
 * How many steps it is to each tile, and the tiles in that order. The start counts even when it isn't open.
 * @param {Ground} ground @param {number} from
 * @returns {{dist: Int32Array, order: number[]}} dist -1 is out of reach
 */
export function reach({ w, h, open, level }, from) {
  const dist = new Int32Array(w * h).fill(-1), order = [from];
  dist[from] = 0;
  for (const i of order) for (const [dx, dy] of N4) {   // it grows while it is read
    const x = i % w + dx, y = Math.floor(i / w) + dy, j = y * w + x;
    if (x < 0 || y < 0 || x >= w || y >= h || dist[j] !== -1 || !open(j) || Math.abs(level(j) - level(i)) > 1) continue;
    dist[j] = dist[i] + 1; order.push(j);
  }
  return { dist, order };
}

/** A* from one tile to another. @returns {number[]|null} the tiles after the start */
function astar({ w, h, open, level, cost }, from, to) {
  if (from === to) return [];
  if (!open(to)) return null;
  const n = w * h, g = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), closed = new Uint8Array(n);
  const tx = to % w, ty = Math.floor(to / w);
  const left = (i) => { const dx = Math.abs(i % w - tx), dy = Math.abs(Math.floor(i / w) - ty); return Math.max(dx, dy) + (SQRT2 - 1) * Math.min(dx, dy); };
  const heap = [];                                       // [estimate, tile], the smallest first
  const push = (f, i) => {
    heap.push([f, i]);
    for (let k = heap.length - 1; k > 0;) {
      const p = (k - 1) >> 1;
      if (heap[p][0] <= heap[k][0]) break;
      [heap[p], heap[k]] = [heap[k], heap[p]]; k = p;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      for (let k = 0; ;) {
        const l = 2 * k + 1, r = l + 1;
        let m = k;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === k) break;
        [heap[m], heap[k]] = [heap[k], heap[m]]; k = m;
      }
    }
    return top;
  };
  g[from] = 0; push(left(from), from);
  while (heap.length) {
    const [, i] = pop();
    if (closed[i]) continue;
    if (i === to) break;
    closed[i] = 1;
    const x = i % w, y = Math.floor(i / w), here = level(i);
    for (const [dx, dy, length] of DIRS) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (closed[j] || !open(j)) continue;
      if (dx && dy) { if ([j, y * w + nx, ny * w + x].some((k) => !open(k) || level(k) !== here)) continue; }   // no corner is cut
      else if (Math.abs(level(j) - here) > 1) continue;
      const ng = g[i] + length * cost(j);
      if (ng < g[j]) { g[j] = ng; prev[j] = i; push(ng + left(j), j); }
    }
  }
  if (prev[to] === -1) return null;
  const out = [];
  for (let i = to; i !== from; i = prev[i]) out.push(i);
  return out.reverse();
}

/**
 * A way for a body at (x, y), in tiles, to the centre of the tile `to`. Straight lines wherever the ground is clear, level
 * and no worse than the tiles they replace; every point where the level changes stays.
 * @param {Ground} ground @returns {[number, number][]|null} points, the last is the goal; [] when already there
 */
export function route(ground, x, y, to) {
  const { w, h, open, level, cost } = ground, from = Math.floor(y) * w + Math.floor(x), way = astar(ground, from, to);
  if (!way) return null;
  const centre = (i) => [i % w + 0.5, Math.floor(i / w) + 0.5];
  if (!way.length) { const goal = centre(to); return Math.hypot(goal[0] - x, goal[1] - y) > 0.01 ? [goal] : []; }
  const tiles = [from, ...way], points = [[x, y], ...way.map(centre)], out = [];
  for (let a = 0, b; a < points.length - 1; a = b) {
    const here = level(tiles[a]);
    let worst = Math.max(cost(tiles[a]), cost(tiles[a + 1]));
    b = a + 1;
    while (b + 1 < points.length && level(tiles[b]) === here && level(tiles[b + 1]) === here) {
      const most = Math.max(worst, cost(tiles[b + 1]));
      if (!clearLine(w, h, (i) => open(i) && level(i) === here && cost(i) <= most, ...points[a], ...points[b + 1])) break;
      worst = most; b++;
    }
    out.push(points[b]);
  }
  return out;
}
