// Draws every test cat's code, large and at 250 px wide, and has the Mac's own QR reader read them back:
// node tests/tools/codes.mjs. Also prints the hash of each picture, which tests/next-qr.test.mjs pins.

import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { png, fnv } from './png.mjs';
import { qrPixels, qrScale, QR_LOOKS } from '../../next/js/travel/qrlook.js';
import { codeFor, pack, SITE } from '../../next/js/travel/record.js';
import { catSmall } from '../../next/js/travel/look.js';
import { SAMPLES } from '../../next/js/travel/samples.js';

const SMALL = 250;
fs.mkdirSync('shots', { recursive: true });
const files = [], expected = [];
SAMPLES.forEach((cat, i) => {
  const { w, data } = qrPixels(codeFor(cat), QR_LOOKS[i % QR_LOOKS.length], catSmall(cat)), scale = qrScale(w);
  const at = (x, y) => data.subarray((y * w + x) * 4, (y * w + x) * 4 + 3);
  const shrunk = (X, Y) => {  // the average of the pixels it covers, as a browser shrinks a picture
    const from = (v) => Math.floor((v * w) / SMALL), sum = [0, 0, 0]; let n = 0;
    for (let y = from(Y); y < from(Y + 1); y++) for (let x = from(X); x < from(X + 1); x++, n++) at(x, y).forEach((v, k) => { sum[k] += v; });
    return sum.map((v) => Math.round(v / n));
  };
  const big = `shots/code-${i}.png`, little = `shots/code-${i}-${SMALL}.png`;
  fs.writeFileSync(big, png(w * scale, w * scale, (x, y) => at(Math.floor(x / scale), Math.floor(y / scale))));
  fs.writeFileSync(little, png(SMALL, SMALL, shrunk));
  files.push(big, little);
  expected.push(...Array(2).fill(`${SITE.toUpperCase()}#${pack(cat)}`));
  console.log(`${cat.name}: ${big}, picture hash ${fnv(data)}`);
});
const read = execFileSync('swift', ['tests/tools/read.swift', ...files], { encoding: 'utf8' }).trim().split('\n');
read.forEach((text, i) => { if (text !== expected[i]) console.log(`${files[i]}: read ${text}`); });
console.log(`read ${read.filter((text, i) => text === expected[i]).length} of ${files.length}`);
