// Engine tests: world files, generator, cell rules, history, cats, roles, edits, storage, QR, line bank.

import assert from 'node:assert/strict';
import STARTERS from '../js/content/starters.js';
import { fromJSON, toJSON, everythingText, normLife, NEEDS_DEFAULT, MAX_SPRITES } from '../js/world/format.js';
import { generate } from '../js/world/generator.js';
import { cellsFor, isOpen, poseSprite, isBig, bigBlocks } from '../js/world/query.js';
import { createHistory } from '../js/world/history.js';
import { applyCoat, coatOf, redrawKedi, KEDI, COATS } from '../js/world/cats.js';
import { roleOf, applyRole, checkWorld } from '../js/world/roles.js';
import { resize, paintCell, eraseCell, fillAt, deleteSprite, regrow, addFrame, deleteFrame, flipH, shiftPixels, newSprite, addWalkStep, blockProblem } from '../js/world/edit.js';
import { addSlot, removeSlot, duplicatePalette, deletePalette } from '../js/world/palette.js';
import { createStore, KEYS, NO_ROOM } from '../js/world/store.js';
import { qrMatrix, qrBytes } from '../js/share/qr.js';
import { QR_LOOKS, qrPixels, closestLook } from '../js/share/qrlook.js';
import { line } from '../js/content/lines.js';
import { KEDI_8 } from '../js/content/catlib.js';
import { HOMES_8 } from '../js/content/starters.js';
import { QR_EXPECTED, LOOK_EXPECTED } from './qr-expected.mjs';

/** Hashes of the three looks as they ship (Kedi in every look), from the code at the time Kedi became the one cat. */
const KEDI_LOOK_HASH = ["446bfef8","89c7c886","54d74f30"];
const fnv = (data) => { let h = 0x811c9dc5; for (const b of data) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); };

/** A small world file for rule tests: W×H of ground, with the given sprites, map rows and zones. */
function tiny({ w = 6, h = 6, sprites = [], map = null, zones = [], zoneMap = null, actors = [] }) {
  const row = (s) => s.split('').map((c) => (c === '.' ? null : c));
  return fromJSON({
    format: 'garden-cat', version: 1, tileSize: 8, width: w, height: h, background: 'k',
    palette: [{ key: 'k', name: 'Ground', hex: '#d1b187' }, { key: 'g', name: 'Leaf', hex: '#77743b' }],
    sprites: sprites.map((s) => ({ rows: ['gggggggg'], ...s })),
    map: (map || Array(h).fill('.'.repeat(w))).map(row), zones, zoneMap: zoneMap ? zoneMap.map(row) : [], actors,
  });
}

/** A Storage stand-in. */
function memoryStorage() {
  const m = new Map();
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, _m: m };
}

