// What stands above the log: how my cat is, and where there is room, what it may do next and how lively its day is.
// The styles decide what there is room for.

import { shown, hourOf } from '../mind/day.js';
import { dayOf } from '../travel/record.js';
import { el, capital, cells } from './kit.js';

const FRESH = 2000;                                      // ms

/** A block that is made again whenever what it shows has changed. */
function block(className, look, draw) {
  const node = el('div', { className }); let was = null;
  return { node, renew() { const now = look(), key = JSON.stringify(now); if (key !== was) { was = key; node.replaceChildren(...draw(now)); } } };
}
const title = (textContent) => el('h2', { className: 'note', textContent });

/** @param {{sim: object, mine: import('../travel/record.js').Cat, clock: () => number}} app @returns {Node[]} they keep themselves up to date */
export function todayBlocks({ sim, mine, clock }) {
  const needs = block('needs', () => Object.entries(shown(sim.needs())), (list) => list.map(([need, value]) => (
    el('div', { className: 'line', role: 'img', 'aria-label': `${capital(need)} ${value} of 7` }, capital(need), el('i'), cells(value)))));
  const next = block('roomy', () => sim.likely(), (words) => [title('Next'), el('ol', { className: 'plain' }, ...words.map((textContent) => el('li', { textContent })))]);
  const day = block('roomy', () => {
    const now = clock(), hour = new Date(now).getHours();
    return { hour, levels: Array.from({ length: 24 }, (_, h) => hourOf(mine, dayOf(now), h).level) };
  }, ({ hour, levels }) => [title('Today'), el('div', { className: 'bars', role: 'img', 'aria-label': `How lively ${mine.name} is today, hour by hour` }, ...levels.map((level, h) => el('i', { className: h > hour ? 'later' : '', style: `height: ${2 + Math.round(level / 7 * 26)}px` })))]);
  const all = [needs, next, day], renew = () => all.forEach((b) => b.renew());
  renew();
  setInterval(() => { if (!document.hidden && needs.node.offsetParent) renew(); }, FRESH);
  return all.map((b) => b.node);
}
