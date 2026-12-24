// The travelling cat's record: a cat to digits and back, and everything a stranger's link may try.
// Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { pack, unpack, linkFor, codeFor, cleanName, shownName, dayOf, QR, PASSPORT, LINK } from '../next/js/travel/record.js';
import { PATTERNS, ACCESSORIES } from '../next/js/travel/tables.js';
import { SAMPLES } from '../next/js/travel/samples.js';
import { mulberry32 } from '../js/core/rng.js';

/** Worked out from the table in the spec with rawRecord below, never copied from pack(). */
const PINNED = ['103000264918269229312352213361583999748112020243517603337368',
  '6861577300284653200877187283232985842555643618381447157573006225',
  '28036838539929062120015430993483121602273499938725481886515406',
  '8601009577390880131316342212495939412377212477685716536845815955267231182009',
  '2514573463741165637410346543045491429098450182936598090727736684653333437320760104824352702'];

/**
 * A second encoder, written straight from the spec's table with strings of 0 and 1, so it can disagree with record.js.
 * `over` replaces raw fields before the sum is added: version, kind, nameLength, nameBytes, pad ('0' or '1'), or any of the cat's.
 */
function rawRecord(cat, kind = 0, life = null, over = {}) {
  const c = { ...cat, ...over }, T = c.traits, b = (v, n) => v.toString(2).padStart(n, '0');
  const name = over.nameBytes || [...new TextEncoder().encode(c.name)];
  let s = b(over.version ?? 1, 4) + b(over.kind ?? kind, 2) + b(c.id, 32) + b(c.born, 13) + b(c.rev, 8);
  s += b(c.coat, 6) + b(c.markings, 6) + b(c.light, 6) + b(c.outline, 6) + b(c.pattern, 4) + c.parts.map((v) => b(v, 2)).join('');
  s += b(c.accessory, 4) + b(c.accessoryColour, 6) + b(T.curious, 3) + b(T.lively, 3) + b(T.bold, 3) + b(T.friendly, 3) + b(T.bossy, 3) + b(c.habit, 4) + b(c.style, 2);
  s += b(over.nameLength ?? name.length, 5) + name.map((v) => b(v, 8)).join('');
  s += c.mark ? '1' + c.mark.pixels + b(c.mark.colour, 2) + b(c.mark.place, 2) : '0';
  s += c.parents ? '1' + b(c.parents[0], 24) + b(c.parents[1], 24) : '0';
  if (kind === 1) s += b(life.bond, 7) + life.gifts.map((v) => b(v, 10)).join('');
  while (s.length % 8) s += over.pad ?? '0';
  let crc = 0xffff;
  for (const bit of s) { const top = (crc >> 15) ^ Number(bit); crc = (crc << 1) & 0xffff; if (top) crc ^= 0x1021; }
  return BigInt('0b' + s + b(crc, 16)).toString();
}

function randomCat(rnd) {
  const n = (max) => Math.floor(rnd() * max), some = (make) => (rnd() < 0.5 ? make() : null);
  return {
    id: n(2 ** 32), born: n(2 ** 13), rev: n(256), name: ['Kedi', 'Çiğdem', '猫', 'Mr. Fluff'][n(4)],
    coat: n(64), markings: n(64), light: n(64), outline: n(64), pattern: n(PATTERNS.length), parts: Array.from({ length: 10 }, () => n(4)),
    accessory: n(ACCESSORIES.length), accessoryColour: n(64), traits: { curious: n(8), lively: n(8), bold: n(8), friendly: n(8), bossy: n(8) },
    habit: n(8), style: n(3), mark: some(() => ({ pixels: Array.from({ length: 36 }, () => n(2)).join(''), colour: n(4), place: n(4) })),
    parents: some(() => [n(2 ** 24), n(2 ** 24)]),
  };
}

