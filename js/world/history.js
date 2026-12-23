// Undo and redo for edits, as snapshots of everything an edit can change (up to UNDO_MAX each way).
// Kedi's life is never part of a snapshot: undo keeps Kedi's current life (bond, needs, gifts, favourite spots)
// and the bowl, as they are now.

import { rebuildIndex } from './format.js';

export const UNDO_MAX = 100;
const FIELDS = ['width', 'height', 'background', 'slots', 'palettes', 'activePalette', 'sprites', 'cat', 'zones', 'zoneMap', 'map', 'actors', 'recipe'];

/** The world's editable state as a string, without Kedi's life. */
function snapshot(world) {
  const { life, ...meta } = world.meta;
  const o = { meta };
  FIELDS.forEach((k) => { o[k] = world[k]; });
  return JSON.stringify(o);
}

function restore(world, raw) {
  const s = JSON.parse(raw);
  s.meta.life = world.meta.life;                       /* the life record stays the same object: the sim holds it */
  world.meta = s.meta;
  FIELDS.forEach((k) => { world[k] = s[k]; });
  rebuildIndex(world);
}

/**
 * One world's undo history. Call push(world) before each edit.
 * @returns {{push(world):void, undo(world):boolean, redo(world):boolean, clear():void, readonly canUndo:boolean, readonly canRedo:boolean}}
 */
export function createHistory(max = UNDO_MAX) {
  let undoStack = [], redoStack = [];
  return {
    push(world) {
      undoStack.push(snapshot(world));
      if (undoStack.length > max) undoStack.shift();
      redoStack = [];
    },
    undo(world) {
      if (!undoStack.length) return false;
      redoStack.push(snapshot(world)); restore(world, undoStack.pop());
      return true;
    },
    redo(world) {
      if (!redoStack.length) return false;
      undoStack.push(snapshot(world)); restore(world, redoStack.pop());
      return true;
    },
    clear() { undoStack = []; redoStack = []; },
    get canUndo() { return undoStack.length > 0; },
    get canRedo() { return redoStack.length > 0; },
  };
}
