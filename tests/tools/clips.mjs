// Films the first 30 seconds of five visits, to ask people what kind of cat they see: node tests/tools/clips.mjs writes
// shots/clips/a.mp4 to e.mp4. The visitors look the same, in the same garden with the same kitten and the same luck; one
// trait at the end of its scale is all that sets each apart. The answers are printed here and are not in the pictures.
// Needs ffmpeg.

import fs from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { open } from './browser.mjs';

const CLIPS = { a: ['bossy', 7], b: ['curious', 7], c: ['bold', 0], d: ['lively', 7], e: ['friendly', 7] };
const SECONDS = 30, FPS = 30, BATCH = 60, SEED = 1, DIR = 'shots/clips';

if (spawnSync('ffmpeg', ['-version']).error) { console.error('This needs ffmpeg: brew install ffmpeg'); process.exit(1); }

/** Runs in the page: sets up one visit and gives `film(n)`, the next n frames as PNG. Drawn as the game draws it, on a phone's scale. */
const STAGE = async ([trait, value], fps, seed) => {
  const [{ createSim }, { createScene }, { newborn }, { SAMPLES }, { dayOf }, { default: STARTERS }, { fromJSON }, { mulberry32 }] = await Promise.all([
    '/next/js/sim/sim.js', '/next/js/render/scene.js', '/next/js/travel/newborn.js', '/next/js/travel/samples.js', '/next/js/travel/record.js',
    '/js/content/starters.js', '/js/world/format.js', '/js/core/rng.js'].map((file) => import(file)));
  const noon = new Date(2026, 11, 24, 13).getTime(), day = dayOf(noon), random = mulberry32(seed), world = fromJSON(STARTERS[0]);
  const visitor = { ...SAMPLES[2], habit: 0, traits: { curious: 4, lively: 4, bold: 4, friendly: 4, bossy: 4, [trait]: value } };
  const kitten = { ...newborn(mulberry32(seed), day), traits: { curious: 4, lively: 4, bold: 4, friendly: 4, bossy: 4 }, habit: 0 };
  const sim = createSim(world, [{ cat: kitten, role: 'mine' }, { cat: visitor, role: 'guest' }], { now: () => noon, random });
  const canvas = document.createElement('canvas'), scene = createScene(canvas, world, { day, reduced: false }), dpr = 2;
  scene.resize({ width: 360, height: 480, dpr, zoom: 'arrival', inset: { top: 0, right: 0, bottom: 0, left: 0 } });
  const picture = Object.assign(document.createElement('canvas'), { width: 720, height: 960 }), g = picture.getContext('2d');
  g.imageSmoothingEnabled = false;
  globalThis.film = (n) => Array.from({ length: n }, () => {
    sim.update(1 / fps);
    const { state } = sim;
    scene.draw({ ...state, cats: [...state.cats].reverse() }, 1 / fps);   // the visitor first: it is the one to keep in sight
    const [x, y] = canvas.style.transform.match(/-?[\d.]+(?=px)/g).map((v) => v * dpr);
    g.drawImage(canvas, x, y, parseFloat(canvas.style.width) * dpr, parseFloat(canvas.style.height) * dpr);
    return picture.toDataURL().split(',')[1];
  });
};

const browser = await open();
fs.mkdirSync(DIR, { recursive: true });
try {
  await Promise.all(Object.entries(CLIPS).map(async ([name, nature]) => {
    const p = await browser.page({ width: 720, height: 960, dpr: 1 }), file = `${DIR}/${name}.mp4`;
    await p.go(`${browser.url}next/codes.html`); await p.until(`document.querySelectorAll('[data-code]').length`);   // any light page of the site
    await p.evaluate(`(${STAGE})(${JSON.stringify(nature)}, ${FPS}, ${SEED})`);
    const film = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let k = 0; k < SECONDS * FPS; k += BATCH) for (const frame of await p.evaluate(`film(${BATCH})`)) if (!film.stdin.write(Buffer.from(frame, 'base64'))) await once(film.stdin, 'drain');
    film.stdin.end();
    const [code] = await once(film, 'close');
    if (code || p.errors.length) throw new Error(`${file}: ${p.errors.join('\n') || `ffmpeg stopped with ${code}`}`);
    await p.close();
  }));
} finally { await browser.close(); }
Object.entries(CLIPS).forEach(([name, [trait, value]]) => console.log(`${DIR}/${name}.mp4  ${(fs.statSync(`${DIR}/${name}.mp4`).size / 1e6).toFixed(1)} MB  ${trait === 'bold' ? 'shy' : trait} (${trait} ${value})`));
