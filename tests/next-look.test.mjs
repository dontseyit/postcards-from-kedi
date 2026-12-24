// A cat drawn from its record: the body-part maps, patterns, parts, marks, kittens, and the small cat in the code.
// Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { FRAMES, poseFrame, catKeys, catHex, catSmall, isKitten, partAt } from '../next/js/travel/look.js';
import { MAPS, POSES } from '../next/js/travel/parts.js';
import { PATTERNS, ACCESSORIES, COATS, PARTS } from '../next/js/travel/tables.js';
import { SAMPLES } from '../next/js/travel/samples.js';
import { KEDI } from '../js/content/catlib.js';
import { fnv } from './tools/png.mjs';

const [KEDI_CAT, BONCUK, , ZEYTIN] = SAMPLES;
const NAMES = 'sit sit1 sit2 walk0 walk1 walk2 sleep sleep1 groom groom1 stretch loaf loaf1 crouch crouch1 pounce roll roll1 tailup0 tailup1 tailup2 puff puff1 swat'.split(' ');
/** Where the eyes are in the art, found by looking for outline colour enclosed by the coat. */
const EYES = {
  sit: '9,5 12,5', sit1: '9,5 12,5', walk1: '9,5 12,5', walk2: '9,5 12,5', pounce: '9,5 12,5', walk0: '9,6 12,6',
  sit2: '8,5 9,5 12,5 13,5', groom: '8,5 9,5 12,5 13,5', groom1: '8,5 9,5 12,5 13,5', loaf: '9,7 12,7', loaf1: '8,7 9,7 12,7 13,7',
  crouch: '9,10 12,10', crouch1: '9,10 12,10', stretch: '9,11 12,11', sleep: '9,11 10,11 12,11 13,11', sleep1: '9,11 10,11 12,11 13,11', roll: '11,11 13,11', roll1: '11,11 13,11',
  tailup0: '9,6 12,6', tailup1: '9,5 12,5', tailup2: '9,5 12,5', puff: '9,8 12,8 9,9 12,9', puff1: '9,8 12,8 9,9 12,9', swat: '9,5 12,5',
};
/** The drawing behind a frame name, straight from the library or from the poses added to it. */
const artOf = (name) => {
  const [, pose, n] = name.match(/^([a-z]+)(\d?)$/);
  return POSES[pose] ? POSES[pose][Number(n)] : n ? KEDI.idle[pose].draw[Number(n) - 1] : KEDI.poses[pose];
};
const GINGER = { ...SAMPLES[0], ...COATS.find((c) => c.name === 'Ginger'), pattern: 0, accessoryColour: 42 };
const differ = (a, b) => a.filter((k, i) => k !== b[i]).length;
const count = (list, key) => list.filter((k) => k === key).length;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const each = (fn) => NAMES.forEach((name) => fn(name, artOf(name), MAPS[name]));
/** Pixels of a frame whose map letter is one of these. */
const cellsOf = (name, letters) => [...MAPS[name].join('')].flatMap((p, i) => (letters.includes(p) ? [i] : []));

