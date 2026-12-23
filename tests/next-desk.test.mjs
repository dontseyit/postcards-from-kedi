// The words on the strip and what the pages share, as far as they work without a page. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { parse, noWord, WORDS } from '../next/js/ui/desk.js';
import { helpWords } from '../next/js/ui/lists.js';
import { share } from '../next/js/ui/sendpage.js';
import { bornOn } from '../next/js/ui/catpage.js';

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
  ['sharing says what became of it', async () => {
    const data = { url: 'https://example.org/' }, seen = [], no = (name) => async () => { throw Object.assign(new Error(name), { name }); };
    assert.equal(await share(data, { share: async (d) => { seen.push(d); } }), 'shared');
    assert.deepEqual(seen, [data]);
    assert.equal(await share(data, {}), 'missing');
    assert.equal(await share(data, { canShare: () => false, share: async () => assert.fail('asked anyway') }), 'missing');
    assert.equal(await share(data, { canShare: () => true, share: no('AbortError') }), 'cancelled');
    for (const name of ['NotAllowedError', 'TypeError', 'DataError']) assert.equal(await share(data, { share: no(name) }), 'missing', name);
  }],
  ['a birthday as a person would write it', () => {
    assert.deepEqual([0, 354, 365].map(bornOn), ['1 January', '21 December', '1 January']);
  }],
];
