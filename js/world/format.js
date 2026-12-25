// World files in and out: fromJSON (file → in-memory world) and toJSON (world → file), the "everything" file,
// the legacy Cat Garden format, and the normalisers for tags, colours and the cat's life record.
// Pure: no DOM. Errors are thrown as plain sentences the UI can show as they are.
//
// A world in memory:
//   { meta: { name, note, seed, catName, catId, life: { traits, bond, bowl, gifts, favs, needs, at } },
//     width, height, background,                                              background: a slot's key
//     slots: [{ key, name }],
//     palettes: [{ id, name, hex: { [key]: '#rrggbb' } }], activePalette: id,  every palette fills every slot
//     sprites: [{ id, name, px, solid, hidden, actor, frames, tags }],         px: 64 or 256 keys or null
//     byId: Map(id → sprite),                                                  derived, see rebuildIndex
//     cat: { sit, walk: [], sleep, zzz, groom, stretch, loaf, crouch, pounce, roll },   sprite ids
//     zones: [{ id, name, color, tags }], zoneMap: [zone id or null],
//     map: [sprite id or null],                                                at y * width + x
//     actors: [{ type: 'cat' | 'creature', sprite, x, y }],                    where each begins
//     recipe }                                                                 what it was grown from, see recipe.js
// The first game's cat and its life stay in the file as they are: the cats of today are in next/js/keep/store.js.

import { KEDI, KEDI_8, COATS, CAT_KEYS, CAT_POSES, CAT_SLOT_NAMES } from '../content/catlib.js';
import { normRecipe, starterRecipe } from './recipe.js';
import { bigBlocks, isBig, hasTag } from './query.js';
import STARTERS, { HOMES_8 } from '../content/starters.js';

/** Pixels across a tile. A sprite is T across, or FINE across: drawn into the same tile at half the pixel size. */
export const T = 8, FINE = 16;
/** Version 2: a sprite may be 16×16 (16 rows). */
export const FORMAT = 'garden-cat', FORMAT_VERSION = 2, FILE_VERSION = 2;
export const APP_NAME = 'Postcards from Kedi', APP_VERSION = '2.0';
export const MAX_SPRITES = 256, MAX_FILE = 8 * 1024 * 1024;
/** Limits a file is read with; the editors refuse to go past them so nothing is cut off on the next load. */
export const MAX_SLOTS = 64, MAX_PALETTES = 64, MAX_TAGS = 16, MAX_FRAMES = 64, MAX_ZONES = 64, MAX_WALK = 8;
export const GIFT_KINDS = ['leaf', 'feather', 'flower', 'pebble', 'stick', 'shell'];
export const NEED_KEYS = ['energy', 'hunger', 'thirst', 'fun', 'love'];
/** Needs of a cat that has no saved needs yet (the old engine's start values). */
export const NEEDS_DEFAULT = { energy: 85, hunger: 20, thirst: 25, fun: 70, love: 65 };
/** Cat spot tints, cycled for new spots. No violet. */
export const ZONE_COLORS = ['#f0c040', '#5c7acc', '#e878ac', '#70c0a0', '#e27c28', '#8aa04a', '#9c362c', '#40b8d8'];

