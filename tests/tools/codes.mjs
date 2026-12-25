// Draws every test cat's code, and ten cats with any look and a long name, as a visit and as a passport on its black card,
// large and at 250 px wide, and has the Mac's own QR reader read them back: node tests/tools/codes.mjs. The same ten cats
// also send the picture of a meeting, at 1080 px, and as messengers make it: at 540 px as a bad JPEG and at 360 px. Prints
// the hash of each test cat's code too, which tests/next-qr.test.mjs pins.

import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { png, fnv } from './png.mjs';
import { open } from './browser.mjs';
import { qrPixels, QR_LOOKS } from '../../next/js/travel/qrlook.js';
import { codeFor, pack, SITE, PASSPORT } from '../../next/js/travel/record.js';
import { catSmall } from '../../next/js/travel/look.js';
import { PATTERNS, ACCESSORIES } from '../../next/js/travel/tables.js';
import { SAMPLES } from '../../next/js/travel/samples.js';
import { mulberry32 } from '../../js/core/rng.js';

const SMALL = 250, EDGE = 72, INK = [29, 29, 27];
fs.mkdirSync('shots', { recursive: true });
const files = [], expected = [], any = [];
/** Two pictures of a drawing `w` by `h` pixels: `scale` times as large, and SMALL px wide. */
function pictures(name, text, w, h, at, scale) {
  const small = (X, Y) => {  // the average of the pixels it covers, as a browser shrinks a picture
    const from = (v) => Math.floor((v * w) / SMALL), sum = [0, 0, 0]; let n = 0;
    for (let y = from(Y); y < from(Y + 1); y++) for (let x = from(X); x < from(X + 1); x++, n++) { const c = at(x, y); for (let k = 0; k < 3; k++) sum[k] += c[k]; }
    return sum.map((v) => Math.round(v / n));
  };
  fs.writeFileSync(`shots/${name}.png`, png(w * scale, h * scale, (x, y) => at(Math.floor(x / scale), Math.floor(y / scale))));
  fs.writeFileSync(`shots/${name}-${SMALL}.png`, png(SMALL, Math.floor((h * SMALL) / w), small));
  files.push(`shots/${name}.png`, `shots/${name}-${SMALL}.png`); expected.push(text, text);
}
const drawing = (cat, options) => { const { w, data } = qrPixels(codeFor(cat, options), QR_LOOKS[cat.style], catSmall(cat)); return { w, data, at: (x, y) => data.subarray((y * w + x) * 4, (y * w + x) * 4 + 3) }; };

SAMPLES.forEach((cat, i) => {
  const { w, data, at } = drawing(cat);
  pictures(`code-${i}`, `${SITE.toUpperCase()}#${pack(cat)}`, w, w, at, [8, 4, 2, 1].find((f) => w * f <= 4096));   // as big as a phone's canvas goes
  console.log(`${cat.name}: shots/code-${i}.png, picture hash ${fnv(data)}`);
});

/** Any look at all, also the ugly ones, with a name that fills the record. */
const rnd = mulberry32(2026), below = (n) => Math.floor(rnd() * n), life = { bond: 100, gifts: [1023, 7, 512, 1023, 99, 1] };
for (let i = 0; i < 10; i++) {
  const cat = { ...SAMPLES[4], id: below(2 ** 32), name: ['ğğğğğğğğğğğğ', 'Pamuk Prenses', '猫猫猫猫猫猫猫猫', 'WWWWWWWWWWWW', '🐈‍⬛🐈‍⬛'][i % 5].slice(0, 12), coat: below(64), markings: below(64), light: below(64), outline: below(64), pattern: below(PATTERNS.length),
    parts: Array.from({ length: 10 }, () => below(4)), accessory: below(ACCESSORIES.length), accessoryColour: below(64), style: i % 3, mark: { pixels: Array.from({ length: 36 }, () => below(2)).join(''), colour: below(4), place: below(4) } };
  any.push(cat);
  const visit = drawing(cat), pass = drawing(cat, { kind: PASSPORT, life }), top = 95, edge = EDGE / 2;   // the card at half size, one pixel to a pixel of its code
  pictures(`any-${i}`, `${SITE.toUpperCase()}#${pack(cat)}`, visit.w, visit.w, visit.at, 2);
  pictures(`any-${i}-passport`, `${SITE.toUpperCase()}#${pack(cat, PASSPORT, life)}`, pass.w + 2 * edge, pass.w + 197, (x, y) => (x >= edge && x < edge + pass.w && y >= top && y < top + pass.w ? pass.at(x - edge, y - top) : INK), 2);
}

const browser = await open();
try {
  const page = await browser.page({ width: 400, height: 300, dpr: 1 });
  await page.go(`${browser.url}next/codes.html`); await page.until(`document.readyState === 'complete'`);
  const made = await page.evaluate(`(async () => {
    const [{ picture }, { codeCanvas }, { createSim }, { thingsOf }, { default: STARTERS }, { fromJSON }] = await Promise.all(['/next/js/render/picture.js', '/next/js/ui/kit.js', '/next/js/sim/sim.js', '/next/js/mind/things.js', '/js/content/starters.js', '/js/world/format.js'].map((f) => import(f)));
    const text = async (blob) => (await new Promise((done) => { const r = new FileReader(); r.onload = () => done(r.result); r.readAsDataURL(blob); })).split(',')[1];
    return Promise.all(${JSON.stringify(any)}.map(async (cat, i, all) => {
      const world = fromJSON(STARTERS[i % 3]), other = all[(i + 1) % all.length], sim = createSim(world, [{ cat, role: 'mine' }, { cat: other, role: 'guest' }], { things: thingsOf(i % 3), now: () => new Date(2026, 11, 24, i < 5 ? 13 : 23).getTime() });
      let state = null; sim.on('moment', (s) => { state = s; });
      for (let k = 0; k < 300 && !state; k++) sim.update(0.1);
      const blob = await picture({ world, state, cat, other, day: 357, date: new Date(2026, 11, 24), code: codeCanvas({ cat }, { site: '${SITE}' }), site: '${SITE}' }), image = await createImageBitmap(blob);
      const smaller = (width, type, quality) => { const c = new OffscreenCanvas(width, width * image.height / image.width), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, c.width, c.height); return c.convertToBlob({ type, quality }); };
      return [[image.width, image.height], await text(blob), await text(await smaller(540, 'image/jpeg', 0.4)), await text(await smaller(360, 'image/png'))];
    }));
  })()`);
  made.forEach(([size, ...pictures], i) => {
    if (size.join() !== '1080,1350') throw new Error(`the picture is ${size}`);
    ['1080.png', '540.jpg', '360.png'].forEach((name, k) => { fs.writeFileSync(`shots/picture-${i}-${name}`, Buffer.from(pictures[k], 'base64')); files.push(`shots/picture-${i}-${name}`); expected.push(`${SITE.toUpperCase()}#${pack(any[i])}`); });
  });
} finally { await browser.close(); }

const read = execFileSync('swift', ['tests/tools/read.swift', ...files], { encoding: 'utf8' }).trim().split('\n');
read.forEach((text, i) => { if (text !== expected[i]) console.log(`${files[i]}: read ${text}`); });
const good = read.filter((text, i) => text === expected[i]).length;
console.log(`read ${good} of ${files.length}`);
process.exitCode = good === files.length ? 0 : 1;
