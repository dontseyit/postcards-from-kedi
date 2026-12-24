// Everything that changes my cats: edits from two tabs, revisions, passports coming in, forgetting. Run with
// node tests/run.mjs.

import assert from 'node:assert/strict';
import { createKeep } from '../next/js/keep/store.js';
import { ROOM, leave, warm, keepGift, change, markSent, markSaved, markOffered, adopt, letOut, sendHome, forgetAll, offerPassport } from '../next/js/keep/mine.js';
import { pack } from '../next/js/travel/record.js';
import { SAMPLES } from '../next/js/travel/samples.js';
import { memoryStorage } from './tools/storage.mjs';

const [KEDI, BONCUK, DUMAN, ZEYTIN] = SAMPLES, ME = 'next:kedi:me', NO_GIFTS = [0, 0, 0, 0, 0, 0];
const own = (cat, more = {}) => ({ cat, life: { bond: 0, gifts: NO_GIFTS }, sent: false, changed: false, saved: false, offered: null, rest: null, today: { day: 0, did: [] }, ...more });
/** A browser that owns these cats, the first one out. */
function home(...cats) {
  const storage = memoryStorage(), keep = createKeep(storage);
  keep.saveMe({ cats: cats.map((c) => (c.cat ? c : own(c))), out: (cats[0].cat ?? cats[0]).id });
  return { storage, keep, of: (cat) => keep.me().cats.find((c) => c.cat.id === cat.id) };
}

