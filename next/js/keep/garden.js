// The gardens of this browser, to change: what stands in the open one, and another one, a new one, a name, away, out as a
// file and in again. js/world/store.js keeps them as the first game did; the things in them are kept beside. Each
// change opens the store anew, with what is stored now. Loaded only with the pages that need it.

import STARTERS from '../../../js/content/starters.js';
import { fromJSON, toJSON, worldsIn, FORMAT, FILE_VERSION, APP_NAME, APP_VERSION } from '../../../js/world/format.js';
import { createStore, NO_ROOM } from '../../../js/world/store.js';
import { growPreset, resize, regrow, paintCell, eraseCell } from '../../../js/world/edit.js';
import { roleIds, closestStarter } from '../../../js/world/recipe.js';
import { sprite, hasTag, isBig, isOpenIdx, inBounds, catActor, cellsFor } from '../../../js/world/query.js';
import { bfs } from '../../../js/core/grid.js';
import { settle, suits, thingsOf, MOST } from '../mind/things.js';
import { LAID, piecesOf, useOf, setAmount } from './pieces.js';
import { WORLD, STARTER, readBeside } from './store.js';

/* ---------- building ---------- */

/** What the ground can be everywhere, under a word everyone knows, and its role in the garden's own recipe. */
const LAND = { water: 'water', pine: 'edge', tree: 'grove', flower: 'flower' }, ANIMALS = 30;
const CAT_HERE = 'A cat is here', FIRST_CLEAR = 'Clear this first', SAME = 'It is here already', NOT_HERE = 'Not here', NOTHING = 'Nothing is here';
const isAnimal = (piece) => piece?.actor === 'creature';

/** @typedef {{word: string, tile: string|null}} Good something to build with: a piece, or what only lies there. A piece may be called "rock" too */

/** What there is to build with, all of it: water, trees and flowers first, then what lies about, then the other pieces. @returns {Good[]} */
export function goods(world) {
  const pieces = piecesOf(world), land = [];
  for (const [word, role] of Object.entries(LAND)) {
    const tile = roleIds(world, role).find((id) => !isBig(sprite(world, id)) && !land.some((g) => g.tile === id));
    if (tile) land.push({ word, tile });
  }
  return [...land, ...[...LAID, 'clear'].map((word) => ({ word, tile: null })), ...pieces.filter(({ id }) => !land.some((g) => g.tile === id)).map(({ id, name }) => ({ word: name.toLowerCase(), tile: id }))];
}

/**
 * Put something on a tile of an open garden; the hut also on the three beside and below. A fish is only looked at: it comes
 * and goes, and no garden keeps it.
 * @param {ReturnType<ReturnType<import('./store.js').createKeep>['garden']>} garden @param {Good} good
 * @param {number[]} taken tiles of the cats @returns {true|string} or why not
 */
export function place(garden, good, x, y, taken) {
  const { world } = garden, { word, tile } = goods(world).find((g) => g.word === good.word && g.tile === good.tile) ?? {}, piece = sprite(world, tile), W = world.width;
  const cells = (isBig(piece) ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0]]).map(([dx, dy]) => [x + dx, y + dy]), tiles = cells.map(([cx, cy]) => cy * W + cx);
  if (!word || !cells.every(([cx, cy]) => inBounds(world, cx, cy))) return NOT_HERE;
  if (tiles.some((i) => taken.includes(i))) return CAT_HERE;
  const here = garden.things.filter((t) => tiles.includes(t.y * W + t.x)), firm = here.filter((t) => t.kind !== 'yarn');
  if (word === 'clear' && !tile) {
    if (here.length) garden.things = garden.things.filter((t) => !here.includes(t));
    else if (!onGround(world, () => eraseCell(world, x, y))) return NOTHING;
    return true;
  }
  if (isAnimal(piece)) return bring(world, piece, x, y, !firm.length);
  if (tile && tiles.every((i) => world.map[i] === tile)) return SAME;
  const onStump = !tile && word === 'pot' && firm.length === 1 && firm[0].kind === 'stump', keeps = (i) => ['home', 'food'].some((tag) => hasTag(sprite(world, world.map[i]), tag));
  if ((firm.length && !onStump) || tiles.some(keeps) || (!tile && !suits(world, tiles[0]))) return FIRST_CLEAR;
  if (word === 'fish' && !tile) return true;
  let { things } = garden;
  if (tile) onGround(world, () => paintCell(world, x, y, tile));
  else {
    if (word === 'yarn') { if (here.length) return SAME; things = things.filter((t) => t.kind !== 'yarn'); }
    const kinds = word === 'pot' && !onStump ? ['stump', 'pot'] : [word];
    if (things.length + kinds.length > MOST) return `No more than ${MOST} things`;
    things = [...kinds.map((kind) => ({ kind, x, y })), ...things];   // first, so that the yarn makes room for it
  }
  garden.things = settle(things, world);
  return true;
}
/** Change the ground alone: the old editor minds whoever began on a tile, also when they are somewhere else by now. */
function onGround(world, change) {
  const { actors } = world;
  world.actors = [];
  const done = change();
  world.actors = actors;
  return done;
}

