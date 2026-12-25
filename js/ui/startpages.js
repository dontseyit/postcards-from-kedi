// What a newcomer sees: what this is, and then the two steps of making a cat, which is theirs from the first one on. Loaded
// when one of these pages is opened.

import { newborn, chanceLook } from '../travel/newborn.js';
import { asParent } from '../travel/record.js';
import { nameField, natureLines } from './catpage.js';
import { drawPage } from './drawpage.js';
import { el, act, button, drawn, thing } from './kit.js';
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

/** The first step: a name, and all that Draw has. */
export function lookPage(app, desk) {
  const { keep, mine, strip } = app, visitor = keep.visits().guests.find((cat) => mine.parents?.includes(asParent(cat))) ?? null;
  return [
    ...drawPage(app, desk, (set) => [el('div', { className: 'who' },
      el('label', { className: 'field' }, el('span', { textContent: 'Name' }), nameField(mine, (name) => desk.edit({ name }), strip)),
      button('Surprise me', () => set(chanceLook(Math.random, visitor, mine)), 'tag'))]),
    act('Next: its nature', () => desk.step('nature')),
  ];
}

/** The second: what it is like. */
export function naturePage({ mine, strip }, desk) {
  return [
    el('div', { className: 'self' }, drawn(mine, 'sit', 4), el('p', { className: 'lead', textContent: `What is ${mine.name} like? You will see it in the garden: a bold cat climbs higher, a curious one looks at everything.` })),
    el('div', {}, ...natureLines(mine, desk)),
    act(`Let ${mine.name} into the garden`, () => { strip.print(`${mine.name} is yours`, true); desk.run('today'); }),
    act('Back to its looks', () => desk.step('look'), 'quiet'),
  ];
}
