// Draws the garden: the ground on a layer of its own, then creatures and cats by depth, their marks and the day's light,
// through a camera that keeps the cats in sight. The canvas holds one pixel for each pixel of the drawings, 16 to a tile,
// and the browser enlarges it: a phone's whole screen is about 130 × 280 of them, so a frame costs next to nothing.
// The enlarging is by a whole number of device pixels, so they stay square.
// Positions are in tiles and name the centre of a thing; the camera's corner is in device pixels.

import { createBaker, bakePixels, bakeIcon, makeCanvas } from '../world/bake.js';
import { activePalette } from '../world/format.js';
import { frameOf, isBig, bigBlocks } from '../world/query.js';
import { ICONS } from '../content/icons.js';
import { THINGS } from '../mind/things.js';
import { catKeys, catHex, poseFrame, isKitten } from '../travel/look.js';

const ART = 16, FRAME_S = 0.4, GLIDE_S = 0.5;           // pixels in a tile's drawing, seconds per frame, how lazily the camera follows
const HEART = { ...ICONS.heart, colors: { p: '#c23a2e' } };
const SCALE = { far: 16, home: 32, near: 48, arrival: 48 }, SMALLEST = 24;   // CSS pixels per tile, before rounding to device pixels; the last: at home, in a frame

/** Device pixels per tile. In a frame a cat arrives at the size it has at home, and that may be a little smaller if then all of the garden shows. */
export function tileFor({ width, height, dpr, zoom, framed }, world) {
  const unit = (css) => Math.max(1, Math.round(css * dpr / ART)), all = (n) => world.width * ART * n <= width * dpr && world.height * ART * n <= height * dpr;
  if (!framed || (zoom !== 'arrival' && zoom !== 'home')) return unit(SCALE[zoom]) * ART;
  for (let n = unit(SCALE.home); n * ART >= SMALLEST * dpr; n--) if (all(n)) return n * ART;
  return unit(SCALE.home) * ART;
}

/** The part of the view the paper leaves free, in device pixels. */
const freeArea = ({ width, height, dpr, inset }) => ({ x: inset.left * dpr, y: inset.top * dpr, w: (width - inset.left - inset.right) * dpr, h: (height - inset.top - inset.bottom) * dpr });

/** What the camera keeps in sight: a place that is looked at, or all the cats when they fit, else mine, the first. @returns {{x, y, w, h}} centre and size in tiles */
export function focusFor(cats, view, tile, at = null) {
  if (at) return { ...at, w: 1, h: 1 };
  const xs = cats.map((c) => c.x), ys = cats.map((c) => c.y), { w, h } = freeArea(view);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  if (cats.length > 1 && ((right - left + 1) * tile > w || (bottom - top + 1) * tile > h)) return focusFor([cats[0]], view, tile);
  return { x: (left + right) / 2, y: (top + bottom) / 2, w: right - left + 1, h: bottom - top + 1 };
}

/** Where the view's top left lies in the world: the focus in the middle of the free area, never past the world's edge. */
export function cornerFor(focus, view, tile, world) {
  const free = freeArea(view);
  const along = (at, start, size, all) => Math.round((all <= size ? (all - size) / 2 : Math.min(all - size, Math.max(0, at * tile - size / 2))) - start);
  return { x: along(focus.x, free.x, free.w, world.width * tile), y: along(focus.y, free.y, free.h, world.height * tile) };
}

/**
 * @param {HTMLCanvasElement} canvas @param {object} world
 * @param {{day:number, reduced:boolean}} o day from dayOf(), for kittens; reduced: no gliding and no idle movement
 */
