// Who is in the garden after a link is opened: kittens, guests, coming home, and what is kept. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { newborn } from '../next/js/travel/newborn.js';
import { createKeep } from '../next/js/keep/store.js';
import { arrive, keepKitten } from '../next/js/keep/arrive.js';
import { adopt, befriend } from '../next/js/keep/mine.js';
import { pack, PASSPORT, LINK } from '../next/js/travel/record.js';
import { catKeys, catHex } from '../next/js/travel/look.js';
import { COATS, TRAITS } from '../next/js/travel/tables.js';
import { SAMPLES } from '../next/js/travel/samples.js';
import { mulberry32 } from '../js/core/rng.js';
import { memoryStorage } from './tools/storage.mjs';

const NOON = new Date(2026, 11, 23, 12).getTime(), DAY = 864e5;   // day 356
const KEDI_LINK = '103000264918269229312352213361583999748112020243517603337368';  // pinned in next-record.test.mjs
const COLOURED = ['coat', 'markings', 'light', 'outline', 'pattern'];
const LIFE = { bond: 40, gifts: [3, 0, 1, 0, 2, 0] };
const link = (cat) => `#${pack(cat)}`, passport = (cat) => `#${pack(cat, PASSPORT, LIFE)}`;
/** My cats as plain cats, and which one is out. */
const owned = (keep) => { const { cats, out } = keep.me(); return { cats: cats.map((o) => o.cat), out }; };
const ids = (cats) => cats.map((c) => c.id);
/** A cat as it looks sitting down, without what a kitten never inherits. */
const drawn = (cat) => { const plain = { ...cat, mark: null, accessory: 0 }, hex = catHex(plain); return catKeys(plain, 'sit').map((k) => k && hex[k]).join(); };

/** One browser: open(link) loads the page with it, on a day counted from NOON. */
function browser(storage = memoryStorage(), seed = 7) {
  const keep = createKeep(storage), rnd = mulberry32(seed);
  return { storage, keep, open: (hash = '', days = 0) => arrive({ hash, keep, rnd, now: NOON + days * DAY }) };
}

