// Contact sheets for looking at the cats: node tests/tools/cats.mjs writes shots/cats.png (the test cats in every frame,
// grown and as kittens), shots/coats.png (every coat in each pattern that suits it), shots/patterns.png (every pattern in
// three coats) and shots/wear.png (everything a cat can wear, in every frame).

import fs from 'node:fs';
import { png, rgb } from './png.mjs';
import { FRAMES, catKeys, catHex } from '../../next/js/travel/look.js';
import { COATS, PATTERNS, ACCESSORIES } from '../../next/js/travel/tables.js';
import { SAMPLES } from '../../next/js/travel/samples.js';

const SCALE = 4, CELL = 18, GROUND = rgb('#d1b187');
function sheet(file, cols, cells) {
  const drawn = cells.map(({ cat, frame, kitten }) => { const hex = catHex(cat); return catKeys(cat, frame, kitten).map((k) => k && rgb(hex[k])); });
  fs.writeFileSync(file, png(cols * CELL * SCALE, Math.ceil(cells.length / cols) * CELL * SCALE, (X, Y) => {
    const x = Math.floor(X / SCALE), y = Math.floor(Y / SCALE), px = x % CELL - 1, py = y % CELL - 1, cell = drawn[Math.floor(y / CELL) * cols + Math.floor(x / CELL)];
    return (px >= 0 && py >= 0 && px < 16 && py < 16 && cell?.[py * 16 + px]) || GROUND;
  }));
  console.log(file);
}

fs.mkdirSync('shots', { recursive: true });
sheet('shots/cats.png', FRAMES.length, SAMPLES.flatMap((cat) => [false, true].flatMap((kitten) => FRAMES.map((frame) => ({ cat, frame, kitten })))));
sheet('shots/coats.png', 12, COATS.flatMap((c) => c.patterns.map((pattern) => ({ cat: { ...SAMPLES[0], ...c, pattern }, frame: 'sit' }))));
const coat = (name) => ({ ...SAMPLES[0], ...COATS.find((c) => c.name === name) });
sheet('shots/patterns.png', 15, PATTERNS.flatMap((_, pattern) => ['Ginger', 'Calico', 'Grey'].flatMap((name) => ['sit', 'walk0', 'sleep', 'loaf', 'roll'].map((frame) => ({ cat: { ...coat(name), pattern }, frame })))));
sheet('shots/wear.png', FRAMES.length, ACCESSORIES.flatMap((_, accessory) => FRAMES.map((frame) => ({ cat: { ...coat(accessory % 2 ? 'Cream' : 'Grey'), pattern: 0, accessory, accessoryColour: 42 }, frame }))));
