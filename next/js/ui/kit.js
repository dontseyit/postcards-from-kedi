// Small things the pages are made of.

import { bakePixels } from '../../../js/render/bake.js';
import { THINGS } from '../mind/things.js';
import { codeFor, QR } from '../travel/record.js';
import { qrPixels, QR_LOOKS } from '../travel/qrlook.js';
import { catKeys, catHex, catSmall } from '../travel/look.js';

/** An element: el('p', { textContent: 'Hello', 'data-x': '' }, ...children). What isn't a property becomes an attribute. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) if (key.includes('-') || !(key in node)) node.setAttribute(key, value); else node[key] = value;
  node.append(...children);
  return node;
}

export const button = (label, onclick, className = '') => el('button', { type: 'button', textContent: label, onclick, className });

/** A full button; the page's main one is red, a plain one has only an outline. */
export const act = (label, onclick, className = '') => el('div', { className: 'act' }, button(label, onclick, className));

export const capital = (word) => word[0].toUpperCase() + word.slice(1);
/** What somebody typed, to be said back: not more than fits in a line. */
export const quoted = (text) => { const letters = [...text.trim()]; return `“${letters.slice(0, 12).join('')}${letters.length > 12 ? '…' : ''}”`; };
/** Seven bars, `value` of them full. For a screen reader the number is said elsewhere. */
export const cells = (value) => el('b', { 'aria-hidden': 'true' }, ...Array.from({ length: 7 }, (_, i) => el('u', { className: i < value ? 'on' : '' })));

/** A row with a word and seven bars, to be set from 0 to 7. @param {{name: string, value: number, set: (value: number) => number, done?: () => void}} o set: while it moves; answers with the value it has now. done: once it rests */
export function level(label, { name, value, set, done = null }) {
  const bars = cells(0), range = el('input', { type: 'range', min: 0, max: 7, name, onchange: done, oninput() { range.value = set(range.valueAsNumber); show(); } });
  function show() { [...bars.children].forEach((bar, i) => { bar.className = i < range.valueAsNumber ? 'on' : ''; }); range.setAttribute('aria-valuetext', `${range.value} of 7`); }
  range.value = value; show();
  return el('label', { className: 'line' }, label, el('i'), bars, range);
}

/** A cat in one of its frames, `scale` CSS pixels for each pixel of the drawing. */
export function drawn(cat, frame = 'sit', scale = 2) {
  const canvas = bakePixels(catKeys(cat, frame), catHex(cat));
  canvas.className = 'drawn'; canvas.style.width = canvas.style.height = `${16 * scale}px`;
  return canvas;
}

/** A thing of the garden, on a tile of its own, from `up` pixels above it. */
export function thing(kind, { scale = 1, up = 0 } = {}) {
  const canvas = el('canvas', { width: 16, height: 16 + up, className: 'drawn' }), ctx = canvas.getContext('2d');
  for (const [colour, x, y, w, h] of THINGS[kind].boxes) { ctx.fillStyle = colour; ctx.fillRect(x, y + up, w, h); }
  canvas.style.width = `${16 * scale}px`; canvas.style.height = `${(16 + up) * scale}px`;
  return canvas;
}

/** The code of one of my cats, 2 pixels for each of its drawing's. @param {import('../keep/store.js').Own} own @param {{site:string, kind?:number}} o */
export function codeCanvas({ cat, life }, { site, kind = QR }) {
  const { w, data } = qrPixels(codeFor(cat, { kind, life, site }), QR_LOOKS[cat.style], catSmall(cat));
  const one = el('canvas', { width: w, height: w }), big = el('canvas', { width: w * 2, height: w * 2, role: 'img', 'aria-label': `The code of ${cat.name}` }), ctx = big.getContext('2d');
  one.getContext('2d').putImageData(new ImageData(data, w, w), 0, 0);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(one, 0, 0, big.width, big.height);
  return big;
}

/**
 * One choice out of several, as native radio buttons: arrow keys work, and there is nothing to manage.
 * @param {{group:string, label:string, options:{name:string, looks?:Node[], style?:string}[], value:number, pick:(i:number) => void, className:string}} o
 *   looks: what is seen of an option; without it, its name
 */
export const radios = ({ group, label, options, value, pick, className }) => el('div', { className, role: 'radiogroup', 'aria-label': label }, ...options.map(({ name, looks, style = '' }, i) => (
  el('label', { title: name, style }, ...looks ?? [el('span', { textContent: name })], el('input', { type: 'radio', name: group, checked: i === value, 'aria-label': name, onchange: () => pick(i) })))));
