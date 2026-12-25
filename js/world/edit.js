// Every edit a player can make to a world: placing and clearing, size, regrow, sprites, frames, pixels.
// Each function mutates the world in place and keeps world.byId in step.
// A big element (a 16×16 home) covers a 2×2 block of cells: painting places a whole block, and anything that covers
// part of a block clears all of it, so the map only ever holds whole blocks (format.repairBlocks is the safety net).
// Pure: no DOM.

import STARTERS from '../content/starters.js';
import { T, MAX_SPRITES, MAX_FRAMES, rebuildIndex, fromJSON, repairBlocks } from './format.js';
import { generate, settleSpots } from './generator.js';
import { hasTag, isBig, bigBlocks } from './query.js';

/* ---------- names and ids ---------- */

/* A clash gets a short 3-character tag ("Grass k3f"); the tag always holds a digit, so an earlier tag is swapped, not stacked. */
const HASH_TAIL = /\s(?=[a-z]*\d)[a-z0-9]{3}$/;
function nameTag(rnd) {
  const L = 'abcdefghjkmnpqrstuvwxyz', D = '23456789', pick = (set) => set[Math.floor(rnd() * set.length)];
  const chars = [pick(L), pick(D), pick(L + D)];
  for (let i = chars.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return chars.join('');
}
/**
 * A name not taken yet: base itself, or base with a short tag.
 * @param {(name:string)=>boolean} taken @param {string} base @param {number} max length
 */
export function uniqueIn(taken, base, max, rnd = Math.random) {
  base = String(base || 'Untitled').trim().slice(0, max) || 'Untitled';
  if (!taken(base)) return base;
  const stem = base.replace(HASH_TAIL, '').slice(0, max - 4).trimEnd();
  let name, tries = 0;
  do { name = `${stem} ${nameTag(rnd)}`; } while (taken(name) && ++tries < 200);
  return name;
}
const spriteNameTaken = (world, except) => (n) => world.sprites.some((s) => s !== except && s.name === n);

/* ---------- the map: terrain and actors ---------- */

const sp = (world, id) => (id ? world.byId.get(id) : null);
const actorAt = (world, x, y) => world.actors.findIndex((a) => a.x === x && a.y === y);

/** Place an actor sprite. There is one cat: placing it moves it (and evicts a creature there); a creature never replaces it. */
function placeActor(world, x, y, s) {
  const here = actorAt(world, x, y);
  if (s.actor !== 'cat' && world.actors[here]?.type === 'cat') return false;
  if (here >= 0 && world.actors[here].type !== 'cat') world.actors.splice(here, 1);
  const cat = s.actor === 'cat' && world.actors.find((a) => a.type === 'cat');
  if (cat) Object.assign(cat, { x, y, sprite: s.id }); else world.actors.push({ type: s.actor, sprite: s.id, x, y });
  return true;
}

/** The four cells of the block with its top-left at cell i. */
const blockAt = (world, i) => [i, i + 1, i + world.width, i + world.width + 1];
/** Clear every whole block that has a cell in `cells`, so no part of a block is left behind. */
function clearBlocks(world, cells) {
  const hit = new Set(cells);
  bigBlocks(world).forEach((t) => { const b = blockAt(world, t); if (b.some((j) => hit.has(j))) b.forEach((j) => { world.map[j] = null; }); });
}

/**
 * Put a sprite on one cell (actor sprites place an actor instead). A big element places its 2×2 block with (x, y) as
 * the top-left, or nothing when that runs off the map or would cover someone. @returns {boolean} changed
 */
export function paintCell(world, x, y, id) {
  const s = sp(world, id), i = y * world.width + x, big = isBig(s);
  if (s?.actor) return placeActor(world, x, y, s);
  if (big && (x + 1 >= world.width || y + 1 >= world.height)) return false;
  const cells = big ? blockAt(world, i) : [i];
  if (big && world.actors.some((a) => cells.includes(a.y * world.width + a.x))) return false;
  if (world.map[i] === id && (!big || bigBlocks(world).includes(i))) return false;
  clearBlocks(world, cells);
  cells.forEach((j) => { world.map[j] = id; });
  repairBlocks(world);
  return true;
}
/** Erase one cell: an actor standing there first, else the terrain (all of a big element's block). */
export function eraseCell(world, x, y) {
  const a = actorAt(world, x, y);
  if (a >= 0) { world.actors.splice(a, 1); return true; }
  const i = y * world.width + x;
  if (world.map[i] == null) return false;
  clearBlocks(world, [i]);
  world.map[i] = null;
  repairBlocks(world);
  return true;
}

/**
 * New ground and actors from the world's recipe. fresh: clear the cat spots first (a new world) so they settle anew.
 */
export function regrow(world, { seed, fresh = false, random = Math.random } = {}) {
  seed = seed ?? Math.floor(random() * 1e9);
  const g = generate(world, seed);
  world.map = g.map; world.actors = g.actors; world.meta.seed = seed;
  repairBlocks(world);
  if (fresh) world.zoneMap = new Array(world.width * world.height).fill(null);
  settleSpots(world, random);
}

/**
 * A new world grown from a starter preset (its recipe, sprites, palette, cat spots and cat), on a new seed.
 * @param {number} index 0 Garden, 1 Bog, 2 Shore
 */
export function growPreset(index, { seed, random = Math.random } = {}) {
  const world = fromJSON(STARTERS[index]);
  regrow(world, { seed, fresh: true, random });
  return world;
}

function nearestCell(n, tx, ty, ok) {
  let best = -1, bd = Infinity;
  for (let i = 0; i < n * n; i++) {
    if (!ok(i)) continue;
    const d = (i % n - tx) ** 2 + (((i / n) | 0) - ty) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
/**
 * Make the world n × n. Growing centres the old map in open ground; shrinking keeps the middle and brings back
 * what the cat needs (a cat spot, food, water, home, bed) and anyone left outside, on the nearest free tile
 * (a big home on the nearest free 2×2; a block the edge cuts goes whole).
 */
export function resize(world, n) {
  const { width: W, height: H, map, zoneMap } = world;
  if (W === n && H === n) return;
  const walkable = (id) => !id || !sp(world, id)?.solid;
  const ox = Math.floor((n - W) / 2), oy = Math.floor((n - H) / 2);
  const inside = (x, y) => x >= 0 && y >= 0 && x < n && y < n, clampN = (v) => Math.max(0, Math.min(n - 1, v));
  const m = new Array(n * n).fill(null), z = new Array(n * n).fill(null), cut = new Set();
  bigBlocks(world).forEach((t) => {                  /* a block the new edge cuts goes whole */
    const x = t % W + ox, y = ((t / W) | 0) + oy;
    if (!inside(x, y) || !inside(x + 1, y + 1)) blockAt(world, t).forEach((j) => cut.add(j));
  });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = x + ox, ny = y + oy, i = y * W + x;
    if (inside(nx, ny)) { m[ny * n + nx] = cut.has(i) ? null : map[i]; z[ny * n + nx] = zoneMap[i]; }
  }
  const middleOf = (has) => {
    let sx = 0, sy = 0, c = 0;
    for (let i = 0; i < W * H; i++) if (has(i)) { sx += i % W; sy += (i / W) | 0; c++; }
    return c ? [clampN(Math.round(sx / c) + ox), clampN(Math.round(sy / c) + oy), c] : null;
  };
  world.zones.forEach((zn) => {
    if (z.includes(zn.id)) return;
    const at = middleOf((i) => zoneMap[i] === zn.id); if (!at) return;
    for (let k = 0; k < Math.min(4, at[2]); k++) {
      const i = nearestCell(n, at[0], at[1], (j) => !z[j] && walkable(m[j]));
      if (i >= 0) z[i] = zn.id;
    }
  });
  ['food', 'water', 'home', 'nap'].forEach((tag) => {
    const has = (id) => hasTag(sp(world, id), tag);
    if (!map.some(has) || m.some(has)) return;
    let pick = -1, pd = Infinity;
    for (let i = 0; i < W * H; i++) if (has(map[i])) { const d = (i % W - W / 2) ** 2 + (((i / W) | 0) - H / 2) ** 2; if (d < pd) { pd = d; pick = i; } }
    const id = map[pick], cellsOf = (j) => (!isBig(sp(world, id)) ? [j] : j % n + 1 < n && j + n < n * n ? [j, j + 1, j + n, j + n + 1] : null);
    const i = nearestCell(n, clampN(pick % W + ox), clampN(((pick / W) | 0) + oy), (j) => cellsOf(j)?.every((c) => !m[c] && !z[c]));
    if (i >= 0) cellsOf(i).forEach((c) => { m[c] = id; });
  });
  world.width = n; world.height = n; world.map = m; world.zoneMap = z;
  repairBlocks(world);
  const kept = [];
  world.actors.forEach((a) => {
    let x = a.x + ox, y = a.y + oy;
    const free = (i) => walkable(m[i]) && !kept.some((k) => k.y * n + k.x === i);
    if (!inside(x, y) || !free(y * n + x)) {
      const i = nearestCell(n, clampN(x), clampN(y), free);
      if (i < 0) { if (a.type !== 'cat') return; x = clampN(x); y = clampN(y); } else { x = i % n; y = (i / n) | 0; }
    }
    kept.push({ ...a, x, y });
  });
  world.actors = kept;
  /* Kedi's favourite spots follow the map */
  const life = world.meta.life;
  if (life?.favs) life.favs = life.favs.map((f) => ({ ...f, x: f.x + ox, y: f.y + oy })).filter((f) => inside(f.x, f.y));
}

/* ---------- sprites ---------- */

/** Is this sprite id one of the cat's poses? */
export const catUses = (world, id) => Object.values(world.cat || {}).some((v) => (Array.isArray(v) ? v : [v]).includes(id));
/* used as a frame by another sprite (a sprite listing itself as its first frame doesn't count) */
const frameElsewhere = (world, id, except) => world.sprites.some((s) => s !== except && s.id !== id && (s.frames || []).includes(id));
/** Locked sprites (a cat pose, a frame of another sprite) cannot be deleted. */
const isLocked = (world, s) => catUses(world, s.id) || frameElsewhere(world, s.id);

/** Room for `n` more sprites? (MAX_SPRITES, the most a file is read with) */
export const roomFor = (world, n = 1) => world.sprites.length + n <= MAX_SPRITES;
const blank = (id, name, extra = {}) => ({ id, name, px: new Array(T * T).fill(null), solid: false, hidden: false, actor: null, frames: null, tags: [], ...extra });

/** A blank sprite "New element" (id custom_N), placed after the last visible sprite. @returns {Object|null} null when full */
export function newSprite(world, rnd = Math.random) {
  if (!roomFor(world)) return null;
  let n = 1; while (world.byId.has(`custom_${n}`)) n++;
  const s = blank(`custom_${n}`, uniqueIn(spriteNameTaken(world), 'New element', 24, rnd));
  let at = -1; world.sprites.forEach((o, i) => { if (!o.hidden) at = i; });
  world.sprites.splice(at + 1, 0, s);
  rebuildIndex(world);
  return s;
}
/** Rename: at most 24 characters, empty → "Untitled", a clash gets a short tag. @returns {string} the name given */
export function renameSprite(world, id, name, rnd = Math.random) {
  const s = sp(world, id); if (!s) return '';
  s.name = uniqueIn(spriteNameTaken(world, s), String(name || '').trim() || 'Untitled', 24, rnd);
  return s.name;
}
/** Delete a sprite with its own frames (unless used elsewhere), its map cells and actors. Locked sprites are refused. */
export function deleteSprite(world, id) {
  const s = sp(world, id); if (!s || isLocked(world, s)) return false;
  const gone = new Set([s.id, ...(s.frames || []).filter((f) => f !== s.id && !catUses(world, f) && !frameElsewhere(world, f, s))]);
  world.sprites = world.sprites.filter((o) => !gone.has(o.id));
  world.map = world.map.map((v) => (gone.has(v) ? null : v));
  world.actors = world.actors.filter((a) => !gone.has(a.sprite));
  rebuildIndex(world);
  return true;
}

/* ---------- animation frames ---------- */

/** The sprite that owns an animation (the sprite itself if it isn't a frame). */
function animOwner(world, s) {
  if (!s) return null;
  if (s.frames && s.frames.length) return s;
  return world.sprites.find((o) => o.frames && o.frames.includes(s.id)) || s;
}
/** Frame ids of an owner, in order (just the owner when not animated). */
export const framesOf = (world, owner) => (owner.frames && owner.frames.length ? owner.frames.filter((f) => world.byId.has(f)) : [owner.id]);

/** Add a frame after the selected one, copying it. @returns {string|null} new id, null when full or for the cat */
export function addFrame(world, selectedId) {
  const sel = sp(world, selectedId);
  if (!sel || !roomFor(world) || sel.actor === 'cat' || catUses(world, sel.id)) return null;
  const owner = animOwner(world, sel);
  if (!owner || owner.hidden || (owner.frames?.length || 1) >= MAX_FRAMES) return null;
  if (!owner.frames || !owner.frames.length) owner.frames = [owner.id];
  let n = owner.frames.length + 1; while (world.byId.has(`${owner.id}_${n}`)) n++;
  const id = `${owner.id}_${n}`, at = owner.frames.indexOf(sel.id), pos = at < 0 ? owner.frames.length : at + 1;
  const src = at < 0 ? owner : sel;
  const fr = { ...blank(id, `${owner.name}, frame ${owner.frames.length + 1}`.slice(0, 24), { hidden: true }), px: src.px.slice() };
  owner.frames.splice(pos, 0, id);
  const last = Math.max(...owner.frames.map((f) => world.sprites.findIndex((o) => o.id === f)));
  world.sprites.splice(last + 1, 0, fr);
  rebuildIndex(world);
  return id;
}
/** Delete a frame (never the owner's first, never one of the cat's). */
export function deleteFrame(world, id) {
  const s = sp(world, id); if (!s) return false;
  const owner = animOwner(world, s);
  if (!owner || s === owner || !owner.frames || !owner.frames.includes(s.id) || catUses(world, s.id)) return false;
  owner.frames = owner.frames.filter((f) => f !== s.id);
  if (!owner.frames.length || (owner.frames.length === 1 && owner.frames[0] === owner.id)) owner.frames = null;
  if (!frameElsewhere(world, s.id)) {
    world.sprites = world.sprites.filter((o) => o !== s);
    world.map = world.map.map((v) => (v === s.id ? null : v));
  }
  rebuildIndex(world);
  return true;
}

/* ---------- pixels ---------- */

/** Set one pixel (i = y * n + x, n the sprite's side) to a palette key or null. @returns {boolean} changed */
export function setPixel(s, i, key) {
  if (i < 0 || i >= s.px.length || s.px[i] === (key ?? null)) return false;
  s.px[i] = key ?? null;
  return true;
}
