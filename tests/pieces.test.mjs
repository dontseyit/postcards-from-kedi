// The pieces a garden is made of: which there are, what they are called, and putting any of them down. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import STARTERS from '../js/content/starters.js';
import { fromJSON, toJSON, NEEDS_DEFAULT, activePalette } from '../js/world/format.js';
import { sprite, isBig, hasTag, bigBlocks, catActor, moveOf, isOpen } from '../js/world/query.js';
import { newSprite, renameSprite, roomFor } from '../js/world/edit.js';
import { goods, copyOf, putBack } from '../js/keep/garden.js';
import * as P from '../js/keep/pieces.js';
import { createSim } from '../js/sim/sim.js';
import { SAMPLES } from './samples.js';
import { mulberry32 } from '../js/core/rng.js';
import { site, lying, textOf } from './tools/garden.mjs';

const { piecesOf, namesOf, nameOf, findPiece } = P;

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
  ['an animal in flight is found where it is drawn', () => {
    const s = site(0), { world, sim } = s, fly = world.sprites.find((p) => p.name === 'Butterfly');
    world.actors = [{ type: 'creature', sprite: fly.id, x: 9, y: 9 }]; sim.survey(s.garden.things);
    for (let n = 0; n < 3000; n++) {
      sim.update(0.043); const [c] = sim.state.creatures;     // not in step with the garden's own beat, as on a screen
      assert.ok(sim.creatureAt(Math.floor(c.y) * world.width + Math.floor(c.x)), `${n}: ${c.x} ${c.y}`);
    }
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
  ['a step back is whole', () => {
    for (const style of [0, 1, 2]) {
      const s = site(style), { world, garden } = s, rnd = mulberry32(style + 5), pick = (list) => list[Math.floor(rnd() * list.length)], before = textOf(s), steps = [];
      const changes = [
        () => s.put(pick(goods(world).filter((g) => g.word !== 'fish')), pick([...world.map.keys()])),
        () => P.paintLine(pick(piecesOf(world)), [pick([0, 3, 7]), 1], [5, pick([0, 3, 7])], pick(world.slots).key),
        () => !!P.rename(world, pick(piecesOf(world)).id, `Name ${steps.length}`),
        () => P.setUse(garden, pick(piecesOf(world)).id, pick(P.PIECE_USES).id, s.sim.taken()),
        () => P.setGrows(world, pick(piecesOf(world)).id, pick(P.PIECE_GROWS).id),
        () => !!P.newPiece(world), () => P.removePiece(garden, pick(piecesOf(world)).id), () => { const { id } = pick(piecesOf(world)); return !!P.addPicture(world, id, id); },
      ];
      while (steps.length < 50) { const copy = copyOf(garden); if (pick(changes)() === true) { steps.push(copy); s.sim.survey(garden.things); } }
      assert.notEqual(textOf(s), before);
      while (steps.length) { assert.equal(putBack(garden, steps.pop(), []), true); s.sim.survey(garden.things); s.run(0.3); }
      assert.equal(textOf(s), before);
    }
  }],
  ['never onto a cat', () => {
    const s = site(2), i = s.at(), { world, garden } = s, grass = goods(world).find((g) => g.word === 'grass' || g.word === 'dune grass').tile;
    world.map[i] = grass; assert.equal(P.setUse(garden, grass, 'around', s.sim.taken()), HERE); assert.equal(P.setUse(garden, grass, 'drink', s.sim.taken()), HERE);
    world.map[i] = null; assert.equal(P.setUse(garden, grass, 'around', s.sim.taken()), true);
    const solid = copyOf(garden); P.setUse(garden, grass, 'over', []); world.map[i] = grass; const now = textOf(s);
    assert.equal(putBack(garden, solid, [i]), HERE, 'something else would be under it'); assert.equal(textOf(s), now);
    const same = JSON.parse(copyOf(garden).text); same.sprites.find((o) => o.id === grass).solid = true;
    assert.equal(putBack(garden, { text: JSON.stringify(same), things: garden.things }, [i]), HERE, 'its own tile would close'); assert.equal(textOf(s), now);
  }],
  ['each use there and back', () => {
    assert.deepEqual(P.PIECE_USES.map((u) => u.id), ['over', 'play', 'hide', 'around', 'drink', 'eat', 'nap', 'fly', 'hop', 'walk', 'away']);
    for (const style of [0, 1, 2]) for (const { id } of piecesOf(site(style).world)) {
      const s = site(style), first = P.useOf(s.world, id), before = textOf(s);
      if (first === 'home') { for (const u of P.PIECE_USES) assert.equal(P.setUse(s.garden, id, u.id, []), 'The cat lives here'); assert.equal(textOf(s), before); continue; }
      for (const { id: use } of P.PIECE_USES) {
        assert.equal(P.setUse(s.garden, id, use, []), true, `${id} ${use}`); assert.equal(P.useOf(s.world, id), use);
        const back = reread(s.world); assert.equal(P.useOf(back, id), use); assert.equal(sprite(back, id).solid, ['hide', 'around', 'drink'].includes(use));
      }
      assert.equal(P.setUse(s.garden, id, first, []), true); assert.equal(P.useOf(s.world, id), first);
    }
    assert.equal(typeof P.setUse(site(0).garden, 'nobody', 'over', []), 'string');
    const s = site(2); P.setUse(s.garden, 'swallowtail', 'away', []); assert.equal(moveOf(sprite(s.world, 'swallowtail')), 'fly', 'it still flies');
  }],
  ['a use changes the ground', () => {
    const s = site(0), grass = 'grass', i = s.free().at(-1); s.put(goods(s.world).find((g) => g.tile === grass), i); assert.equal(s.put('yarn', i), true); assert.equal(lying(s, i), 'yarn');
    assert.equal(P.setUse(s.garden, grass, 'around', s.sim.taken()), true); s.sim.survey(s.garden.things);
    assert.equal(lying(s, i), ''); const yarn = s.sim.state.things.find((t) => t.kind === 'yarn'), j = Math.floor(yarn.y) * s.W + Math.floor(yarn.x); assert.ok(!sprite(s.world, s.world.map[j])?.solid);
    assert.ok(Math.abs(j % s.W - i % s.W) + Math.abs(Math.floor(j / s.W) - Math.floor(i / s.W)) <= 4);
  }],
  ['and nothing moves onto the cat', () => {
    let tried = 0;
    for (const kinds of [['rock'], ['stump', 'pot'], ['yarn']]) for (const way of [1, -1, 20, -20]) {
      const s = site(0), { garden, world, W } = s, cat = s.at(), i = cat + way; if (world.map[i] !== null) continue;
      world.map[i] = 'grass'; garden.things = kinds.map((kind) => ({ kind, x: i % W, y: Math.floor(i / W) })); tried++;
      assert.equal(P.setUse(garden, 'grass', 'around', [cat]), true); const tiles = garden.things.map((t) => t.y * W + t.x);
      assert.equal(tiles.length, kinds.length, 'nothing is lost'); assert.ok(!tiles.includes(cat) && !tiles.includes(i), `${kinds} beside the cat on ${cat}: ${tiles}`);
    }
    assert.ok(tried >= 6, `${tried}`);
  }],
  ['what becomes an animal, and what is none any more', () => {
    const s = site(0); s.world.recipe.grove.push('grass'); assert.equal(P.setUse(s.garden, 'grass', 'hop', []), true);
    assert.ok(!s.world.map.includes('grass')); assert.ok(!Object.values(s.world.recipe).flat().includes('grass')); assert.equal(P.growsAs(s.world, 'grass'), null);
    s.sim.survey(s.garden.things); assert.equal(s.put(goods(s.world).find((g) => g.tile === 'grass'), s.free().at(-1)), true); assert.equal(s.sim.state.creatures.filter((c) => c.sprite === 'grass').length, 1);
    P.setUse(s.garden, 'grass', 'over', []); s.sim.survey(s.garden.things); assert.ok(!s.world.actors.some((a) => a.sprite === 'grass')); assert.ok(!s.sim.state.creatures.some((c) => c.sprite === 'grass')); s.run(1);
  }],
  ['grows as one thing', () => {
    const { world } = site(0); assert.deepEqual(P.PIECE_GROWS.map((g) => g.id), [null, 'water', 'edge', 'grove', 'flower', 'grass', 'speck', 'rock']);
    world.recipe.grove.push('grass');
    for (const { id: as } of P.PIECE_GROWS) { assert.equal(P.setGrows(world, 'grass', as), true); assert.equal(P.growsAs(world, 'grass'), as); assert.equal(Object.values(world.recipe).flat().filter((id) => id === 'grass').length, as ? 1 : 0); }
    assert.equal(P.growsAs(world, 'pine'), 'edge');
  }],
  ['pictures', () => {
    const { world } = site(0), [id] = [goods(world)[1].tile];
    assert.deepEqual(P.pictures(world, id), [id]);
    for (let n = 2; n <= 4; n++) { const more = P.addPicture(world, id, P.pictures(world, id).at(-1)); assert.ok(more); assert.equal(P.pictures(world, id).length, n); assert.equal(P.pictures(world, id).at(-1), more); }
    assert.equal(P.addPicture(world, id, id), null, 'four are enough'); assert.equal(P.removePicture(world, id), false, 'not the first');
    assert.equal(P.removePicture(world, P.pictures(world, id)[1]), true); assert.equal(P.pictures(world, id).length, 3);
    const file = toJSON(world), own = file.sprites.find((o) => o.id === id), [frame] = file.sprites.filter((o) => own.frames.includes(o.id) && o.id !== id); own.frames = [id];
    for (let k = 0; k < 63; k++) { file.sprites.push({ ...frame, id: `p${k}` }); own.frames.push(`p${k}`); }
    const many = fromJSON(file); assert.equal(P.pictures(many, id).length, 64); assert.equal(P.addPicture(many, id, id), null); assert.equal(P.removePicture(many, 'p5'), true); assert.equal(P.pictures(many, id).length, 63);
    own.frames = ['nobody']; assert.deepEqual(P.pictures(fromJSON(file), id), [id], 'a file may name pictures that are not there');
  }],
  ['away with it', () => {
    const s = site(2), { world, garden } = s, hut = piecesOf(world).find(isBig), before = textOf(s);
    assert.equal(P.removePiece(garden, hut.id), 'The cat lives here'); assert.equal(textOf(s), before);
    for (const id of ['ginkgo', 'crab', 'sea']) { assert.equal(P.removePiece(garden, id), true); assert.ok(!JSON.stringify(toJSON(world)).includes(`"${id}"`), `nothing is left of the ${id}`); }
    s.sim.survey(garden.things); s.run(5);
  }],
  ['names that are given', () => {
    const { world } = site(0); assert.equal(P.rename(world, 'grass', '  Red   clover '), 'Red clover'); assert.equal(P.rename(world, 'grass', '   '), 'Red clover', 'an empty one is none');
    assert.notEqual(P.rename(world, 'pine', 'Red clover'), 'Red clover'); assert.equal(P.rename(world, 'grass', 'x'.repeat(80)).length, 24);
  }],
  ['a second one of that name', () => {
    const { world } = site(0), ids = [1, 2, 3].map(() => P.newPiece(world)), called = () => ids.map((id) => nameOf(world, { id }));
    assert.deepEqual(called(), ['New piece', 'New piece 2', 'New piece 3']); assert.equal(P.findPiece(world, 'new piece 2').id, ids[1]);
    assert.equal(P.rename(world, ids[0], 'Birch'), 'Birch'); assert.equal(P.rename(world, ids[1], 'Birch'), 'Birch 2'); assert.equal(P.rename(world, ids[1], 'Birch 2'), 'Birch 2', 'its own name is free'); assert.equal(P.rename(world, ids[2], 'Birch 2'), 'Birch 3');
    assert.deepEqual(called(), ['Birch', 'Birch 2', 'Birch 3']); sprite(world, ids[1]).name = 'Old willow k3f'; assert.equal(called()[1], 'Willow', 'what the old game put behind a name is none');
    assert.equal(P.rename(world, ids[2], '7'), '7'); assert.equal(called()[2], '7');
  }],
  ['a line without gaps', () => {
    const { world } = site(0), piece = sprite(world, P.newPiece(world)); assert.equal(piece.name, 'New piece'); assert.equal(P.useOf(world, piece.id), 'over'); assert.ok(piece.px.every((k) => k === null));
    assert.equal(P.paintLine(piece, [0, 0], [7, 5], 'g'), true); assert.ok(piece.px.filter(Boolean).length >= 8); assert.equal(piece.px[0], 'g'); assert.equal(piece.px[47], 'g');
    assert.equal(P.paintLine(piece, [0, 0], [7, 5], 'g'), false, 'nothing new'); assert.equal(P.paintLine(piece, [-4, 3], [12, 3], 'k'), true, 'a finger may leave the easel'); assert.deepEqual(piece.px.slice(24, 32), Array(8).fill('k')); assert.equal(piece.px.length, 64);
    assert.equal(P.paintLine(piece, [0, 3], [7, 3], null), true); assert.deepEqual(piece.px.slice(24, 32), Array(8).fill(null));
  }],
  ['full', () => {
    const s = site(0); while (roomFor(s.world)) newSprite(s.world); const before = textOf(s);
    assert.equal(P.newPiece(s.world), null); assert.equal(P.addPicture(s.world, 'grass', 'grass'), null); assert.equal(textOf(s), before);
  }],
  ['the cat takes it at its word', () => {
    /** 20 gardens with a piece of this use four steps from the cat, who needs something; in how many it was seen doing it within ten minutes. */
    const seen = (use, does, before = () => {}, needs = {}) => {
      let times = 0;
      for (let seed = 1; seed <= 20; seed++) {
        const s = site(seed % 3, { seed, needs: { ...NEEDS_DEFAULT, ...needs } }), { world, garden, W } = s; before(s);
        const id = P.newPiece(world); P.rename(world, id, 'Whatsit'); assert.equal(P.setUse(garden, id, use, s.sim.taken()), true); s.sim.survey(garden.things);
        const c = s.at(), far = (i, j) => Math.abs(i % W - j % W) + Math.abs(Math.floor(i / W) - Math.floor(j / W)), i = s.free().find((j) => far(j, c) === 4); let said = '', done = false;
        s.sim.on('say', ({ text }) => { said = text; });
        assert.equal(s.put(goods(world).find((g) => g.tile === id), i), true);
        s.run(600, ({ cats: [cat] }) => { done ||= !!does({ pose: cat.pose, far: far(s.at(), i), said }); }); times += done;
      }
      return times;
    };
    const without = (tag) => ({ world }) => { world.map = world.map.map((id) => (hasTag(sprite(world, id), tag) ? null : id)); for (const z of world.zones) z.tags = z.tags?.filter((t) => t !== tag); };   // or the nearest is another
    const counts = { nap: seen('nap', ({ pose, far }) => pose === 'sleep' && far === 0, without('nap'), { energy: 35 }), hide: seen('hide', ({ said, far }) => /(settles down by|rubs its cheek on) the whatsit/i.test(said) && far === 1, without('hide')), drink: seen('drink', ({ pose, far }) => pose === 'crouch' && far === 1, without('water'), { thirst: 70 }), hop: seen('hop', ({ said }) => /(stalking|pounces).*whatsit/i.test(said), undefined, { fun: 30 }) };
    for (const [use, n] of Object.entries(counts)) assert.ok(n > (use === 'hide' ? 3 : 10), `${use}: in ${n} of 20 gardens`);   // by the garden's own trees it sits no oftener: 6 of 20
  }],
  ['everywhere at once', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const s = site(seed % 3, { seed }), { world, garden, W } = s, rnd = mulberry32(seed), ids = piecesOf(world).map((p) => p.id).filter((id) => world.map.includes(id) && P.useOf(world, id) !== 'home'); let done = 0;
      const right = (where) => {
        const [c] = s.sim.state.cats, i = where.endsWith('later') ? Math.floor(c.y) * W + Math.floor(c.x) : s.sim.taken()[0]; assert.ok(isOpen(world, i % W, Math.floor(i / W)), `${where}: a cat inside`);   // it is drawn a tenth of a second behind
        for (const list of [garden.things, s.sim.state.things]) for (const t of list) assert.ok(!sprite(world, world.map[Math.floor(t.y) * W + Math.floor(t.x)])?.solid, `${where}: the ${t.kind} inside`);
      };
      for (const id of ids) {
        const was = copyOf(garden);
        for (const { id: use } of [...P.PIECE_USES].sort(() => rnd() - 0.5)) {
          const where = `garden ${seed}, ${id}, ${use}`; if (P.setUse(garden, id, use, s.sim.taken()) !== true) continue;
          s.sim.survey(garden.things); right(where); s.run(2); right(`${where}, later`); done++;
        }
        s.run(30); right(`garden ${seed}, ${id}, much later`);
        if (putBack(garden, was, s.sim.taken()) === true) { s.sim.survey(garden.things); right(`garden ${seed}, ${id}, and back`); }
      }
      assert.ok(done > ids.length * 6, `${done} changes`);
    }
  }],
  ['walled in', () => {
    const s = site(0), { world, garden, W } = s, c = s.at(), round = [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1].map((d) => c + d), poses = new Set();
    for (const i of round) world.map[i] = 'grass'; garden.things = garden.things.filter((t) => !round.includes(t.y * W + t.x)); s.sim.survey(garden.things);
    const before = copyOf(garden); assert.equal(s.at(), c); assert.equal(P.setUse(garden, 'grass', 'around', s.sim.taken()), true); s.sim.survey(garden.things);
    s.run(300, ({ cats: [cat] }) => { assert.equal(s.at(), c, 'it stays'); poses.add(cat.pose); }); assert.ok(poses.size > 2, [...poses].join());
    assert.equal(putBack(garden, before, s.sim.taken()), true); s.sim.survey(garden.things); let out = false; s.run(300, () => { out ||= s.at() !== c; }); assert.ok(out, 'the way is open again');
  }],
  ['three gardens, three strips', () => {
    const NAMES = ['Lost Century', 'EPHEMERA', 'Japanese Woodblock'];
    for (const style of [0, 1, 2]) {
      const { world } = site(style), all = P.sets(world), on = () => P.sets(world).findIndex((o) => o.on);
      assert.deepEqual([all.map((o) => o.name).sort(), all.map((o) => o.on), all[0].name], [[...NAMES].sort(), [true, false, false], NAMES[style]]); assert.equal(all[0].colours.length, world.slots.length);
      const look = all[2].colours; assert.equal(P.useSet(world, 2), true); assert.deepEqual(P.sets(world)[on()].colours, look); assert.equal(world.palettes.length, 2); assert.equal(P.sets(world).length, 3, 'it is there once');
      assert.equal(P.useSet(world, 0), true); assert.equal(P.sets(world)[0].on, true); assert.equal(P.useSet(world, P.sets(world).findIndex((o) => o.colours.join() === look.join())), true); assert.equal(world.palettes.length, 2, 'and not added again');
      assert.equal(P.useSet(world, on()), false, 'the one that is on'); assert.equal(P.useSet(world, 99), false);
      const back = reread(world); assert.deepEqual(P.sets(back), P.sets(world));
    }
  }],
  ['the original stays', () => {
    const { world } = site(0), was = P.sets(world)[0].colours; assert.equal(P.setColour(world, 'g', '#123456'), true);
    const now = P.sets(world); assert.deepEqual([now.length, now[0].name, now[0].on, now[1].name, now[1].on], [4, 'Lost Century', true, 'Lost Century', false]); assert.deepEqual(now[1].colours, was);
    assert.equal(P.useSet(world, 1), true); assert.deepEqual(P.sets(world).find((o) => o.on).colours, was); assert.equal(P.sets(world).length, 4);
  }],
  ["colours the strip doesn't know", () => {
    const { world } = site(1), key = P.addColour(world, 'y'); assert.ok(key); assert.equal(P.sets(world)[0].colours.at(-1), activePalette(world).hex.y, 'it begins as the other'); assert.equal(P.setColour(world, key, '#0a0b0c'), true);
    for (let round = 0; round < 2; round++) for (let i = 0; i < P.sets(world).length; i++) { P.useSet(world, i); assert.equal(activePalette(world).hex[key], '#0a0b0c'); for (const { colours } of P.sets(world)) { assert.equal(colours.length, world.slots.length); assert.ok(colours.every((c) => /^#[0-9a-f]{6}$/.test(c) && c !== '#ff00ff')); } }
    const lacking = site(0).world; lacking.palettes.push({ id: 'odd', name: 'Odd', hex: { k: '#111111' } }); const n = P.sets(lacking).findIndex((o) => o.name === 'Odd'), { hex } = activePalette(lacking);
    assert.equal(P.useSet(lacking, n), true); assert.deepEqual([activePalette(lacking).hex.k, activePalette(lacking).hex.g], ['#111111', hex.g]);
  }],
  ["a strip that doesn't fit", () => {
    const file = JSON.parse(JSON.stringify(toJSON(site(0).world)).replaceAll('"g"', '"Z"')); for (const o of file.sprites) o.rows = o.rows?.map((row) => (typeof row === 'string' ? row.replaceAll('g', 'Z') : row));
    const world = fromJSON(file); assert.ok(!world.slots.some((o) => o.key === 'g')); assert.deepEqual(P.sets(world).map((o) => o.on), [true]);
  }],
  ['odd values', () => {
    const s = site(0), before = textOf(s); for (const bad of ['red', '#fff', '#12345', '#1234567', '', 'url(x)', null, undefined, '#12345g']) assert.equal(P.setColour(s.world, 'g', bad), false, `${bad}`);
    for (const key of ['Z', '__proto__', 'constructor', null, '']) assert.equal(P.setColour(s.world, key, '#123456'), false, `${key}`);
    assert.equal(textOf(s), before); assert.equal(P.setColour(s.world, 'g', '#ABCDEF'), true); assert.equal(activePalette(s.world).hex.g, '#abcdef'); assert.equal(P.setColour(s.world, 'g', '#abcdef'), false, 'it is that already');
  }],
  ['full of colours', () => {
    const s = site(0), { world } = s; while (P.addColour(world, null)); assert.ok(world.slots.length > 60 && world.slots.length <= 64); let before = textOf(s); assert.equal(P.addColour(world, 'g'), null); assert.equal(textOf(s), before);
    while (world.palettes.length < 64) world.palettes.push({ id: `p${world.palettes.length}`, name: `P ${world.palettes.length}`, hex: { ...activePalette(world).hex } });
    before = textOf(s); assert.equal(P.useSet(world, P.sets(world).length - 1), false); assert.equal(textOf(s), before);
  }],
];
