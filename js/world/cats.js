// Kedi in a world: the coat (the four reserved colour slots in every palette), redrawing Kedi from the library
// poses, and the personality words. There is one cat, Kedi; its name and personality never change.
// Pure: mutates the world in place, no DOM.

import { KEDI, COATS, CAT_KEYS, CAT_POSES, CAT_SLOT_NAMES } from '../content/catlib.js';
import { drawKedi, activePalette } from './format.js';

export { KEDI, COATS, CAT_KEYS, CAT_POSES };
/** Trait key → personality word. */
export const TRAITS = { curious: 'Curious', playful: 'Playful', lazy: 'Lazy', affectionate: 'Cuddly' };

/** The two strongest traits as words, e.g. ["Curious", "Playful"]. */
export const traitWords = (traits) => Object.entries(traits).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => TRAITS[k]);

/** Make sure the four cat colour slots exist (a slot added here takes `coat`'s colour in every palette). */
function ensureSlots(world, coat) {
  CAT_KEYS.forEach((k) => {
    if (world.slots.some((s) => s.key === k)) return;
    world.slots.push({ key: k, name: CAT_SLOT_NAMES[k] });
    world.palettes.forEach((p) => { p.hex[k] = coat[k]; });
  });
}

/**
 * Put one of the ready-made coats on Kedi: its colours go into the cat slots of every palette.
 * @returns {boolean} false for an unknown coat id
 */
export function applyCoat(world, id) {
  const c = COATS.find((x) => x.id === id);
  if (!c) return false;
  ensureSlots(world, c.coat);
  world.palettes.forEach((p) => CAT_KEYS.forEach((k) => { p.hex[k] = c.coat[k]; }));
  return true;
}

/** The id of the ready-made coat Kedi wears in the active palette, or null for colours of the player's own. */
export function coatOf(world) {
  const hex = activePalette(world)?.hex || {};
  const same = (a, b) => String(a || '').toLowerCase() === String(b).toLowerCase();
  return COATS.find((c) => CAT_KEYS.every((k) => same(hex[k], c.coat[k])))?.id || null;
}

/**
 * Redraw Kedi with the library poses and idle frames (format.drawKedi); missing sprites are made, hidden.
 * Colours are left alone: the coat stays whatever the palettes say.
 * @returns {boolean} false (and nothing changed) when the new sprites would pass MAX_SPRITES
 */
export function redrawKedi(world) {
  ensureSlots(world, COATS[0].coat);
  return drawKedi(world);
}