/** Tags are lowercase words: spaces become "-", only [a-z0-9_:-], at most 32 characters; at most MAX_TAGS of them. */
export const normTag = (t) => String(t).trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9_:-]/g, '').slice(0, 32);
export const cleanTags = (list) => [...new Set((Array.isArray(list) ? list : []).map(normTag).filter(Boolean))].slice(0, MAX_TAGS);
/** "#abc" → "#aabbcc"; anything else that isn't "#rrggbb" → "#000000". */
export const toHex6 = (h) => (/^#[0-9a-f]{6}$/i.test(h) ? h : /^#[0-9a-f]{3}$/i.test(h) ? '#' + h.slice(1).split('').map((c) => c + c).join('') : '#000000');
const goodColors = (cs) => (Array.isArray(cs) ? cs : []).filter((c) => c && String(c.key).length === 1 && c.key !== '.' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(c.hex));
/** "Kedi's garden" → "kedis-garden"; empty → fallback. */
export const slug = (s, fallback) => String(s).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || fallback;

/** Pixels across a sprite from its pixel list: 8, or 16 for a fine one. */
export const sideOf = (px) => (px.length === FINE * FINE ? FINE : T);
/**
 * n rows of n characters → n × n palette keys or null; "." and keys not in `keys` are transparent.
 * n is 16 when there are more than 8 rows, else 8.
 */
export function rowsToPx(rows, keys) {
  const has = keys instanceof Set ? (c) => keys.has(c) : (c) => Object.prototype.hasOwnProperty.call(keys, c);
  const list = Array.isArray(rows) ? rows : [], n = list.length > T ? FINE : T;
  const flat = list.map((r) => String(r).padEnd(n, '.').slice(0, n)).join('').padEnd(n * n, '.');
  return flat.split('').slice(0, n * n).map((c) => (c !== '.' && has(c) ? c : null));
}
export function pxToRows(px) {
  const rows = [], n = sideOf(px);
  for (let y = 0; y < n; y++) rows.push(px.slice(y * n, y * n + n).map((c) => c || '.').join(''));
  return rows;
}

/**
 * Draw the library Kedi on a world: each pose sprite gets its drawing from KEDI.poses (walk: one per step), and a
 * held pose its idle frames from KEDI.idle (as the sprite's frames). Sprites it lacks are made, hidden. The colours
 * are left alone.
 * @returns {boolean} false, and nothing changed, when the sprites it would make pass MAX_SPRITES
 */
export function drawKedi(world) {
  const cfg = world.cat || (world.cat = {}), keys = new Set(world.slots.map((s) => s.key));
  const actor = world.sprites.find((s) => s.actor === 'cat');
  const steps = (pose) => (pose === 'walk' ? KEDI.poses.walk : [KEDI.poses[pose]]);
  const ids = (pose) => {
    const v = [].concat(cfg[pose] || []).filter((id) => world.byId.has(id));
    if (pose === 'sit' && !v.length && actor) v.push(actor.id);
    return v;
  };
  const extras = (id) => { const s = world.byId.get(id); return s ? [...new Set(s.frames || [])].filter((f) => f !== id && world.byId.has(f)) : []; };
  const need = CAT_POSES.reduce((n, pose) => {
    const have = ids(pose), idle = KEDI.idle[pose]?.draw.length || 0;
    return n + Math.max(0, steps(pose).length - have.length) + Math.max(0, idle - (have[0] ? extras(have[0]).length : 0));
  }, 0);
  if (world.sprites.length + need > MAX_SPRITES) return false;
  const make = (base, name) => {
    let id = base, n = 2;
    while (world.byId.has(id)) id = `${base}_${n++}`;
    const s = { id, name: name.slice(0, 24), px: [], solid: false, hidden: true, actor: null, frames: null, tags: [] };
    world.sprites.push(s); world.byId.set(id, s);
    return id;
  };
  CAT_POSES.forEach((pose) => {
    const want = steps(pose), have = ids(pose), many = want.length > 1;
    want.forEach((rows, i) => {
      have[i] ||= make(`cat_${pose}${many ? i + 1 : ''}`, `Cat ${pose}${many ? ` ${i + 1}` : ''}`);
      world.byId.get(have[i]).px = rowsToPx(rows, keys);
    });
    cfg[pose] = many ? have.slice(0, want.length) : have[0];
    const main = world.byId.get(have[0]), idle = KEDI.idle[pose];
    if (pose === 'walk') return;
    if (!idle) { main.frames = null; return; }
    const fr = extras(main.id);
    idle.draw.forEach((rows, i) => {
      fr[i] ||= make(`cat_${pose}_${i + 2}`, `Cat ${pose} ${i + 2}`);
      world.byId.get(fr[i]).px = rowsToPx(rows, keys);
    });
    main.frames = idle.play.map((k) => (k ? fr[k - 1] : main.id));
  });
  if (actor && cfg.sit !== actor.id) { actor.px = rowsToPx(KEDI.poses.sit, keys); actor.frames = null; }
  return true;
}

/* A world whose Kedi is still exactly the first 8×8 drawing (KEDI_8) in every pose it has gets today's Kedi.
   One pose drawn over by the player and nothing changes: their Kedi stays theirs. */
function upgradeKedi(world) {
  const cfg = world.cat, actor = world.sprites.find((s) => s.actor === 'cat');
  const pairs = CAT_POSES.flatMap((pose) => [].concat(cfg[pose] || []).map((id, i) => [world.byId.get(id), pose === 'walk' ? KEDI_8.walk[i] : KEDI_8[pose]]));
  if (actor) pairs.push([actor, KEDI_8.sit]);
  const mine = pairs.filter(([s]) => s);
  if (mine.length && mine.every(([s, was]) => was && pxToRows(s.px).join() === was.join())) drawKedi(world);
}

/**
 * Keep every big element on the map in whole 2×2 blocks: a cell of a big element that isn't part of a block
 * (query.bigBlocks) is cleared. Run after loading and after every map edit.
 */
export function repairBlocks(world) {
  const W = world.width, keep = new Set(bigBlocks(world).flatMap((i) => [i, i + 1, i + W, i + W + 1]));
  world.map.forEach((id, i) => { if (!keep.has(i) && isBig(world.byId.get(id))) world.map[i] = null; });
  return world;
}

/* A home that is still exactly one of the first 8×8 huts (HOMES_8) gets that starter's 2×2 hut. Each place it stands
   grows into a block over the cells right, above and above-right, but only if every place has that room (empty or
   plain ground, no one standing there, no other block); else the hut stays 8×8 where it is. Nothing is deleted. */
function upgradeHomes(world, keys) {
  const { width: W, map } = world, stood = new Set(world.actors.map((a) => a.y * W + a.x)), taken = new Set();
  const roomy = (j) => {
    const o = world.byId.get(map[j]);
    return !taken.has(j) && !stood.has(j) && (!o || (!o.solid && !['food', 'water', 'nap', 'home'].some((t) => hasTag(o, t))));
  };
  world.sprites.forEach((s) => {
    if (s.actor || s.px.length !== T * T || !hasTag(s, 'home')) return;
    const old = HOMES_8.find((h) => h.rows.join() === pxToRows(s.px).join());
    const now = old && STARTERS[old.world]?.sprites.find((x) => x.id === old.id)?.rows;
    if (!now || now.length <= T) return;
    const mine = new Set();
    const fits = map.every((id, i) => {
      if (id !== s.id) return true;
      const cells = i % W + 1 < W && i >= W ? [i + 1, i - W, i - W + 1] : null;
      if (!cells || !cells.every((j) => roomy(j) && !mine.has(j))) return false;
      cells.forEach((j) => mine.add(j));
      return true;
    });
    if (!fits) return;
    mine.forEach((j) => { map[j] = s.id; taken.add(j); });
    s.px = rowsToPx(now, keys);
  });
}

/** Rebuild the derived id → sprite Map. Call after adding, removing or renaming sprite ids. */
export function rebuildIndex(world) {
  world.byId = new Map(world.sprites.map((s) => [s.id, s]));
  return world;
}

/** A palette id not used in this world (ids are not saved). */
export function newPaletteId(world) {
  let n = 1; while (world.palettes.some((p) => p.id === `p${n}`)) n++;
  return `p${n}`;
}

const num = (v, d, lo = 0, hi = 1) => (v !== null && v !== '' && Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Number(v))) : d);

