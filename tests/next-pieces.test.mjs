// The pieces a garden is made of: which there are, what they are called, and putting any of them down. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import STARTERS from '../js/content/starters.js';
import { fromJSON, toJSON } from '../js/world/format.js';
import { sprite, isBig, hasTag, bigBlocks, catActor } from '../js/world/query.js';
import { newSprite, renameSprite, roomFor } from '../js/world/edit.js';
import { goods } from '../next/js/keep/garden.js';
import { piecesOf, namesOf, nameOf, findPiece } from '../next/js/keep/pieces.js';
import { createSim } from '../next/js/sim/sim.js';
import { SAMPLES } from '../next/js/travel/samples.js';
import { site, textOf } from './tools/garden.mjs';

const HERE = 'A cat is here', FIRST = 'Clear this first', animals = (world) => world.actors.filter((a) => a.type === 'creature');
const pieceGood = (s, name) => goods(s.world).find(({ tile }) => tile && sprite(s.world, tile).name === name);
/** The top left tile of four free ones, nobody near. */
const room = (s) => { const free = new Set(s.free()); return [...free].findLast((i) => i % s.W < s.W - 1 && [1, s.W, s.W + 1].every((d) => free.has(i + d))); };
/** The file as another visit would read it. */
const reread = (world) => fromJSON(JSON.parse(JSON.stringify(toJSON(world))));

