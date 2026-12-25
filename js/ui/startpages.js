// What a newcomer sees first: what this is. Loaded when it is opened.

import { newborn } from '../travel/newborn.js';
import { el, act, drawn, thing } from './kit.js';
import { note } from './lists.js';

const way = (picture, head, text) => el('li', {}, picture, el('div', {}, el('b', { textContent: head }), el('span', { textContent: text })));

/** What this is, and what one can do here. An owner may read it again. @param {{keep: object, mine: import('../travel/record.js').Cat, alone: boolean, make: () => void}} app alone: it came by itself, so there is nothing to go back to @param {ReturnType<import('./desk.js').createDesk>} desk */
export function welcomePage({ keep, mine, alone, make }, desk) {
  const back = (look = '') => act('Back to the garden', () => desk.run('today'), look), friend = () => drawn(newborn(Math.random, 0));
  return [
    el('p', { className: 'lead', textContent: 'In this world every cat is a Kedi. Yours lives in this browser, and visits your friends by QR code.' }),
    el('ul', { className: 'ways' },
      way(drawn(mine), 'Make your cat', 'Start with this Kedi. Change its colours, its name and its nature.'),
      way(thing('pot', { scale: 2 }), 'Give it a garden', 'Feed it, play with it, and build the world it lives in.'),
      way(el('div', { className: 'duo' }, friend(), friend()), 'Send it to a friend', 'They scan its code, and your cat walks into their garden. Theirs can visit yours.')),
    ...keep.me().cats.length ? [back()] : [act('Make your cat', make), alone ? act('I already have a cat', () => desk.run('bring'), 'quiet') : back('quiet'), note('Free, and no account.')],
  ];
}
