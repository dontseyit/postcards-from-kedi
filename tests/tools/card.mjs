// Draws card.png, the picture a chat shows for a link to the game: node tests/tools/card.mjs. Two of the sample cats as they
// meet, in the garden of the game, and the name on paper below. The same picture every time.

import fs from 'node:fs';
import { open } from './browser.mjs';
import { SAMPLES } from '../../next/js/travel/samples.js';

const FILE = 'card.png';

/** Runs in the page. */
const DRAW = async (cats) => {
  const [{ createSim }, { createScene }, { thingsOf }, { dayOf }, { default: STARTERS }, { fromJSON }, { mulberry32 }] = await Promise.all([
    '/next/js/sim/sim.js', '/next/js/render/scene.js', '/next/js/mind/things.js', '/next/js/travel/record.js', '/js/content/starters.js', '/js/world/format.js', '/js/core/rng.js'].map((path) => import(path)));
  const W = 1200, H = 630, TOP = 430, TOOTH = 12, EDGE = 72, dpr = 2, noon = new Date(2026, 11, 24, 13).getTime(), world = fromJSON(STARTERS[0]);
  const sim = createSim(world, cats.map((cat, i) => ({ cat, role: i ? 'guest' : 'mine' })), { now: () => noon, random: mulberry32(1), things: thingsOf(0), meeting: 3 });
  let met = false; sim.on('met', () => { met = true; });
  for (let i = 0; i < 1200 && !met; i++) sim.update(1 / 30);
  const garden = document.createElement('canvas'), scene = createScene(garden, world, { day: dayOf(noon), reduced: false });
  scene.resize({ width: W / dpr, height: (TOP + TOOTH) / dpr, dpr, zoom: 'arrival', inset: { top: 0, right: 0, bottom: TOOTH / dpr, left: 0 } });
  const [a, b] = sim.state.cats;
  scene.look({ x: (a.x + b.x) / 2, y: a.y - 1 });   // a little up, so that the hut is in it
  scene.draw(sim.state, 0);     // 96 pixels a tile: at 48 the cats are specks in a chat, at 144 there is no garden

  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/next/css/fonts.css' }));
  const NAME = '900 84px Doto', TEXT = '400 32px "DM Mono"';
  while (![...document.fonts].length) await new Promise((r) => { setTimeout(r, 20); });
  await Promise.all([document.fonts.load(NAME), document.fonts.load(TEXT)]);
  const card = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = card.getContext('2d'), { e, f } = new DOMMatrix(garden.style.transform), px = (css) => parseFloat(css) * dpr;
  g.imageSmoothingEnabled = false;
  g.drawImage(garden, e * dpr, f * dpr, px(garden.style.width), px(garden.style.height));
  g.fillStyle = '#fbfbf8'; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += TOOTH) g.lineTo(x, TOP + ((x / TOOTH) % 2 ? 0 : TOOTH));
  g.lineTo(W, H); g.fill();
  g.fillStyle = '#1d1d1b';
  g.font = NAME; g.fillText('Postcards from Kedi', EDGE, TOP + 102);
  g.font = TEXT; g.fillText('Scan my code, and my cat visits your world.', EDGE, TOP + 156);
  return card.toDataURL('image/png').split(',')[1];
};

const browser = await open();
try {
  const p = await browser.page({ width: 1200, height: 630, dpr: 1 });
  await p.go(`${browser.url}next/codes.html`); await p.until(`document.querySelector('[data-code]')`);   // any light page of the site
  fs.writeFileSync(FILE, Buffer.from(await p.evaluate(`(${DRAW})(${JSON.stringify([SAMPLES[0], SAMPLES[2]])})`), 'base64'));
  if (p.errors.length) throw new Error(p.errors.join('\n'));
} finally { await browser.close(); }
console.log(`${FILE}  ${(fs.statSync(FILE).size / 1024).toFixed(0)} KB`);