export default [
  // Version 1 is frozen since 24 December 2026: codes like these are on paper and in chats. If this test fails the code is wrong, never
  // the digits. Whatever changes in a record needs a new version, and version 1 must still be read.
  ['the five test cats give the pinned links', () => {
    assert.deepEqual(SAMPLES.map((c) => pack(c)), PINNED);
    assert.equal(linkFor(SAMPLES[0]), 'https://postcardsfromkedi.com/#153217078801362675423038528747245331076930863799229879438499');
    assert.deepEqual(codeFor(SAMPLES[0]), [['alpha', 'HTTPS://POSTCARDSFROMKEDI.COM/'], ['byte', '#'], ['digits', PINNED[0]]]);
    assert.deepEqual(codeFor(SAMPLES[0], { site: 'http://192.168.1.23:8000/' })[0], ['alpha', 'HTTP://192.168.1.23:8000/']);
    assert.ok(linkFor(SAMPLES[0], 'http://192.168.1.23:8000/').startsWith('http://192.168.1.23:8000/#1532'));
  }],
  ['2,000 random cats survive the trip', () => {
    const rnd = mulberry32(11);
    for (let k = 0; k < 2000; k++) {
      const cat = randomCat(rnd), kind = [QR, PASSPORT, LINK][k % 3];
      const life = kind === PASSPORT ? { bond: Math.floor(rnd() * 101), gifts: Array.from({ length: 6 }, () => Math.floor(rnd() * 1024)) } : null;
      const digits = pack(cat, kind, life);
      assert.deepEqual(unpack(digits), { cat, kind, life });
      assert.equal(digits, rawRecord(cat, kind, life));
      assert.deepEqual(unpack('#' + digits), { cat, kind, life }, 'with the # in front');
    }
  }],
  ['a full passport still fits', () => {
    const cat = { ...SAMPLES[4], name: 'ğ'.repeat(12) }, life = { bond: 100, gifts: [1023, 0, 5, 1023, 1, 2] };
    const digits = pack(cat, PASSPORT, life);
    assert.equal(digits.length, 154);
    assert.deepEqual(unpack(digits), { cat, kind: PASSPORT, life });
  }],
  ['one wrong digit is caught', () => {
    const rnd = mulberry32(5);
    let through = 0;
    for (let k = 0; k < 20000; k++) {
      const s = PINNED[k % 5], i = Math.floor(rnd() * s.length), other = (Number(s[i]) + 1 + Math.floor(rnd() * 9)) % 10;
      if (unpack(s.slice(0, i) + other + s.slice(i + 1))) through++;
    }
    assert.ok(through <= 2, `${through} of 20,000 passed`);
  }],
  ['nonsense gives null', () => {
    const bad = ['', '#', null, undefined, 42, {}, '#abc', '1'.repeat(40), '1'.repeat(171), '1'.repeat(1e6), '0' + PINNED[0], '٣'.repeat(60), PINNED[0] + '.', ' ' + PINNED[0], '##' + PINNED[0], PINNED[0] + '\n'];
    for (const text of bad) assert.equal(unpack(text), null, String(text).slice(0, 80));
  }],
  ['a valid sum does not make it valid', () => {
    const kedi = SAMPLES[0], bytes = (s) => [...new TextEncoder().encode(s)];
    assert.ok(unpack(rawRecord(kedi)), 'the untouched record is fine');
    const bad = {
      'version 2': { version: 2 }, 'kind 3': { kind: 3 }, 'padding of ones': { pad: '1' },
      'no name': { nameLength: 0, nameBytes: [] }, 'a name of 25 bytes': { nameBytes: Array(25).fill(97) }, 'a length past the end': { nameLength: 24 },
      'broken UTF-8': { nameBytes: [0xff, 0xfe] }, 'a line break': { nameBytes: bytes('Ke\ndi') }, 'a direction mark': { nameBytes: bytes('a\u202eb') },
      'only spaces': { nameBytes: bytes('   ') }, '13 letters': { nameBytes: bytes('abcdefghijklm') },
    };
    for (const [what, over] of Object.entries(bad)) assert.equal(unpack(rawRecord(kedi, 0, null, over)), null, what);
  }],
  ['unknown choices fall back to the first', () => {
    const read = unpack(rawRecord(SAMPLES[1], 0, null, { pattern: 15, accessory: 15, habit: 15, style: 3 }));
    assert.deepEqual(read.cat, { ...SAMPLES[1], pattern: 15, accessory: 15, habit: 0, style: 0 });   // the first two lists are full
    assert.equal(unpack(rawRecord(SAMPLES[1], 1, { bond: 127, gifts: [1, 2, 3, 4, 5, 6] })).life.bond, 100);
  }],
  ['a cat that does not fit is refused, not cut', () => {
    for (const over of [{ coat: 64 }, { rev: 256 }, { id: -1 }, { born: 1.5 }, { name: '' }, { name: 'a'.repeat(13) }]) {
      assert.throws(() => pack({ ...SAMPLES[0], ...over }), RangeError, JSON.stringify(over));
    }
  }],
  ['names', () => {
    assert.equal(cleanName('  Kedi '), 'Kedi');
    assert.equal(cleanName('ğ'.repeat(12)), 'ğ'.repeat(12));
    assert.equal(cleanName('😺'), '😺');
    assert.equal(cleanName('Ay\u0327se'), 'Ay\u0327se'.normalize('NFC'));
    for (const bad of ['', '   ', 'a'.repeat(13), '猫'.repeat(9), 'a\u202eb', 'a\u0000', 'a\u2028b', null]) assert.equal(cleanName(bad), null, JSON.stringify(bad));
  }],
  ['names held together by joiners', () => {
    for (const good of ['🐈\u200d⬛', 'می\u200cشی']) {
      assert.equal(cleanName(good), good);
      assert.equal(unpack(pack({ ...SAMPLES[0], name: good })).cat.name, good);
    }
    for (const bad of ['a\u202eb', 'a\u200fb', '\u200d', '\u200c\u200d', '\ufe0f']) assert.equal(cleanName(bad), null, JSON.stringify(bad));
  }],
  ['two cats with one name', () => {
    const [kedi, boncuk] = SAMPLES, other = { ...boncuk, name: 'Kedi' };
    assert.equal(shownName(other, kedi), 'the other Kedi');
    assert.equal(shownName(kedi, kedi), 'Kedi');
    assert.equal(shownName(boncuk, kedi), 'Boncuk');
  }],
  ['days are whole local days', () => {
    assert.equal(dayOf(+new Date(2026, 0, 1, 0, 30)), 0);
    assert.equal(dayOf(+new Date(2026, 11, 23, 0, 1)), 356);
    assert.equal(dayOf(+new Date(2026, 11, 23, 23, 59)), 356);
  }],
];