export default [
  ['every map fits its drawing', () => {
    assert.deepEqual([...FRAMES].sort(), [...NAMES].sort());
    each((name, art, map) => {
      assert.equal(map.length, 16, name);
      const eyes = [];
      art.forEach((row, y) => [...row].forEach((a, x) => {
        const p = map[y][x], where = `${name} ${x},${y}: drawn ${a}, mapped ${p}`;
        assert.equal(map[y].length, 16, `${name} row ${y}`);
        if (a === '.') assert.equal(p, '.', where);
        else if (a === 'e') assert.ok('.y'.includes(p), where);
        else assert.ok('LRfzcbsgpt'.includes(p), where);
        if (p === 'y') eyes.push(`${x},${y}`);
      }));
      assert.equal(eyes.join(' '), EYES[name], `${name} eyes`);
    });
  }],
  ['every frame shows the whole cat', () => each((name) => {
    for (const p of name.startsWith('roll') ? 'LRfzs' : 'LRfzst') assert.ok(cellsOf(name, p).length, `${name} has no ${p}`);
  })],
  ['a pose finds its frame', () => {
    assert.equal(poseFrame('sit', 0, 0), 'sit');
    assert.equal(poseFrame('sit', 0, 4), 'sit1');           // KEDI.idle.sit.play is 0,0,0,0,1,1,0,0,0,2
    assert.equal(poseFrame('sit', 0, 19), 'sit2');
    assert.deepEqual([0, 1, 2, 3].map((s) => poseFrame('walk', s, 9)), ['walk0', 'walk1', 'walk2', 'walk0']);
    assert.equal(poseFrame('stretch', 0, 7), 'stretch');
    assert.equal(poseFrame('dance', 0, 0), 'sit');
    assert.deepEqual([0, 4, 5].map((s) => poseFrame('tailup', s, 0)), ['tailup0', 'tailup1', 'tailup2']);
    assert.deepEqual([0, 1, 2].map((tick) => poseFrame('puff', 0, tick)), ['puff', 'puff1', 'puff']);
    assert.equal(poseFrame('swat', 3, 9), 'swat');
  }],
  ['a tail held up says something: a walking cat keeps it low', () => [0, 1, 2].forEach((i) => {
    const top = (name) => Math.floor(cellsOf(name, 't')[0] / 16), low = `walk${i}`, high = `tailup${i}`;
    assert.ok(differ(catKeys(KEDI_CAT, low), catKeys(KEDI_CAT, high)) >= 8, low);
    assert.ok(top(low) - top(high) >= 4, `${high}: row ${top(high)}, ${low}: row ${top(low)}`);
  })],
  ['a kitten is smaller and keeps its eyes', () => each((name) => {
    const big = catKeys(KEDI_CAT, name), small = catKeys(KEDI_CAT, name, true), top = (l) => Math.floor(l.findIndex(Boolean) / 16);
    assert.equal(count(small, 'i'), count(big, 'i'), `${name} eyes`);
    assert.ok(top(small) > top(big), `${name} is lower`);
    assert.equal(small.length, 256);
  })],
  ['one part can be coloured alone', () => {
    const before = catKeys(KEDI_CAT, 'sit'), after = catKeys({ ...KEDI_CAT, parts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 2] }, 'sit'), tail = new Set(cellsOf('sit', 't'));
    before.forEach((k, i) => assert.equal(after[i], tail.has(i) ? 'm' : k, `pixel ${i}`));
  }],
  ['the nose never disappears', () => {
    for (let pattern = 0; pattern < PATTERNS.length; pattern++) for (let muzzle = 0; muzzle < 4; muzzle++) {
      const px = catKeys({ ...KEDI_CAT, pattern, parts: [0, 0, 0, muzzle, 0, 0, 0, 0, 0, 0] }, 'sit');
      assert.notEqual(px[6 * 16 + 10], px[6 * 16 + 9], `pattern ${pattern}, muzzle ${muzzle}`);
    }
  }],
  ['eyes show on dark and light cats', () => {
    assert.equal(catHex(KEDI_CAT).i, catHex(KEDI_CAT).e);
    assert.equal(catHex(ZEYTIN).i, catHex(ZEYTIN).h);
  }],
  ['a mark shows in every frame', () => each((name) => {
    const plain = catKeys({ ...ZEYTIN, mark: null }, name), marked = catKeys(ZEYTIN, name);
    const changed = plain.filter((k, i) => k !== marked[i]).length;
    assert.ok(changed >= 4, `${name}: ${changed} pixels`);
  })],
  ['a mark can sit on each of its places', () => {
    [[0, 'sbg'], [1, 'cs'], [2, 'f'], [3, 'bs']].forEach(([place, letters]) => {
      const plain = catKeys({ ...ZEYTIN, mark: null }, 'sit'), marked = catKeys({ ...ZEYTIN, mark: { ...ZEYTIN.mark, pixels: '1'.repeat(36), colour: 3, place } }, 'sit');
      const changed = plain.flatMap((k, i) => (k !== marked[i] ? [i] : [])), allowed = new Set(cellsOf('sit', letters));
      assert.ok(changed.length >= 4, `place ${place}: ${changed.length}`);
      assert.ok(changed.every((i) => allowed.has(i)), `place ${place} stays on its part`);
    });
  }],
  ['a collar and a scarf show on a sitting and a walking cat', () => {
    for (const name of ['sit', 'walk0', 'walk1']) {
      const collar = count(catKeys(BONCUK, name), 'a'), scarf = count(catKeys({ ...BONCUK, accessory: 2 }, name), 'a');
      assert.ok(collar >= 2 && scarf > collar, `${name}: collar ${collar}, scarf ${scarf}`);
    }
  }],
  ['a collar goes round the neck, not along the belly', () => each((name) => {
    const collar = count(catKeys(BONCUK, name), 'a');
    assert.ok(collar <= 4, `${name}: ${collar} pixels`);
  })],
  ['the lists are full', () => {
    assert.deepEqual([PATTERNS.length, new Set(PATTERNS).size, ACCESSORIES.length, new Set(ACCESSORIES).size], [16, 16, 16, 16]);
    assert.deepEqual(PATTERNS.slice(0, 8), ['plain', 'solid', 'tuxedo', 'tabby', 'patches', 'points', 'saddle', 'spots']);
    assert.deepEqual(ACCESSORIES.slice(0, 3), ['none', 'collar', 'scarf']);
  }],
  ['the test cats look as they did in step 1', () => {
    const prints = SAMPLES.map((c) => fnv(catKeys(c, 'sit').map((k) => (k ? k.charCodeAt(0) : 46))));
    assert.deepEqual(prints, ['22740f47', 'f6f74fce', 'c2fcb749', 'e23b497d', 'acf3ea7a']);
  }],
  ['no two patterns are the same', () => {
    const drawn = PATTERNS.map((_, pattern) => catKeys({ ...GINGER, pattern }, 'sit'));
    drawn.forEach((a, i) => drawn.slice(i + 1).forEach((b, j) => assert.ok(differ(a, b) >= 4, `${PATTERNS[i]} and ${PATTERNS[i + 1 + j]}: ${differ(a, b)} pixels`)));
  }],
  ['everything worn on the body or the head can be seen', () => each((name) => [false, true].forEach((kitten) => {
    const bare = catKeys(GINGER, name, kitten);
    for (let accessory = ACCESSORIES.indexOf('bandana') + 1; accessory < ACCESSORIES.length; accessory++) {
      const n = differ(catKeys({ ...GINGER, accessory }, name, kitten), bare);
      assert.ok(n >= 2, `${ACCESSORIES[accessory]}, ${name}${kitten ? ', kitten' : ''}: ${n} pixels`);
    }
  }))],
  ['nothing worn hides an eye', () => each((name) => [false, true].forEach((kitten) => {
    const eyes = count(catKeys(GINGER, name, kitten), 'i');
    ACCESSORIES.forEach((what, accessory) => assert.equal(count(catKeys({ ...GINGER, accessory }, name, kitten), 'i'), eyes, `${what}, ${name}${kitten ? ', kitten' : ''}`));
  }))],
  ['a touch finds its part', () => {
    const at = (x, y) => PARTS[partAt(x, y)] ?? null;
    assert.deepEqual([at(2, 9), at(9, 3), at(11, 11), at(9, 5), at(0, 0)], ['tail', 'face', 'chest', 'face', null]);
    assert.deepEqual([partAt(0, 0), partAt(-1, 5), partAt(16, 5), partAt(5, 16), partAt(2, 9, false)], [-1, -1, -1, -1, -1]);
  }],
  ['a wrong clock does not make a kitten for years', () => {
    const born = (day) => isKitten({ born: 355 }, day);
    assert.deepEqual([353, 354, 355, 357, 358].map(born), [false, true, true, true, false]);
    assert.equal(isKitten({ born: 8191 }, 356), false);
  }],
  ['the small cat for the code has a body and eyes, and no outline', () => {
    const small = catSmall(KEDI_CAT), key = (c) => c?.join();
    assert.equal(small.length, 64);
    assert.deepEqual(small.flatMap((c, i) => (key(c) === rgb(catHex(KEDI_CAT).i).join() ? [i] : [])), [20, 22]);  // only the eyes: 9,5 and 12,5 halved
    assert.equal(small[0], null);
    assert.ok(small.filter(Boolean).length > 25);
  }],
  ['five clearly different cats', () => {
    const drawn = SAMPLES.map((c) => { const hex = catHex(c); return catKeys(c, 'sit').map((k) => k && rgb(hex[k])); });
    drawn.forEach((a, i) => drawn.slice(i + 1).forEach((b, j) => {
      const far = a.filter((c, k) => c && b[k] && Math.hypot(c[0] - b[k][0], c[1] - b[k][1], c[2] - b[k][2]) > 60).length;
      assert.ok(far >= 25, `${SAMPLES[i].name} and ${SAMPLES[i + 1 + j].name}: ${far} pixels`);
    }));
  }],
];
