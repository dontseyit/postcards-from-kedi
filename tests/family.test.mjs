// Families: a kitten that takes after two cats, whether one waits, keeping it, and who takes after whom. Run with
// node tests/run.mjs.

import assert from 'node:assert/strict';
import { createKeep, newOwn } from '../js/keep/store.js';
import { ROOM, FRIENDS, befriend, change, sendHome } from '../js/keep/mine.js';
import { known, family, kittenHere, keepToo } from '../js/keep/family.js';
import { kittenOf } from '../js/travel/kitten.js';
import { newborn, looks } from '../js/travel/newborn.js';
import { pack, unpack, asParent } from '../js/travel/record.js';
import { COATS, TRAITS } from '../js/travel/tables.js';
import { mulberry32 } from '../js/core/rng.js';
import { SAMPLES } from './samples.js';
import { memoryStorage } from './tools/storage.mjs';

const [KEDI, BONCUK, DUMAN, ZEYTIN, SEKER] = SAMPLES, DAY = 400, PINNED = [478982092, 707212286, 992935];
const ids = (cats) => cats.map((cat) => cat && cat.id);
/** A browser where mine is out, these cats are visiting today, and each of them has met mine. */
function home({ mine = [KEDI], guests = [DUMAN], outcome = 'cuddle', met = DAY, storage = memoryStorage() } = {}) {
  const keep = createKeep(storage);
  keep.saveMe({ cats: mine.map((cat) => newOwn(cat)), out: mine[0].id }); keep.saveVisits({ day: DAY, guests, kitten: null });
  guests.forEach((cat) => befriend(keep, mine[0].id, cat, outcome, met));
  return { storage, keep, here: (day = DAY, present = guests) => kittenHere(keep, mine[0].id, day, present) };
}
/** Pairs as they come: every other one is a cat and a kitten it brought to somebody. */
function pairs(n) {
  const rnd = mulberry32(6);
  return Array.from({ length: n }, (_, k) => { const a = newborn(rnd, 300); return [a, newborn(rnd, 300, k % 2 ? a : null)]; });
}

