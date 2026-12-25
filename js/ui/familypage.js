// Family: a cat between those it takes after and those that take after it. Tap one, and it stands in the middle.

import { family, known } from '../keep/family.js';
import { letOut } from '../keep/mine.js';
import { fields, nameField } from './catpage.js';
import { again, note } from './lists.js';
import { el, act, button, drawn, quoted } from './kit.js';

const kin = (cats, desk) => el('ul', { className: 'kin' }, ...cats.map((cat) => {
  if (!cat) return el('li', { className: 'nobody', textContent: "A cat you don't know" });
  const go = button('', () => desk.family(cat));
  go.append(drawn(cat), el('span', { textContent: cat.name, dir: 'auto' }));
  return el('li', {}, go);
}));

/** @param {object} app @param {ReturnType<import('./desk.js').createDesk>} desk @param {import('../travel/record.js').Cat} asked mine, a guest or a friend */
export function familyOf({ keep, strip, sim, mine }, desk, asked) {
  desk.own();
  const cat = sim.state.cats.find((one) => one.cat.id === asked.id)?.cat ?? asked;   // the one in the garden: a new name shows on the picture too
  const { above, below } = family(cat, known(keep)), own = keep.me().cats.some((o) => o.cat.id === cat.id);
  const after = note(''), out = act('', () => again(letOut(keep, cat.id), strip));
  function named() { after.textContent = `Take after ${cat.name}`; out.firstChild.textContent = `Let ${cat.name} out`; }
  const name = own ? nameField(cat, (text) => desk.edit({ name: text }, cat), strip) : el('span', { textContent: cat.name, dir: 'auto' });
  name.addEventListener('blur', named); named();
  return [
    ...above.length ? [note('Takes after'), kin(above, desk)] : [],
    el('div', { className: 'self' }, drawn(cat, 'sit', 4), fields(cat, name)),
    ...below.length ? [after, kin(below, desk)] : [],
    ...above.length || below.length ? [] : [note('When two cats cuddle or play, a kitten may come that takes after both.')],
    ...own && cat.id !== mine.id ? [out] : [],
  ];
}

/** The word: my cat's family, or that of the first cat with the name that follows. */
export async function familyPage(app, desk, rest) {
  const cat = rest ? known(app.keep).find(({ name }) => name.toLowerCase() === rest) : app.mine;
  if (cat) return familyOf(app, desk, cat);
  app.strip.answer(`No cat called ${quoted(rest)}`);
  return undefined;
}
