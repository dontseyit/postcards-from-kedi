// The words on the strip and what the pages share, as far as they work without a page. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { parse, noWord, lateShow, WORDS, ACTS } from '../js/ui/desk.js';
import { helpWords, findCode, aboutText } from '../js/ui/lists.js';
import { share } from '../js/ui/sendpage.js';
import { firstSteps } from '../js/ui/todaypage.js';
import { bornOn } from '../js/ui/catpage.js';
import { createKeep, newOwn } from '../js/keep/store.js';
import { warm, markSent, change } from '../js/keep/mine.js';
import { createUndo } from '../js/ui/drawpage.js';
import { pack, linkFor, PASSPORT } from '../js/travel/record.js';
import { CODE } from '../js/count.js';
import { SAMPLES } from './samples.js';
import { site } from './tools/garden.mjs';
import { memoryStorage } from './tools/storage.mjs';

export default [
  ['words', () => {
    assert.deepEqual(parse('  HELP '), { word: 'help', rest: '' });
    assert.deepEqual(parse('help  Me  Now'), { word: 'help', rest: 'me now' });
    assert.deepEqual([parse('Build Pine'), parse('zoom  in')], [{ word: 'build', rest: 'pine' }, { word: 'zoom in', rest: '' }]);
    for (const text of ['', '   ', 'helpme', 'constructor', '__proto__', 'toString', 'buidl']) assert.equal(parse(text).word, null, text);
  }],
  ['help lists every other word', () => {
    const all = { ...ACTS, ...WORDS };
    assert.equal(Object.keys(all).length, Object.keys(ACTS).length + Object.keys(WORDS).length, 'no word twice');
    assert.deepEqual([...helpWords(all), 'help'].sort(), Object.keys(all).sort());
    for (const word of Object.keys(all)) assert.deepEqual([typeof all[word], parse(word)], ['function', { word, rest: '' }]);
  }],
  ['help has every word of the design', () => {
    const design = ['feed', 'play', 'build', 'cat', 'draw', 'send', 'today', 'visitors', 'map', 'cats', 'call', 'stroke', 'zoom in', 'zoom out', 'tidy', 'save', 'bring', 'worlds', 'export', 'import', 'pause', 'forget everything', 'about', 'colours', 'grow', 'clip', 'family', 'welcome'];
    assert.deepEqual(helpWords({ ...ACTS, ...WORDS }).sort(), design.sort());
  }],
  ['about says whose work is in it, and what is counted once something is', () => {
    const on = aboutText('garden').join('\n'), off = aboutText('').join('\n');
    for (const text of [on, off]) for (const name of ['Lospec', 'Lost Century', 'SurrealEmber', 'EPHEMERA', 'K C', 'Japanese Woodblock', 'Polyducks', 'DM Mono', 'Doto', 'Open Font License', 'passport']) assert.ok(text.includes(name), name);
    for (const word of ['GoatCounter', 'five', 'country', 'No cookies']) assert.ok(on.includes(word) && !off.includes(word), word);
    assert.doesNotMatch(off, /count(er|ed|s)\b/i, 'switched off, it is not mentioned'); assert.deepEqual(aboutText(), aboutText(CODE));
  }],
  ['feed, play and tidy say what happened', () => {
    const with_ = (answer) => ({ sim: { feed: () => answer, play: () => answer, tidy: () => false } });
    assert.deepEqual(['here', 'already', 'nowhere'].map((a) => ACTS.feed(with_(a))), ['Here is a fish', 'There is a fish already', 'There is no room for it']);
    assert.deepEqual(['here', 'already', 'nowhere'].map((a) => ACTS.play(with_(a))), ['Here is the yarn', 'The yarn is there already', 'There is no room for it']);
    assert.equal(ACTS.tidy(with_()), 'Everything is in its place');
  }],
  ['a page that loads late does not cover the next one', async () => {
    const shown = [], gone = Promise.withResolvers(), late = Promise.withResolvers(), show = lateShow((nodes) => shown.push(nodes), (why) => shown.push(why));
    show(late.promise); show(['cat']); late.resolve(['worlds']); await late.promise; await null;
    assert.deepEqual(shown, [['cat']]);
    show(gone.promise); gone.reject(new Error('offline')); await gone.promise.catch(() => {}); await null; await null;
    assert.deepEqual(shown, [['cat'], 'Could not load this. Try again later']);
    show(null); assert.equal(shown.at(-1), null);
  }],
  ['first steps go away one by one, and with the day', () => {
    const keep = createKeep(memoryStorage()), [KEDI, BONCUK] = SAMPLES, mine = { ...KEDI, born: 358 }, garden = { id: null }, left = (day = 358) => firstSteps({ keep, mine, garden, day });
    assert.deepEqual(left(), ['play', 'build', 'send'], 'also before it is stored');
    keep.saveMe({ cats: [newOwn(mine)], out: mine.id }); assert.deepEqual([left(), left(359)], [['play', 'build', 'send'], []]);
    warm(keep, mine.id, 'stroke', 358); assert.deepEqual(left(), ['build', 'send']);
    garden.id = 'w1'; assert.deepEqual(left(), ['send']);
    markSent(keep, mine.id); assert.deepEqual(left(), []);
    change(keep, mine.id, { coat: 30 }); assert.deepEqual(left(), [], 'nor does the last come back when the cat is drawn again');
    keep.saveMe({ cats: [newOwn(mine), newOwn(BONCUK)], out: mine.id }); assert.deepEqual(left(), [], 'not with a second cat');
  }],
  ['draw is the cat, draw pine is the pine', async () => {
    const said = [], app = { world: site(0).world, mine: SAMPLES[0], strip: { answer: (text) => said.push(text) } };
    assert.deepEqual(parse('Draw  Pine'), { word: 'draw', rest: 'pine' });
    assert.throws(() => WORDS.draw(app, { own() { throw new Error('the cat'); } }, ''), /the cat/);
    const page = WORDS.draw(app, {}, 'abcdefghijklmnop'); assert.ok(page instanceof Promise, 'it loads late');
    const shown = [], show = lateShow((nodes) => shown.push(nodes), (why) => shown.push(why)); show(['build']); show(page); await page; await null;
    assert.deepEqual([said, shown], [['No piece called “abcdefghijkl…”'], [['build']]], 'and what was open stays');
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
    for (const name of ['AbortError', 'InvalidStateError']) assert.equal(await share(data, { canShare: () => true, share: no(name) }), 'cancelled', name);   // the second: tapped twice, and the sheet is open already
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
  ['a step of undo is a copy', () => {
    const { parts, mark } = structuredClone(SAMPLES[3]), before = structuredClone({ parts, mark }), undo = createUndo();
    undo.push({ parts, mark });
    parts[0] = 3; mark.colour = 0;
    assert.deepEqual(undo.pop(), before);
  }],
  ['a cat is found in whatever was pasted', () => {
    const cat = SAMPLES[1], link = linkFor(cat), digits = link.replace(/^.*#/, ''), passport = pack(cat, PASSPORT, { bond: 40, gifts: [3, 0, 1, 0, 2, 0] });
    for (const text of [link, digits, `#${digits}`, `  ${link}\n`, `Look who I met! 😺 ${link} (scan it) call 004915112345678`, `${'1'.repeat(60)} ${link}`, `<${link}>`]) assert.equal(findCode(text), digits, text);
    assert.equal(findCode(`HTTPS://POSTCARDSFROMKEDI.COM/#${passport}`), passport);
    for (const text of ['', 'hello', '+49 151 12345678', link.slice(0, 60) + '\n' + link.slice(60), link.slice(0, -1), link + '7']) assert.equal(findCode(text), null, text);
    const from = performance.now();
    assert.equal(findCode('7'.repeat(1e6)), null);
    assert.ok(performance.now() - from < 2000, 'a few ms, also on a busy computer; a search that goes back and forth takes minutes');
  }],
];
