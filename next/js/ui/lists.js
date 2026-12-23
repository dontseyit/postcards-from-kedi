// The pages that are lists.

import { el, button } from './kit.js';

export const helpWords = (words) => Object.keys(words).filter((word) => word !== 'help');

/** Every word, to tap. */
export const helpPage = (words) => (app, desk) => [el('div', { className: 'tags' }, ...helpWords(words).map((word) => button(word, () => desk.run(word))))];