const at = (x, y) => (a) => a.x === x && a.y === y;
/** An animal onto a tile. One that doesn't fly needs open ground. */
function bring(world, { id, tags }, x, y, bare) {
  const others = world.actors.filter((a) => !at(x, y)(a)), here = world.actors.find(at(x, y)), old = here?.type === 'cat' ? here : null;
  if (!tags.includes('fly') && !(bare && isOpenIdx(world, y * world.width + x))) return FIRST_CLEAR;
  if (here?.sprite === id) return SAME;
  if (others.filter((a) => a.type === 'creature').length >= ANIMALS) return `No more than ${ANIMALS} animals`;
  if (old) {                                             // the file has room for one on each tile: where the old game's cat stood is only where mine begins
    const free = bfs(world.width, world.height, y * world.width + x, () => true).order.find((i) => i !== y * world.width + x && isOpenIdx(world, i) && !others.some(at(i % world.width, Math.floor(i / world.width))));
    if (free === undefined) return NOT_HERE;
    others.push({ ...old, x: free % world.width, y: Math.floor(free / world.width) });
  }
  world.actors = [...others, { type: 'creature', sprite: id, x, y }];
  return true;
}
/** @param {{sprite: string, x: number, y: number}} entry an animal, by the tile it was put on: sim.creatureAt knows it @returns {true|string} */
export function takeAway({ world }, entry) {
  const left = world.actors.filter((a) => !(a.type === 'creature' && a.sprite === entry.sprite && at(entry.x, entry.y)(a)));
  if (left.length === world.actors.length) return NOTHING;
  world.actors = left;
  return true;
}

/** The whole garden as it is, for a step back: the text that is stored, and what lies in it. */
export const copyOf = ({ world, things }) => ({ text: JSON.stringify(toJSON(world)), things });
/** The same world object goes on, as it was: the sim and the scene hold it. @returns {true|string} or why not */
export function putBack(garden, { text, things }, taken) {
  const { world } = garden, was = fromJSON(JSON.parse(text)), on = (list, i) => list.filter((t) => t.y * world.width + t.x === i).map((t) => t.kind).join();
  if (taken.some((i) => was.map[i] !== world.map[i] || isOpenIdx(was, i) !== isOpenIdx(world, i) || on(things, i) !== on(garden.things, i))) return CAT_HERE;
  Object.assign(world, was); garden.things = things;
  return true;
}

/* ---------- all of them ---------- */

const TRIES = 3, FEWEST = 60, SIDE = 20;                 // tiles a cat needs to walk on; the side of the game's own gardens
/** Whether a cat can live there: with a hut, room to walk, and a bowl it can get to if it eats from any piece. */
function livable(world) {
  const { width: w, height: h } = world, cat = catActor(world), { dist, order } = bfs(w, h, cat.y * w + cat.x, (i) => isOpenIdx(world, i));
  return order.length >= FEWEST && cellsFor(world, 'home').length > 0 && (!world.recipe.food.length || cellsFor(world, 'food').some((i) => dist[i] >= 0));
}

const readable = (file) => { try { return fromJSON(file); } catch { return null; } };

/**
 * @param {Storage|null} storage @param {ReturnType<import('./store.js').createKeep>} keep
 * @param {number} style the garden of this kind is open while none is stored
 */
