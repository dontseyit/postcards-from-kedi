// Small things the pages are made of.

import { bakePixels } from '../../../js/render/bake.js';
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

/** A cat in one of its frames, `scale` CSS pixels for each pixel of the drawing. */
export function drawn(cat, frame = 'sit', scale = 2) {
  const canvas = bakePixels(catKeys(cat, frame), catHex(cat));
  canvas.className = 'drawn'; canvas.style.width = canvas.style.height = `${16 * scale}px`;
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
