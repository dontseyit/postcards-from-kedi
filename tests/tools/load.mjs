// How soon the cat is on screen on a slow phone, and what a frame costs: node tests/tools/load.mjs [runs]. Exit code 1 when
// a limit of the design (section 11, Budgets) is broken.

import { open, sleep } from './browser.mjs';
import { pack } from '../../js/travel/record.js';
import { SAMPLES } from '../samples.js';
import { owning } from './strip.mjs';

const RUNS = Number(process.argv[2]) || 5, SLOW_4G = { rtt: 150, down: 1.6, up: 0.75 }, CPU = 4;
const LIMIT = { cat: 1600, welcome: 3000, files: 40, kb: 120, frame: 5, step: 0.5, code: 200 };
/** Notes when the frame that first holds the drawn garden is on screen, in ms since this page's own start. */
const HOOK = `(() => {
  const draw = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function (...a) {
    if (!window.drawn && this.canvas.matches?.('[data-world]')) { window.drawn = true; requestAnimationFrame(() => setTimeout(() => { window.shown = Date.now(); })); }
    return draw.apply(this, a);
  };
})()`;
/** Notes when the welcome is on screen: its page is there, with its styles, and the paper can be seen. */
const WELCOME = `(() => {
  const look = () => { const paper = document.querySelector('.sheet'), way = document.querySelector('.ways b');
    if (way?.offsetParent && document.querySelector('link[href$="css/pages.css"]')?.sheet && getComputedStyle(paper).visibility === 'visible' && !paper.closest('.away')) setTimeout(() => { window.shown = Date.now(); }); else requestAnimationFrame(look); };
  look();
})()`;
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

const browser = await open(), digits = pack(SAMPLES[1]);
let bad = 0;
const row = (name, value, limit, unit) => { if (!(value <= limit)) bad++; console.log(`${value <= limit ? 'ok  ' : 'FAIL'} ${name}: ${value.toFixed(value < 10 ? 2 : 0)} ${unit} (limit ${limit})`); };

async function load() {
  const runs = [];
  for (let k = 0; k < RUNS; k++) {                    // one after the other: side by side they would slow each other down
    const p = await browser.page({ cpu: CPU, net: SLOW_4G, before: HOOK });
    const start = Date.now();
    await p.go(`${browser.url}#${digits}`);
    const shown = await p.until('window.shown', 20);
    if (!shown) throw new Error(`No cat: ${p.errors.join('\n')}`);
    await sleep(300);
    const all = [...p.requests.values()], first = all[0].from, before = all.filter((r) => r.to && (r.to - first) * 1000 <= shown - start);
    runs.push({ ms: shown - start, files: before.length, kb: before.reduce((sum, r) => sum + r.bytes, 0) / 1024 });
    await p.close();
  }
  return { ms: middle(runs.map((r) => r.ms)), all: runs.map((r) => r.ms), files: middle(runs.map((r) => r.files)), kb: middle(runs.map((r) => r.kb)) };
}

/** A newcomer without a link: from the start to the welcome, which comes with the pages. */
async function welcome() {
  const runs = [];
  for (let k = 0; k < RUNS; k++) {
    const p = await browser.page({ cpu: CPU, net: SLOW_4G, before: WELCOME }), start = Date.now();
    await p.go(browser.url); const shown = await p.until('window.shown', 20);
    if (!shown) throw new Error(`No welcome: ${p.errors.join('\n')}`);
    runs.push(shown - start); await p.close();
  }
  return middle(runs);
}

