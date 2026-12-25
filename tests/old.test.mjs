// Players of the old game find their Kedi in the new one. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import STARTERS from '../js/content/starters.js';
import { mulberry32 } from '../js/core/rng.js';
import { fromJSON, toJSON, activePalette, rowsToPx, GIFT_KINDS } from '../js/world/format.js';
import { poseSprite, isOpenIdx, cellsFor, catActor } from '../js/world/query.js';
import { COATS } from '../js/content/catlib.js';
import { createStore } from '../js/world/store.js';
import { createKeep } from '../js/keep/store.js';
import { openGardens, goods, place } from '../js/keep/garden.js';
import { piecesOf, useOf, nameOf } from '../js/keep/pieces.js';
import { bringOver, nearestLook } from '../js/keep/old.js';
import { arrive } from '../js/keep/arrive.js';
import { change } from '../js/keep/mine.js';
import { COLOURS, PATTERNS } from '../js/travel/tables.js';
import { catKeys, catHex, isKitten } from '../js/travel/look.js';
import { dayOf, pack, unpack } from '../js/travel/record.js';
import { SAMPLES } from './samples.js';
import { memoryStorage } from './tools/storage.mjs';
import { garden, NOON, NIGHT } from './tools/garden.mjs';

/** A browser of the old game. `play` changes the worlds it has stored: (file, number, store, id). More files are added after its own three. */
function player(play = () => {}, files = [], active = 0) {
  const storage = memoryStorage(), store = createStore({ storage }); store.boot();
  files.forEach((file) => store.add(file));
  store.list().forEach(({ id }, n) => { const file = store.read(id); play(file, n); store.save(id, file); });
  store.active = store.list()[active].id;
  return { storage, store, keep: createKeep(storage) };
}
/** What the old game left in a browser that had played it, written down before it went: a piece and a cat spot of the player's own in the first garden and in one of 40 × 40, where Kedi is drawn anew. */
const LEFT = JSON.parse(fs.readFileSync(new URL('./old-player.json', import.meta.url), 'utf8')), LEFT_WORLDS = Object.keys(LEFT).filter((k) => k.startsWith('garden-cat:world:'));
/** The first garden of that browser, with one of the old game's coats on Kedi. */
const coated = (coat) => { const file = JSON.parse(LEFT[LEFT_WORLDS[0]]); for (const { colors } of [{ colors: file.palette }, ...file.palettes]) for (const c of colors) c.hex = coat[c.key] ?? c.hex; return file; };
/** The same from the game at the live address (`397567b`), written by its own modules: the first garden grown to 40 × 40, with two pieces, a spot, and one pixel of Kedi's walk painted over. Its Kedi is 8 × 8 and has no outline. */
const LIVE = JSON.parse(fs.readFileSync(new URL('./live-player.json', import.meta.url), 'utf8')), LIVE_WORLDS = Object.keys(LIVE).filter((k) => k.startsWith('garden-cat:world:'));
const loved = (bond, gifts = {}) => (file) => { file.meta.life = { ...file.meta.life, bond, gifts }; };
const old = (storage) => JSON.stringify(storage.keys().filter((k) => k.startsWith('garden-cat:')).map((k) => [k, storage.getItem(k)]));
const mine = (keep) => keep.me().cats[0];
/** A Kedi drawn anew, from a sample's own drawing in a world with its colours. */
function redrawn(cat, style = 0) {
  const world = fromJSON(STARTERS[style]), hex = catHex(cat), slot = { w: 'w', m: 'm', h: 'h', e: 'e', i: 'e', a: 'm' };
  for (const p of world.palettes) for (const k of 'wmhe') p.hex[k] = hex[k];
  world.byId.get(poseSprite(world, 'sit')).px = catKeys(cat, 'sit').map((k) => (k ? slot[k] : null)); world.meta.name = `With ${cat.name}`;
  return toJSON(world);
}

/** The places where two files differ, as paths. */
const apart = (a, b, at = '') => (a && b && typeof a === 'object' && typeof b === 'object' ? [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => apart(a[k], b[k], `${at}/${k}`)) : a === b ? [] : [at]);

