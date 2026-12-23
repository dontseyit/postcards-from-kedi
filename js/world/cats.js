// Kedi in a world: the coat (the four reserved colour slots in every palette), redrawing Kedi from the library
// poses, and the personality words. There is one cat, Kedi; its name and personality never change.
// Pure: mutates the world in place, no DOM.

import { KEDI, COATS, CAT_KEYS, CAT_POSES, CAT_SLOT_NAMES } from '../content/catlib.js';
import { rowsToPx, rebuildIndex, activePalette } from './format.js';
import { uniqueId, roomFor } from './edit.js';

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

const poseIds = (world, pose) => {
  const v = world.cat?.[pose];
  return (v ? (Array.isArray(v) ? v : [v]) : []).filter((id) => world.byId.has(id));
};

/** How many pose sprites redrawing Kedi would have to create. */
function spritesNeeded(world) {
  const actor = world.sprites.some((s) => s.actor === 'cat');
  return CAT_POSES.reduce((n, pose) => {
    const have = poseIds(world, pose).length || (pose === 'sit' && actor ? 1 : 0);
    const want = pose === 'walk' ? KEDI.poses.walk.length : 1;
    return n + Math.max(0, want - have);
  }, 0);
}

/**
 * Redraw Kedi with the library poses on the world's pose sprites (missing ones are created as cat_<pose>).
 * Colours are left alone: the coat stays whatever the palettes say.
 * @returns {boolean} false (and nothing changed) when the new pose sprites would pass MAX_SPRITES
 */
export function redrawKedi(world) {
  if (!roomFor(world, spritesNeeded(world))) return false;
  ensureSlots(world, COATS[0].coat);
  const keys = new Set(world.slots.map((s) => s.key)), cfg = world.cat || (world.cat = {});
  const actor = world.sprites.find((s) => s.actor === 'cat');
  CAT_POSES.forEach((pose) => {
    const frames = pose === 'walk' ? KEDI.poses.walk : [KEDI.poses[pose]];
    const ids = poseIds(world, pose);
    if (pose === 'sit' && !ids.length && actor) ids.push(actor.id);
    frames.forEach((rows, i) => {
      let sid = ids[i];
      if (!sid) {
        sid = uniqueId((x) => world.byId.has(x), `cat_${pose}${frames.length > 1 ? i + 1 : ''}`);
        const s = { id: sid, name: `Cat ${pose}${frames.length > 1 ? ` ${i + 1}` : ''}`, px: [], solid: false, hidden: true, actor: null, frames: null, tags: [] };
        world.sprites.push(s); world.byId.set(sid, s);
        ids[i] = sid;
      }
      world.byId.get(sid).px = rowsToPx(rows, keys);
    });
    cfg[pose] = pose === 'walk' ? ids.slice(0, frames.length) : ids[0];
  });
  if (actor && cfg.sit !== actor.id) actor.px = rowsToPx(KEDI.poses.sit, keys);
  rebuildIndex(world);
  return true;
}