/**
 * Kedi's life record: traits, bond, bowl, gifts, favourite spots, needs and when it was saved.
 * The traits are always Kedi's (the personality is fixed); whatever a file says is ignored.
 * `at` is ms since epoch of the last save, 0 when unknown (then there is nothing to catch up).
 */
export function normLife(l) {
  l = l && typeof l === 'object' ? l : {};
  const gifts = {};
  if (l.gifts && typeof l.gifts === 'object') GIFT_KINDS.forEach((k) => { const n = Math.floor(Number(l.gifts[k])); if (n > 0) gifts[k] = Math.min(9999, n); });
  const favs = (Array.isArray(l.favs) ? l.favs : []).filter((f) => f && Number.isInteger(f.x) && Number.isInteger(f.y)).slice(0, 5)
    .map((f) => ({ x: f.x, y: f.y, s: num(f.s, 1, 0, 999) }));
  const n = l.needs && typeof l.needs === 'object' ? l.needs : {};
  return {
    traits: { ...KEDI.traits },
    bond: Math.round(num(l.bond, 12, 0, 100) * 10) / 10, bowl: num(l.bowl, 100, 0, 100), gifts, favs,
    needs: Object.fromEntries(NEED_KEYS.map((k) => [k, num(n[k], NEEDS_DEFAULT[k], 0, 100)])),
    at: Number.isFinite(Number(l.at)) && Number(l.at) > 0 ? Number(l.at) : 0,
  };
}