export default [
  ['someone who really played it', () => {
    const storage = memoryStorage(LEFT), keep = createKeep(storage), before = old(storage), OWN = { "Kedi's garden": ['Lantern', 'Sunny corner', 20], 'Our moor': ['Moon stone', 'Quiet place', 40] };
    assert.deepEqual(bringOver(keep, storage, NOON), { redrawn: true }); assert.equal(bringOver(keep, storage, NOON), null, 'once'); assert.deepEqual([keep.me().cats.length, mine(keep).cat.name], [1, 'Kedi']);
    const gardens = openGardens(storage, keep, 0), all = gardens.list(); assert.deepEqual(all.map((g) => g.name).sort(), [...Object.keys(OWN), 'Misty bog', 'Ukiyo-e shore'].sort()); assert.equal(old(storage), before);
    for (const { id, name } of all) {
      gardens.go(id); const open = keep.garden(0), { world, text } = open, W = world.width; assert.equal(open.id, id);
      const { x, y } = catActor(world); assert.ok(open.things.length === 4 && open.things.every((t) => Math.hypot(t.x - x, t.y - y) < 14), `${name}: its things lie near the cat, ${JSON.stringify(open.things)}`);
      garden([], { world, things: open.things }).run(60);
      assert.equal(JSON.stringify(toJSON(world)), text, `${name}: only lived in, it is the same to the letter`); assert.equal(storage.getItem(`garden-cat:world:${id}`), LEFT[`garden-cat:world:${id}`]);
      if (OWN[name]) {
        const [piece, spot, side] = OWN[name], tile = piecesOf(world).find((p) => p.name === piece), zone = world.zones.find((z) => z.name === spot), tiles = world.zoneMap.flatMap((z, i) => (z === zone.id ? [i] : []));
        assert.equal(W, side); assert.equal(world.map.filter((t) => t === tile.id).length, 3, `${name}: its own piece`); assert.ok(useOf(world, tile.id)); assert.equal(tiles.length, 6, `${name}: its spot`);
        const only = fromJSON(JSON.parse(text)); for (const z of only.zones) if (z.id !== zone.id) z.tags = []; for (const s of only.sprites) s.tags = s.tags.filter((t) => t !== 'nap');
        assert.deepEqual(cellsFor(only, 'nap').sort(), tiles.filter((i) => isOpenIdx(only, i)).sort()); let slept = 0;
        for (let seed = 1; seed < 6 && !slept; seed++) garden([], { world: only, seed, things: [], now: NIGHT }).run(600, ({ cats: [c] }) => { if (c.pose === 'sleep' && tiles.includes(Math.floor(c.y) * W + Math.floor(c.x))) slept++; });
        assert.ok(slept > 100, `${name}: the cat naps on the spot, ${slept / 10} s`);
      }
      const tree = goods(world).find((g) => g.word === 'tree'), i = world.map.findIndex((t, k) => t === null && place(open, tree, k % W, Math.floor(k / W), []) === true);
      assert.equal(gardens.saveOpen(open), 'saved'); const now = storage.getItem(`garden-cat:world:${id}`);
      assert.deepEqual(apart(JSON.parse(text), JSON.parse(now)), [`/map/${Math.floor(i / W)}/${i % W}`], `${name}: one tree, one tile`);
    }
  }],
  ['someone who played the game that is live', () => {
    const storage = memoryStorage(LIVE), keep = createKeep(storage), before = old(storage), gardens = openGardens(storage, keep, 0), { hex } = activePalette(fromJSON(JSON.parse(LIVE[LIVE_WORLDS[0]])));
    assert.deepEqual(bringOver(keep, storage, NOON), { redrawn: false }); const { cat, life } = mine(keep);
    assert.deepEqual([cat.coat, cat.markings, cat.light, cat.outline].map((i) => COLOURS[i]), ['w', 'm', 'h', 'e'].map((k) => hex[k].toLowerCase()), 'the colours it had');
    assert.deepEqual([life.bond, life.gifts, cat.style], [55, GIFT_KINDS.map((k) => ({ leaf: 3, feather: 1 }[k] ?? 0)), 0]); assert.equal(old(storage), before);
    for (const { id, name } of gardens.list()) {
      gardens.go(id); const open = keep.garden(0), { world } = open, W = world.width, was = JSON.parse(LIVE[`garden-cat:world:${id}`]), text = toJSON(world); assert.deepEqual([open.id, world.meta.name, W], [id, name, was.width]);
      garden([], { world, things: open.things }).run(60); assert.equal(storage.getItem(`garden-cat:world:${id}`), LIVE[`garden-cat:world:${id}`], `${name}: only lived in`);
      if (name === 'Our moor') { assert.deepEqual(['custom_1', 'custom_2'].map((own) => [world.map.filter((t) => t === own).length, nameOf(world, { id: own })]), [[1, 'Gold tree 7en'], [1, 'My pond']]); assert.ok(world.zones.some((z) => z.name === 'Sun spot')); }
      const tree = goods(world).find((g) => g.word === 'tree'), i = world.map.findIndex((t, k) => t === null && place(open, tree, k % W, Math.floor(k / W), []) === true); assert.equal(gardens.saveOpen(open), 'saved');
      const now = JSON.parse(storage.getItem(`garden-cat:world:${id}`)); assert.deepEqual(apart(text, now), [`/map/${Math.floor(i / W)}/${i % W}`], `${name}: one tree, one tile`);
      const hut = world.sprites.find((s) => s.tags.includes('home')).id, moved = was.map.flatMap((row, y) => row.flatMap((t, x) => (t !== now.map[y][x] && y * W + x !== i ? [now.map[y][x]] : []))); assert.ok(moved.length <= 3 && moved.every((t) => t === hut), `${name}: but for the hut, which is bigger now, ${moved}`);
    }
  }],
  ['the Kedi that is live, painted over', () => {
    const rnd = mulberry32(5), upTo = (n) => Math.floor(rnd() * n), hexOf = (i) => COLOURS[i], files = LIVE_WORLDS.map((key) => LIVE[key]);
    const change = (paint) => files.map((text) => { const file = JSON.parse(text), find = (id) => file.sprites.find((s) => s.id === id); paint((id, x, y, key) => { const { rows } = find(id); rows[y] = rows[y].slice(0, x) + key + rows[y].slice(x + 1); }, find, file); return fromJSON(file); });
    const colours = (world) => ['w', 'm', 'h', 'e'].map((k) => activePalette(world).hex[k].toLowerCase()), found = ({ look }) => [look.coat, look.markings, look.light, look.outline].map(hexOf);
    for (const world of change((dot) => dot('cat_sleep', 0, 0, 'e'))) assert.deepEqual(found(nearestLook(world)), colours(world), 'one pixel of its sleep');
    for (let n = 0; n < 60; n++) for (const world of change((dot, find) => { const body = find('cat').rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === '.' ? [] : [[x, y]]))); for (let k = 0; k <= upTo(6); k++) dot('cat', ...body[upTo(body.length)], 'wmhe'[upTo(4)]); })) {
      const [coat, , , outline] = found(nearestLook(world)), [w, , , e] = colours(world); assert.deepEqual([coat, outline], [w, e], `a few pixels of its coat, ${n}`);
    }
    for (const world of change((dot, find) => { find('cat').rows = find('cat').rows.map((row) => row.replaceAll('w', 'm')); })) assert.equal(found(nearestLook(world))[0], colours(world)[1], 'all of it in another colour');
  }],
  ['the Kedi of each starter garden', () => STARTERS.forEach((file, n) => {
    const { storage, keep } = player(loved(40), [], n), before = old(storage), hex = activePalette(fromJSON(file)).hex;
    assert.deepEqual(bringOver(keep, storage, NOON), { redrawn: false });
    const { cat, life } = mine(keep);
    assert.deepEqual([cat.coat, cat.markings, cat.light, cat.outline].map((i) => COLOURS[i]), ['w', 'm', 'h', 'e'].map((k) => hex[k].toLowerCase()), file.meta.name);
    assert.deepEqual([cat.name, cat.traits, cat.pattern, cat.style, cat.accessory, cat.mark, cat.parents, life.bond], ['Kedi', { curious: 5, lively: 5, bold: 4, friendly: 4, bossy: 3 }, 0, n, 0, null, null, 40]);
    assert.ok(!isKitten(cat, dayOf(NOON))); assert.equal(keep.me().out, cat.id); assert.equal(nearestLook(fromJSON(file)).exact, true);
    assert.equal(old(storage), before, 'nothing of the old game is touched'); assert.equal(keep.garden(cat.style).world.meta.name, file.meta.name);
  })],
  ['every coat of the old game', () => {
    for (const { id, coat } of COATS) {
      const world = fromJSON(coated(coat)), { look, exact } = nearestLook(world); assert.equal(exact, true);
      assert.deepEqual([look.coat, look.markings, look.light, look.outline].map((i) => COLOURS[i]), ['w', 'm', 'h', 'e'].map((k) => coat[k].toLowerCase()), id);
    }
    const { storage, keep } = player((file, n) => { if (n === 0) Object.assign(file, coated(COATS[1].coat)); });
    assert.deepEqual(bringOver(keep, storage, NOON), { redrawn: false }, 'another coat is enough to be a player');
  }],
  ['a Kedi drawn anew', () => {
    for (const cat of SAMPLES.slice(1)) {                 // the first wears the game's own drawing
      const drawing = redrawn(cat), { storage, keep } = player(() => {}, [drawing], 3), before = old(storage), found = nearestLook(fromJSON(drawing));
      assert.equal(found.exact, false); assert.deepEqual(bringOver(keep, storage, NOON), { redrawn: true }, cat.name);
      assert.equal(mine(keep).cat.coat, found.look.coat); assert.equal(old(storage), before);
      if (!cat.mark && !cat.accessory) { const a = catKeys({ ...SAMPLES[0], ...found.look }, 'sit').map((k) => catHex(found.look)[k]), b = catKeys(cat, 'sit').map((k) => catHex(cat)[k]); assert.ok(a.filter((c, i) => c === b[i]).length > 225, `${cat.name}: ${a.filter((c, i) => c === b[i]).length} of 256`); }
      const text = openGardens(storage, keep, 0).exportText(keep.garden(0).id); assert.deepEqual(fromJSON(JSON.parse(text)).byId.get(poseSprite(fromJSON(JSON.parse(text)), 'sit')).px, fromJSON(drawing).byId.get(poseSprite(fromJSON(drawing), 'sit')).px, 'the drawing is in the export');
    }
  }],
  ['its pattern and parts are found', () => {
    const image = (cat) => catKeys(cat, 'sit').map((k) => k && catHex(cat)[k]), rnd = mulberry32(11), upTo = (n) => Math.floor(rnd() * n);
    const same = Array.from({ length: 60 }, (_, n) => {
      const cat = { ...SAMPLES[1 + n % 2], accessory: 0, pattern: upTo(PATTERNS.length), parts: Array.from({ length: 10 }, () => upTo(4)) }, b = image(cat);
      return image({ ...SAMPLES[0], ...nearestLook(fromJSON(redrawn(cat))).look }).filter((c, i) => c === b[i]).length;
    }).sort((x, y) => x - y);
    // measured over 600 cats: half of them exactly, the worst 239 of 256; with the pattern alone the median is 218
    assert.ok(same[0] >= 235 && same[30] >= 252, `worst ${same[0]}, median ${same[30]} of 256`);
  }],
  ['odd drawings', () => {
    const odd = [(s) => s.px.fill(null), (s) => s.px.fill('w'), (s, w) => s.px.fill(w.slots[4].key), (s) => { s.px = rowsToPx(['..w..w..', '..wwww..', '..ewew..', '..wwww..', '.wmmw...', 'wwmmw...', 'w.wwww..', '..w..w..'], new Set('wme')); }, (s, w) => { w.sprites = w.sprites.filter((o) => o.actor !== 'cat'); w.byId = new Map(w.sprites.map((o) => [o.id, o])); w.cat = {}; }, (s) => { s.px = s.px.map((k, i) => (i === 100 ? 'm' : null)); }];
    odd.forEach((harm, n) => {
      const world = fromJSON(STARTERS[1]); harm(world.byId.get(poseSprite(world, 'sit')), world); world.meta.name = 'Odd'; world.meta.life.bond = 50;
      const { storage, keep } = player(() => {}, [toJSON(world)], 3); assert.ok(bringOver(keep, storage, NOON), `drawing ${n}`);
      assert.ok(unpack(pack(mine(keep).cat)), `drawing ${n}`); assert.equal(mine(keep).life.bond, 50);
    });
  }],
  ['several worlds are one cat', () => {
    const { storage, keep } = player((file, n) => loved([20, 71.6, 33, 12][n], [{ leaf: 3, shell: 1 }, { leaf: 2 }, {}, { feather: 2000 }][n])(file), [redrawn(SAMPLES[2], 1)], 3);
    assert.deepEqual(bringOver(keep, storage, NOON), { redrawn: true });
    const { cats } = keep.me(); assert.equal(cats.length, 1);
    assert.deepEqual([cats[0].life.bond, cats[0].life.gifts, cats[0].cat.style], [72, GIFT_KINDS.map((k) => ({ leaf: 5, shell: 1, feather: 1023 }[k] ?? 0)), 1]);
    assert.equal(cats[0].cat.coat, nearestLook(keep.garden(0).world).look.coat, 'the look of the open one');
  }],
  ['who only had a look', () => {
    for (const active of [0, 1, 2]) { const { storage, keep } = player(() => {}, [], active); assert.equal(bringOver(keep, storage, NOON), null); assert.equal(keep.me().cats.length, 0); assert.equal(arrive({ hash: '', keep, rnd: Math.random, now: NOON }).owner, false, 'a kitten comes'); }
    assert.equal(bringOver(createKeep(memoryStorage()), memoryStorage(), NOON), null); assert.equal(bringOver(createKeep(null), null, NOON), null);
    const grown = player(() => {}, [STARTERS[1]]); assert.ok(bringOver(grown.keep, grown.storage, NOON), 'a garden of their own is enough');
  }],
  ['damaged', () => {
    const { storage, keep, store } = player(loved(30, { leaf: 1 })), [a, , c] = store.list().map((w) => w.id);
    storage.setItem(`garden-cat:world:${a}`, '{"format":'); assert.deepEqual(bringOver(keep, storage, NOON), { redrawn: false });
    assert.deepEqual([mine(keep).life.bond, mine(keep).life.gifts[0], mine(keep).cat.style], [30, 2, 1], 'the next one that can be read');
    for (const index of ['{', 'null', '[]', '{"list":[]}']) { const p = player(loved(30)); p.storage.setItem('garden-cat:worlds', index); assert.ok(bringOver(p.keep, p.storage, NOON), index); assert.equal(mine(p.keep).life.bond, 30); }
    for (const life of [null, 7, 'x', { bond: 'much', gifts: 5 }, { bond: 1e9, gifts: { leaf: -4, shell: 'x', stick: 1e9 } }, { bond: NaN, gifts: null }]) {
      const p = player((file, n) => { file.meta.life = n ? { ...file.meta.life, bond: 44 } : life; }); assert.ok(bringOver(p.keep, p.storage, NOON)); const { bond, gifts } = mine(p.keep).life;
      assert.ok(bond === 44 || bond === 100, bond); assert.ok(gifts.every((n) => Number.isInteger(n) && n >= 0 && n <= 1023), gifts);
    }
    storage.setItem(`garden-cat:world:${c}`, '7');
    const none = memoryStorage({ 'garden-cat:worlds': '{}', 'garden-cat:world:x': '{}' }); assert.equal(bringOver(createKeep(none), none, NOON), null);
  }],
  ['no room', () => {
    const { storage, keep } = player(loved(60)), before = storage.text(); storage.full();
    assert.equal(bringOver(keep, storage, NOON), null); assert.equal(storage.text(), before);
    storage.full(false); assert.deepEqual(bringOver(keep, storage, NOON), { redrawn: false }, 'the next opening tries again');
  }],
  ['once', () => {
    const { storage, keep } = player(loved(60)); bringOver(keep, storage, NOON); const { id } = mine(keep).cat;
    assert.equal(bringOver(keep, storage, NOON), null); change(keep, id, { name: 'Simit', coat: 3 });
    assert.equal(bringOver(keep, storage, NOON), null); assert.deepEqual([keep.me().cats.length, mine(keep).cat.name], [1, 'Simit']);
  }],
  ['a code brought them here', () => {
    const { storage, keep } = player(loved(60)); bringOver(keep, storage, NOON);
    const there = arrive({ hash: `#${pack(SAMPLES[1])}`, keep, rnd: Math.random, now: NOON });
    assert.deepEqual([there.owner, there.mine.name, there.news, there.guests.map((c) => c.name)], [true, 'Kedi', 'visit', ['Boncuk']]);
  }],
];
