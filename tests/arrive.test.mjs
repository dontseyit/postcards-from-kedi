// Who is in the garden after a link is opened: kittens, guests, coming home, and what is kept. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { newborn, chanceLook } from '../js/travel/newborn.js';
import { createKeep, newOwn } from '../js/keep/store.js';
import { arrive, keepKitten } from '../js/keep/arrive.js';
import { adopt, befriend, leave, take, story } from '../js/keep/mine.js';
import { pack, PASSPORT, LINK } from '../js/travel/record.js';
import { catKeys, catHex } from '../js/travel/look.js';
import { COATS, TRAITS } from '../js/travel/tables.js';
import { SAMPLES } from './samples.js';
import { mulberry32 } from '../js/core/rng.js';
import { memoryStorage } from './tools/storage.mjs';

const NOON = new Date(2026, 11, 23, 12).getTime(), DAY = 864e5;   // day 356
const KEDI_LINK = '103000264918269229312352213361583999748112020243517603337368';  // pinned in record.test.mjs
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

const NEEDS = { energy: 60, hunger: 20, thirst: 20, fun: 60, love: 60 };
/** An owner who left some hours before NOON of that day, opening the page on the days until something of a kind waits. */
function waits(kind, friends = []) {
  for (let days = 1; days < 200; days++) {
    const b = browser(), [KEDI] = SAMPLES;
    b.keep.saveMe({ cats: [newOwn(KEDI, LIFE)], out: KEDI.id });
    friends.forEach((cat, i) => befriend(b.keep, KEDI.id, cat, 'play', 300 + i));
    leave(b.keep, KEDI.id, { at: NOON + days * DAY - 9 * 3600e3, needs: NEEDS });
    const found = b.open('', days);
    if ((found.news === 'friend' ? 'friend' : found.waits?.kind) === kind) return { b, days, found, KEDI };
  }
  return assert.fail(`${kind} never came`);
}