export function createScene(canvas, world, { day, reduced }) {
  const ctx = canvas.getContext('2d'), baker = createBaker(), W = world.width, H = world.height;
  const ground = makeCanvas(W * ART, H * ART), baked = new Map();
  let view = null, tile = ART, corner = null, left = 0, top = 0, painted = null, tops = new Set(bigBlocks(world));   // left, top: the drawing pixel in the canvas's corner
  let held = null;                                       // the place that is looked at instead of the cats

  /** ponytail: the whole ground again on every frame change; only the moving tiles if that is ever too slow. */
  function paintGround(tick) {
    const g = ground.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = activePalette(world).hex[world.background];
    g.fillRect(0, 0, ground.width, ground.height);
    world.map.forEach((id, i) => {
      const s = world.byId.get(id), size = isBig(s) ? 2 * ART : ART;
      if (s && (size === ART || tops.has(i))) g.drawImage(baker.get(world, frameOf(world, s, tick)), (i % W) * ART, ((i / W) | 0) * ART, size, size);
    });
  }

  function catImage(cat, frame) {
    const kitten = isKitten(cat, day), key = [cat.id, cat.rev, kitten, frame].join();
    if (!baked.has(key)) baked.set(key, bakePixels(catKeys(cat, frame, kitten), catHex(cat)));
    return baked.get(key);
  }

  /** A picture with its top left at a tile position, `size` drawing pixels wide. */
  function blit(img, x, y, size = ART, flip = false) {
    const px = Math.round(x * ART) - left, py = Math.round(y * ART) - top;
    if (!flip) { ctx.drawImage(img, px, py, size, size); return; }
    ctx.save(); ctx.translate(px + size, py); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, size, size); ctx.restore();
  }

  /** A thing with its tile's top left at (x, y); a level lifts it by half a tile. */
  function drawThing(kind, x, y, level = 0) {
    const px = Math.round(x * ART) - left, py = Math.round((y - level / 2) * ART) - top;
    for (const [colour, dx, dy, w, h] of THINGS[kind].boxes) { ctx.fillStyle = colour; ctx.fillRect(px + dx, py + dy, w, h); }
  }

  function drawCat({ cat, x, y: ground, face, pose, step, marks, level = 0, holds }, tick) {
    const y = ground - level / 2, px = Math.round(x * ART) - left, py = Math.round(y * ART) - top;
    ctx.globalAlpha = 0.16; ctx.fillStyle = '#1c1b19';   // a soft shadow on the ground
    ctx.fillRect(px - 6, py + 7, 12, 1); ctx.fillRect(px - 5, py + 8, 10, 1);
    ctx.globalAlpha = 1;
    blit(catImage(cat, poseFrame(pose, step, reduced ? 0 : tick + cat.id % 7)), x - 0.5, y - 0.5, ART, face < 0);  // cats don't blink together
    if (holds) drawThing(holds, x - 0.5 + face * 0.35, y - 0.6);
    if (marks.includes('zzz') && world.cat?.zzz && (reduced || tick % 4 !== 3)) blit(baker.get(world, world.cat.zzz), x - (face < 0 ? 0.85 : 0.15), y - 1.4);
    if (marks.includes('fright')) blit(bakeIcon(ICONS.fright), x - 0.5, y - 1.5);
    if (marks.includes('heart')) blit(bakeIcon(HEART), x - 0.25, y - 1.1, ART / 2);
  }

  function follow(cats, dt) {
    const focus = focusFor(cats, view, tile, held), to = cornerFor(focus, view, tile, world);
    if (!corner || (reduced && held)) corner = to;
    else if (reduced) {
      const free = freeArea(view), hidden = (at, size, from, length) => (at - size / 2) * tile < from || (at + size / 2) * tile > from + length;
      if (hidden(focus.x, focus.w, corner.x + free.x, free.w) || hidden(focus.y, focus.h, corner.y + free.y, free.h)) corner = to;
    } else {
      const k = 1 - Math.exp(-dt / GLIDE_S), near = (a, b) => (Math.abs(b - a) < 1 ? b : a + (b - a) * k);
      corner = { x: near(corner.x, to.x), y: near(corner.y, to.y) };
    }
  }

  return {
    /**
     * @param {{width, height, dpr, zoom, inset:{top, right, bottom, left}, framed?:boolean}} room in CSS pixels; inset is what the paper covers; framed: no larger than the garden
     * @returns {{width, height}} what it takes of that
     */
    resize(room) {
      const size = tileFor(room, world), unit = size / ART, take = (most, tiles) => (room.framed ? Math.min(most, tiles * size / room.dpr) : most), next = { ...room, width: take(room.width, W), height: take(room.height, H) };
      const w = Math.ceil(next.width * next.dpr / unit) + 1, h = Math.ceil(next.height * next.dpr / unit) + 1;   // one more, for moving by less than a pixel
      if (canvas.width !== w || canvas.height !== h || size !== tile) corner = null;   // a new window or scale: no gliding there
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      canvas.style.width = `${w * unit / next.dpr}px`; canvas.style.height = `${h * unit / next.dpr}px`;
      view = next; tile = size;
      return next;
    },
    draw(state, dt) {
      const tick = reduced ? 0 : Math.floor(state.t / FRAME_S), whole = (v) => (reduced ? Math.floor(v) + 0.5 : v);
      const cats = state.cats.map((c) => ({ ...c, x: whole(c.x), y: whole(c.y), level: reduced ? Math.round(c.level ?? 0) : c.level })), still = (v) => (reduced ? Math.round(v) : v);
      if (painted !== tick) { paintGround(tick); painted = tick; }
      follow(cats, dt);
      const unit = tile / ART, x = Math.round(corner.x), y = Math.round(corner.y);
      left = Math.floor(x / unit); top = Math.floor(y / unit);
      canvas.style.transform = `translate(${(left * unit - x) / view.dpr}px, ${(top * unit - y) / view.dpr}px)`;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = activePalette(world).hex[world.background];
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(ground, -left, -top);
      const bodies = [                                   // a kept moment may have an animal whose piece is gone by now
        ...state.creatures.filter((c) => world.byId.has(c.sprite)).map((c) => ({ y: c.y, draw: () => blit(baker.get(world, frameOf(world, world.byId.get(c.sprite), reduced ? 0 : c.frame)), whole(c.x) - 0.5, whole(c.y) - 0.5, ART, c.face < 0) })),
        ...(state.things ?? []).map((t) => ({ y: t.y + (t.level ? 0.5005 : 0.5), draw: () => drawThing(t.kind, still(t.x), still(t.y), still(t.level)) })),
        ...cats.map((c) => ({ y: c.y + 0.001, draw: () => drawCat(c, tick) })),
      ];
      bodies.sort((a, b) => a.y - b.y).forEach((b) => b.draw());
      if (state.light.alpha > 0) {
        ctx.globalAlpha = Math.min(0.35, state.light.alpha); ctx.fillStyle = state.light.tint;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1;
      }
    },
    /** Look at a place, in tiles, and stay there; null follows the cats again. */
    look(at) { held = at; },
    /** Move the view by so many CSS pixels, as a finger does, and stay there. */
    drag(dx, dy) {
      const free = freeArea(view), at = (v, start, size, by) => (v + start + size / 2 - by * view.dpr) / tile;
      held = { x: at(corner.x, free.x, free.w, dx), y: at(corner.y, free.y, free.h, dy) };
      if (dx || dy) corner = cornerFor(focusFor([], view, tile, held), view, tile, world);
    },
    /** What the paper leaves in sight, in tiles. */
    seen() { const free = freeArea(view); return { x: (corner.x + free.x) / tile, y: (corner.y + free.y) / tile, w: free.w / tile, h: free.h / tile }; },
    get tile() { return tile; },
    /** The place in the garden under a point of the window, in tiles. */
    tileAt(clientX, clientY) {
      const r = canvas.getBoundingClientRect(), pixel = r.width / canvas.width;
      return { x: ((clientX - r.left) / pixel + left) / ART, y: ((clientY - r.top) / pixel + top) / ART };
    },
    /** After a change to the look of a cat or to the world. */
    invalidate() { baker.clear(); baked.clear(); painted = null; tops = new Set(bigBlocks(world)); },
  };
}
