// What happens on a word, typed or tapped. Loaded after the first frame, with everything the pages need.

import { helpPage } from './lists.js';

/**
 * Every word and the page it opens. A page is made anew each time: (app, desk) → its nodes, or null to show the log.
 * @type {Record<string, (app: object, desk: {run(text:string): void}) => Node[]|null>}
 */
export const WORDS = {
  today: () => null,
  help: (app, desk) => helpPage(WORDS)(app, desk),
};

/** What was typed, as a word of ours and what follows it. @returns {{word:string|null, rest:string}} */
export function parse(text) {
  const typed = text.trim().toLowerCase().replace(/\s+/g, ' ');
  const word = Object.keys(WORDS).find((w) => typed === w || typed.startsWith(`${w} `)) ?? null;
  return { word, rest: word ? typed.slice(word.length + 1) : typed };
}

export function noWord(text) {
  const letters = [...text.trim()];
  return `No word “${letters.slice(0, 12).join('')}${letters.length > 12 ? '…' : ''}”. Try help`;
}

/** @param {{keep, storage, strip, mine: import('../travel/record.js').Cat, day: number, changed: () => void}} app changed: after mine has new values */
export function createDesk(app) {
  const desk = {
    run(text) {
      const { word } = parse(text);
      if (word) app.strip.show(WORDS[word](app, desk), word);
      else if (text.trim()) app.strip.answer(noWord(text));
    },
  };
  return desk;
}