export default [
  ['what waits is the same all day, until it is taken', () => {
    for (const kind of ['gift', 'fallen']) {
      const { b, days, found } = waits(kind);
      assert.deepEqual([b.open('', days).waits, b.open('', days).waits, found.guests, found.news], [found.waits, found.waits, [], null]);
      assert.equal(b.open(link(SAMPLES[1]), days).waits, null, 'a scan comes first');
      assert.equal(take(b.keep), true);
      assert.equal(b.open('', days).waits, null);
    }
  }],
  ['an old friend drops by', () => {
    const [, BONCUK] = SAMPLES, { b, days, found, KEDI } = waits('friend', [BONCUK]), day = 356 + days;
    assert.deepEqual([ids(found.guests), found.waits, found.owner], [[BONCUK.id], null, true]);
    assert.deepEqual(story(b.keep, KEDI.id, BONCUK.id, day), { n: 2, today: false });
    const again = b.open('', days);
    assert.deepEqual([ids(again.guests), again.waits], [[BONCUK.id], null], 'it is still here after a reload');
  }],
  ['nothing waits for someone without a cat, or while a guest is here', () => {
    for (let days = 1; days < 40; days++) {
      const none = browser().open('', days); assert.deepEqual([none.waits, none.guests], [null, []]);
      const b = browser(), [KEDI, BONCUK] = SAMPLES;
      b.keep.saveMe({ cats: [newOwn(KEDI, LIFE)], out: KEDI.id }); b.open(link(BONCUK), days);
      leave(b.keep, KEDI.id, { at: NOON + days * DAY - 9 * 3600e3, needs: NEEDS });
      const { waits: found, guests } = b.open('', days); assert.deepEqual([found, ids(guests)], [null, [BONCUK.id]]);
    }
  }],
  ['odd things in the visits are read as nothing', () => {
    for (const odd of [5, { day: 'x' }, { day: 357, kind: 'sofa' }, { day: 357, kind: 'gift', gift: 'sofa' }]) {
      const b = browser(memoryStorage({ 'kedi:visits': JSON.stringify({ v: 1, day: 357, guests: [], waits: odd }) }));
      assert.equal(b.keep.visits().waits, null, JSON.stringify(odd));
    }
  }],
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
  ['without a scan everybody starts with the white Kedi, each with a nature of its own', () => {
    const [KEDI] = SAMPLES, natures = new Set();
    for (let seed = 0; seed < 50; seed++) {
      const { mine, owner, news } = browser(memoryStorage(), seed).open();
      assert.deepEqual([drawn(mine), mine.name, mine.mark, mine.accessory, mine.parents, mine.born, owner, news], [drawn(KEDI), 'Kedi', null, 0, null, 356, false, null]);
      natures.add(JSON.stringify([mine.traits, mine.habit]));
    }
    assert.ok(natures.size > 45, `${natures.size} natures`);
  }],
  ["a friend's code before the cat is made: the kitten takes after the visitor", () => {
    const [, BONCUK, DUMAN] = SAMPLES, { keep, open } = browser(), white = open().mine, { mine } = open(link(BONCUK));
    assert.notEqual(mine.id, white.id); assert.deepEqual(mine.parents, [BONCUK.id % 2 ** 24, 0]);
    assert.equal(open(link(DUMAN)).mine.id, mine.id, 'one that takes after somebody stays');
    assert.equal(open().mine.id, mine.id); assert.equal(keep.me().cats.length, 0);
  }],
  ['once it is made, a scan is a visit to it', () => {
    const { keep, open } = browser(), { mine } = open(); keepKitten(keep, mine);
    const { mine: later, owner, guests } = open(link(SAMPLES[1]));
    assert.deepEqual([later.id, owner, ids(guests)], [mine.id, true, [SAMPLES[1].id]]);
  }],
  ["until it is somebody's, a kitten was born today", () => {
    const { keep, open } = browser(), first = open(link(SAMPLES[1])).mine, later = open('', 5).mine;
    assert.deepEqual([later.id, first.born, later.born], [first.id, 356, 361]);
    keepKitten(keep, later); assert.equal(open('', 9).mine.born, 361);
    for (const days of [-400, 9000]) { const odd = browser(); odd.open(); pack(odd.open('', days).mine); }   // a clock that is years out
  }],
  ['a look by chance is always another one, and after a scan it takes after the visitor', () => {
    const [KEDI, BONCUK] = SAMPLES;
    for (let seed = 0; seed < 300; seed++) for (const visitor of [null, BONCUK]) {
      const look = chanceLook(mulberry32(seed), visitor, KEDI), cat = { ...KEDI, ...look };
      assert.notEqual(drawn(cat), drawn(KEDI)); assert.deepEqual(Object.keys(look).sort(), ['coat', 'light', 'markings', 'outline', 'parts', 'pattern']);
      if (visitor) assert.ok(look.coat === BONCUK.coat || look.markings === BONCUK.markings);
      pack(cat);
    }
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
    assert.deepEqual([next.guests, next.mine], [[], { ...mine, born: 357 }]);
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
      storage.setItem('kedi:me', text); storage.setItem('kedi:visits', text);
      const { open, keep } = browser(storage), { mine, owner, guests } = open();
      assert.deepEqual([mine.name, owner, guests], ['Kedi', false, []], text);
      assert.equal(keepKitten(keep, mine), true, text);
      assert.deepEqual(owned(keep), { cats: [mine], out: mine.id }, text);
      if (text.includes(wrong)) assert.ok(storage.getItem('kedi:me').includes(wrong), 'the unreadable cat is still there');
    }
  }],
  ['a visit writes nothing under the names of the old game', () => {
    const { open, keep, storage } = browser();
    keepKitten(keep, open(link(SAMPLES[1])).mine); open('', 1);
    assert.deepEqual(storage.keys(), ['kedi:me', 'kedi:visits']);
  }],
];
