// Roles: the one word that tells the engine what a sprite is (water, food bowl, bed, hiding place, creature …).
// A role sets the sprite's solid flag and its engine tags; free tags stay. Pure: no DOM.

import { hasTag, habitatOf, MOVE_TAGS, HABITAT_TAGS, CREATURE_TAGS } from './query.js';
import { MEADOW_ROLES } from './recipe.js';
import { catUses } from './edit.js';
import { MAX_TAGS } from './format.js';

/** Tags a role owns; changing role removes these and adds the new role's. */
const ROLE_TAGS = ['home', 'nap', 'water', 'food', 'hide', 'toy', 'plant', ...CREATURE_TAGS];

/** What each role sets: whether it blocks the way, and its tags. There is one cat, so no role makes another. */
const ROLES = {
  ground: [false], plant: [false, 'plant'], toy: [false, 'toy'], obstacle: [true], cover: [true, 'hide'], water: [true, 'water'],
  food: [false, 'food'], bed: [false, 'nap'], home: [true, 'home', 'nap'], creature: [false],
};

/**
 * Read a role back from any sprite's flags and tags (old files included). Hidden sprites have none.
 * @returns {string|null} role id
 */
export function roleOf(world, s) {
  if (!s || s.hidden) return null;
  if (s.actor === 'cat') return 'cat';
  if (s.actor === 'creature') return 'creature';
  if (hasTag(s, 'home')) return 'home';
  if (hasTag(s, 'water')) return 'water';
  if (hasTag(s, 'food')) return 'food';
  if (hasTag(s, 'nap')) return 'bed';
  if (hasTag(s, 'hide') && s.solid) return 'cover';
  if (hasTag(s, 'toy')) return 'toy';
  if (s.solid) return 'obstacle';
  if (hasTag(s, 'plant') || MEADOW_ROLES.some((k) => (world.recipe?.[k] || []).includes(s.id))) return 'plant';
  return 'ground';
}

/**
 * Give a sprite a role: rewrites solid, the role's tags and the actor flag, keeping unrelated free tags.
 * Becoming a creature removes it from the terrain; leaving creature removes its actors.
 * @param {{move?:'fly'|'hop'|'walk', habitat?:'pond'|'flowers'|'woods'|null, scary?:boolean}} [opts] for creatures
 * @returns {boolean} false for hidden sprites, cat sprites and cat poses, 16×16 sprites (the 2×2 home stays a home:
 *   only a home can be big), or an unknown role
 */
export function applyRole(world, s, role, opts = {}) {
  if (!s || s.hidden || !Object.hasOwn(ROLES, role) || s.actor === 'cat' || catUses(world, s.id) || s.px?.length === 256) return false;
  const [solid, ...tags] = ROLES[role], wasCreature = s.actor === 'creature';
  const keepMove = MOVE_TAGS.find((t) => hasTag(s, t)), keepHab = habitatOf(s), keepScary = hasTag(s, 'scary');
  s.tags = (s.tags || []).filter((t) => !ROLE_TAGS.includes(t)).concat(tags);
  s.solid = solid;
  if (role === 'creature') {
    s.actor = 'creature';
    const hab = opts.habitat === undefined ? keepHab : opts.habitat;
    s.tags.push(opts.move || keepMove || 'walk');
    if (hab && HABITAT_TAGS.includes(hab)) s.tags.push(hab);
    if (opts.scary ?? keepScary) s.tags.push('scary');
    world.map = world.map.map((v) => (v === s.id ? null : v));
  } else {
    s.actor = null;
    if (wasCreature) world.actors = world.actors.filter((a) => a.sprite !== s.id);
  }
  s.tags = s.tags.slice(-MAX_TAGS);               /* the role's tags come last and are kept */
  return true;
}