/** world.cat: known pose keys (and the sleep bubble zzz) only, each a sprite id; walk a list of up to MAX_WALK ids (a single id is a one-step walk). */
function normCatPoses(c) {
  const out = {};
  if (c && typeof c === 'object') [...CAT_POSES, 'zzz'].forEach((k) => {
    const v = c[k];
    if (k === 'walk') { const ids = (Array.isArray(v) ? v : [v]).filter((id) => typeof id === 'string' && id).slice(0, MAX_WALK); if (ids.length) out.walk = ids; }
    else if (typeof v === 'string' && v) out[k] = v;
  });
  return out;
}

function syncPalettes(d, slots, fileHex, world) {
  const sameColors = (a, b) => slots.every(({ key }) => String(a[key] || '').toLowerCase() === String(b[key] || '').toLowerCase());
  const uniqueName = (base) => { let name = base, n = 2; while (world.palettes.some((p) => p.name === name)) name = `${base.slice(0, 20)} ${n++}`; return name; };
  (Array.isArray(d.palettes) ? d.palettes : []).slice(0, MAX_PALETTES).forEach((p) => {
    if (!p || !Array.isArray(p.colors)) return;
    const byKey = new Map(), hex = {};
    goodColors(p.colors).forEach((c) => { if (!byKey.has(c.key)) byKey.set(c.key, c.hex); });
    slots.forEach(({ key }) => { hex[key] = byKey.has(key) ? toHex6(byKey.get(key)) : fileHex[key]; });
    world.palettes.push({ id: newPaletteId(world), name: uniqueName(String(p.name || 'Palette').slice(0, 24)), hex });
  });
  const named = typeof d.activePalette === 'string' ? d.activePalette.slice(0, 24) : '';
  let act = world.palettes.find((p) => p.name === named && sameColors(p.hex, fileHex)) || world.palettes.find((p) => sameColors(p.hex, fileHex));
  if (!act) {
    act = { id: newPaletteId(world), name: uniqueName(named || 'Original'), hex: { ...fileHex } };
    world.palettes.unshift(act);
  }
  world.activePalette = act.id;
}

/**
 * Read a world file (format "garden-cat" v1 or v2, or legacy "cat-garden" v1/v2) into the in-memory world.
 * Validates and normalises everything; throws an Error with a plain message when the file can't be used.
 */