export default [
  ['the same kitten every time', () => {
    const kitten = kittenOf(KEDI, DUMAN, DAY), theirs = kittenOf(DUMAN, KEDI, DAY);
    assert.deepEqual(kittenOf(KEDI, DUMAN, DAY), kitten);
    assert.notEqual(theirs.id, kitten.id, "a friend's phone has a littermate");
    assert.deepEqual([kitten.parents, theirs.parents], [[asParent(KEDI), asParent(DUMAN)], [asParent(KEDI), asParent(DUMAN)]]);
  }],
  ['its id is frozen: by it a pair has had its kitten', () => {
    assert.deepEqual([kittenOf(KEDI, DUMAN, DAY), kittenOf(DUMAN, KEDI, DAY), kittenOf(BONCUK, SEKER, DAY)].map((c) => c.id), PINNED);
    const redrawn = { ...DUMAN, name: 'Mavi', rev: 9, coat: 3, pattern: 1, traits: { ...DUMAN.traits, bold: 7 }, mark: ZEYTIN.mark };
    assert.equal(kittenOf(KEDI, redrawn, DAY + 9).id, PINNED[0]);
  }],
  ['it takes after both', () => {
    let fromList = 0;
    for (const [a, b] of pairs(2000)) {
      const c = kittenOf(a, b, DAY), [one, two] = c.coat === a.coat && c.outline === a.outline ? [a, b] : [b, a], own = (cat) => c.markings === cat.markings && c.light === cat.light;
      assert.deepEqual([c.coat, c.outline], [one.coat, one.outline]);
      if (!own(two) && !own(one)) { fromList++; assert.ok(COATS.some(own), 'markings from a good coat'); }
      for (const t of TRAITS) assert.ok(c.traits[t] >= Math.min(a.traits[t], b.traits[t]) - 1 && c.traits[t] <= Math.max(a.traits[t], b.traits[t]) + 1, t);
      assert.ok([a.habit, b.habit].includes(c.habit)); c.parts.forEach((part, i) => assert.ok([a.parts[i], b.parts[i]].includes(part)));
      assert.deepEqual([c.style, c.mark, c.accessory, c.name, c.rev, c.born], [a.style, null, 0, 'Kedi', 0, DAY]);
      assert.deepEqual(unpack(pack(c)).cat, c);
    }
    assert.ok(fromList > 0 && fromList < 1200, `${fromList} of 2000 needed markings from the list`);
  }],
  ["nobody's double", () => {
    for (const [a, b] of pairs(2000)) assert.ok(![a, b].map(looks).includes(looks(kittenOf(a, b, DAY))), `${pack(a)} ${pack(b)}`);
  }],
  ['one waits after a cuddle or play', () => {
    for (const outcome of ['cuddle', 'play']) {
      const { storage, here } = home({ outcome }), found = { kitten: kittenOf(KEDI, DUMAN, DAY), other: DUMAN };
      assert.deepEqual(here(), found); assert.deepEqual(kittenHere(createKeep(storage), KEDI.id, DAY, [DUMAN]), found, 'after a reload too');
    }
    for (const outcome of ['ignore', 'chase', 'sit apart', 'theft', '__proto__']) assert.equal(home({ outcome }).here(), null, outcome);
  }],
  ['and only then', () => {
    assert.equal(home({ met: DAY - 1 }).here(), null, 'met yesterday');
    assert.equal(home().here(DAY + 1), null, "yesterday's guest");
    assert.equal(home({ guests: [{ ...DUMAN, born: DAY - 2 }] }).here(), null, 'a kitten is visiting');
    assert.equal(home({ mine: [{ ...KEDI, born: DAY - 2 }] }).here(), null, 'mine is a kitten');
    assert.ok(home({ mine: [{ ...KEDI, born: DAY - 3 }] }).here(), 'three days old is grown');
    assert.equal(kittenHere(home().keep, ZEYTIN.id, DAY, [DUMAN]), null, 'not my cat');
    assert.equal(kittenHere(createKeep(null), KEDI.id, DAY, [DUMAN]), null, 'storage is switched off');
    const { keep, here } = home(); sendHome(keep, DUMAN.id); assert.equal(here(), null, 'sent home');
  }],
  ['only of a guest who is in this garden: another tab may have let a newer one in', () => {
    const { here } = home({ guests: [BONCUK, DUMAN] });
    assert.equal(here(DAY, [BONCUK]).other.id, BONCUK.id); assert.equal(here(DAY, []), null);
  }],
  ['two guests: the newest first, then the other', () => {
    const { keep, here } = home({ guests: [BONCUK, DUMAN] }), first = here();
    assert.equal(first.other.id, DUMAN.id); keepToo(keep, first.kitten);
    assert.equal(here().other.id, BONCUK.id); keepToo(keep, here().kitten); assert.equal(here(), null);
  }],
  ['kept, and kept once', () => {
    const { storage, keep, here } = home(), { kitten } = here(), tab = createKeep(storage);
    assert.deepEqual([keepToo(keep, kitten), keepToo(keep, kitten), keepToo(tab, kitten)], ['added', 'added', 'added']);
    assert.deepEqual(keep.me(), { cats: [newOwn(KEDI), newOwn(kitten)], out: KEDI.id }, 'mine is still out');
    assert.equal(here(), null);
    change(keep, kitten.id, { name: 'Mila', coat: 3 }); assert.equal(here(), null, 'renamed and redrawn, it is the same one');
  }],
  ['no room for it', () => {
    const many = [KEDI, ...Array.from({ length: ROOM - 1 }, (_, k) => ({ ...BONCUK, id: 1000 + k }))], { keep, here } = home({ mine: many }), kitten = kittenOf(KEDI, DUMAN, DAY);
    assert.equal(here(), null); assert.equal(keepToo(keep, kitten), 'full'); assert.deepEqual(ids(keep.me().cats.map((own) => own.cat)), ids(many));
    const full = home(), before = full.storage.getItem('kedi:me'), refuses = { getItem: (key) => full.storage.getItem(key), setItem() { throw new Error('full'); } };
    assert.equal(keepToo(createKeep(refuses), kitten), 'failed'); assert.equal(full.storage.getItem('kedi:me'), before);
    assert.equal(keepToo(createKeep(null), kitten), 'failed');
  }],
  ['everyone this device knows, each once', () => {
    const { keep } = home({ mine: [KEDI, ZEYTIN], guests: [BONCUK, DUMAN] });
    befriend(keep, KEDI.id, SEKER, 'ignore', DAY - 3); befriend(keep, KEDI.id, { ...ZEYTIN, name: 'Old' }, 'ignore', DAY - 3);
    assert.deepEqual(known(keep), [KEDI, ZEYTIN, BONCUK, DUMAN, SEKER]);
    assert.deepEqual(known(createKeep(null)), []);
  }],
  ['above and below', () => {
    const first = newborn(mulberry32(1), DAY, DUMAN), both = kittenOf(KEDI, DUMAN, DAY), all = [KEDI, DUMAN, first, both];
    const of = (cat, cats = all) => { const { above, below } = family(cat, cats); return [ids(above), ids(below)]; };
    assert.deepEqual(of(first), [[DUMAN.id], []], 'a first kitten takes after one');
    assert.deepEqual(of(both), [[KEDI.id, DUMAN.id], []]);
    assert.deepEqual([of(KEDI), of(DUMAN)], [[[], [both.id]], [[], [first.id, both.id]]]);
    assert.deepEqual(of(both, [both, DUMAN]), [[null, DUMAN.id], []], 'one this device does not know');
    assert.deepEqual(of(both, []), [[null, null], []]);
    assert.deepEqual(of({ ...both, parents: [0, 0] }), [[], []]); assert.deepEqual(of({ ...KEDI, id: 2 ** 24 * 7 }), [[], []], 'number 0 is nobody');
  }],
  ['made-up families', () => {
    const own = { ...KEDI, parents: [asParent(KEDI), asParent(KEDI)] }, a = { ...DUMAN, name: '__proto__', parents: [asParent(BONCUK), 0] }, b = { ...BONCUK, name: '<img src=x>', parents: [asParent(DUMAN), asParent(DUMAN)] }, all = [own, a, b];
    assert.deepEqual(family(own, all), { above: [], below: [] }, 'its own parent');
    assert.deepEqual([family(a, all), family(b, all)], [{ above: [b], below: [b] }, { above: [a], below: [a] }]);
  }],
  ['one that a cat of mine takes after is never dropped', () => {
    const kitten = kittenOf(KEDI, DUMAN, DAY), { keep } = home({ mine: [KEDI, kitten], guests: [], met: 1 }), nth = (k) => ({ ...BONCUK, id: 1000 + k });
    befriend(keep, KEDI.id, DUMAN, 'cuddle', 1);
    for (let k = 0; k < FRIENDS + 3; k++) befriend(keep, KEDI.id, nth(k), 'play', 10 + k);
    const friends = ids(keep.friends().map((f) => f.cat));
    assert.equal(friends.length, FRIENDS); assert.deepEqual([friends[0], friends.at(-1)], [1000 + FRIENDS + 2, DUMAN.id]); assert.ok(!friends.includes(1003) && friends.includes(1004));
  }],
];