export default {
  'starters: load → save → load gives the same file, and the file is kept whole'() {
    STARTERS.forEach((st) => {
      const a = toJSON(fromJSON(st)), b = toJSON(fromJSON(a));
      assert.deepEqual(b, a);
      for (const k of ['width', 'height', 'background', 'palette', 'sprites', 'cat', 'zones', 'zoneMap', 'actors', 'map', 'palettes', 'activePalette']) {
        assert.deepEqual(a[k], st[k], `${st.meta.name}: ${k}`);
      }
      assert.deepEqual(a.meta.life.needs, NEEDS_DEFAULT);
      assert.equal(a.meta.life.at, 0);
    });
  },

  'normLife keeps needs and at, clamped'() {
    const l = normLife({ needs: { energy: 140, hunger: -5, thirst: 'x', fun: 33 }, at: 1700000000000, bond: 33.33 });
    assert.deepEqual(l.needs, { energy: 100, hunger: 0, thirst: NEEDS_DEFAULT.thirst, fun: 33, love: NEEDS_DEFAULT.love });
    assert.equal(l.at, 1700000000000);
    assert.equal(l.bond, 33.3);
  },

  'generator: each starter regrows exactly from its seed (same as the old engine)'() {
    STARTERS.forEach((st) => {
      const w = fromJSON(st), g = generate(w, st.meta.seed);
      assert.deepEqual(g.map, w.map, st.meta.name);
      assert.deepEqual(g.actors, w.actors, st.meta.name);
    });
  },

  'generator: same seed gives the same world, another seed another'() {
    const w = fromJSON(STARTERS[1]);
    const a = generate(w, 12345), b = generate(w, 12345), c = generate(w, 54321);
    assert.deepEqual(a, b);
    assert.notDeepEqual(a.map, c.map);
    w.width = w.height = 40;
    assert.deepEqual(generate(w, 7), generate(w, 7));
    assert.equal(generate(w, 7).actors.filter((x) => x.type === 'cat').length, 1);
  },

  'cellsFor: (a) open cells of a tagged spot, (b) open tagged tiles, (c) open sides of solid tagged tiles'() {
    const w = tiny({
      sprites: [{ id: 'P', name: 'Pond', solid: true, tags: ['water'] }, { id: 'R', name: 'Rock', solid: true },
        { id: 'B', name: 'Bowl', tags: ['food', 'water'] }],
      map: ['......', '..P...', '..R...', '......', '.....B', 'R.....'],
      zones: [{ id: 's', name: 'Sun', color: '#f0c040', tags: ['water'] }],
      zoneMap: ['......', '......', '......', '......', '......', 'ss....'],
    });
    const at = (x, y) => y * 6 + x;
    const cells = cellsFor(w, 'water');
    assert.ok(cells.includes(at(1, 5)), '(a) open cell in the spot');
    assert.ok(!cells.includes(at(0, 5)), '(a) solid cell in the spot is not served');
    assert.ok(cells.includes(at(5, 4)), '(b) open tile with the tag');
    for (const [x, y] of [[2, 0], [1, 1], [3, 1]]) assert.ok(cells.includes(at(x, y)), `(c) beside the pond ${x},${y}`);
    assert.ok(!cells.includes(at(2, 1)), '(c) not the pond itself');
    assert.ok(!cells.includes(at(2, 2)), '(c) not the solid rock below it');
    assert.deepEqual(cellsFor(w, 'nap'), []);
  },

  'history: undo restores edits but never the cat\'s life'() {
    const w = fromJSON(STARTERS[0]), h = createHistory();
    const before = w.map.slice();
    h.push(w);
    w.map[0] = 'rock'; w.meta.name = 'Edited';
    w.meta.life.bond = 50; w.meta.life.gifts.leaf = 3; w.meta.life.needs.fun = 10; w.meta.life.bowl = 20;
    assert.ok(h.undo(w));
    assert.deepEqual(w.map, before);
    assert.equal(w.meta.name, "Kedi's garden");
    assert.equal(w.meta.life.bond, 50);
    assert.equal(w.meta.life.gifts.leaf, 3);
    assert.equal(w.meta.life.needs.fun, 10);
    assert.equal(w.meta.life.bowl, 20);
    assert.ok(w.byId.get('rock'));
    assert.ok(h.redo(w));
    assert.equal(w.map[0], 'rock');
    assert.equal(w.meta.life.bond, 50);
  },

  'kedi: every world loads as Kedi; another cat keeps its drawing and bond, other cats\' records go'() {
    const old = JSON.parse(JSON.stringify(STARTERS[0]));
    old.meta.catId = 'milo'; old.meta.catName = 'Biscuit';
    old.meta.life = { traits: { curious: 0.1, playful: 0.9, lazy: 0.1, affectionate: 0.1 }, bond: 51 };
    old.meta.cats = { kedi: { name: 'Kedi', life: { bond: 20 } } };
    old.sprites.find((s) => s.id === old.cat.sit).rows[0] = 'gggggggg';
    const w = fromJSON(old);
    assert.equal(w.meta.catName, 'Kedi');
    assert.equal(w.meta.catId, 'kedi');
    assert.deepEqual(w.meta.life.traits, KEDI.traits, 'the personality is always Kedi\'s');
    assert.equal(w.meta.life.bond, 51, 'the bond stays');
    assert.equal(w.byId.get(w.cat.sit).px[0], 'g', 'the drawing stays');
    assert.equal(toJSON(w).meta.cats, undefined);
  },

  'kedi: coats recolour every palette and are recognised; redrawing Kedi restores the poses'() {
    const w = fromJSON(STARTERS[0]);
    assert.equal(coatOf(w), 'white');
    assert.ok(applyCoat(w, 'ginger'));
    assert.ok(w.palettes.every((p) => p.hex.w === COATS[2].coat.w));
    assert.equal(coatOf(w), 'ginger');
    assert.equal(applyCoat(w, 'tabby'), false);
    w.palettes.forEach((p) => { p.hex.w = '#123456'; });
    assert.equal(coatOf(w), null, 'colours of the player\'s own');
    w.byId.get(w.cat.sit).px[0] = 'g';
    assert.ok(redrawKedi(w));
    assert.equal(w.byId.get(w.cat.sit).px[0], null);
    assert.equal(w.palettes[0].hex.w, '#123456', 'redrawing keeps the colours');
  },

  'kedi: every starter is Kedi in the white coat'() {
    STARTERS.forEach((d) => {
      const w = fromJSON(d);
      assert.equal(coatOf(w), 'white', d.meta.name);
      assert.deepEqual(w.byId.get(w.cat.sit).px, fromJSON(STARTERS[0]).byId.get(fromJSON(STARTERS[0]).cat.sit).px, d.meta.name);
    });
  },

  'kedi: 16×16 in one tile; the first 8×8 Kedi is brought up to date, a drawn-over one is kept'() {
    const w = fromJSON(STARTERS[0]), sit = w.byId.get(w.cat.sit);
    assert.equal(sit.px.length, 256);
    assert.equal(w.byId.get('rock').px.length, 64, 'other sprites stay 8×8');
    const file = toJSON(w);
    assert.equal(file.version, 2);
    assert.equal(file.sprites.find((x) => x.id === w.cat.sit).rows.length, 16);
    assert.deepEqual(fromJSON(file).byId.get(w.cat.sit).px, sit.px, 'round trip');
    /* a world saved before 16×16, every pose still the first drawing */
    const old = JSON.parse(JSON.stringify(STARTERS[0]));
    old.version = 1;
    old.cat.walk = old.cat.walk.slice(0, 2);                 /* the first Kedi: two walk steps, no idle frames */
    old.sprites = old.sprites.filter((x) => !/^cat_(walk[34]|\w+_\d)$/.test(x.id));
    old.sprites.forEach((x) => { delete x.frames; });
    const put = (id, rows) => { old.sprites.find((x) => x.id === id).rows = rows; };
    Object.keys(KEDI_8).forEach((pose) => [].concat(old.cat[pose]).forEach((id, i) => put(id, pose === 'walk' ? KEDI_8.walk[i] : KEDI_8[pose])));
    const up = fromJSON(old);
    assert.deepEqual(up.byId.get(old.cat.sit).px, sit.px, 'the first Kedi gets today\'s poses');
    assert.equal(up.cat.walk.length, 3, 'and three walk steps');
    assert.deepEqual(up.byId.get(up.cat.sleep).frames.map((id) => up.byId.get(id).px), w.byId.get(w.cat.sleep).frames.map((id) => w.byId.get(id).px), 'and the idle frames');
    put(old.cat.groom, ['w.......', ...KEDI_8.groom.slice(1)]);
    assert.equal(fromJSON(old).byId.get(old.cat.sit).px.length, 64, 'one pose drawn over: every pose stays as it was');
    /* pixel edits follow the size */
    const before = sit.px.slice();
    flipH(sit); assert.notDeepEqual(sit.px, before); flipH(sit); assert.deepEqual(sit.px, before);
    shiftPixels(sit, 1, 0);
    assert.equal(sit.px[1], before[0]); assert.equal(sit.px[16], before[31], 'wraps at 16');
  },

  'homes: only a home is 2×2; it stays in whole blocks; the first 8×8 hut grows where there is room'() {
    STARTERS.forEach((d) => {
      const w = fromJSON(d), home = w.sprites.find((x) => isBig(x)), tops = bigBlocks(w), cat = w.actors.find((a) => a.type === 'cat');
      assert.ok(home && tops.length === 1, d.meta.name);
      assert.deepEqual([cat.x, cat.y], [tops[0] % w.width, ((tops[0] / w.width) | 0) + 2], 'Kedi sits below the hut\'s left half');
      assert.ok(w.sprites.filter((x) => x.px.length === 256 && !isBig(x)).every((x) => x.hidden || x.actor), 'every other 16×16 sprite is Kedi');
    });
    const w = fromJSON(STARTERS[0]), W = w.width, id = 'house';
    assert.equal(applyRole(w, w.byId.get(id), 'tree'), false, 'the 2×2 home keeps its role');
    w.map.fill(null); w.actors = [{ type: 'cat', sprite: 'cat', x: 1, y: 1 }];
    assert.match(blockProblem(w, W - 1, 3, id), /runs off the map/);
    assert.match(blockProblem(w, 0, 0, id), /would cover Kedi/);
    assert.ok(paintCell(w, 4, 4, id));
    assert.deepEqual(bigBlocks(w), [4 * W + 4]);
    assert.ok(paintCell(w, 5, 5, 'rock'), 'a small tile over part of a block clears the block');
    assert.deepEqual(w.map.filter((v) => v === id).length, 0);
    assert.ok(fillAt(w, 8, 8, id));
    assert.equal(w.map.filter((v) => v === id).length, 4, 'fill with the home places one block');
    assert.ok(eraseCell(w, 9, 9));
    assert.equal(w.map.filter((v) => v === id).length, 0, 'erasing one cell takes the whole block');
    paintCell(w, 18, 18, id); resize(w, 20);
    const v = fromJSON(STARTERS[0]); paintCell(v, 18, 0, id); resize(v, 40); resize(v, 20);
    assert.equal(v.map.filter((x) => x === id).length % 4, 0, 'resizing keeps whole blocks');
    /* a file with the home on a single cell: the orphan goes */
    const lone = JSON.parse(JSON.stringify(STARTERS[0]));
    lone.map = lone.map.map((r) => r.map((x) => (x === id ? null : x))); lone.map[3][3] = id;
    assert.equal(fromJSON(lone).map.filter((x) => x === id).length, 0);
    /* a world from before: the first 8×8 hut grows into the starter's 2×2 hut where there is room, else stays */
    const old = JSON.parse(JSON.stringify(STARTERS[0]));
    old.sprites.find((x) => x.id === id).rows = HOMES_8[0].rows;
    old.map = old.map.map((r) => r.map((x) => (x === id ? null : x)));
    old.map[6][6] = id; [[6, 5], [7, 5], [7, 6]].forEach(([x, y]) => { old.map[y][x] = null; });
    old.actors = old.actors.filter((a) => !(a.y === 5 && (a.x === 6 || a.x === 7)) && !(a.x === 7 && a.y === 6));
    const up = fromJSON(old);
    assert.equal(up.byId.get(id).px.length, 256);
    assert.deepEqual(bigBlocks(up), [5 * W + 6], 'the block grows up and right of where the hut stood');
    old.actors.push({ type: 'creature', sprite: old.sprites.find((x) => x.actor === 'creature').id, x: 7, y: 5 });
    const kept = fromJSON(old);
    assert.equal(kept.byId.get(id).px.length, 64, 'no room: the hut stays 8×8');
    assert.equal(kept.map[6 * W + 6], id);
  },

  'roles: read from old flags and tags, rewritten by applyRole'() {
    const w = fromJSON(STARTERS[0]), r = (id) => roleOf(w, w.byId.get(id));
    assert.deepEqual(['cat', 'fly', 'house', 'water', 'bowl', 'pine', 'flower', 'grass', 'dot'].map(r),
      ['cat', 'creature', 'home', 'water', 'food', 'cover', 'toy', 'plant', 'ground']);
    assert.equal(r('water_2'), null);
    const dot = w.byId.get('dot');
    assert.ok(applyRole(w, dot, 'water'));
    assert.equal(dot.solid, true); assert.deepEqual(dot.tags, ['water']);
    assert.ok(applyRole(w, dot, 'creature', { move: 'hop', habitat: 'pond' }));
    assert.equal(dot.actor, 'creature'); assert.ok(!w.map.includes('dot'));
    assert.ok(applyRole(w, w.byId.get('fly'), 'ground'));
    assert.ok(!w.actors.some((a) => a.sprite === 'fly'));
    assert.equal(applyRole(w, w.byId.get('cat'), 'ground'), false);
  },

  'world check: starters are fine, an empty map says what is missing'() {
    STARTERS.forEach((st) => assert.deepEqual(checkWorld(fromJSON(st)).filter((p) => p.level === 'warn'), [], st.meta.name));
    const w = fromJSON(STARTERS[0]);
    w.map.fill(null); w.actors = []; w.zoneMap.fill(null);
    const ids = checkWorld(w).map((p) => p.id);
    assert.ok(['no-cat', 'no-food', 'no-water', 'no-bed'].every((id) => ids.includes(id)));
    assert.ok(checkWorld(w).every((p) => !/\b(it|its|he|she|her|his)\b/i.test(p.text)));
  },

  'edit: paint, fill, resize keeps the cat and what it needs, locked sprites stay'() {
    const w = fromJSON(STARTERS[0]);
    assert.ok(paintCell(w, 0, 0, 'cat'));
    assert.deepEqual(w.actors.filter((a) => a.type === 'cat').map((a) => [a.x, a.y]), [[0, 0]]);
    fillAt(w, 0, 19, 'grass');
    assert.equal(deleteSprite(w, 'water_2'), false);
    resize(w, 40);
    assert.equal(w.map.length, 1600);
    const cat = w.actors.find((a) => a.type === 'cat');
    assert.ok(isOpen(w, cat.x, cat.y), 'the cat (painted on water) lands on open ground');
    const r = resize(w, 20);
    assert.equal(w.map.length, 400);
    const c2 = w.actors.find((a) => a.type === 'cat');
    assert.ok(c2 && isOpen(w, c2.x, c2.y));
    assert.ok(r.shrink);
    const g = regrow(w, { seed: 99, random: () => 0.5 });
    assert.equal(g.seed, 99);
    const id = addFrame(w, 'rock');
    assert.deepEqual(w.byId.get('rock').frames, ['rock', id]);
    assert.ok(deleteFrame(w, id));
    assert.equal(w.byId.get('rock').frames, null);
    const s = w.byId.get('rock'), px = s.px.slice();
    flipH(s); flipH(s); assert.deepEqual(s.px, px);
    shiftPixels(s, 1, 0); shiftPixels(s, -1, 0); assert.deepEqual(s.px, px);
  },

  'palette: slots and palettes keep their rules'() {
    const w = fromJSON(STARTERS[0]);
    assert.equal(removeSlot(w, 'w'), false, 'cat slot');
    assert.equal(removeSlot(w, w.background), false, 'background');
    const k = addSlot(w, 'g');
    assert.equal(w.palettes[0].hex[k], w.palettes[0].hex.g);
    assert.ok(removeSlot(w, k));
    const p = duplicatePalette(w);
    assert.equal(w.activePalette, p.id);
    assert.ok(deletePalette(w, p.id));
    assert.equal(deletePalette(w, w.palettes[0].id), false);
  },

  'store: first visit seeds the starters on the old keys; save, import, export, memory fallback'() {
    const storage = memoryStorage(), s = createStore({ storage });
    const boot = s.boot();
    assert.equal(s.list().length, 3);
    assert.equal(boot.active, s.list()[0].id);
    assert.ok(storage._m.has(KEYS.worlds) && storage._m.has(`garden-cat:world:${boot.active}`));
    const file = s.read(boot.active); file.meta.name = 'Renamed';
    assert.ok(s.save(boot.active, file));
    assert.equal(s.list()[0].name, 'Renamed');
    const all = s.exportAll();
    const { added } = s.importFile(all, 'backup.kedi.json');
    assert.equal(added.length, 3);
    assert.equal(s.list().length, 6);
    assert.ok(s.list().some((e) => e.name === 'Renamed 2'));
    assert.throws(() => s.importFile('x'.repeat(8 * 1024 * 1024 + 1), 'big.json'), /over 8 MB/);
    assert.throws(() => s.importFile({ format: 'garden-cat-set', version: 1 }, 'set.json'), /isn't a world file/);
    const again = createStore({ storage }); again.boot();
    assert.equal(again.list().length, 6);
    const dead = createStore({ storage: { setItem() { throw new Error('no'); }, getItem: () => null, removeItem() {} } });
    assert.equal(dead.ok, false);
    dead.boot();
    assert.equal(dead.list().length, 3);
    assert.ok(dead.read(dead.active));
  },

  'store: a 1.2 garden (draft) becomes a world, Mochi becomes Kedi'() {
    const storage = memoryStorage(), draft = JSON.parse(JSON.stringify(STARTERS[0]));
    draft.meta.catName = 'Mochi'; draft.meta.name = "Mochi's garden";
    storage.setItem(KEYS.draft, JSON.stringify(draft));
    const s = createStore({ storage }), boot = s.boot();
    assert.equal(boot.note, 'migrated');
    assert.equal(s.list().length, 3);
    assert.equal(s.read(boot.active).meta.catName, 'Kedi');
    assert.equal(storage.getItem(KEYS.draft), null);
    assert.ok(everythingText([s.read(boot.active)]).includes('"worlds"'));
  },

  'store: two tabs keep each other\'s new worlds; removed stays removed'() {
    const storage = memoryStorage(), a = createStore({ storage }), b = createStore({ storage });
    a.boot(); b.boot();
    const ia = a.add(STARTERS[1]), ib = b.add(STARTERS[2]);
    const ids = () => { const s = createStore({ storage }); s.boot(); return s.list().map((e) => e.id); };
    assert.ok(ids().includes(ia) && ids().includes(ib), 'neither tab orphaned the other\'s world');
    assert.ok(a.remove(ia));
    a.save(ib, a.read(ib) || b.read(ib));
    assert.ok(!a.list().some((e) => e.id === ia), 'a world this tab removed is not merged back');
  },

  'store: a failed index write rolls back the add and says no room'() {
    const storage = memoryStorage(), s = createStore({ storage });
    s.boot();
    const n = s.list().length, keys = storage.length, set = storage.setItem;
    storage.setItem = (k, v) => { if (k === KEYS.worlds) throw new Error('full'); set(k, v); };
    assert.throws(() => s.add(STARTERS[0]), (e) => e.message === NO_ROOM);
    assert.throws(() => s.copy(s.active), (e) => e.message === NO_ROOM);
    assert.equal(s.list().length, n);
    assert.equal(storage.length, keys, 'no world text left behind');
  },

  'store: boot opens a world that loads, and never deletes ones that don\'t'() {
    const storage = memoryStorage(), s = createStore({ storage });
    s.boot();
    const [x, y] = s.list().map((e) => e.id);
    storage.setItem(`garden-cat:world:${x}`, '{"format":"nope"}');
    storage.setItem(KEYS.worlds, JSON.stringify({ v: 1, active: x, list: s.list() }));
    assert.equal(createStore({ storage }).boot().active, y, 'skips the unloadable active world');
    s.list().forEach((e) => storage.setItem(`garden-cat:world:${e.id}`, 'broken'));
    const t = createStore({ storage }), boot = t.boot();
    assert.equal(boot.note, 'unreadable');
    assert.ok(fromJSON(t.read(boot.active)));
    assert.equal(t.list().length, 6, 'starters added beside the unreadable worlds');
    assert.equal(storage.getItem(`garden-cat:world:${x}`), 'broken', 'nothing deleted');
  },

  'store: an unreadable 1.2 garden is set aside before the old key goes'() {
    const storage = memoryStorage();
    storage.setItem(KEYS.draft, '{oops');
    const s = createStore({ storage }), boot = s.boot();
    assert.equal(boot.note, 'lost');
    assert.equal(s.recoverUnreadable(), '{oops');
    assert.equal(storage.getItem(KEYS.draft), null);
    const full = memoryStorage(), set = full.setItem;
    full.setItem(KEYS.draft, '{oops');
    full.setItem = (k, v) => { if (k === KEYS.broken) throw new Error('full'); set(k, v); };
    const f = createStore({ storage: full });
    f.boot();
    assert.equal(full.getItem(KEYS.draft), '{oops', 'kept when the backup could not be written');
    assert.equal(f.recoverUnreadable(), '{oops');
  },

  'format: odd cat poses, prototype names and long lists are made safe'() {
    const d = toJSON(fromJSON(STARTERS[0]));
    d.cat = { ...d.cat, walk: 'cat_walk1', bogus: 'x', sleep: 5 };
    d.background = 'toString';
    d.sprites[0].tags = Array.from({ length: 40 }, (_, i) => `t${i}`);
    d.zones = Array.from({ length: 100 }, (_, i) => ({ id: `z${i}`, name: `Z${i}` }));
    const w = fromJSON(d);
    assert.deepEqual(w.cat.walk, ['cat_walk1']);
    assert.ok(!('bogus' in w.cat) && !('sleep' in w.cat));
    assert.equal(poseSprite(w, 'walk', 3), 'cat_walk1');
    assert.equal(w.background, w.slots[0].key);
    assert.equal(w.sprites[0].tags.length, 16);
    assert.equal(w.zones.length, 64);
    w.cat.walk = 'cat_walk1';
    assert.equal(poseSprite(w, 'walk', 1), 'cat_walk1', 'a non-array walk never throws');
    d.palette = Array.from({ length: 70 }, (_, i) => ({ key: String.fromCharCode(0x100 + i), name: 'c', hex: '#123456' }));
    assert.throws(() => fromJSON(d), /up to 64/);
  },

  'edit: creators refuse past the limits a file is read with'() {
    const w = fromJSON(STARTERS[0]);
    while (w.cat.walk.length < 8) assert.ok(addWalkStep(w, 'cat_walk1'));
    assert.equal(w.cat.walk.length, 8);
    assert.equal(addWalkStep(w, 'cat_walk1'), null, 'at most 8 walk steps');
    while (w.sprites.length < MAX_SPRITES) assert.ok(newSprite(w));
    assert.equal(newSprite(w), null);
    assert.equal(addFrame(w, 'rock'), null);
    assert.equal(redrawKedi(w), true, 'redrawing over the poses it has needs no new sprites');
    const v = fromJSON(STARTERS[0]);
    v.cat.groom = null;
    while (v.sprites.length < MAX_SPRITES) newSprite(v);
    assert.equal(redrawKedi(v), false, 'no room for a missing pose sprite');
  },

  'edit: resize moves favourite spots with the map'() {
    const w = fromJSON(STARTERS[0]);
    w.meta.life.favs = [{ x: 0, y: 0, s: 3 }, { x: 19, y: 19, s: 1 }];
    resize(w, 40);
    assert.deepEqual(w.meta.life.favs.map((f) => [f.x, f.y]), [[10, 10], [29, 29]]);
    w.meta.life.favs.push({ x: 39, y: 0, s: 1 });
    resize(w, 20);
    assert.deepEqual(w.meta.life.favs.map((f) => [f.x, f.y]), [[0, 0], [19, 19]], 'off the map is dropped');
  },

  'qr: the matrix equals the old encoder\'s'() {
    QR_EXPECTED.forEach(({ text, size, rows }) => {
      const m = qrMatrix(qrBytes(text));
      assert.equal(m.length, size);
      assert.deepEqual(m.map((r) => r.join('')), rows);
    });
    assert.throws(() => qrBytes('x'.repeat(251)), /250/);
  },

  'qr: each garden look keeps the old engine\'s size and cat square, and draws today\'s art'() {
    const bytes = qrBytes('https://dontseyit.github.io/cat-in-a-garden/');
    /* the pixels differ from the old engine since the art changed (16×16 Kedi, 2×2 huts read as 8×8); the code's
       layout does not: the same width and the same cat square, checked with Apple Vision at 424, 212 and 130 px */
    QR_LOOKS.forEach((look, i) => {
      const q = qrPixels(bytes, look), { name, w, cat } = LOOK_EXPECTED[i];
      assert.deepEqual({ name: look.name, w: q.w, cat: q.cat }, { name, w, cat });
      assert.equal(fnv(q.data), KEDI_LOOK_HASH[i], look.name);
    });
    assert.equal(closestLook(fromJSON(STARTERS[2])).name, 'Shore');
    assert.equal(closestLook(fromJSON(STARTERS[1])).name, 'Bog');
  },

  'lines: picks a variant and fills slots'() {
    assert.equal(line('chase.start', { name: 'Kedi', creature: 'frog' }), 'Kedi is stalking the frog.');
    assert.equal(line('go.sit', { name: 'Tama' }), 'Tama wanders over to the shade.');
    assert.equal(line('nope'), '');
  },

  async 'render modules import without a DOM'() {
    await import('../js/render/renderer.js');
    await import('../js/render/closeup.js');
    await import('../js/core/download.js');
    const { pixelTextSize } = await import('../js/share/pixelfont.js');
    assert.deepEqual(pixelTextSize('POSTCARDS FROM KEDI'), { w: 107, h: 7 });
  },
};
