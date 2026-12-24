// The gardens of this browser, to change: another one, a new one, a name, away, out as a file and in again. They are the
// worlds of the old game, kept by its own store; the things in them are kept beside. Each change opens the store anew,
// with what is stored now. Loaded only with the pages that need it.

import STARTERS from '../../../js/content/starters.js';
import { fromJSON, toJSON, worldsIn, FORMAT, FILE_VERSION, APP_NAME, APP_VERSION } from '../../../js/world/format.js';
import { createStore, NO_ROOM } from '../../../js/world/store.js';
import { growPreset } from '../../../js/world/edit.js';
import { WORLD, STARTER, readBeside } from './store.js';

const readable = (file) => { try { return fromJSON(file); } catch { return null; } };

/**
 * @param {Storage|null} storage @param {ReturnType<import('./store.js').createKeep>} keep
 * @param {number} style the garden of this kind is open while none is stored
 */
export function openGardens(storage, keep, style) {
  const keys = () => Array.from({ length: storage.length }, (_, i) => storage.key(i));
  /** The three gardens every browser starts with, by their kind, once they are stored. */
  const starterId = (store, n) => store.list().find((w) => w.name === STARTERS[n].meta.name)?.id;
  const stored = (store, id) => (id.startsWith(STARTER) ? starterId(store, Number(id.slice(STARTER.length))) : id);

  /** The old game's store. Before the first change nothing is in it: then the three gardens move in. Throws a plain sentence when there is no room. */
  function openStore() {
    const store = createStore({ storage }), before = store.ok ? keys() : [];
    if (!store.ok) throw new Error(NO_ROOM);
    if (keep.garden(style).id !== null) { store.boot(); return store; }
    try {
      store.boot();
      STARTERS.forEach((file, n) => {
        const id = starterId(store, n) ?? store.add(file), { spots } = keep.beside(STARTER + n);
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
        if (garden.id === null ? keep.garden(style).id !== null : storage.getItem(WORLD + garden.id) !== garden.text) return 'changed';
        const store = openStore(), id = garden.id ?? store.active, file = toJSON(garden.world);
        if (!store.save(id, file)) return 'full';
        Object.assign(garden, { id, beside: id, text: JSON.stringify(file) });
        return keep.saveBeside(id, garden) ? 'saved' : 'full';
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