export default [
  ['every piece once', () => {
    for (const style of [0, 1, 2]) {
      const { world } = site(style), all = goods(world), tiles = all.filter((g) => g.tile).map((g) => g.tile), seen = world.sprites.filter((s) => !s.hidden && s.actor !== 'cat').map((s) => s.id);
      assert.deepEqual([...tiles].sort(), [...seen].sort()); assert.equal(new Set(tiles).size, tiles.length);
      const last = piecesOf(world).map((p) => p.actor === 'creature'); assert.deepEqual(last, [...last].sort(), 'animals last');
    }
  }],
  ['names', () => {
    const [garden, bog, shore] = STARTERS.map((file) => fromJSON(file)), names = (world) => piecesOf(world).map((p) => nameOf(world, p));
    assert.ok(names(shore).includes('Pine') && names(shore).includes('Hut') && names(shore).includes('Crab'), names(shore).join());
    assert.ok(names(shore).includes('Shore rock'), 'there is the rock that lies about too'); assert.ok(names(bog).includes('Bog water') && names(bog).includes('Misty water') && names(bog).includes('Willow'));
    assert.ok(names(garden).includes('Gold tree') && names(garden).includes('Rust tree'));
    for (const world of [garden, bog, shore]) assert.equal(new Set(names(world)).size, names(world).length);
    assert.equal(findPiece(shore, 'pine').name, 'Black pine'); assert.equal(findPiece(shore, 'the black pine').name, 'Black pine'); assert.equal(findPiece(garden, 'gold tree').name, 'Gold tree');
    const odd = newSprite(garden); odd.name = '  '; assert.equal(nameOf(garden, odd), 'Piece', 'a file may have a name of spaces');
    assert.equal(findPiece(garden, 'sofa'), null); assert.equal(findPiece(garden, ''), null);
  }],
  ['the hut goes and comes back', () => {
    for (const style of [0, 1, 2]) {
      const s = site(style, { seed: 3 }), hut = goods(s.world).find(({ tile }) => isBig(sprite(s.world, tile))), [was] = bigBlocks(s.world);
      assert.equal(s.put('clear', was + s.W + 1), true, 'any of its tiles'); assert.deepEqual(bigBlocks(s.world), []);
      const i = room(s); assert.equal(s.put(hut, i), true); assert.deepEqual(bigBlocks(s.world), [i]);
      assert.deepEqual([0, 1, s.W, s.W + 1].map((d) => s.world.map[i + d]), Array(4).fill(hut.tile));
      assert.equal(s.put(hut, i), 'It is here already'); assert.equal(textOf({ garden: s.garden, world: reread(s.world) }), textOf(s));
    }
    const s = site(0, { seed: 3 }); s.garden.world.zones.length = 0; s.world.zoneMap.fill(null); s.garden.things = [];
    s.put('clear', bigBlocks(s.world)[0]); const i = room(s); s.put(goods(s.world).find(({ tile }) => isBig(sprite(s.world, tile))), i);
    const near = [-1, 2].flatMap((x) => [0, 1].map((y) => i + x + y * s.W)).concat([-1, 2].flatMap((y) => [0, 1].map((x) => i + x + y * s.W))); let slept = 0;
    s.run(1800, ({ cats: [c] }) => { if (c.pose === 'sleep' && near.includes(s.at())) slept++; });
    assert.ok(slept > 100, `it naps at the new place: ${slept / 10} s`);
  }],
  ['the hut needs room', () => {
    const s = site(0), hut = goods(s.world).find(({ tile }) => isBig(sprite(s.world, tile))), before = textOf(s), { map } = s.world, W = s.W, c = s.at();
    assert.equal(s.put(hut, W - 1), 'Not here'); assert.equal(s.put(hut, map.length - 3), 'Not here');
    for (const d of [0, 1, W, W + 1]) assert.equal(s.put(hut, c - d), HERE);
    const rock = s.garden.things.find((t) => t.kind === 'rock'), bowl = map.findIndex((id) => hasTag(sprite(s.world, id), 'food')), at = rock.y * W + rock.x;
    for (const i of [at, at - W, bowl, bowl - 1, bigBlocks(s.world)[0] + 1]) if (!s.sim.taken().some((k) => [0, 1, W, W + 1].includes(k - i))) assert.equal(s.put(hut, i), FIRST, `${i}`);
    assert.equal(textOf(s), before);
  }],
  ['an animal comes', () => {
    let hunted = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const s = site(2, { seed }); for (const a of animals(s.world)) s.away(a);
      assert.equal(s.sim.state.creatures.length, 0);
      const crab = pieceGood(s, 'Crab'), c = s.at(), steps = (j) => Math.abs(j % 20 - c % 20) + Math.abs(Math.floor(j / 20) - Math.floor(c / 20)), i = s.free().find((j) => steps(j) === 4), walked = new Set(); let said = false;
      s.sim.on('say', ({ text }) => { said ||= /(stalking|pounces).*crab/i.test(text); });
      assert.equal(s.put(crab, i), true); assert.equal(s.sim.state.creatures.length, 1); assert.deepEqual(animals(s.world), [{ type: 'creature', sprite: crab.tile, x: i % 20, y: Math.floor(i / 20) }]);
      s.run(600, ({ creatures: [cr] }) => walked.add(`${Math.floor(cr.x)},${Math.floor(cr.y)}`)); assert.ok(walked.size > 5, `${walked.size} tiles`); hunted += said;
    }
    assert.ok(hunted > 10, `hunted in ${hunted} of 20 gardens`);
  }],
  ['an animal goes', () => {
    const s = site(2), crab = animals(s.world).find((a) => sprite(s.world, a.sprite).name === 'Crab'), ground = s.world.map[crab.y * s.W + crab.x]; let c, k = 0;
    do { s.run(1); c = s.sim.state.creatures.find((o) => o.sprite === crab.sprite); } while (++k < 600 && Math.hypot(c.x - 0.5 - crab.x, c.y - 0.5 - crab.y) < 2);
    const i = Math.floor(c.y) * s.W + Math.floor(c.x), found = s.sim.creatureAt(i);
    assert.deepEqual(found, { sprite: crab.sprite, x: crab.x, y: crab.y }, 'where it is now'); assert.equal(s.sim.creatureAt(crab.y * s.W + crab.x), null, 'not where it was put');
    assert.equal(s.away(found), true); assert.ok(!s.sim.state.creatures.some((o) => o.sprite === crab.sprite)); assert.ok(!animals(reread(s.world)).some((a) => a.sprite === crab.sprite));
    assert.equal(s.world.map[crab.y * s.W + crab.x], ground); assert.equal(typeof s.away(found), 'string', 'it is gone already');
  }],
  ['where animals can be', () => {
    const s = site(2), crab = pieceGood(s, 'Crab'), bird = pieceGood(s, 'Swallowtail'), water = s.world.map.findLastIndex((id) => hasTag(sprite(s.world, id), 'water')), rock = s.garden.things.find((t) => t.kind === 'rock'), [i] = s.free().slice(-1);
    assert.equal(s.put(crab, water), FIRST); assert.equal(s.put(crab, rock.y * s.W + rock.x), FIRST); assert.equal(s.put(bird, water), true, 'it flies');
    assert.equal(s.put(crab, i), true); assert.equal(s.put(crab, i), 'It is here already'); const n = animals(s.world).length;
    assert.equal(s.put(bird, i), true, 'another in its place'); assert.equal(animals(s.world).length, n);
  }],
  ['the 31st', () => {
    const s = site(0), fly = pieceGood(s, 'Butterfly'); let n = animals(s.world).length;
    for (const i of s.free().slice(-40)) if (!animals(s.world).some((a) => a.y * s.W + a.x === i)) { assert.equal(s.put(fly, i), n < 30 ? true : 'No more than 30 animals'); n = Math.min(30, n + 1); }
    assert.equal(animals(s.world).length, 30); assert.equal(s.sim.state.creatures.length, 30);
  }],
  ['nobody is lost', () => {
    const s = site(0), old = catActor(s.world), i = old.y * s.W + old.x, fly = pieceGood(s, 'Butterfly'); s.run(60);
    let k = 0; while (s.sim.taken().includes(i) && ++k < 600) s.run(1);
    assert.equal(s.put(fly, i), true); const back = reread(s.world);
    assert.ok(animals(back).some((a) => a.sprite === fly.tile && a.x === i % s.W && a.y === Math.floor(i / s.W))); assert.ok(catActor(back)); assert.equal(back.actors.length, s.world.actors.length);
  }],
  ['two of one name, and odd names', () => {
    const s = site(0), names = ['clear', 'rock', '__proto__', '<img src=x onerror=alert(1)>', 'fish', 'Old rock', 'New rock'];
    const ids = names.map((name) => { const made = newSprite(s.world); renameSprite(s.world, made.id, name); return made.id; });
    const all = goods(s.world), shown = ids.map((id) => nameOf(s.world, sprite(s.world, id)));
    assert.deepEqual(shown.slice(-2), ['Old rock', 'New rock']);
    for (const id of ids) { const good = all.find((g) => g.tile === id), i = s.free().at(-1); assert.equal(s.put(good, i), true, good.word); assert.equal(s.world.map[i], id); }
    const i = s.free().at(-1); assert.equal(s.put('rock', i), true); assert.equal(s.world.map[i], null, 'the rock that lies about is still itself');
    assert.equal(s.put({ word: 'constructor', tile: null }, s.free().at(-1)), 'Not here');
  }],
  ['a big file', () => {
    const { world } = site(0); while (roomFor(world)) newSprite(world);
    const from = performance.now(); for (let k = 0; k < 10; k++) { goods(world); namesOf(world); }
    assert.ok((performance.now() - from) / 10 < 10, `${(performance.now() - from) / 10} ms`); assert.ok(goods(world).length > 230);
  }],
  ['nobody starts in a tree', () => {
    const world = fromJSON(STARTERS[2]), W = world.width, [tree, sea] = ['pine', 'sea'], [crab, heron] = ['crab', 'heron'].map((id) => animals(world).find((a) => a.sprite === id));
    world.map[crab.y * W + crab.x] = tree; world.map[heron.y * W + heron.x] = sea;                // built over while it was somewhere else; and put into the water with the old game's editor
    const { creatures } = createSim(world, [{ cat: SAMPLES[0], role: 'mine' }], { random: () => 0.5 }).state, at = (id) => creatures.find((c) => c.sprite === id);
    assert.notEqual(world.map[Math.floor(at('crab').y) * W + Math.floor(at('crab').x)], tree); assert.deepEqual([at('heron').x - 0.5, at('heron').y - 0.5], [heron.x, heron.y]);
  }],
];