export default [
  ["step 1's storage still opens", () => {
    const keep = createKeep(memoryStorage({ [ME]: JSON.stringify({ v: 1, out: BONCUK.id, cats: [{ code: pack(BONCUK) }] }) }));
    assert.deepEqual(keep.me(), { cats: [own(BONCUK)], out: BONCUK.id });
  }],
  ['a life and its marks survive', () => {
    const cat = own(KEDI, { life: { bond: 40, gifts: [3, 0, 1, 0, 2, 0] }, sent: true, changed: true, saved: true, offered: 356 });
    assert.deepEqual(home(cat).of(KEDI), cat);
  }],
  ['marks that make no sense are read as none', () => {
    const { storage, keep } = home(KEDI), text = JSON.parse(storage.getItem(ME));
    Object.assign(text.cats[0], { sent: 'yes', changed: 1, saved: {}, offered: 'x' });
    storage.setItem(ME, JSON.stringify(text));
    assert.deepEqual(keep.me().cats, [own(KEDI)]);
  }],
  ['how it was when the page was left', () => {
    const { storage, keep, of } = home(own(KEDI, { life: { bond: 9, gifts: [1, 0, 0, 0, 0, 0] }, sent: true }), BONCUK), text = () => JSON.parse(storage.getItem(ME));
    const needs = { energy: 61.23456, hunger: 40, thirst: 30, fun: 55, love: 50 }, left = leave(keep, KEDI.id, { at: 1000, needs });
    assert.deepEqual(left, own(KEDI, { life: { bond: 9, gifts: [1, 0, 0, 0, 0, 0] }, sent: true, rest: { at: 1000, needs: { ...needs, energy: 61.2 } } }));
    assert.deepEqual([of(KEDI), of(BONCUK)], [left, own(BONCUK)]);
    assert.equal(leave(keep, DUMAN.id, { at: 1000, needs }), null, 'not mine');
    for (const rest of [5, { at: 'x', needs }, { at: 1000 }, { at: 1000, needs: { ...needs, fun: null } }, { at: 1000, needs: { ...needs, love: 400 } }]) {
      const broken = text(); broken.cats[0].rest = rest; broken.cats[0].today = { day: 'x', did: 7 };
      storage.setItem(ME, JSON.stringify(broken));
      assert.deepEqual([of(KEDI).rest, of(KEDI).today], [null, { day: 0, did: [] }], JSON.stringify(rest));
    }
  }],
  ['the bond grows by one for each kind, once a day', () => {
    const { keep, of } = home(own(KEDI, { life: { bond: 18, gifts: NO_GIFTS } }), BONCUK), did = (act, day) => { const { up } = warm(keep, KEDI.id, act, day); return [of(KEDI).life.bond, up]; };
    assert.deepEqual([did('stroke', 5), did('stroke', 5), did('call', 5), did('stroke', 5)], [[19, -1], [19, -1], [20, 1], [20, -1]]);
    assert.deepEqual([did('stroke', 6), of(KEDI).today, of(BONCUK).life.bond], [[21, -1], { day: 6, did: ['stroke'] }, 0]);
    adopt(keep, { cat: KEDI, life: { bond: 100, gifts: NO_GIFTS } });
    assert.deepEqual(did('feed', 6), [100, -1]);
    assert.equal(warm(keep, DUMAN.id, 'stroke', 6), null);
  }],
  ['a gift is kept', () => {
    const { keep, of } = home(own(KEDI, { life: { bond: 3, gifts: [0, 1022, 0, 0, 0, 5] } }));
    assert.deepEqual([keepGift(keep, KEDI.id, 'feather'), keepGift(keep, KEDI.id, 'feather'), keepGift(keep, KEDI.id, 'shell')].map((o) => o.life.gifts), [[0, 1023, 0, 0, 0, 5], [0, 1023, 0, 0, 0, 5], [0, 1023, 0, 0, 0, 6]]);
    assert.equal(keepGift(keep, KEDI.id, 'sofa'), null); assert.deepEqual(of(KEDI).life, { bond: 3, gifts: [0, 1023, 0, 0, 0, 6] });
  }],
  ['two tabs change one cat', () => {
    const { storage, of } = home(KEDI), a = createKeep(storage), b = createKeep(storage);
    a.me(); b.me();
    assert.equal(change(a, KEDI.id, { name: 'Simit' }).cat.name, 'Simit');
    assert.deepEqual(change(b, KEDI.id, { coat: 28 }), of(KEDI));
    change(a, KEDI.id, { traits: { bold: 7 } }); change(b, KEDI.id, { traits: { bossy: 0 } });
    const { cat, changed } = of(KEDI);
    assert.deepEqual([cat.name, cat.coat, cat.traits, changed], ['Simit', 28, { ...KEDI.traits, bold: 7, bossy: 0 }, true]);
  }],
  ['a revision goes up once after each time it was sent', () => {
    const { keep, of } = home(KEDI), rev = () => [of(KEDI).cat.rev, of(KEDI).sent];
    change(keep, KEDI.id, { coat: 1 }); change(keep, KEDI.id, { coat: 2 });
    assert.deepEqual(rev(), [0, false]);
    markSent(keep, KEDI.id);
    assert.deepEqual(rev(), [0, true]);
    change(keep, KEDI.id, { coat: 3 });
    assert.deepEqual(rev(), [1, false]);
    change(keep, KEDI.id, { coat: 4 });
    assert.deepEqual(rev(), [1, false]);
    const old = home(own({ ...KEDI, rev: 255 }, { sent: true }));
    assert.equal(change(old.keep, KEDI.id, { coat: 1 }).cat.rev, 255);
  }],
  ['nothing new is no change', () => {
    const { keep, storage } = home(own(KEDI, { sent: true })), before = storage.text();
    assert.deepEqual(change(keep, KEDI.id, { name: ' Kedi ', coat: KEDI.coat }), own(KEDI, { sent: true }));
    assert.equal(storage.text(), before);
  }],
  ['who it is never changes', () => {
    const { keep, of } = home(ZEYTIN);
    change(keep, ZEYTIN.id, { id: 5, born: 1, rev: 9, parents: [1, 2], name: 'A' });
    assert.deepEqual(of(ZEYTIN).cat, { ...ZEYTIN, name: 'A' });
  }],
  ['impossible changes change nothing', () => {
    const { keep, storage } = home(KEDI), before = storage.text();
    for (const patch of [{ name: '' }, { coat: 64 }, { parts: [4, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, { parts: [] }, { traits: { bold: 8 } }, { mark: { pixels: '1', colour: 9, place: 0 } }]) {
      assert.equal(change(keep, KEDI.id, patch), null, JSON.stringify(patch));
    }
    assert.equal(change(keep, 7, { name: 'A' }), null, 'a cat that is not mine');
    assert.equal(storage.text(), before);
  }],
  ['storage is full, or missing', () => {
    const { keep, storage } = home(KEDI, BONCUK);
    keep.saveVisits({ day: 356, guests: [DUMAN], kitten: null });
    const before = storage.text(), all = (k) => [
      change(k, KEDI.id, { name: 'Simit' }), markSent(k, KEDI.id), markSaved(k, KEDI.id), markOffered(k, KEDI.id, 356),
      adopt(k, { cat: ZEYTIN, life: null }), letOut(k, BONCUK.id), sendHome(k, DUMAN.id)];
    storage.full();
    assert.deepEqual(all(keep), [null, null, null, null, 'failed', false, false]);
    assert.equal(storage.text(), before);
    assert.deepEqual(all(createKeep(null)), [null, null, null, null, 'failed', false, false]);
    assert.equal(forgetAll(null), false);
  }],
  ['a passport brings in a cat I do not have', () => {
    const { keep, of } = home(KEDI), life = { bond: 40, gifts: [3, 0, 1, 0, 2, 0] };
    assert.equal(adopt(keep, { cat: BONCUK, life }), 'added');
    assert.equal(keep.me().out, BONCUK.id);
    assert.deepEqual(of(BONCUK), own(BONCUK, { life, sent: true, saved: true }));   // a picture of it is out there, and its owner has one
    const full = home(...Array.from({ length: ROOM }, (_, i) => ({ ...KEDI, id: i + 1 }))), before = full.storage.text();
    assert.equal(adopt(full.keep, { cat: BONCUK, life }), 'full');
    assert.equal(full.storage.text(), before);
    assert.equal(adopt(full.keep, { cat: { ...KEDI, id: 9 }, life }), 'updated', 'one of the 20 can still come back');
    assert.equal(full.keep.me().out, 9);
  }],
  ['a passport of a cat I still have never makes it older or loves me less', () => {
    const mine = own(BONCUK, { life: { bond: 50, gifts: [1, 5, 0, 0, 0, 0] }, changed: true }), life = { bond: 40, gifts: [3, 0, 1, 0, 0, 0] };
    for (const rev of [BONCUK.rev - 1, BONCUK.rev]) {
      const { keep, of } = home(KEDI, mine);
      assert.equal(adopt(keep, { cat: { ...BONCUK, rev, name: 'Eski' }, life }), 'updated');
      assert.deepEqual(of(BONCUK), { ...mine, life: { bond: 50, gifts: [3, 5, 1, 0, 0, 0] } });
      assert.equal(keep.me().out, BONCUK.id);
    }
    const { keep, of } = home(KEDI, mine), newer = { ...BONCUK, rev: BONCUK.rev + 1, name: 'Yeni' };
    assert.equal(adopt(keep, { cat: newer, life: null }), 'updated');
    assert.deepEqual(of(BONCUK), { ...mine, cat: newer, sent: true });
  }],
  ['letting another cat out', () => {
    const { keep } = home(KEDI, BONCUK);
    assert.deepEqual([letOut(keep, BONCUK.id), keep.me().out, letOut(keep, 7), keep.me().out], [true, BONCUK.id, false, BONCUK.id]);
  }],
  ['sending a visitor home', () => {
    const { keep } = home(KEDI);
    keep.saveVisits({ day: 356, guests: [BONCUK, DUMAN], kitten: ZEYTIN });
    assert.equal(sendHome(keep, BONCUK.id), true);
    assert.deepEqual(keep.visits(), { day: 356, guests: [DUMAN], kitten: ZEYTIN, waits: null });
  }],
  ['forgetting everything leaves the live game alone', () => {
    const { storage } = home(KEDI);
    for (const key of ['garden-cat:index', 'next:kedi:visits', 'next:more', 'garden-cat:world:1', 'xnext:']) storage.setItem(key, '1');
    assert.equal(forgetAll(storage), true);
    assert.deepEqual(storage.keys(), ['garden-cat:index', 'garden-cat:world:1', 'xnext:']);
  }],
  ['when a passport is offered', () => {
    const on = (more, day = 356) => offerPassport(own(KEDI, { changed: true, ...more }), day);
    assert.deepEqual([on({ saved: true }), on({ changed: false })], [false, false]);
    assert.deepEqual([null, 356, 355, 354, 353, 300].map((offered) => on({ offered })), [true, true, false, false, true, true]);
    assert.equal(on({ offered: 400 }), true, 'a clock that was ahead does not hide it for good');
    const { keep, of } = home(KEDI);
    assert.equal(markOffered(keep, KEDI.id, 356).offered, 356);
    assert.equal(markSaved(keep, KEDI.id).saved, true);
    assert.deepEqual(of(KEDI), own(KEDI, { saved: true, offered: 356 }));
  }],
  ['a change makes the last passport an old one', () => {
    const { keep, of } = home(own(KEDI, { changed: true, saved: true, offered: 356 }));
    change(keep, KEDI.id, { name: ' Kedi ' });
    assert.equal(of(KEDI).saved, true, 'nothing new');
    change(keep, KEDI.id, { coat: 1 });
    assert.deepEqual([of(KEDI).saved, offerPassport(of(KEDI), 356), offerPassport(of(KEDI), 357), offerPassport(of(KEDI), 359)], [false, true, false, true]);
    adopt(keep, { cat: BONCUK, life: null }); change(keep, BONCUK.id, { coat: 1 });
    assert.equal(offerPassport(of(BONCUK), 356), true, 'also for a cat that a passport brought in');
  }],
  ['cats this page cannot read are kept', () => {
    const { storage, keep } = home(KEDI, BONCUK), text = JSON.parse(storage.getItem(ME)), later = { code: '123', from: 'a newer page' };
    storage.setItem(ME, JSON.stringify({ ...text, cats: [later, ...text.cats] }));
    const there = () => assert.ok(storage.getItem(ME).includes(JSON.stringify(later)));
    change(keep, KEDI.id, { name: 'Simit' }); there();
    adopt(keep, { cat: DUMAN, life: null }); there();
    letOut(keep, BONCUK.id); there();
    assert.equal(keep.me().cats.length, 3);
  }],
];
