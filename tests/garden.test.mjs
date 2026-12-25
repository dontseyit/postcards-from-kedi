// Gardens: worlds of the old game, with a few things beside them. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import STARTERS from '../js/content/starters.js';
import { fromJSON, toJSON, FORMAT } from '../js/world/format.js';
import { createStore } from '../js/world/store.js';
import { cellsFor, isOpenIdx, sprite, spriteAt, hasTag, moveOf } from '../js/world/query.js';
import { resize } from '../js/world/edit.js';
import { mulberry32 } from '../js/core/rng.js';
import { bfs } from '../js/core/grid.js';
import { createKeep } from '../js/keep/store.js';
import { openGardens, goods, place, copyOf, putBack } from '../js/keep/garden.js';
import * as P from '../js/keep/pieces.js';
import { forgetAll } from '../js/keep/mine.js';
import { thingsOf, settle, suits } from '../js/mind/things.js';
import { shown } from '../js/mind/day.js';
import { createSim } from '../js/sim/sim.js';
import { SAMPLES } from './samples.js';
import { memoryStorage } from './tools/storage.mjs';
import { NOON, site, lying, textOf as text } from './tools/garden.mjs';

const { piecesOf } = P;
const [KEDI] = SAMPLES, NAMES = STARTERS.map((s) => s.meta.name);
/** A browser in which the old game was opened, with these worlds after its own three; the last one is open. */
function player(...files) {
  const storage = memoryStorage(), store = createStore({ storage }); store.boot();
  const ids = files.map((file) => store.add(file)); if (ids.length) store.active = ids.at(-1);
  return { storage, store, ids, keep: createKeep(storage) };
}
const old = (storage) => JSON.stringify(storage.keys().filter((k) => k.startsWith('garden-cat:')).map((k) => [k, storage.getItem(k)]));
const kinds = (things) => things.map((t) => t.kind).join();
/** A change anyone can see: the first tile that holds something is cleared. */
function change(garden) { const i = garden.world.map.findIndex(Boolean); garden.world.map[i] = null; return i; }
function redrawn() { const world = fromJSON(STARTERS[0]); world.sprites.find((s) => s.actor === 'cat').px.fill(world.slots[2].key); world.meta.name = 'Redrawn'; return toJSON(world); }
function large() { const world = fromJSON(STARTERS[1]); resize(world, 40); world.meta.name = 'Large'; return toJSON(world); }