export function fromJSON(d) {
  if (!d || typeof d !== 'object') throw new Error("This file isn't a garden.");
  const ours = d.format === FORMAT, old = d.format === 'cat-garden';
  if (!ours && !old) throw new Error("This file isn't a garden this tool can open.");
  const version = Number(d.version) || 1, max = ours ? FORMAT_VERSION : 2;
  if (version > max) throw new Error(`This file is version ${version}${ours ? '' : ' of the old Cat Garden format'}. ${APP_NAME} ${APP_VERSION} reads up to version ${max}.`);
  if (d.tileSize !== T) throw new Error(`This file uses ${d.tileSize}-pixel tiles. ${APP_NAME} only supports 8-pixel tiles.`);
  if (!Array.isArray(d.palette) || !Array.isArray(d.sprites) || !Array.isArray(d.map)) throw new Error('The file is missing its colors, sprites or map.');
  if (d.sprites.length > MAX_SPRITES) throw new Error(`This file has ${d.sprites.length} sprites. ${APP_NAME} takes up to ${MAX_SPRITES}.`);
  const W = d.width | 0, H = d.height | 0;
  if (W < 4 || H < 4 || W > 64 || H > 64) throw new Error('Map width and height must be between 4 and 64 tiles.');
  const cols = goodColors(d.palette);
  if (!cols.length) throw new Error('The file has no usable colors.');

  const slots = [], fileHex = {};
  cols.forEach((p) => {
    const key = String(p.key);
    if (!Object.hasOwn(fileHex, key)) slots.push({ key, name: String(p.name || key).slice(0, 24) });
    fileHex[key] = toHex6(String(p.hex));
  });
  const m = d.meta && typeof d.meta === 'object' ? d.meta : {};
  /* every world has the four cat colour slots; a world from before they existed gets Kedi's default coat */
  CAT_KEYS.forEach((k) => { if (!Object.hasOwn(fileHex, k)) { fileHex[k] = COATS[0].coat[k]; slots.push({ key: k, name: CAT_SLOT_NAMES[k] }); } });
  if (slots.length > MAX_SLOTS) throw new Error(`This file has ${slots.length} colors. ${APP_NAME} takes up to ${MAX_SLOTS}.`);
  const keys = new Set(slots.map((s) => s.key));

  const seen = new Set();
  const sprites = d.sprites.filter((s) => s && s.id && !seen.has(String(s.id)) && seen.add(String(s.id))).map((s) => {
    const wasFly = s.actor === 'butterfly', tags = cleanTags(s.tags);
    if (wasFly && !tags.some((t) => ['fly', 'hop', 'walk'].includes(t))) { if (tags.length >= MAX_TAGS) tags.pop(); tags.push('fly'); }
    return {
      id: String(s.id), name: String(s.name || s.id).slice(0, 24), px: rowsToPx(s.rows, keys),
      solid: !!s.solid, hidden: !!s.hidden, actor: wasFly ? 'creature' : (s.actor === 'cat' || s.actor === 'creature' ? s.actor : null),
      frames: Array.isArray(s.frames) ? s.frames.slice(0, MAX_FRAMES).map(String) : null, tags,
    };
  });
  const world = rebuildIndex({
    meta: {
      name: String(m.name || '').slice(0, 60), note: String((m.note != null ? m.note : m.description) || '').slice(0, 280),
      /* one cat, always Kedi: a world where another cat (Tama, Milo) or a renamed cat lived keeps that cat's
         drawing, colours and bond, under Kedi's name and personality. Records of earlier cats (meta.cats) are dropped. */
      seed: Number.isFinite(m.seed) ? m.seed : null, catName: KEDI.name, catId: 'kedi',
      life: normLife(m.life),
    },
    width: W, height: H, background: typeof d.background === 'string' && Object.hasOwn(fileHex, d.background) ? d.background : slots[0].key,
    slots, palettes: [], activePalette: null, sprites,
    cat: normCatPoses(d.cat),
    zones: [], zoneMap: new Array(W * H).fill(null), map: new Array(W * H).fill(null), actors: [], recipe: null,
  });

  const addActor = (id, x, y) => {
    const sp = world.byId.get(id);
    if (!sp || !sp.actor || x < 0 || y < 0 || x >= W || y >= H) return;
    if (sp.actor === 'cat' && world.actors.some((a) => a.type === 'cat')) return;
    if (world.actors.some((a) => a.x === x && a.y === y)) return;
    world.actors.push({ type: sp.actor, sprite: sp.id, x, y });
  };
  const catSpriteId = sprites.find((s) => s.actor === 'cat')?.id || '';
  if (Array.isArray(d.actors)) d.actors.forEach((a) => { if (a) addActor(String(a.sprite || (a.type === 'cat' ? catSpriteId : '')), a.x | 0, a.y | 0); });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = Array.isArray(d.map[y]) ? d.map[y][x] : null, sp = v && world.byId.get(String(v));
    if (!sp) continue;
    if (sp.actor) addActor(sp.id, x, y);       /* legacy v1: actor sprites sat in the map */
    else world.map[y * W + x] = sp.id;
  }
  upgradeKedi(world);
  upgradeHomes(world, keys);
  repairBlocks(world);
  world.zones = (Array.isArray(d.zones) ? d.zones : []).filter((z) => z && z.id).slice(0, MAX_ZONES).map((z, i) => ({
    id: String(z.id), name: String(z.name || z.id).slice(0, 32),
    color: /^#[0-9a-f]{6}$/i.test(z.color) && z.color.toLowerCase() !== '#b08cf0' ? z.color : ZONE_COLORS[i % ZONE_COLORS.length], tags: cleanTags(z.tags),
  }));
  const zoneIds = new Set(world.zones.map((z) => z.id));
  if (Array.isArray(d.zoneMap)) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = Array.isArray(d.zoneMap[y]) ? d.zoneMap[y][x] : null;
    if (v && zoneIds.has(String(v))) world.zoneMap[y * W + x] = String(v);
  }
  syncPalettes(d, slots, fileHex, world);
  world.recipe = d.recipe && typeof d.recipe === 'object' ? normRecipe(d.recipe) : starterRecipe(world);
  return world;
}

