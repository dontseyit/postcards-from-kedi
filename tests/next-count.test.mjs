// The five counts: what is asked of the counter, when, and that nothing else ever is. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { createCount, cameBy, CODE } from '../next/js/count.js';
import { createKeep } from '../next/js/keep/store.js';
import { arrive } from '../next/js/keep/arrive.js';
import { pack, LINK, PASSPORT } from '../next/js/travel/record.js';
import { SAMPLES } from '../next/js/travel/samples.js';
import { memoryStorage } from './tools/storage.mjs';
import { NOON } from './tools/garden.mjs';

const HOST = 'postcardsfromkedi.com', EVENTS = ['arrive-qr', 'arrive-link', 'arrive-new', 'made', 'sent'];
function counter(more = {}) {
  const asked = [];
  return { asked, count: createCount({ code: 'garden', host: HOST, refused: false, load: (url) => asked.push(url), ...more }) };
}
const come = (keep, hash = '') => arrive({ hash, keep, rnd: Math.random, now: NOON });

export default [
  ['one request for each event and page', () => {
    const { asked, count } = counter();
    for (const event of [...EVENTS, ...EVENTS]) count(event);
    assert.equal(asked.length, 5);
    asked.forEach((url, i) => assert.match(url, new RegExp(`^https://garden\\.goatcounter\\.com/count\\?p=/${EVENTS[i]}&e=true&rnd=\\d+$`)));
  }],
  ['none without an account, elsewhere, or when the browser refuses', () => {
    assert.equal(CODE, '', 'off until there is an account');
    for (const more of [{ code: CODE }, { host: '127.0.0.1' }, { host: `www.${HOST}.example.org` }, { host: '' }, { refused: true }]) {
      const { asked, count } = counter(more); EVENTS.forEach(count); assert.deepEqual(asked, [], JSON.stringify(more));
    }
  }],
  ['nothing but the five words is ever sent', () => {
    const { asked, count } = counter(), [cat] = SAMPLES;
    for (const other of [null, undefined, '', cat.name, pack(cat), `#${pack(cat)}`, `https://${HOST}/#${pack(cat)}`, 'sent&name=Kedi', 'constructor']) count(other);
    assert.deepEqual(asked, []);
  }],
  ['a request that fails changes nothing', () => {
    let tries = 0; const { count } = counter({ load: () => { tries++; throw new Error('blocked'); } });
    EVENTS.forEach(count); assert.equal(tries, 5);
  }],
  ['the picture is asked for without saying from where', () => {
    const made = [], had = globalThis.Image; globalThis.Image = class { set src(url) { made.push([url, this.referrerPolicy]); } };
    try { createCount({ code: 'garden', host: HOST, refused: false })('sent'); } finally { globalThis.Image = had; }
    assert.deepEqual([made.length, made[0][1]], [1, 'no-referrer']);
  }],
  ['how somebody came', () => {
    const [mine, visitor] = SAMPLES, by = (hash, keep = createKeep(memoryStorage())) => cameBy(come(keep, hash)), owner = () => { const keep = createKeep(memoryStorage()); keep.saveMe({ cats: [{ cat: mine, life: { bond: 0, gifts: [0, 0, 0, 0, 0, 0] } }], out: mine.id }); return keep; };
    assert.deepEqual([by(`#${pack(visitor)}`), by(`#${pack(visitor, LINK)}`), by('')], ['arrive-qr', 'arrive-link', 'arrive-new']);
    assert.deepEqual([by(`#${pack(visitor)}`, owner()), by(`#${pack(visitor, LINK)}`, owner()), by('', owner())], ['arrive-qr', 'arrive-link', null], 'who has a cat is no newcomer');
    assert.equal(by(`#${pack(visitor, PASSPORT, { bond: 3, gifts: [0, 0, 0, 0, 0, 0] })}`), null, 'a passport is no visit');
    assert.equal(by('#12345678901234567890123'), null, 'a code that can not be read');
    const keep = createKeep(memoryStorage()); come(keep, `#${pack(visitor)}`); assert.equal(by('', keep), null, 'a reload after a scan is no newcomer');
    assert.equal(come(createKeep(memoryStorage()), `#${pack(visitor, LINK)}`).kind, LINK);
  }],
];
