// Cat: its code, and who it is. Everything can be changed, and is saved as it is changed.

import { cleanName } from '../travel/record.js';
import { TRAITS, HABITS } from '../travel/tables.js';
import { BOND } from '../mind/tuning.js';
import { levelOf } from '../mind/day.js';
import { GIFT_KINDS } from '../world/format.js';
import { GIFT_NAMES } from '../content/lines.js';
import { el, act, button, capital, level, codeCanvas, thing } from './kit.js';

export const bornOn = (day) => new Date(2026, 0, 1 + day).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });

/** Where a cat of mine gets its name, saved with each letter. @param {import('../travel/record.js').Cat} cat @param {(name: string) => boolean} rename false: it was not saved @returns {HTMLInputElement} */
export function nameField(cat, rename, strip) {
  const name = el('input', { value: cat.name, maxLength: 16, autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', dir: 'auto' });   // 16: four emoji and eight letters are the longest
  const wrong = (is) => name.setAttribute('aria-invalid', String(is));
  function typed(e) {
    if (e.isComposing) return;                         // half a letter, from an input method
    const good = cleanName(name.value);
    wrong(!good);
    if (good && !rename(good)) name.value = cat.name;
  }
  name.addEventListener('input', typed); name.addEventListener('compositionend', typed);
  name.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) name.blur(); });
  name.addEventListener('blur', () => {
    if (!cleanName(name.value)) strip.answer('A name has 1 to 12 letters');
    name.value = cat.name; wrong(false);
  });
  return name;
}

/** Its name, to be changed or to be read, and the day it was born. @param {HTMLElement} name */
export const fields = (cat, name) => el('div', { className: 'fields' },
  el(name.tagName === 'INPUT' ? 'label' : 'div', { className: 'field' }, el('span', { textContent: 'Name' }), name),
  el('div', { className: 'field' }, el('span', { textContent: 'Born' }), el('span', { textContent: bornOn(cat.born) })));

/** Its habit and its traits, to be changed. @param {() => void} done after each change that is finished */
export function natureLines(mine, desk, done = () => {}) {
  const habit = el('select', { onchange() { if (desk.edit({ habit: habit.selectedIndex })) done(); else habit.selectedIndex = mine.habit; } }, ...HABITS.map((text) => new Option(text)));
  habit.selectedIndex = mine.habit;
  return [
    el('label', { className: 'line' }, 'Habit', el('i'), habit),
    ...TRAITS.map((trait) => level(capital(trait), { name: trait, value: mine.traits[trait], set(value) { desk.edit({ traits: { [trait]: value } }); return mine.traits[trait]; }, done })),
  ];
}

/** @param {object} app @param {ReturnType<import('./desk.js').createDesk>} desk */
export function catPage({ mine, strip }, desk) {
  const own = desk.own(), code = button('', () => desk.run('send'), 'code'), send = act('', () => desk.run('send'));
  /** The code takes a moment to draw, so only when a change is finished. */
  function redraw() {
    code.replaceChildren(codeCanvas({ ...own, cat: mine }, desk)); code.setAttribute('aria-label', `The code of ${mine.name}. Show it large`);
    send.firstChild.textContent = `Send ${mine.name}`;
  }

  const name = nameField(mine, (text) => desk.edit({ name: text }), strip);
  name.addEventListener('blur', redraw);

  const { bond, gifts } = own.life, kinds = GIFT_KINDS.filter((_, i) => gifts[i]);
  const kept = kinds.map((kind) => el('span', { className: 'gift', role: 'img', title: GIFT_NAMES[kind], 'aria-label': `${GIFT_NAMES[kind]}, ${gifts[GIFT_KINDS.indexOf(kind)]} times` }, thing(kind), String(gifts[GIFT_KINDS.indexOf(kind)])));

  redraw();
  return [
    el('div', { className: 'id' }, code, fields(mine, name)),
    el('div', {}, ...natureLines(mine, desk, redraw), el('div', { className: 'line' }, 'With you', el('i'), el('span', { textContent: BOND[levelOf(bond)].label })), el('div', { className: 'line' }, 'Family', el('i'), button('Show', () => desk.run('family'), 'tag')), ...kinds.length ? [el('div', { className: 'line' }, 'Gifts', el('i'), ...kept)] : []),
    send,
  ];
}
