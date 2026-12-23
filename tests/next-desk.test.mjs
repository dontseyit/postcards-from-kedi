// The words on the strip and what the pages share, as far as they work without a page. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { parse, noWord, WORDS } from '../next/js/ui/desk.js';
import { helpWords } from '../next/js/ui/lists.js';

export default [
  ['words', () => {
    assert.deepEqual(parse('  HELP '), { word: 'help', rest: '' });
    assert.deepEqual(parse('help  Me  Now'), { word: 'help', rest: 'me now' });
    for (const text of ['', '   ', 'helpme', 'constructor', '__proto__', 'toString', 'buidl']) assert.equal(parse(text).word, null, text);
  }],
  ['help lists every other word', () => {
    assert.deepEqual([...helpWords(WORDS), 'help'].sort(), Object.keys(WORDS).sort());
    for (const word of Object.keys(WORDS)) assert.deepEqual([typeof WORDS[word], parse(word)], ['function', { word, rest: '' }]);
  }],
  ['an unknown word is answered, however long', () => {
    assert.equal(noWord('buidl'), 'No word “buidl”. Try help');
    assert.equal(noWord(' abcdefghijklmnop '), 'No word “abcdefghijkl…”. Try help');
  }],
];