export default [
  ['two friends one after the other: the one still to be met has its turn', () => {
    const [KEDI, A, B] = SAMPLES, b = browser();
    b.keep.saveMe({ cats: [{ cat: KEDI, life: LIFE }], out: KEDI.id });
    b.open(link(A)); assert.deepEqual(ids(b.open(link(B)).guests), ids([A, B]), 'the newest is met first');
    befriend(b.keep, KEDI.id, B, 'play', 356);
    assert.deepEqual(ids(b.open().guests), ids([B, A]), 'opened again: now the other one');
    befriend(b.keep, KEDI.id, A, 'play', 356);
    assert.deepEqual(ids(b.open().guests).sort(), ids([A, B]).sort());
    assert.deepEqual(ids(b.open(link(B)).guests), ids([A, B]), 'a scan always comes first');
  }],
  ['a kitten takes after its visitor', () => SAMPLES.forEach((visitor) => {
    let same = 0;
    for (let seed = 0; seed < 500; seed++) {
      const kitten = newborn(mulberry32(seed), 356, visitor), where = `${visitor.name}, seed ${seed}`;
      TRAITS.forEach((t) => assert.ok(kitten.traits[t] >= 0 && kitten.traits[t] <= 7 && Math.abs(kitten.traits[t] - visitor.traits[t]) <= 2, `${where}: ${t}`));
      assert.ok(kitten.coat === visitor.coat || kitten.markings === visitor.markings, where);
      assert.notEqual(drawn(kitten), drawn(visitor), `${where}: a copy`);
      assert.deepEqual([kitten.parents, kitten.name, kitten.style], [[visitor.id % 2 ** 24, 0], 'Kedi', visitor.style], where);
      same += COLOURED.filter((k) => kitten[k] === visitor[k]).length;
    }
    const share = same / 500 / COLOURED.length;
    assert.ok(share > 0.4 && share < 0.6, `${visitor.name}: ${share} the same`);
  })],
  ['a kitten with no visitor', () => {
    for (let seed = 0; seed < 200; seed++) {
      const kitten = newborn(mulberry32(seed), 356);
      assert.ok(COATS.some((c) => ['coat', 'markings', 'light', 'outline'].every((k) => c[k] === kitten[k]) && c.patterns.includes(kitten.pattern)), `seed ${seed}`);
      assert.deepEqual([kitten.parents, kitten.mark, kitten.born], [null, null, 356]);
      assert.notEqual(kitten.id, 0);
      pack(kitten);                                             // throws if anything does not fit
    }
    for (const day of [-20, 9000]) pack(newborn(mulberry32(1), day));  // a clock that is years out
  }],
  ['first scan', () => {
    const { open } = browser(), first = open(link(SAMPLES[1])), again = open();
    assert.deepEqual([first.news, first.owner, first.saved, first.guests], ['visit', false, true, [SAMPLES[1]]]);
    assert.deepEqual(first.mine.parents, [SAMPLES[1].id % 2 ** 24, 0]);
    assert.deepEqual([again.news, again.guests, again.mine], [null, first.guests, first.mine]);
  }],
  ['the same code twice', () => {
    const { open } = browser(), cat = SAMPLES[1];               // rev 3
    open(link(cat));
    assert.deepEqual(open(link(cat)).guests, [cat]);
    const newer = { ...cat, rev: 4, name: 'Mavi' }, older = { ...cat, rev: 2, name: 'Eski' };
    assert.deepEqual(open(link(newer)).guests, [newer]);
    assert.deepEqual(open(link(older)).guests, [newer]);
  }],
  ['a second friend before the kitten is kept', () => {
    const { open } = browser(), first = open(link(SAMPLES[1])), second = open(link(SAMPLES[2]));
    assert.deepEqual(ids(second.guests), ids([SAMPLES[1], SAMPLES[2]]));
    assert.deepEqual(second.mine, first.mine);
    assert.deepEqual(ids(open(link(SAMPLES[3])).guests), ids([SAMPLES[2], SAMPLES[3]]));
  }],
  ['my own cat comes home', () => {
    const { open, keep } = browser(), { mine } = open();
    assert.equal(open(link(mine)).news, 'home', 'before it is kept');
    assert.equal(keepKitten(keep, mine), true);
    const home = open(link(mine));
    assert.deepEqual([home.news, home.guests, home.owner, home.mine], ['home', [], true, mine]);
    assert.deepEqual(owned(keep), { cats: [mine], out: mine.id });
  }],
  ['kept in two tabs', () => {
    const { open, keep } = browser(), one = open(link(SAMPLES[1])), two = open(link(SAMPLES[1]));
    assert.deepEqual([keepKitten(keep, two.mine), keepKitten(keep, one.mine)], [true, true]);
    assert.deepEqual(owned(keep), { cats: [one.mine], out: one.mine.id });
  }],
  ['room again after a visit that was not stored', () => {
    const { open, keep, storage } = browser();
    storage.full();
    const { mine, saved } = open(link(SAMPLES[1]));
    storage.full(false);
    assert.deepEqual([saved, keepKitten(keep, mine), owned(keep).cats], [false, true, [mine]]);
  }],
  ["a passport of a cat I don't have asks first", () => {
    const { open, keep, storage } = browser(), { mine } = open(link(SAMPLES[1]));
    keepKitten(keep, mine);
    const before = storage.text(), first = open(passport(SAMPLES[2])), again = open(passport(SAMPLES[2]));
    assert.deepEqual([first.news, first.asked, first.newer], ['passport', { cat: SAMPLES[2], life: LIFE }, null]);
    assert.deepEqual([first.mine, first.owner, first.guests], [mine, true, [SAMPLES[1], SAMPLES[2]]]);
    assert.deepEqual(again, first, 'asked again when opened again');
    assert.equal(storage.text(), before, 'nothing is stored');
    assert.deepEqual(open().guests, [SAMPLES[1]]);
  }],
  ['a passport in an empty browser', () => {
    const { open, keep, storage } = browser(), first = open(passport(SAMPLES[2]));
    assert.deepEqual([first.news, first.asked, first.mine, first.owner, first.guests], ['passport', { cat: SAMPLES[2], life: LIFE }, SAMPLES[2], false, []]);
    assert.equal(storage.length, 0, 'nothing is stored');
    assert.equal(adopt(keep, first.asked), 'added');
    const next = open();
    assert.deepEqual([next.mine, next.owner, next.news, keep.me().cats[0].life], [SAMPLES[2], true, null, LIFE]);
  }],
  ['"No, just visiting" makes a passport an ordinary visit', () => {
    const { open, keep } = browser(), { asked } = open(passport(SAMPLES[2])), visit = open(link(asked.cat));
    assert.deepEqual([visit.news, visit.guests, visit.asked, visit.owner], ['visit', [SAMPLES[2]], null, false]);
    assert.equal(visit.mine.name, 'Kedi');
    adopt(keep, open(passport(SAMPLES[2])).asked);             // and it can still be brought in
    const home = open();
    assert.deepEqual([home.mine, home.guests], [SAMPLES[2], []], 'my own cat is not also a visitor');
  }],
  ['my own cat, from any kind of link', () => {
    const cat = SAMPLES[1], { open, keep } = browser();   // rev 3
    adopt(keep, { cat, life: LIFE });
    assert.deepEqual([open().known, open(link(SAMPLES[2])).known, open(passport(SAMPLES[3])).known], [null, null, null], 'not mine');
    keep.saveVisits({ day: 0, guests: [], kitten: null });
    const before = keep.me();
    for (const kind of [0, PASSPORT, LINK]) for (const rev of [2, 3, 4]) {
      const other = { ...cat, rev, name: 'Mavi' }, life = kind === PASSPORT ? LIFE : null, got = open(`#${pack(other, kind, life)}`);
      assert.deepEqual([got.news, got.asked, got.newer, got.guests, got.mine, got.known], ['home', null, rev > 3 ? { cat: other, life } : null, [], cat, cat], `kind ${kind}, revision ${rev}`);
    }
    assert.deepEqual(keep.me(), before);
  }],
  ['the next day', () => {
    const { open } = browser(), { mine } = open(link(SAMPLES[1])), next = open('', 1);
    assert.deepEqual([next.guests, next.mine], [[], mine]);
  }],
  ['the clock jumps back', () => {
    const { open } = browser();
    open(link(SAMPLES[1]));
    assert.deepEqual(open('', -1).guests, [SAMPLES[1]]);
  }],
  ['a cut link', () => {
    const cut = browser().open('#' + KEDI_LINK.slice(0, 50)), other = browser().open('#about');
    assert.deepEqual([cut.news, cut.guests, cut.mine.name], ['unread', [], 'Kedi']);
    assert.equal(other.news, null);
  }],
  ['storage is blocked', () => {
    const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
    for (const storage of [null, full]) {
      const { open, keep } = browser(storage), seen = open(link(SAMPLES[1]));
      assert.deepEqual([seen.guests, seen.mine.name, seen.saved], [[SAMPLES[1]], 'Kedi', false]);
      assert.equal(keepKitten(keep, seen.mine), false);
    }
  }],
  ['a kitten is not lost when keeping it fails', () => {
    const { open, keep, storage } = browser(), { mine } = open();
    storage.full();
    assert.equal(keepKitten(keep, mine), false);
    storage.full(false);
    assert.deepEqual(open().mine, mine);
  }],
  ['storage is damaged', () => {
    const wrong = KEDI_LINK.replace(/.$/, '9');
    for (const text of ['{', '[]', 'null', '7', '{"cats":"x"}', '{"cats":[null,7]}', JSON.stringify({ v: 1, out: 1, cats: [{ code: wrong }] })]) {
      const storage = memoryStorage();
      storage.setItem('next:kedi:me', text); storage.setItem('next:kedi:visits', text);
      const { open, keep } = browser(storage), { mine, owner, guests } = open();
      assert.deepEqual([mine.name, owner, guests], ['Kedi', false, []], text);
      assert.equal(keepKitten(keep, mine), true, text);
      assert.deepEqual(owned(keep), { cats: [mine], out: mine.id }, text);
      if (text.includes(wrong)) assert.ok(storage.getItem('next:kedi:me').includes(wrong), 'the unreadable cat is still there');
    }
  }],
  ['the live game is untouched', () => {
    const { open, keep, storage } = browser();
    keepKitten(keep, open(link(SAMPLES[1])).mine); open('', 1);
    assert.deepEqual(storage.keys(), ['next:kedi:me', 'next:kedi:visits']);
  }],
];
