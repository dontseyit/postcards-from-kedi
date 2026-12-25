// What stands above the log: how my cat is, or on its first day what one can do with it; and where there is room, what it
// may do next and how lively its day is. The styles decide what there is room for.

import { shown, hourOf } from '../mind/day.js';
import { dayOf } from '../travel/record.js';
import { el, capital, cells } from './kit.js';

const FRESH = 2000;                                      // ms

/** What is left to do with a first cat, on the day it was born. @param {{keep: object, mine: import('../travel/record.js').Cat, garden: {id: string|null}, day: number}} app garden: without an id nothing has been built @returns {('play'|'build'|'send')[]} */
export function firstSteps({ keep, mine, garden, day }) {
  const { cats } = keep.me(), own = cats.find((o) => o.cat.id === mine.id);
  if (mine.born !== day || cats.length > 1) return [];
  return [...own?.life.bond ? [] : ['play'], ...garden.id ? [] : ['build'], ...own?.sent || own?.cat.rev ? [] : ['send']];   // a change after it was sent makes a new version
}

/** A block that is made again whenever what it shows has changed. @param {(node: Node, change: () => void) => void} removing for what may hold the focus */
function block(className, look, draw, removing = (_, change) => change()) {
  const node = el('div', { className }); let was = null;
  return { node, renew() { const now = look(), key = JSON.stringify(now); if (key !== was) { was = key; removing(node, () => node.replaceChildren(...draw(now))); } } };
}
const title = (textContent) => el('h2', { className: 'note', textContent });

const needLines = (needs) => Object.entries(needs).map(([need, value]) => (
  el('div', { className: 'line', role: 'img', 'aria-label': `${capital(need)} ${value} of 7` }, capital(need), el('i'), cells(value))));
const STEP = {
  play: (name) => [`Play with ${name}`, 'Give it a fish or the yarn, or tap it.'],
  build: () => ['Build its garden', 'Plant trees, lay water, draw your own.'],
  send: (name, back) => [back ? `Send ${name} back` : `Send ${name} to a friend`, 'It visits them, and theirs can visit you.'],
};

/** @param {{sim: object, strip: object, keep: object, garden: object, day: number, mine: import('../travel/record.js').Cat, clock: () => number}} app @param {(word: string) => void} run @returns {{nodes: Node[], renew: () => void}} they keep themselves up to date; renew: at once */
export function todayBlocks(app, run) {
  const { sim, mine, clock, strip } = app;
  const now = block('', () => {
    const steps = firstSteps(app);
    return steps.length ? { steps, name: mine.name, back: sim.state.cats.length > 1 } : { needs: shown(sim.needs()) };
  }, ({ steps, name, back, needs }) => [steps ? el('div', { className: 'first' }, title('First steps'), ...steps.map((word) => {
    const [head, text] = STEP[word](name, back);
    return el('button', { type: 'button', onclick: () => run(word) }, el('b', { textContent: head }), el('span', { textContent: text }));
  })) : el('div', { className: 'needs' }, ...needLines(needs))], strip.removing);
  const next = block('roomy', () => sim.likely(), (words) => [title('Next'), el('ol', { className: 'plain' }, ...words.map((textContent) => el('li', { textContent })))]);
  const day = block('roomy', () => {
    const at = clock(), hour = new Date(at).getHours();
    return { hour, levels: Array.from({ length: 24 }, (_, h) => hourOf(mine, dayOf(at), h).level) };
  }, ({ hour, levels }) => [title('Today'), el('div', { className: 'bars', role: 'img', 'aria-label': `How lively ${mine.name} is today, hour by hour` }, ...levels.map((level, h) => el('i', { className: h > hour ? 'later' : '', style: `height: ${2 + Math.round(level / 7 * 26)}px` })))]);
  const all = [now, next, day], renew = () => all.forEach((b) => b.renew());
  renew();
  setInterval(() => { if (!document.hidden && now.node.offsetParent) renew(); }, FRESH);
  return { nodes: all.map((b) => b.node), renew };
}
