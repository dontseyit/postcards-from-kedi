// Two questions a cat asks before it goes anywhere: is the straight way clear, and which of these places is near?

import { BODY_R } from './cat/tuning.js';

/**
 * Is the straight line from (ax,ay) to (bx,by) clear for a body of half-width BODY_R? Points are in tile units
 * (a cell's centre is x + 0.5). Samples the segment densely and checks the body's four corners.
 */
export function clearLine(w, h, open, ax, ay, bx, by, r = BODY_R) {
  const len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(len / 0.1));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps, px = ax + (bx - ax) * t, py = ay + (by - ay) * t;
    for (const [ox, oy] of [[-r, -r], [r, -r], [-r, r], [r, r]]) {
      const cx = Math.floor(px + ox), cy = Math.floor(py + oy);
      if (cx < 0 || cy < 0 || cx >= w || cy >= h || !open(cy * w + cx)) return false;
    }
  }
  return true;
}

/**
 * One of the `among` nearest reachable cells of a set, within `within` steps.
 * @param {Int32Array} dist walking distances (bfs from grid.js) @param {Iterable<number>} cells
 * @param {()=>number} rnd @returns {number} cell index or -1
 */
export function nearest(dist, cells, rnd, within = Infinity, among = 3) {
  const found = [...cells].filter((i) => dist[i] >= 0 && dist[i] <= within).sort((a, b) => dist[a] - dist[b] || a - b);
  return found.length ? found[Math.floor(rnd() * Math.min(among, found.length))] : -1;
}