async function cost() {
  const p = await browser.page({ cpu: CPU });
  await p.go(`${browser.url}#${pack(SAMPLES[2])}`); await p.until(`location.hash === ''`);
  await p.go(`${browser.url}?debug#${digits}`);   // a second guest the same day, and below a kitten: four cats
  await p.until('globalThis.kedi?.sim.state.cats.length === 3');
  const result = await p.evaluate(`(async () => {
    const { mine, guests: [guest] } = kedi.arrival, { kittenOf } = await import('/js/travel/kitten.js'); kedi.sim.join(kittenOf(mine, guest, 400), guest.id);
    const { sim, scene } = kedi, canvas = document.querySelector('[data-world]'), pixel = canvas.getContext('2d');
    const time = (n, fn) => { const from = performance.now(); for (let i = 0; i < n; i++) fn(); return (performance.now() - from) / n; };
    const done = () => pixel.getImageData(0, 0, 1, 1);   // waits until everything drawn so far is really on the canvas
    const step = time(400, () => sim.update(0.1));
    done();
    const { world, things } = kedi.garden, { actors } = world, ids = world.sprites.filter((s) => s.actor === 'creature').map((s) => s.id), wild = world.byId.get(ids[0]), { tags } = wild;
    const bare = world.map.flatMap((id, i) => (id === null && !actors.some((a) => a.y * world.width + a.x === i) ? [i] : [])), at = (i) => ({ x: i % world.width, y: Math.floor(i / world.width) });
    wild.tags = ['walk', 'scary']; world.actors = [actors.find((a) => a.type === 'cat'), ...Array.from({ length: 30 }, (_, k) => ({ type: 'creature', sprite: ids[k % 3 ? 1 : 0], ...at(bare[Math.floor(k * bare.length / 30)]) }))];
    sim.survey(things); const count = sim.state.creatures.length, crowd = time(400, () => sim.update(0.1));   // as many animals as a garden may have, ten of them frightening
    wild.tags = tags; world.actors = actors; sim.survey(things);
    const frame = time(100, () => { sim.update(1 / 60); scene.draw(sim.state, 1 / 60); done(); });
    let frames = 0; const from = performance.now();
    await new Promise((end) => { const count = () => { frames++; if (performance.now() - from < 2000) requestAnimationFrame(count); else end(); }; requestAnimationFrame(count); });
    return { cats: sim.state.cats.length, step, crowd, count, frame, fps: frames / (performance.now() - from) * 1000 };
  })()`);
  await p.close();
  return result;
}

/** From a tap on Send to its code on the screen. */
async function send() {
  const p = await browser.page({ cpu: CPU, before: owning(SAMPLES[4]) }), runs = [];
  await p.go(`${browser.url}?debug`); await p.until(`document.querySelector('link[href$="css/pages.css"]')`); await sleep(1000);
  for (let k = 0; k < RUNS; k++) {
    runs.push(await p.evaluate(`(async () => { const b = [...document.querySelectorAll('[data-words] button')].at(-1), from = performance.now(); b.click(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r))); if (!document.querySelector('.big canvas')) throw new Error('no code'); const ms = performance.now() - from; b.click(); return ms; })()`));
    await sleep(200);
  }
  await p.close();
  return middle(runs);
}

try {
  const now = await load(), hello = await welcome(), c = await cost(), code = await send();
  console.log(`cat on screen, each run: ${now.all.join(' ')} ms`);
  row('cat on screen, slow 4G', now.ms, LIMIT.cat, 'ms');
  row('the welcome on screen, slow 4G', hello, LIMIT.welcome, 'ms');
  row('files before the cat', now.files, LIMIT.files, 'files');
  row('size before the cat', now.kb, LIMIT.kb, 'KB');
  row(`one step with ${c.cats} cats`, c.step, LIMIT.step, 'ms');
  row(`one step with ${c.cats} cats and ${c.count} animals`, c.crowd, LIMIT.step, 'ms');
  row(`one frame with ${c.cats} cats`, c.frame, LIMIT.frame, 'ms');
  row('from a tap on Send to its code', code, LIMIT.code, 'ms');
  console.log(`frames shown: ${c.fps.toFixed(0)} a second`);
} finally { await browser.close(); }
process.exitCode = bad ? 1 : 0;