/** The active palette object. */
export const activePalette = (world) => world.palettes.find((p) => p.id === world.activePalette) || world.palettes[0];

/** The world as a plain file object (format "garden-cat" version 2). No shared references with the world. */
export function toJSON(world) {
  const { width: W, height: H } = world, act = activePalette(world).hex;
  const rowsOf = (g) => { const r = []; for (let y = 0; y < H; y++) r.push(g.slice(y * W, y * W + W)); return r; };
  const hexOf = (p, key) => p[key] || act[key] || '#ff00ff';
  return {
    format: FORMAT, version: FORMAT_VERSION, meta: JSON.parse(JSON.stringify(world.meta)), tileSize: T, width: W, height: H,
    background: world.background,
    palette: world.slots.map(({ key, name }) => ({ key, name, hex: hexOf(act, key) })),
    sprites: world.sprites.map((s) => {
      const o = { id: s.id, name: s.name };
      if (s.solid) o.solid = true;
      if (s.hidden) o.hidden = true;
      if (s.actor) o.actor = s.actor;
      if (s.frames) o.frames = s.frames.slice();
      if (s.tags && s.tags.length) o.tags = s.tags.slice();
      o.rows = pxToRows(s.px);
      return o;
    }),
    cat: JSON.parse(JSON.stringify(world.cat || {})),
    zones: world.zones.map((z) => ({ id: z.id, name: z.name, color: z.color, tags: z.tags.slice() })),
    zoneMap: rowsOf(world.zoneMap),
    actors: world.actors.map((a) => ({ type: a.type, sprite: a.sprite, x: a.x, y: a.y })),
    map: rowsOf(world.map),
    palettes: world.palettes.map((p) => ({ name: p.name, colors: world.slots.map(({ key, name }) => ({ key, name, hex: hexOf(p.hex, key) })) })),
    activePalette: activePalette(world).name,
    recipe: JSON.parse(JSON.stringify(world.recipe)),
  };
}

