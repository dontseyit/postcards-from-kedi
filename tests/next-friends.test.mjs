// Who my cats have met: one step a day, a hundred friends, and storage that may hold anything. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { createKeep } from '../next/js/keep/store.js';
import { FRIENDS, story, befriend, forget, forgetAll, isHere } from '../next/js/keep/mine.js';
import { pack } from '../next/js/travel/record.js';
import { SAMPLES } from '../next/js/travel/samples.js';
import { memoryStorage } from './tools/storage.mjs';

const [KEDI, BONCUK, DUMAN, ZEYTIN] = SAMPLES, KEY = 'next:kedi:friends';
const fresh = (texts) => { const storage = memoryStorage(texts); return { storage, keep: createKeep(storage) }; };
const stored = (list) => fresh({ [KEY]: JSON.stringify({ v: 1, list }) });

export default [
  ['a story goes on', () => {
    const { keep } = fresh(), seen = [];
    for (const day of [1, 2, 5]) { seen.push(story(keep, KEDI.id, BONCUK.id, day)); assert.ok(befriend(keep, KEDI.id, BONCUK, 'play', day)); }
    assert.deepEqual(seen, [{ n: 1, today: false }, { n: 2, today: false }, { n: 3, today: false }]);
    assert.deepEqual(keep.friends(), [{ cat: BONCUK, first: 1, met: { [KEDI.id]: { times: 3, last: 5, outcome: 'play' } } }]);
  }],
  ['once a day', () => {
    const { keep } = fresh();
    befriend(keep, KEDI.id, BONCUK, 'theft', 7); befriend(keep, KEDI.id, BONCUK, 'theft', 7);
    assert.equal(keep.friends()[0].met[KEDI.id].times, 1);
    assert.deepEqual(story(keep, KEDI.id, BONCUK.id, 7), { n: 1, today: true });
    assert.deepEqual(story(keep, KEDI.id, BONCUK.id, 8), { n: 2, today: false });
  }],
  ['each of my cats has its own story', () => {
    const { keep } = fresh();
    befriend(keep, KEDI.id, BONCUK, 'play', 1); befriend(keep, KEDI.id, BONCUK, 'play', 2); befriend(keep, DUMAN.id, BONCUK, 'ignore', 2);
    assert.deepEqual([story(keep, KEDI.id, BONCUK.id, 3).n, story(keep, DUMAN.id, BONCUK.id, 3).n, story(keep, ZEYTIN.id, BONCUK.id, 3).n], [3, 2, 1]);
    assert.equal(keep.friends().length, 1);
  }],
  ['a changed friend', () => {
    const { keep } = fresh(), later = { ...BONCUK, rev: BONCUK.rev + 2, name: 'Mavi' };
    befriend(keep, KEDI.id, BONCUK, 'play', 1); befriend(keep, KEDI.id, later, 'play', 2);
    assert.deepEqual([keep.friends()[0].cat, keep.friends()[0].first, story(keep, KEDI.id, BONCUK.id, 3).n], [later, 1, 3]);
    befriend(keep, KEDI.id, BONCUK, 'play', 3);
    assert.deepEqual([keep.friends()[0].cat, story(keep, KEDI.id, BONCUK.id, 4).n], [later, 4], 'an old card changes nothing about it');
  }],
  ['room for a hundred', () => {
    const { keep } = fresh(), nth = (k) => ({ ...BONCUK, id: 1000 + k });
    for (let k = 0; k < FRIENDS; k++) befriend(keep, KEDI.id, nth(k), 'play', 10 + k);
    befriend(keep, DUMAN.id, nth(0), 'play', 500);       // the first one again, by another cat of mine
    befriend(keep, KEDI.id, nth(FRIENDS), 'play', 501);
    const ids = keep.friends().map((f) => f.cat.id);
    assert.equal(FRIENDS, 100); assert.equal(ids.length, FRIENDS);
    assert.deepEqual([ids.includes(1000), ids.includes(1001), ids.includes(1000 + FRIENDS)], [true, false, true]);
  }],
  ['forget', () => {
    const { storage, keep } = fresh();
    befriend(keep, KEDI.id, BONCUK, 'play', 1); befriend(keep, KEDI.id, DUMAN, 'cuddle', 1);
    keep.saveVisits({ day: 1, guests: [DUMAN, BONCUK], kitten: ZEYTIN });
    assert.equal(forget(keep, BONCUK.id), true);
    assert.deepEqual([keep.friends().map((f) => f.cat), keep.visits()], [[DUMAN], { day: 1, guests: [DUMAN], kitten: ZEYTIN, waits: null }]);
    assert.equal(forget(keep, BONCUK.id), true, 'twice does no harm');
    forgetAll(storage); assert.deepEqual(keep.friends(), []);
  }],
  ['whether a visit is still on', () => {
    const { keep } = fresh();
    keep.saveVisits({ day: 10, guests: [BONCUK, DUMAN], kitten: null });
    assert.deepEqual([isHere(keep, BONCUK.id, 10), isHere(keep, KEDI.id, 10), isHere(keep, BONCUK.id, 11)], [true, false, false]);
    forget(keep, BONCUK.id); assert.equal(isHere(keep, BONCUK.id, 10), false, 'another tab forgot it');
    keep.saveVisits({ day: 11, guests: [DUMAN], kitten: null }); assert.equal(isHere(keep, DUMAN.id, 10), false, 'another tab is a day ahead');
  }],
  ['bad storage', () => {
    const entry = (more) => ({ code: pack(BONCUK), first: 1, met: { [KEDI.id]: { times: 2, last: 3, outcome: 'play', ...more } } });
    const texts = ['', 'null', '[]', '7', '"x"', '{', '{"list":7}', '{"list":[null,7,"x",{}]}', JSON.stringify({ list: [{ code: 7 }, { code: 'x', met: [] }] }),
      ...[{ times: -1 }, { times: 0 }, { times: 1.5 }, { times: '3' }, { times: null }, { last: 'x' }, { outcome: 7 }].map((more) => JSON.stringify({ list: [entry(more)] })),
      ...[7, null, 'x', [], { x: 1 }, { __proto__: null }].map((met) => JSON.stringify({ list: [{ code: pack(BONCUK), met }] }))];
    for (const text of texts) {
      const { keep } = fresh({ [KEY]: text }), { n } = story(keep, KEDI.id, BONCUK.id, 9);
      assert.ok(Number.isInteger(n) && n >= 1, `${text}: ${n}`);
      assert.ok(befriend(keep, KEDI.id, BONCUK, 'play', 9), text);
      assert.deepEqual(story(keep, KEDI.id, BONCUK.id, 9), { n, today: true }, text);
    }
    for (const storage of [null, { getItem: () => null, setItem() { throw new Error('full'); } }]) {
      const keep = createKeep(storage);
      assert.deepEqual([story(keep, 1, 2, 3), befriend(keep, 1, BONCUK, 'play', 3), forget(keep, 1), keep.friends()], [{ n: 1, today: false }, false, false, []]);
    }
  }],
  ['a friend from a newer version stays in the text', () => {
    const newer = { code: '9'.repeat(60), first: 4, met: {} }, { storage, keep } = stored([newer]);
    assert.deepEqual(keep.friends(), []);
    befriend(keep, KEDI.id, BONCUK, 'play', 9); forget(keep, BONCUK.id);
    assert.deepEqual(JSON.parse(storage.getItem(KEY)).list, [newer]);
  }],
];
