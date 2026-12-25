// How large the garden is drawn and what part of it shows. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { tileFor, focusFor, cornerFor } from '../js/render/scene.js';

const SMALL = { width: 20, height: 20 }, LARGE = { width: 64, height: 64 }, BARE = { top: 0, right: 0, bottom: 0, left: 0 };
const STRIP = { ...BARE, bottom: 200 }, SIDE = { ...BARE, right: 312 };   // as the page has them: upright, and held sideways
/** What shows in the area the strip leaves free, in tiles. */
function shown(focus, view, tile, world) {
  const { x, y } = cornerFor(focus, view, tile, world), { width, height, dpr, inset } = view;
  return { left: (x + inset.left * dpr) / tile, right: (x + (width - inset.right) * dpr) / tile, top: (y + inset.top * dpr) / tile, bottom: (y + (height - inset.bottom) * dpr) / tile };
}

export default [
  ['tiles are whole multiples of 16 device px', () => {
    const all = (width, height, dpr) => ['far', 'home', 'near', 'arrival'].map((zoom) => tileFor({ width, height, dpr, zoom }, SMALL));
    assert.deepEqual(all(390, 844, 3), [48, 96, 144, 144]);
    assert.deepEqual(all(412, 915, 2.625), [48, 80, 128, 128]);
  }],
  ['closer on arrival, but not in a frame; and there all of the garden shows if it can', () => {
    const css = (width, height, dpr, framed, world = SMALL) => ['home', 'near', 'arrival'].map((zoom) => tileFor({ width, height, dpr, zoom, framed }, world) / dpr);
    for (const [width, height, dpr] of [[390, 844, 3], [320, 568, 2], [956, 440, 3], [1440, 900, 1]]) assert.deepEqual(css(width, height, dpr, false), [32, 48, 48], `${width}×${height}`);
    for (const [width, height, dpr] of [[912, 720, 1], [640, 640, 2], [2000, 1300, 3]]) assert.deepEqual(css(width, height, dpr, true), [32, 48, 32], `room for 20 × 20: ${width}×${height}`);
    assert.deepEqual(css(912, 600, 2, true), [24, 48, 24], 'a lower window, on a screen that can draw three pixels for two');
    assert.deepEqual([css(912, 600, 1, true), css(912, 400, 2, true), css(912, 720, 2, true, LARGE)], [[32, 48, 32], [32, 48, 32], [32, 48, 32]], 'no smaller when that would not help: then a part of it shows');
  }],
  ['looking somewhere else stays inside the garden', () => {
    const cats = [{ x: 3.5, y: 3.5 }];
    for (const zoom of ['far', 'home', 'near']) for (const world of [SMALL, LARGE]) for (const at of [{ x: -9, y: 99 }, { x: 0, y: 0 }, { x: 19, y: 10 }]) {
      const view = { width: 390, height: 844, dpr: 3, inset: STRIP }, tile = tileFor({ ...view, zoom }, world), focus = focusFor(cats, view, tile, at), s = shown(focus, view, tile, world);
      if (world.width * tile >= 390 * 3) assert.ok(s.left >= -0.01 && s.right <= world.width + 0.01, JSON.stringify(s));
      if (world.height * tile >= 644 * 3) assert.ok(s.top >= -0.01 && s.bottom <= world.height + 0.01, JSON.stringify(s));
      assert.deepEqual([focus.x, focus.y], [at.x, at.y]);
      assert.deepEqual(focusFor(cats, view, tile, null), focusFor(cats, view, tile), 'back to the cats');
    }
  }],
  ['the view stays inside the world', () => {
    for (const inset of [BARE, STRIP]) for (const x of [0.5, 19.5]) for (const y of [0.5, 19.5]) {
      const view = { width: 390, height: 844, dpr: 3, inset }, s = shown({ x, y }, view, 144, SMALL);
      assert.ok(s.left >= 0 && s.top >= 0 && s.right <= 20 && s.bottom <= 20, `${x},${y}: ${JSON.stringify(s)}`);
      assert.ok(s.left < x && x < s.right && s.top < y && y < s.bottom, `${x},${y} is in sight`);
    }
  }],
  ['a small world sits in the middle', () => {
    for (const inset of [BARE, STRIP, { ...BARE, left: 360 }]) {
      const s = shown({ x: 3, y: 3 }, { width: 1440, height: 900, dpr: 1, inset }, 48, SMALL);
      assert.ok(s.left < 0 && Math.abs(-s.left - (s.right - 20)) < 0.05, JSON.stringify(s));
    }
  }],
  ['turning the phone keeps both cats in sight', () => {
    for (const [width, height, inset] of [[390, 844, STRIP], [852, 340, SIDE], [667, 331, SIDE], [360, 640, STRIP]]) for (const zoom of ['home', 'arrival']) for (const [x, y] of [[0.5, 0.5], [16.5, 0.5], [8.5, 9.5], [0.5, 16.5], [16.5, 16.5]]) {
      const view = { width, height, dpr: 3, inset }, tile = tileFor({ ...view, zoom }, SMALL), cats = [{ x, y }, { x: x + 3, y: y + 3 }];
      const s = shown(focusFor(cats, view, tile), view, tile, SMALL);
      cats.forEach((c) => assert.ok(s.left <= c.x - 0.5 && s.right >= c.x + 0.5 && s.top <= c.y - 0.5 && s.bottom >= c.y + 0.5, `${width}×${height} ${zoom}, cat at ${c.x},${c.y}: ${JSON.stringify(s)}`));
    }
  }],
  ['when the cats are too far apart, mine stays in sight', () => {
    const view = { width: 390, height: 844, dpr: 3, inset: STRIP }, mine = { x: 2.5, y: 3.5 };
    const s = shown(focusFor([mine, { x: 17.5, y: 17.5 }], view, 144), view, 144, SMALL);
    assert.ok(s.left <= 2 && s.right >= 3 && s.top <= 3 && s.bottom >= 4, JSON.stringify(s));
  }],
];