/** A world file written in a stable, readable layout: one palette entry, sprite and map row per line. */
export function layoutWorld(d, pad = '') {
  const q = JSON.stringify, out = [];
  const list = (name, items, line, last) => {
    out.push(items.length ? `  ${q(name)}: [` : `  ${q(name)}: []${last ? '' : ','}`);
    if (items.length) { out.push(items.map(line).join(',\n')); out.push(`  ]${last ? '' : ','}`); }
  };
  const extra = ['palettes', 'activePalette', 'recipe'].filter((k) => d[k] !== undefined);
  out.push('{', `  "format": ${q(FORMAT)},`, `  "version": ${FORMAT_VERSION},`, `  "meta": ${q(d.meta || {})},`, `  "tileSize": ${T},`,
    `  "width": ${d.width},`, `  "height": ${d.height},`, `  "background": ${q(d.background)},`);
  list('palette', d.palette, (p) => `    {"key": ${q(p.key)}, "name": ${q(p.name)}, "hex": ${q(p.hex)}}`);
  list('sprites', d.sprites, (sp) => {
    const { rows, ...head } = sp;
    return `    {${Object.entries(head).map(([k, v]) => `${q(k)}: ${q(v)}`).join(', ')}, "rows": [\n${rows.map((r) => '      ' + q(r)).join(',\n')}\n    ]}`;
  });
  out.push(`  "cat": ${q(d.cat || {})},`);
  list('zones', d.zones || [], (z) => `    ${q(z)}`);
  list('zoneMap', d.zoneMap || [], (r) => `    [${r.map(q).join(', ')}]`);
  list('actors', d.actors || [], (a) => `    ${q(a)}`);
  list('map', d.map, (r) => `    [${r.map(q).join(', ')}]`, !extra.length);
  extra.forEach((k, i) => out.push(`  ${q(k)}: ${JSON.stringify(d[k], null, 2).replace(/\n/g, '\n  ')}${i < extra.length - 1 ? ',' : ''}`));
  out.push('}');
  return out.join('\n').split('\n').map((l) => pad + l).join('\n');
}

/**
 * The "everything" file (version 2) as text: every world, whole. Sets are no longer written.
 * @param {Object[]} files world file objects
 * @param {number} [active=0] index of the open world
 */
export function everythingText(files, active = 0) {
  const q = JSON.stringify;
  return ['{', `  "format": ${q(FORMAT)},`, `  "version": ${FILE_VERSION},`, `  "app": ${q(`${APP_NAME} ${APP_VERSION}`)},`,
    `  "active": ${Math.max(0, active)},`, '  "worlds": [', files.map((d) => layoutWorld(d, '    ')).join(',\n'), '  ]', '}'].join('\n') + '\n';
}

/** "garden" for world and everything files (new or legacy), else null. Set and palette files are not supported. */
export const fileKind = (d) => (d && typeof d === 'object' && (d.format === FORMAT || d.format === 'cat-garden') ? 'garden' : null);

/** The world files inside a garden file: a v2 "everything" file holds several, a world file is one. Throws on a newer version. */
export function worldsIn(d) {
  if (!Array.isArray(d.worlds)) return [d];
  if ((Number(d.version) || 1) > FILE_VERSION) throw new Error(`This file is version ${d.version}. ${APP_NAME} ${APP_VERSION} reads up to version ${FILE_VERSION}.`);
  return d.worlds;
}

/** "postcards-from-kedi-2026-12-16.kedi.json" for a date. */
export function exportName(date = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `postcards-from-kedi-${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}.kedi.json`;
}
/** A file name stem for a world: "kedis-garden". */
export const fileStem = (world) => slug(world.meta.name || 'my garden', 'my-garden');