export function openGardens(storage, keep, style) {
  const keys = () => Array.from({ length: storage.length }, (_, i) => storage.key(i));
  /** The three gardens every browser starts with, by their kind, once they are stored. Not by name: a damaged garden may have the same. */
  const starterId = (store, n) => store.list().find((w) => { const world = w.at === 0 && readable(store.read(w.id)); return world && closestStarter(world) === n; })?.id;
  const stored = (store, id) => (id.startsWith(STARTER) ? starterId(store, Number(id.slice(STARTER.length))) : id);

  /** The store of the worlds. Before the first change nothing is in it: then the three gardens move in. Throws a plain sentence when there is no room. */
  function openStore() {
    const store = createStore({ storage }), before = store.ok ? keys() : [];
    if (!store.ok) throw new Error(NO_ROOM);
    if (keep.garden(style).id !== null) { store.boot(); return store; }
    try {
      store.boot();
      STARTERS.forEach((file, n) => {
        const id = starterId(store, n) ?? store.add(file, { at: 0 }), { spots } = keep.beside(STARTER + n);
        if (spots) { keep.saveBeside(id, { spots }); keep.saveBeside(STARTER + n, null); }
      });
      store.active = starterId(store, style);
      if (keep.garden(style).id === null) throw new Error(NO_ROOM);
      return store;
    } catch (err) {
      keys().filter((key) => !before.includes(key)).forEach((key) => storage.removeItem(key));   // nothing half made stays behind
      throw err;
    }
  }

  /** One more garden, right after the open one, and open. @returns {string|null} its id; null when it can't be opened */
  function openNew(file) {
    const store = openStore(), id = store.add(file, { after: store.active });
    store.active = id;
    return keep.garden(style).id === id ? id : null;
  }

  const gardens = {
    /** @returns {{id: string, name: string, open: boolean}[]} */
    list() {
      const { id } = keep.garden(style);
      if (id === null) return STARTERS.map(({ meta }, n) => ({ id: STARTER + n, name: meta.name, open: n === style }));
      return keep.worlds().list.map((w) => ({ ...w, open: w.id === id }));
    },
    /** Open another one; the page starts again with it. @returns {boolean} false when it can't be read or saved */
    go(id) {
      const store = openStore(), was = store.active, to = stored(store, id);
      store.active = to;
      if (keep.garden(style).id === to) return true;
      store.active = was;
      return false;
    },
    /** A new garden of one of the three kinds, open. @returns {string|null} its id */
    grow: (kind) => openNew(toJSON(growPreset(kind))),
    /**
     * A new garden of the same pieces, open. Throws a plain sentence when there is no room.
     * @param {{world: object, things: import('../mind/things.js').Thing[]}} garden stays as it is @param {{amounts: Record<string, number>, size: number, seed?: number}} o amounts: only what shall be other than here, 0 to 7
     * @returns {string|null} its id; null when it was too full for a cat every time
     */
    growLike(garden, { amounts, size, seed = Math.floor(Math.random() * 1e9) }) {
      const world = fromJSON(JSON.parse(copyOf(garden).text)), off = Math.floor((size - SIDE) / 2);
      resize(world, size);
      world.recipe.food = piecesOf(world).filter(({ id }) => useOf(world, id) === 'eat').map(({ id }) => id);
      for (const [key, step] of Object.entries(amounts)) setAmount(world, key, step);
      for (let k = 0; k < TRIES; k++) {
        regrow(world, { seed: seed + k, fresh: true });
        const file = toJSON(world), made = fromJSON(file);
        if (!livable(made)) continue;
        const id = openNew(file);
        if (!id) throw new Error(NO_ROOM);
        if (off) keep.saveBeside(id, { things: settle(thingsOf(closestStarter(made)).map((t) => ({ ...t, x: t.x + off, y: t.y + off })), made) });   // in the middle, where the cat is
        return id;
      }
      return null;
    },
    /** @returns {boolean} whether it is stored */
    rename(id, name) {
      const store = openStore(), to = stored(store, id), given = store.rename(to, name);
      return keep.worlds().list.some((w) => w.id === to && w.name === given);
    },
    /** One garden always stays. @returns {boolean} whether it is gone */
    remove(id) {
      const store = openStore(), to = stored(store, id);
      if (!store.remove(to)) return false;
      keep.saveBeside(to, null);
      return !keep.worlds().list.some((w) => w.id === to);
    },
    /**
     * Save the garden this page has open, after a change to it. @param {ReturnType<typeof keep.garden>} garden
     * @returns {'saved'|'changed'|'full'} changed: another tab has saved it since it was opened here, so nothing was written
     */
    saveOpen(garden) {
      try {
        if (keep.changedElsewhere(garden)) return 'changed';
        const store = openStore(), id = garden.id ?? store.active, file = toJSON(garden.world);
        if (!store.save(id, file)) return 'full';
        Object.assign(garden, { id, beside: id, text: JSON.stringify(file) });
        const done = keep.saveBeside(id, garden);
        garden.lying = keep.lying(id);
        return done ? 'saved' : 'full';
      } catch { return 'full'; }
    },
    /** One garden as a file, or all of them. The first game reads both too, and leaves out what lies beside the world. @returns {string} */
    exportText(id) {
      const open = keep.garden(style), file = (from) => { const { things, spots } = keep.beside(from); return { ...JSON.parse(storage.getItem(WORLD + from)), ...things && { things }, ...spots && { spots } }; };
      if (open.id === null) return JSON.stringify(toJSON(open.world));
      if (id) return JSON.stringify(file(id));
      const worlds = keep.worlds().list.flatMap((w) => { try { return [file(w.id)]; } catch { return []; } });
      return JSON.stringify({ format: FORMAT, version: FILE_VERSION, app: `${APP_NAME} ${APP_VERSION}`, active: 0, worlds });
    },
    /** The gardens of a file, added after the open one. Throws a plain sentence when there are none. @returns {{added: string[], message: string}} */
    importText(text, name) {
      const result = openStore().importFile(text, name), files = worldsIn(JSON.parse(text)).filter(readable);
      if (files.length === result.added.length) files.forEach((file, i) => {
        if (!file.things && !file.spots) return;
        const { things, spots } = readBeside(file, readable(file));
        keep.saveBeside(result.added[i], { things, spots });
      });
      return result;
    },
  };
  return gardens;
}
