// The words on the strip and what the pages share, as far as they work without a page. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { parse, noWord, WORDS } from '../next/js/ui/desk.js';
import { helpWords, findCode } from '../next/js/ui/lists.js';
import { share } from '../next/js/ui/sendpage.js';
import { bornOn } from '../next/js/ui/catpage.js';
import { createUndo, lookOf } from '../next/js/ui/drawpage.js';
import { pack, linkFor, PASSPORT } from '../next/js/travel/record.js';
import { SAMPLES } from '../next/js/travel/samples.js';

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
  ['undo goes back 50 steps', () => {
    const undo = createUndo();
    assert.deepEqual([undo.pop(), undo.size], [null, 0]);
    for (let i = 1; i <= 60; i++) undo.push({ coat: i });
    assert.deepEqual([undo.size, undo.pop(), undo.pop(), undo.size], [50, { coat: 60 }, { coat: 59 }, 48]);
    while (undo.size > 1) undo.pop();
    assert.deepEqual([undo.pop(), undo.pop()], [{ coat: 11 }, null]);
  }],
  ['a step of undo is what the cat looked like, and nothing else', () => {
    const cat = structuredClone(SAMPLES[3]), before = lookOf(structuredClone(cat)), undo = createUndo();
    assert.deepEqual(Object.keys(before).sort(), ['accessory', 'accessoryColour', 'coat', 'light', 'mark', 'markings', 'outline', 'parts', 'pattern']);
    undo.push(lookOf(cat));
    cat.parts[0] = 3; cat.mark.colour = 0; cat.coat = 1;
    assert.deepEqual(undo.pop(), before);
  }],
  ['a cat is found in whatever was pasted', () => {
    const cat = SAMPLES[1], link = linkFor(cat), digits = link.replace(/^.*#/, ''), passport = pack(cat, PASSPORT, { bond: 40, gifts: [3, 0, 1, 0, 2, 0] });
    for (const text of [link, digits, `#${digits}`, `  ${link}\n`, `Look who I met! 😺 ${link} (scan it) call 004915112345678`, `${'1'.repeat(60)} ${link}`, `<${link}>`]) assert.equal(findCode(text), digits, text);
    assert.equal(findCode(`HTTPS://POSTCARDSFROMKEDI.COM/#${passport}`), passport);
    for (const text of ['', 'hello', '+49 151 12345678', link.slice(0, 60) + '\n' + link.slice(60), link.slice(0, -1), link + '7']) assert.equal(findCode(text), null, text);
    const from = performance.now();
    assert.equal(findCode('7'.repeat(1e6)), null);
    assert.ok(performance.now() - from < 50);
  }],
];
