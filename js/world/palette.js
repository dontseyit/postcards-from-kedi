// Colour slots and palettes of one world: every palette fills the same slots, so switching recolours everything.
// Pure: mutates the world in place, no DOM.

import { activePalette, toHex6, MAX_SLOTS } from './format.js';

/** Alphabet for new slot keys; the first one no palette uses is taken. */
const KEY_ALPHABET = 'abcefhijmqstuvxzACDEFHIJKMNOPQRSTUVWXYZ0123456789';
const MISSING = '#ff00ff';

/** key → "#rrggbb" of the active palette. */
const activeHex = (world) => activePalette(world).hex;

/** A one-character key no slot or palette uses yet, or null when the alphabet is used up. */
function freeKey(world) {
  const taken = new Set(world.slots.map((s) => s.key));
  world.palettes.forEach((p) => Object.keys(p.hex).forEach((k) => taken.add(k)));
  return KEY_ALPHABET.split('').find((c) => !taken.has(c)) || null;
}

/**
 * Add a slot named "Color N" to every palette, starting from the colour of slot `from` (or white).
 * @returns {string|null} the new key, null when MAX_SLOTS is reached or no key is free
 */
export function addSlot(world, from = null) {
  const key = world.slots.length < MAX_SLOTS ? freeKey(world) : null; if (!key) return null;
  let n = world.slots.length + 1; while (world.slots.some((s) => s.name === `Color ${n}`)) n++;
  world.slots.push({ key, name: `Color ${n}` });
  const act = activePalette(world), start = (from && act.hex[from]) || '#ffffff';
  world.palettes.forEach((p) => { p.hex[key] = p === act ? start : (from && p.hex[from]) || start; });
  return key;
}

/** Change a slot's colour in the active palette only. */
export function setSlotColor(world, key, hex) {
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(hex)) activeHex(world)[key] = toHex6(hex).toLowerCase();
}

/** Switch palette; slots it lacks are filled with magenta so they show up. */
export function usePalette(world, id) {
  const p = world.palettes.find((x) => x.id === id);
  if (!p || id === world.activePalette) return false;
  world.activePalette = id;
  world.slots.forEach(({ key }) => { if (!(key in p.hex)) p.hex[key] = MISSING; });
  return true;
}