export default [
  ['looking changes nothing', () => {
    for (const file of [null, STARTERS[1], STARTERS[2], redrawn(), large()]) {
      const { storage, keep } = player(...file ? [file] : []), before = old(storage), garden = keep.garden(2);
      assert.equal(garden.world.meta.name, file ? createKeep(storage).worlds().list.at(-1).name : NAMES[0]);
      const sim = createSim(garden.world, [{ cat: KEDI, role: 'mine' }], { now: () => NOON, random: mulberry32(1), things: garden.things, spots: garden.spots });
      sim.on('spots', (spots) => assert.ok(keep.saveBeside(garden.beside, { spots })));
      for (let k = 0; k < 600; k++) { sim.update(0.1); if (k % 100 === 0) sim.stroke(); }
      openGardens(storage, keep, 2).list();
      assert.equal(old(storage), before, garden.world.meta.name);
      assert.ok(keep.garden(2).spots.length > 0, 'favourite spots are kept elsewhere');
    }
  }],
  ["nobody's garden yet", () => {
    const storage = memoryStorage(), keep = createKeep(storage), garden = keep.garden(1), gardens = openGardens(storage, keep, 1);
    assert.deepEqual([garden.id, garden.world.meta.name, garden.things], [null, NAMES[1], thingsOf(1)]);
    assert.deepEqual(gardens.list().map(({ name, open }) => [name, open]), NAMES.map((name, i) => [name, i === 1]));
    keep.saveBeside(garden.beside, { spots: [21] });
    assert.equal(old(storage), '[]');
    const i = change(garden); garden.spots = [21];
    assert.equal(gardens.saveOpen(garden), 'saved');
    assert.deepEqual(gardens.list().map(({ name, open }) => [name, open]), NAMES.map((name, k) => [name, k === 1]));
    const again = keep.garden(0);
    assert.deepEqual([again.id, again.world.map[i], again.spots, again.world.meta.name], [garden.id, null, [21], NAMES[1]]);
    change(garden); assert.equal(gardens.saveOpen(garden), 'saved', 'and a second time');
    const store = createStore({ storage }); assert.equal(store.boot().active, garden.id); assert.equal(store.list().length, 3);
  }],
  ['the first change may be going to another garden', () => {
    const storage = memoryStorage(), keep = createKeep(storage), gardens = openGardens(storage, keep, 0);
    keep.saveBeside('starter-2', { spots: [5] });
    assert.equal(gardens.go(gardens.list()[2].id), true);
    assert.deepEqual([keep.garden(0).world.meta.name, keep.garden(0).spots], [NAMES[2], [5]]);
  }],
  ['a damaged world', () => {
    for (const harm of [(s, id) => s.setItem(`garden-cat:world:${id}`, '{"format":'), (s, id) => s.removeItem(`garden-cat:world:${id}`), (s) => s.setItem('garden-cat:worlds', JSON.stringify({ ...JSON.parse(s.getItem('garden-cat:worlds')), active: 'gone' }))]) {
      const { storage, keep, ids } = player(redrawn()); harm(storage, ids[0]);
      const before = old(storage), garden = keep.garden(1);
      assert.equal(garden.world.meta.name, NAMES[0], 'the next one that can be read'); assert.equal(old(storage), before);
      change(garden); assert.equal(openGardens(storage, keep, 1).saveOpen(garden), 'saved');
      if (before.includes('{\\"format\\":"]')) assert.equal(storage.getItem(`garden-cat:world:${ids[0]}`), '{"format":', 'the damaged text stays');
    }
    for (const text of ['', 'null', '7', '[]', '{"list":7}', '{"list":[null,{"id":3}]}']) assert.equal(createKeep(memoryStorage({ 'garden-cat:worlds': text })).garden(2).world.meta.name, NAMES[2], text);
  }],
  ['a damaged garden is never taken for one of the game', () => {
    const cut = '{"format":"cat-garden","ver', harmed = memoryStorage({ 'garden-cat:worlds': JSON.stringify({ v: 1, active: 'mine', list: [{ id: 'mine', name: NAMES[0], at: 7 }] }), 'garden-cat:world:mine': cut });
    const untouched = memoryStorage({ 'garden-cat:worlds': JSON.stringify({ v: 1, active: 'mine', list: [{ id: 'mine', name: NAMES[0], at: 0 }] }), 'garden-cat:world:mine': cut });
    for (const storage of [harmed, untouched]) {
      const keep = createKeep(storage), garden = keep.garden(0), i = change(garden), gardens = openGardens(storage, keep, 0);
      assert.equal(gardens.saveOpen(garden), 'saved'); assert.equal(storage.getItem('garden-cat:world:mine'), cut, 'it stays as it is');
      assert.notEqual(garden.id, 'mine'); assert.equal(keep.garden(0).id, garden.id); assert.equal(keep.garden(0).world.map[i], null);
      assert.equal(gardens.list().length, 1 + STARTERS.length, 'and the three of the game are beside it, once each');
    }
    const drawn = { ...redrawn(), meta: { ...redrawn().meta, name: NAMES[0] } }, storage = memoryStorage({ 'garden-cat:draft': JSON.stringify(drawn) }), keep = createKeep(storage), garden = keep.garden(0);
    change(garden); assert.equal(openGardens(storage, keep, 0).saveOpen(garden), 'saved');
    const store = createStore({ storage }); store.boot();
    assert.ok(store.list().some(({ id }) => JSON.stringify(store.read(id).map) === JSON.stringify(toJSON(fromJSON(drawn)).map) && id !== garden.id), 'a garden of the very first version stays too');
  }],
  ['two tabs', () => {
    const { storage, keep, store } = player(), garden = keep.garden(0), other = keep.garden(0), gardens = openGardens(storage, keep, 0);
    change(other); assert.equal(gardens.saveOpen(other), 'saved');
    const before = old(storage); change(garden); change(garden);
    assert.equal(gardens.saveOpen(garden), 'changed'); assert.equal(old(storage), before);
    const third = keep.garden(0), file = store.read(store.active); file.meta.note = 'by the old game'; store.save(store.active, file);
    change(third); assert.equal(gardens.saveOpen(third), 'changed');
    const empty = memoryStorage(), k = createKeep(empty), one = k.garden(0), two = k.garden(0), g = openGardens(empty, k, 0);
    change(one); assert.equal(g.saveOpen(one), 'saved'); change(two); assert.equal(g.saveOpen(two), 'changed', 'the other tab made the first change');
  }],
  ['two tabs, and only things are placed', () => {
    const { storage, keep } = player(), gardens = openGardens(storage, keep, 0), put = (garden) => { garden.things = [...garden.things, { kind: 'rock', x: garden.things.length, y: 0 }]; };
    const first = keep.garden(0); change(first); assert.equal(gardens.saveOpen(first), 'saved');
    const here = keep.garden(0), there = keep.garden(0);
    put(there); assert.equal(gardens.saveOpen(there), 'saved'); put(there); assert.equal(gardens.saveOpen(there), 'saved', 'the same tab goes on');
    assert.equal(keep.changedElsewhere(there), false); assert.equal(keep.changedElsewhere(here), true);
    const before = storage.text(); put(here);
    assert.equal(gardens.saveOpen(here), 'changed'); assert.equal(storage.text(), before, 'the rocks of the other tab stay');
    const again = keep.garden(0); keep.saveBeside(again.beside, { spots: [5] });
    put(again); assert.equal(gardens.saveOpen(again), 'saved', "a cat's favourite spots are no change to the garden");
  }],
  ['no room', () => {
    const storage = memoryStorage(), keep = createKeep(storage), garden = keep.garden(0), set = storage.setItem; let room = 2;
    change(garden);
    storage.setItem = (key, text) => { if (text.length > 5000 && room-- <= 0) throw new Error('QuotaExceededError'); set(key, text); };
    for (let k = 0; k < 3; k++) { room = 2; assert.equal(openGardens(storage, keep, 0).saveOpen(garden), 'full'); }
    assert.equal(old(storage), '[]', 'nothing half made is left behind');
    storage.setItem = set; assert.equal(openGardens(storage, keep, 0).saveOpen(garden), 'saved', 'it tries again');
    storage.full(); change(garden); assert.equal(openGardens(storage, keep, 0).saveOpen(garden), 'full');
    storage.full(false); assert.equal(openGardens(storage, keep, 0).saveOpen(garden), 'saved');
    assert.equal(openGardens(null, createKeep(null), 0).saveOpen(createKeep(null).garden(0)), 'full');
  }],
  ['things have a place', () => {
    STARTERS.forEach((file, style) => assert.deepEqual(settle(thingsOf(style), fromJSON(file)), thingsOf(style), 'where they are drawn for'));
    for (const [style, file] of STARTERS.entries()) for (let seed = 1; seed <= 20; seed++) {
      const world = fromJSON(file), rnd = mulberry32(seed), solid = world.sprites.filter((s) => s.solid && !s.actor).map((s) => s.id);
      world.map = world.map.map((id) => (rnd() < 0.8 ? solid[Math.floor(rnd() * solid.length)] : id));
      const things = settle(thingsOf(style), world), tiles = things.filter((t) => t.kind !== 'pot').map(({ x, y }) => y * world.width + x), pot = things.find((t) => t.kind === 'pot'), stump = things.find((t) => t.kind === 'stump');
      assert.equal(new Set(tiles).size, tiles.length); assert.deepEqual([pot?.x, pot?.y], [stump?.x, stump?.y]);
      for (const { x, y } of things) { assert.ok(isOpenIdx(world, y * world.width + x)); for (const tag of ['water', 'home', 'food']) assert.ok(!hasTag(spriteAt(world, x, y), tag)); }
    }
    const full = fromJSON(STARTERS[0]); full.map.fill(full.sprites.find((s) => s.solid).id);
    assert.deepEqual(settle(thingsOf(0), full), []);
  }],
  ['bad things', () => {
    const { storage, keep, store } = player(), read = (things, spots) => { storage.setItem('kedi:gardens', JSON.stringify({ v: 1, byId: { [store.active]: { things, spots } } })); return keep.garden(0); };
    assert.equal(kinds(read([['sofa', 1, 1], ['rock', -1, 3], ['rock', 3, 400], ['rock', 2.5, 3], ['rock', '3', 3], null, 7, [], ['constructor', 2, 2], ['fish', 3, 3], ['yarn', 9, 9], ['yarn', 10, 9], ['pot', 9, 9]]).things), 'yarn');
    const many = read(Array.from({ length: 10000 }, (_, i) => ['rock', i % 20, i % 19])).things;
    assert.equal(many.length, 40);
    assert.deepEqual(read(7).things, thingsOf(0)); assert.deepEqual(read([]).things, [], 'cleared away is cleared away');
    assert.deepEqual(read(null, [3, -1, 9999, 'x', 1.5, 8, 9, 10]).spots, [3, 8, 9]);
    for (const text of ['', '7', '{"byId":7}', '{"byId":[]}']) { storage.setItem('kedi:gardens', text); assert.deepEqual(keep.garden(0).things, thingsOf(0), text); }
  }],
  ['growing', () => {
    const { storage, keep } = player(), gardens = openGardens(storage, keep, 0), seen = new Set([keep.garden(0).world.meta.seed]);
    for (const style of [0, 1, 2, 0]) {
      const id = gardens.grow(style), garden = keep.garden(0);
      assert.equal(garden.id, id); assert.ok(!seen.has(garden.world.meta.seed)); seen.add(garden.world.meta.seed);
      assert.ok(garden.world.meta.name.startsWith(NAMES[style]) && garden.world.meta.name !== NAMES[style], garden.world.meta.name);
      assert.equal(kinds(garden.things), 'rock,stump,pot,yarn'); assert.deepEqual(settle(garden.things, garden.world), garden.things);
      assert.ok(cellsFor(garden.world, 'water').length && cellsFor(garden.world, 'food').length);
    }
    assert.equal(gardens.list().length, 7); assert.equal(gardens.list().filter((g) => g.open).length, 1);
  }],
  ['another like this one: nothing is overwritten, and the pieces are the same', () => {
    for (const [n, start] of [null, STARTERS[2], large()].entries()) {
      const { storage, keep } = player(...start ? [start] : []), garden = keep.garden(0), gardens = openGardens(storage, keep, 0), { world } = garden; if (n) { P.setUse(garden, piecesOf(world)[3].id, 'nap', []); P.setColour(world, 'g', '#123456'); assert.equal(gardens.saveOpen(garden), 'saved'); }
      const before = copyOf(garden).text, id = gardens.growLike(garden, { amounts: {}, size: 20, seed: 5 }), made = keep.garden(0), list = gardens.list(), at = list.findIndex((g) => g.open);
      assert.equal(copyOf(garden).text, before); if (n) assert.equal(storage.getItem(`garden-cat:world:${garden.id}`), before);
      assert.deepEqual([made.id, list[at].id, list[at - 1].name], [id, id, world.meta.name]); assert.notEqual(made.world.meta.name, world.meta.name); assert.notDeepEqual(made.world.map, world.map);
      const [a, b] = [world, made.world].map(toJSON); for (const part of ['sprites', 'palette', 'palettes', 'activePalette', 'recipe']) assert.deepEqual(b[part], a[part], part);   // without a moved row the recipe is the same too
      assert.equal(kinds(made.things), 'rock,stump,pot,yarn'); assert.equal(made.world.width, 20);
    }
  }],
  ['its things lie near the cat, in a large one too', () => {
    const { storage, keep } = player(), gardens = openGardens(storage, keep, 0);
    for (let seed = 1; seed <= 10; seed++) {
      const id = gardens.growLike(keep.garden(0), { amounts: {}, size: 40, seed }), { world, things } = keep.garden(0), cat = world.actors.find((a) => a.type === 'cat'); assert.ok(id); assert.equal(world.width, 40);
      assert.ok(things.length === 4 && things.every((t) => Math.hypot(t.x - cat.x, t.y - cat.y) < 14), JSON.stringify([things, cat])); gardens.remove(id);
    }
  }],
  ['more and less', () => {
    const { storage, keep } = player(), gardens = openGardens(storage, keep, 0);
    for (let seed = 1; seed <= 20; seed++) {
      const garden = { world: fromJSON(STARTERS[seed % 3]), things: [] }, rows = P.amounts(garden.world); assert.equal(rows.length, 8); assert.equal(rows.at(-1).label, 'Animals'); assert.ok(rows.every((r) => r.value >= 0 && r.value <= 7));
      const count = (key, value) => { const id = gardens.growLike(garden, { amounts: { [key]: value }, size: 20, seed }), { world } = keep.garden(0); assert.ok(id, `${key} ${value}`); const n = key === 'creatures' ? world.actors.filter((a) => a.type === 'creature').length : world.map.filter((piece) => world.recipe[key].includes(piece)).length; gardens.remove(id); return n; };
      for (const { key } of rows) { const [none, some, more] = [0, 2, 5].map((v) => count(key, v)); assert.equal(none, 0, `${key}, seed ${seed}`); assert.ok(more > some && some > 0, `${key}, seed ${seed}: ${some}, ${more}`); }
    }
  }],
  ['a row for what there is', () => {
    const s = site(0), keys = () => P.amounts(s.world).map((r) => r.key); assert.deepEqual(keys(), ['water', 'edge', 'grove', 'flower', 'grass', 'speck', 'rock', 'creatures']);
    s.world.recipe.rock = []; for (const o of s.world.sprites.filter((o) => o.actor === 'creature')) P.setUse(s.garden, o.id, 'over', []);
    assert.deepEqual(keys(), ['water', 'edge', 'grove', 'flower', 'grass', 'speck']);
  }],
  ['a cat can live there', () => {
    const { storage, keep } = player(), gardens = openGardens(storage, keep, 0), rnd = mulberry32(7), pick = (list) => list[Math.floor(rnd() * list.length)]; let made = 0;
    for (let k = 0; k < 100; k++) {
      const garden = { world: fromJSON(STARTERS[k % 3]), things: [] }, { world } = garden, size = k % 2 ? 40 : 20;
      for (const { id } of piecesOf(world)) { if (rnd() < 0.4) P.setUse(garden, id, pick(P.PIECE_USES).id, []); if (rnd() < 0.3 && !sprite(world, id).actor && P.useOf(world, id) !== 'home') P.setGrows(world, id, pick(P.PIECE_GROWS).id); }
      const id = gardens.growLike(garden, { amounts: Object.fromEntries(P.amounts(world).map(({ key }) => [key, Math.floor(rnd() * 8)])), size, seed: k * 10 }); if (!id) continue;
      const g = keep.garden(0).world, cat = g.actors.find((a) => a.type === 'cat'), { dist } = bfs(size, size, cat.y * size + cat.x, (i) => isOpenIdx(g, i)), reached = dist.filter((d) => d >= 0).length; made++;
      assert.ok(cellsFor(g, 'home').length && reached >= 60, `${k}: ${reached} tiles`); assert.ok(!piecesOf(g).some((p) => P.useOf(g, p.id) === 'eat') || cellsFor(g, 'food').some((i) => dist[i] >= 0), `${k}: no bowl`); assert.equal(g.width, size); gardens.remove(id);
    }
    assert.ok(made > 70, `${made} of 100`);
  }],
  ['a file without the old game\'s cat', () => {
    const { storage, keep } = player(), gardens = openGardens(storage, keep, 0), file = JSON.parse(JSON.stringify(STARTERS[0]));
    file.sprites = file.sprites.filter((s) => s.actor !== 'cat'); file.actors = file.actors.filter((a) => a.type !== 'cat'); file.cat = {};
    const { added: [id] } = gardens.importText(JSON.stringify(file), 'x.json'); assert.equal(gardens.go(id), true);
    assert.ok(gardens.growLike(keep.garden(0), { amounts: {}, size: 20, seed: 3 }), 'another one like it');
  }],
  ['too full, and no room', () => {
    const { storage, keep } = player(), gardens = openGardens(storage, keep, 0), garden = keep.garden(0), { world } = garden, all = P.amounts(world).filter((r) => r.key !== 'creatures');
    const before = old(storage), full = { world: fromJSON(toJSON(world)), things: [] }; for (const { key } of all) for (const id of [...full.world.recipe[key]]) P.setUse(full, id, 'around', []);
    assert.equal(gardens.growLike(full, { amounts: Object.fromEntries(all.map(({ key }) => [key, 7])), size: 20 }), null); assert.equal(old(storage), before, 'nothing was added');
    storage.full(); assert.throws(() => gardens.growLike(garden, { amounts: {}, size: 20 }), /out of room/); storage.full(false); assert.equal(old(storage), before);
    const empty = memoryStorage(), set = empty.setItem, first = createKeep(empty).garden(0); let left = 0; empty.setItem = (key, text) => { if (left-- <= 0) throw new Error('QuotaExceededError'); set(key, text); };
    for (let n = 0; n < 60; n++) {                       // it may fail at any step
      left = n; let made = null; try { made = openGardens(empty, createKeep(empty), 0).growLike(first, { amounts: {}, size: 20, seed: 1 }); } catch (err) { assert.match(err.message, /out of room/); }
      const worlds = empty.keys().filter((k) => k.startsWith('garden-cat:world:')), { list } = createKeep(empty).worlds();
      if (made) { assert.equal(worlds.length, 4); assert.equal(createKeep(empty).garden(0).id, made); return; }
      assert.deepEqual(worlds.map((k) => k.split(':').at(-1)).sort(), list.map((w) => w.id).sort(), `after ${n} writes: no garden that is in no list`); assert.ok([0, 3, 4].includes(worlds.length), `after ${n} writes: ${worlds.length} gardens`);
    }
    assert.fail('it never worked');
  }],
  ['a name, and away with it', () => {
    const { storage, keep } = player(), gardens = openGardens(storage, keep, 0), [a, b, c] = gardens.list();
    keep.saveBeside(a.id, { spots: [4] });
    assert.equal(gardens.rename(a.id, '  Balcony '), true); assert.equal(keep.garden(0).world.meta.name, 'Balcony');
    assert.equal(gardens.remove(a.id), true); assert.deepEqual(gardens.list().map((g) => [g.name, g.open]), [[NAMES[1], true], [NAMES[2], false]]);
    assert.ok(!storage.getItem('kedi:gardens').includes(a.id));
    assert.equal(gardens.remove(b.id), true); assert.equal(gardens.remove(c.id), false, 'the last one stays');
    storage.full(); assert.throws(() => gardens.rename(c.id, 'Elsewhere'), /out of room/);
  }],
  ['export and import', () => {
    const from = player(redrawn()), garden = from.keep.garden(0), gardens = openGardens(from.storage, from.keep, 0);
    garden.things = [{ kind: 'rock', x: 4, y: 12 }, { kind: 'yarn', x: 8, y: 12 }]; garden.things = settle(garden.things, garden.world); garden.spots = [250, 90]; change(garden);
    assert.equal(gardens.saveOpen(garden), 'saved');
    for (const text of [gardens.exportText(garden.id), gardens.exportText()]) {
      const to = player(), all = JSON.parse(text).worlds, before = to.store.list().length, there = openGardens(to.storage, to.keep, 0), { added, message } = there.importText(text, 'gardens.json');
      assert.equal(added.length, all ? 4 : 1); assert.match(message, /^Added /); assert.equal(there.list().length, before + added.length);
      there.go(added.at(-1));
      const back = to.keep.garden(0); assert.deepEqual([back.world.map, back.things, back.spots, back.world.sprites], [garden.world.map, garden.things, garden.spots, garden.world.sprites]);
      const { format, version } = JSON.parse(text); assert.deepEqual([format, version], ['garden-cat', 2], 'the first game reads it');
    }
    const to = player(), there = openGardens(to.storage, to.keep, 0), plain = JSON.stringify({ format: FORMAT, version: 2, app: 'Postcards from Kedi 2.0', active: 0, worlds: from.store.list().map((w) => from.store.read(w.id)) }), { added } = there.importText(plain, 'old.json');
    there.go(added[1]); assert.deepEqual(to.keep.garden(0).things, thingsOf(1), 'an old export has no things: the usual ones');
    const empty = memoryStorage(), k = createKeep(empty), g = openGardens(empty, k, 2);
    assert.equal(JSON.parse(g.exportText()).meta.name, NAMES[2]); assert.equal(old(empty), '[]', 'exporting changes nothing');
    const mixed = JSON.stringify({ format: FORMAT, version: 2, worlds: [{ bad: true }, { ...STARTERS[1], things: [['rock', 3, 12]], spots: [7] }] }), one = there.importText(mixed, 'mixed.json');
    assert.equal(one.added.length, 1); there.go(one.added[0]); assert.deepEqual([kinds(to.keep.garden(0).things), to.keep.garden(0).spots], ['rock', [7]]);
    const wild = there.importText(JSON.stringify({ ...STARTERS[1], things: Array(9999).fill(['rock', 3, 3]), spots: 'no' }), 'wild.json');
    there.go(wild.added[0]); assert.equal(to.keep.garden(0).things.length, 40); assert.ok(to.storage.getItem('kedi:gardens').length < 5000);
    for (const text of ['', '{', '7', '{}', '{"format":"garden-cat","worlds":[]}']) assert.throws(() => there.importText(text, 'x.json'), /x\.json/, text);
  }],
  ['each good in each garden', () => {
    for (const style of [0, 1, 2]) {
      const s = site(style), all = goods(s.world);
      assert.deepEqual(all.slice(0, 10).map((g) => g.word), ['water', 'pine', 'tree', 'flower', 'fish', 'yarn', 'rock', 'stump', 'pot', 'clear']);
      for (const { word, tile } of all.slice(0, 9)) {
        const i = s.free().at(-1), before = text(s), kinds = { pot: 'pot,stump' }[word] ?? word;
        assert.equal(s.put(word, i), true, word);
        if (word === 'fish') assert.equal(s.sim.feed(i), 'here');
        if (tile) assert.equal(s.world.map[i], tile); else assert.equal(lying(s, i), kinds);
        const left = s.sim.clear(i);
        if (left !== null) assert.equal(s.put('clear', left), true, `clear ${word}`);
        assert.equal(s.world.map[i], null); assert.equal(lying(s, i), '', word);
        if (word !== 'yarn') assert.equal(text(s), before, `nothing of the ${word} is left`);
      }
    }
    const bare = fromJSON(STARTERS[0]); bare.recipe.water = []; assert.deepEqual(goods(bare).map((g) => g.word).slice(0, 2), ['pine', 'tree'], 'what the garden has none of is left out');
  }],
  ['a stump comes with the pot', () => {
    const s = site(0), i = s.free().at(-1), at = (kind) => s.garden.things.filter((t) => t.kind === kind && t.y * s.W + t.x === i).length;
    assert.equal(s.put('stump', i), true); assert.deepEqual([at('stump'), at('pot')], [1, 0]);
    assert.equal(s.put('pot', i), true); assert.deepEqual([at('stump'), at('pot')], [1, 1]);
    assert.equal(typeof s.put('pot', i), 'string', 'one is enough');
    assert.equal(s.put('clear', i), true); assert.deepEqual([at('stump'), at('pot')], [0, 0]);
    s.sim.update(0.1); assert.equal(lying(s, i), '');
  }],
  ['never on a cat', () => {
    const s = site(0), before = text(s); s.run(3);
    for (const good of goods(s.world)) for (const i of s.sim.taken()) assert.equal(typeof s.put(good, i), 'string', good.word);
    assert.equal(text(s), before);
  }],
  ['some things are in the way', () => {
    const s = site(0), before = text(s), { world, W } = s, rock = s.garden.things.find((t) => t.kind === 'rock'), find = (tag) => world.map.findIndex((id) => hasTag(world.byId.get(id), tag));
    for (const [word, i] of [['water', rock.y * W + rock.x], ['stump', rock.y * W + rock.x], ['pot', rock.y * W + rock.x], ['pine', find('home')], ['water', find('food')], ['rock', find('water')], ['rock', find('food')], ['fish', find('water')], ['clear', s.free()[0]]]) assert.equal(typeof s.put(word, i), 'string', `${word} on ${world.map[i]}`);
    for (const [word, x, y] of [['rock', -1, 3], ['water', 3, 99], ['sofa', 3, 3]]) assert.equal(place(s.garden, s.good(word), x, y, []), 'Not here');
    assert.equal(text(s), before);
    const lake = find('water'); assert.equal(s.put('pine', lake), true, 'one kind of ground may take the place of another'); assert.notEqual(text(s), before);
  }],
  ['the people of the old game stay', () => {
    const s = site(0), { actors } = structuredClone({ actors: s.world.actors }), a = actors[0], i = a.y * s.W + a.x;
    s.world.map[i] = goods(s.world)[1].tile;
    assert.equal(place(s.garden, s.good('clear'), a.x, a.y, []), true); assert.equal(s.world.map[i], null); assert.deepEqual(s.world.actors, actors);
  }],
  ['the one yarn', () => {
    const s = site(0), [a, b] = s.free().slice(-2), yarns = () => s.garden.things.filter((t) => t.kind === 'yarn').map((t) => t.y * s.W + t.x);
    s.put('yarn', a); assert.deepEqual(yarns(), [a]); s.put('yarn', b); assert.deepEqual(yarns(), [b]);
    assert.deepEqual(s.sim.state.things.filter((t) => t.kind === 'yarn').map((t) => t.y * s.W + t.x), [b]);
    assert.equal(s.put('rock', b), true, 'a rock in its place'); assert.equal(yarns().length, 1); assert.notEqual(yarns()[0], b); assert.equal(lying(s, b), 'rock');
    const none = site(0); none.put('clear', none.garden.things.filter((t) => t.kind === 'yarn').map((t) => t.y * s.W + t.x)[0]); none.sim.play(); none.put('yarn', none.free().at(-1));
    assert.equal(none.sim.state.things.filter((t) => t.kind === 'yarn').length, 1, "Play's own goes when the garden gets one");
  }],
  ['enough', () => {
    const s = site(0); let n = s.garden.things.length;
    for (const i of s.free().slice(-60)) { const done = s.put('rock', i); if (n < 40) { assert.equal(done, true); n++; } else assert.equal(typeof done, 'string'); }
    assert.equal(s.garden.things.length, 40);
    const last = s.garden.things.find((t) => t.kind === 'rock'); s.put('clear', last.y * s.W + last.x);
    assert.equal(typeof s.put('pot', s.free().at(-1)), 'string', 'a pot on bare ground is two things'); assert.equal(s.put('stump', s.free().at(-1)), true);
  }],
  ['the cat goes on while you build', () => {
    for (const style of [0, 1, 2]) for (const seed of [1, 2]) {
      const s = site(style, { seed, bond: () => 80 }), rnd = mulberry32(seed), all = goods(s.world), steps = []; let built = 0, was = null;
      s.run(300, (state) => {
        const c = state.cats[0], i = s.at();
        assert.ok(isOpenIdx(s.world, i), `${style} ${seed}: in a wall, ${state.t} s`);
        if (was) assert.ok(Math.hypot(c.x - was.x, c.y - was.y) < 0.9, 'it never jumps'); was = c;
        assert.equal(state.things.filter((t) => t.kind === 'yarn').length + (c.holds === 'yarn' ? 1 : 0), s.garden.things.some((t) => t.kind === 'yarn') ? 1 : 0);
        if (rnd() > 0.12) return;
        if (steps.length && rnd() < 0.3) { if (putBack(s.garden, steps.at(-1), s.sim.taken()) === true) { steps.pop(); s.sim.survey(s.garden.things); } return; }
        const copy = copyOf(s.garden), near = Math.floor(c.y + (rnd() - 0.5) * 8) * s.W + Math.floor(c.x + (rnd() - 0.5) * 8), good = all[Math.floor(rnd() * all.length)];
        if (good.word !== 'fish' && near >= 0 && near < s.world.map.length && s.put(good, near) === true) { steps.push(copy); built++; }
      });
      assert.ok(built > 60, `${built} changes`);
    }
  }],
  ['walled in', () => {
    const s = site(0, { bond: () => 80 }); s.run(2); s.sim.stroke(); s.run(0.3);
    const i = s.at(), tree = goods(s.world)[2].tile, around = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => i + dy * s.W + dx)).filter((j) => j !== i);
    s.garden.things = s.garden.things.filter((t) => !around.includes(t.y * s.W + t.x)); around.forEach((j) => { s.world.map[j] = tree; }); s.sim.survey(s.garden.things);
    s.run(60, () => assert.equal(s.at(), i)); assert.ok(['sit', 'loaf', 'groom', 'sleep', 'crouch', 'stretch'].includes(s.sim.state.cats[0].pose), s.sim.state.cats[0].pose);
    assert.equal(s.put('clear', i + 1), true); s.put('clear', i + 2); let came = false;
    for (let k = 0; k < 60 && !came; k++) { s.sim.call(i % s.W + 1.5, Math.floor(i / s.W) + 0.5); s.run(1); came = s.at() !== i; }
    assert.ok(came, 'a way out is a way out');
  }],
  ['nothing left', () => {
    const s = site(0); s.garden.things = []; s.world.map.fill(null); s.sim.survey([]);
    s.run(300, (state) => assert.ok(Number.isFinite(state.cats[0].x)));
    for (const [need, value] of Object.entries(shown(s.sim.needs()))) assert.ok(value >= 2, `${need} ${value}`);
    assert.equal(s.sim.play(), 'here'); assert.equal(s.sim.feed(), 'here');
  }],
  ['fifty steps back', () => {
    const s = site(2), rnd = mulberry32(8), all = goods(s.world).filter((g) => g.word !== 'fish'), before = text(s), steps = [];
    while (steps.length < 50) { const copy = copyOf(s.garden), i = Math.floor(rnd() * s.world.map.length); if (s.put(all[Math.floor(rnd() * all.length)], i) === true) steps.push(copy); }
    assert.notEqual(text(s), before);
    while (steps.length) { assert.equal(putBack(s.garden, steps.pop(), []), true); s.sim.survey(s.garden.things); }
    assert.equal(text(s), before);
    const i = s.free().at(-1), copy = copyOf(s.garden); s.put('water', i); const now = text(s);
    assert.equal(typeof putBack(s.garden, copy, [i]), 'string', 'a cat is there'); assert.equal(text(s), now);
  }],
  ['creatures make room', () => {
    let moved = 0;
    for (const style of [0, 1, 2]) {
      const s = site(style), walks = new Set(s.world.sprites.filter((c) => c.actor === 'creature' && moveOf(c) !== 'fly').map((c) => c.id)), place_ = ({ x, y }) => Math.floor(y) * s.W + Math.floor(x); s.run(5);
      for (const c of s.sim.state.creatures.filter((c) => walks.has(c.sprite))) {
        const i = place_(c); if (s.put('pine', i) !== true) continue;
        s.run(1); moved++; assert.ok(s.sim.state.creatures.every((o) => !walks.has(o.sprite) || place_(o) !== i), 'nobody lives in a tree');
      }
      s.world.map = s.world.map.map((id, i) => (s.sim.taken().includes(i) ? id : goods(s.world)[1].tile)); s.garden.things = []; s.sim.survey([]);
      assert.ok(s.sim.state.creatures.every((c) => !walks.has(c.sprite)), 'no place left: they leave'); s.run(5);
    }
    assert.ok(moved > 0);
  }],
  ['time can stand still', () => {
    const s = site(0); s.run(2); s.sim.pause(true); const { t } = s.sim.state; s.run(5); assert.equal(s.sim.state.t, t); assert.equal(s.sim.paused, true);
    s.sim.pause(false); s.run(1); assert.ok(s.sim.state.t > t);
  }],
  ['forget everything', () => {
    const { storage } = player(redrawn()); for (const key of ['kedi:me', 'next:kedi:me', 'kedi', 'other']) storage.setItem(key, '{}');
    assert.equal(forgetAll(storage), true); assert.deepEqual(storage.keys().sort(), ['kedi', 'other']);
  }],
  ['favourite spots', () => {
    const cat = { ...KEDI, traits: { ...KEDI.traits, friendly: 7 } }, world = fromJSON(STARTERS[0]), seen = [];
    const sim = createSim(world, [{ cat, role: 'mine' }], { now: () => NOON, random: mulberry32(3), things: thingsOf(0), bond: () => 80 });
    sim.on('spots', (spots) => seen.push(spots));
    const at = () => { const c = sim.state.cats[0]; return Math.floor(c.y) * world.width + Math.floor(c.x); };
    sim.update(0.1); const first = at(); sim.stroke(); sim.stroke();
    assert.deepEqual(seen, [[first]], 'where it was stroked, once');
    for (let k = 0; k < 40000; k++) { sim.update(0.1); if (k % 1500 === 0) sim.stroke(); }
    const last = seen.at(-1); assert.equal(last.length, 3); assert.ok(seen.length >= 3);
    for (const a of last) for (const b of last) if (a !== b) assert.ok(Math.max(Math.abs(a % 20 - b % 20), Math.abs(Math.floor(a / 20) - Math.floor(b / 20))) > 2, `${last}`);
    let there = 0; const spot = 12 * 20 + 14, back = createSim(world, [{ cat, role: 'mine' }], { now: () => NOON, random: mulberry32(5), things: thingsOf(0), spots: [spot] });
    for (let k = 0; k < 12000; k++) { back.update(0.1); const c = back.state.cats[0]; if (Math.floor(c.y) * 20 + Math.floor(c.x) === spot && c.pose === 'loaf') there++; }
    assert.ok(there > 50, `it goes back there by itself: ${there / 10} s`);
  }],
];
