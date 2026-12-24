// The small pages: my cats, today's visitors, bringing a cat in, about, every word, and forgetting everything. Each step here that
// changes who is in the garden is stored first, and then the page starts again.

import { unpack, shownName } from '../travel/record.js';
import { letOut, sendHome, forget, forgetAll } from '../keep/mine.js';
import { CODE } from '../count.js';
import { el, act, button, drawn } from './kit.js';

/** Start again with what is stored now, or say that it wasn't. */
export const again = (stored, strip) => { if (stored) location.reload(); else strip.answer('This change was not saved'); };
const row = (cat, ...more) => [drawn(cat), el('span', { textContent: more.shift(), dir: 'auto' }), ...more];
export const note = (textContent) => el('p', { className: 'note', textContent });

/** My cats. One is out; tapping another lets it out. */
export function catsPage({ keep, strip, mine }, desk) {
  desk.own();
  return [el('ul', { className: 'rows' }, ...keep.me().cats.map(({ cat }) => {
    const out = cat.id === mine.id, one = button('', () => (out ? desk.run('today') : again(letOut(keep, cat.id), strip)));
    one.append(...row(cat, out ? `${cat.name} is out` : cat.name));
    return el('li', {}, one);
  }))];
}

/** Who is visiting today, and below them the friends who aren't here. Any of them can be forgotten. */
export function visitorsPage({ keep, strip, mine }) {
  const { guests } = keep.visits(), away = keep.friends().map(({ cat }) => cat).filter((cat) => !guests.some((c) => c.id === cat.id));
  const line = (cat, here) => {
    const name = shownName(cat, mine), home = here ? [button('Send home', () => again(sendHome(keep, cat.id), strip), 'tag')] : [];
    home[0]?.setAttribute('aria-label', `Send ${name} home`);
    let sure = false;
    const gone = button('Forget', () => {
      if (sure) { again(forget(keep, cat.id), strip); return; }
      sure = true; home.forEach((b) => { b.hidden = true; }); gone.textContent = 'Forget for good?'; gone.setAttribute('aria-label', `Forget ${name} for good?`);
    }, 'tag');
    gone.setAttribute('aria-label', `Forget ${name}`);
    return el('li', {}, ...row(cat, name, el('div', { className: 'pair' }, ...home, gone)));
  };
  const lists = [[guests, true], [away, false]].map(([cats, here]) => (cats.length ? [el('ul', { className: 'rows' }, ...cats.map((cat) => line(cat, here)))] : []));
  return [...guests.length ? [] : [note('Nobody is visiting today')], ...lists[0], ...away.length ? [note('Friends')] : [], ...lists[1]];
}

/** The digits of the first cat in a pasted text: a link, a whole message around one, or the digits alone. @returns {string|null} */
export const findCode = (text) => (text.match(/(?<!\d)\d{41,170}(?!\d)/g) ?? []).find((digits) => unpack(digits)) ?? null;

/** Paste a link: it opens as if it had been scanned. */
export function bringPage({ keep, strip }, desk) {
  const field = el('input', { 'aria-label': "Paste a cat's link", placeholder: "Paste a cat's link", autocomplete: 'off', spellcheck: false, enterKeyHint: 'go' });
  function bring(e) {
    e.preventDefault();
    const digits = findCode(field.value);
    if (!digits) strip.answer('There is no cat in this text');
    else if (location.hash === `#${digits}`) location.reload();
    else location.hash = digits;                       // the page starts again when its address changes
  }
  return [
    el('form', { className: 'bring', onsubmit: bring }, field, el('div', { className: 'act' }, el('button', { textContent: 'Bring' }))),
    note('Or scan its passport with your camera.'),
    ...(keep.me().cats.length ? [] : [button('Back', () => desk.run('today'), 'tag')]),
  ];
}

export const forgetPage = ({ storage, strip }, desk) => [
  note('This forgets your cats and your gardens on this device. Only a saved passport brings a cat back, and only an export a garden.'),
  act('Forget everything', () => again(forgetAll(storage), strip)),
  act('Keep them', () => desk.run('today'), 'quiet'),
];

export const helpWords = (words) => Object.keys(words).filter((word) => word !== 'help');

/** What this is, where a cat lives, what is counted, and whose work is in here. @param {string} code the owner's at GoatCounter; without one nothing is counted, and nothing said about it */
export const aboutText = (code = CODE) => [
  'A pixel cat that lives on your device and visits your friends by QR code.',
  'Your cats and gardens are kept on this device and nowhere else. A passport brings a cat back, here or on another one.',
  ...(code ? ['GoatCounter counts five things: who came by code, by link or without one, cats kept, and cats sent. With them it notes the browser, the system, the language and the country. No cookies, and never who you are.'] : []),
  'Palettes from Lospec: “Lost Century” by SurrealEmber, “EPHEMERA” by K C and “Japanese Woodblock” by Polyducks.',
  'Typefaces: DM Mono and Doto, both under the SIL Open Font License.',
];
export const aboutPage = ({ storage, keep, mine, garden }) => [...aboutText().map(note), button('The old game, with its drawing tools', () => {
  // a browser without stored gardens would get the old game's first one, there and here: store this one as the open one
  import('../keep/garden.js').then(({ openGardens }) => openGardens(storage, keep, mine.style).go(garden.beside)).catch(() => {}).then(() => location.assign('old/'));
}, 'tag')];

/** Every word, to tap. */
export const helpPage = (words) => (app, desk) => [el('div', { className: 'tags' }, ...helpWords(words).map((word) => button(word, () => desk.run(word))))];
