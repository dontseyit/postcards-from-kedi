// The gardens of this browser, to change: what stands in the open one, and another one, a new one, a name, away, out as a
// file and in again. They are the worlds of the old game, kept by its own store; the things in them are kept beside. Each
// change opens the store anew, with what is stored now. Loaded only with the pages that need it.

import STARTERS from '../../../js/content/starters.js';
import { fromJSON, toJSON, worldsIn, FORMAT, FILE_VERSION, APP_NAME, APP_VERSION } from '../../../js/world/format.js';
import { createStore, NO_ROOM } from '../../../js/world/store.js';
import { growPreset, paintCell, eraseCell } from '../../../js/world/edit.js';
import { roleIds, closestStarter } from '../../../js/world/recipe.js';
import { sprite, hasTag, isBig, inBounds } from '../../../js/world/query.js';
import { settle, suits, MOST } from '../mind/things.js';
import { WORLD, STARTER, readBeside } from './store.js';

/* ---------- building ---------- */

/** What the ground can be, and its role in the garden's own recipe; and what lies on it. */
const LAND = { water: 'water', pine: 'edge', tree: 'grove', flower: 'flower' }, LAID = ['fish', 'yarn', 'rock', 'stump', 'pot'];
const CAT_HERE = 'A cat is here', FIRST_CLEAR = 'Clear this first', SAME = 'It is here already';

/** What there is to build with: each garden has its own water, trees and flowers. @returns {{word: string, tile: string|null}[]} */
export function goods(world) {
  const land = Object.entries(LAND).map(([word, role]) => ({ word, tile: roleIds(world, role).find((id) => !isBig(sprite(world, id))) }));
  return [...land.filter(({ tile }) => tile), ...[...LAID, 'clear'].map((word) => ({ word, tile: null }))];
}

/**
 * Change one tile of an open garden. A fish is only looked at: it comes and goes, and no garden keeps it.
 * @param {ReturnType<ReturnType<import('./store.js').createKeep>['garden']>} garden @param {string} word one of the goods
 * @param {number[]} taken tiles of the cats @returns {true|string} or why not
 */
export function place(garden, word, x, y, taken) {
  const { world } = garden, good = goods(world).find((g) => g.word === word), i = y * world.width + x;
  if (!good || !inBounds(world, x, y)) return 'Not here';
  if (taken.includes(i)) return CAT_HERE;
  const here = garden.things.filter((t) => t.x === x && t.y === y), firm = here.filter((t) => t.kind !== 'yarn'), ground = sprite(world, world.map[i]);
  if (word === 'clear') {
    if (here.length) garden.things = garden.things.filter((t) => !here.includes(t));
    else if (!erase(world, x, y)) return 'Nothing is here';
    return true;
  }
  const onStump = word === 'pot' && firm.length === 1 && firm[0].kind === 'stump';
  if ((firm.length && !onStump) || hasTag(ground, 'home') || hasTag(ground, 'food') || (!good.tile && !suits(world, i))) return FIRST_CLEAR;
  if (word === 'fish') return true;
  let { things } = garden;
  if (good.tile) { if (!paintCell(world, x, y, good.tile)) return SAME; }
  else {
    if (word === 'yarn') { if (here.length) return SAME; things = things.filter((t) => t.kind !== 'yarn'); }
    const kinds = word === 'pot' && !onStump ? ['stump', 'pot'] : [word];
    if (things.length + kinds.length > MOST) return `No more than ${MOST} things`;
    things = [...kinds.map((kind) => ({ kind, x, y })), ...things];   // first, so that the yarn makes room for it
  }
  garden.things = settle(things, world);
  return true;
}
/** The ground alone: the old game would take whoever stands there first. */
function erase(world, x, y) {
  const { actors } = world;
  world.actors = [];
  const done = eraseCell(world, x, y);
  world.actors = actors;
  return done;
}

/** What building changes, for a step back. */
export const copyOf = ({ world, things }) => ({ map: [...world.map], things });
/** @returns {true|string} or why not */
export function putBack(garden, { map, things }, taken) {
  const { world } = garden, on = (list, i) => list.filter((t) => t.y * world.width + t.x === i).map((t) => t.kind).join();
  if (taken.some((i) => map[i] !== world.map[i] || on(things, i) !== on(garden.things, i))) return CAT_HERE;
  world.map = map; garden.things = things;
  return true;
}

/* ---------- all of them ---------- */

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

  /** The old game's store. Before the first change nothing is in it: then the three gardens move in. Throws a plain sentence when there is no room. */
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
    grow(kind) {
      const store = openStore(), id = store.add(toJSON(growPreset(kind)), { after: store.active });
      store.active = id;
      return keep.garden(style).id === id ? id : null;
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
    /** One garden as a file, or all of them. The old game reads both, and leaves out what lies beside the world. @returns {string} */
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
