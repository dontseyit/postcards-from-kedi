// Opens the new page in a real browser and checks a visit from start to end: node tests/tools/page.mjs. Pictures go to shots/.

import fs from 'node:fs';
import { open, sleep } from './browser.mjs';
import { pack, linkFor } from '../../next/js/travel/record.js';
import { SAMPLES } from '../../next/js/travel/samples.js';

const SIZES = [[390, 844, 3], [360, 640, 3], [1440, 900, 1], [852, 340, 3]];   // the last: a phone held sideways, under a browser's bars
const NO_STORAGE = `Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };`;
const FULL_LATER = `try { if (localStorage.getItem('full')) { ${NO_STORAGE} } } catch {}`;
const FAULT = `{ const draw = CanvasRenderingContext2D.prototype.drawImage; let n = 0;
  CanvasRenderingContext2D.prototype.drawImage = function (...a) { if (this.canvas.isConnected && ++n === FAULT_AT) throw new Error('one bad frame'); return draw.apply(this, a); }; }`;
const NOT_KEPT = "This browser won't keep your cat after you leave.";
const READY = `globalThis.kedi && document.querySelector('[data-name]').textContent`;
const IDS = 'kedi.sim.state.cats.map((c) => c.cat.id).join()', BUTTON = `document.querySelector('[data-act] button')?.textContent`;
const LOG = `[...document.querySelectorAll('[data-log] span')].map((s) => s.textContent).join(' / ')`;

const browser = await open(), next = `${browser.url}next/?debug`;
let bad = 0;
const check = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: ${more}`}`); };
fs.mkdirSync('shots', { recursive: true });

/** The whole visit of one cat at one size. */
async function visit(cat, [width, height, dpr]) {
  const p = await browser.page({ width, height, dpr }), at = `${cat.name} at ${width}×${height}`;
  await p.go(`${next}#${pack(cat)}`);
  const name = await p.until(READY);
  check(`${at}: the visitor's name is on the strip`, name === cat.name, name);
  check(`${at}: the address is clean`, await p.until(`location.hash === '' && location.pathname === '/next/'`, 3), await p.evaluate('location.href'));
  const ids = await p.evaluate(IDS);
  await sleep(1200);
  await p.shot(`shots/next-${SAMPLES.indexOf(cat)}-${width}.png`);
  await p.reload(); await p.until(READY);
  check(`${at}: the same two after a reload`, ids.split(',').length === 2 && ids === await p.evaluate(IDS), ids);
  check(`${at}: "Keep this kitten" within 15 s`, await p.until(`${BUTTON} === 'Keep this kitten'`, 15), await p.evaluate(LOG));
  await sleep(400);
  await p.shot(`shots/next-${SAMPLES.indexOf(cat)}-${width}-met.png`);
  const free = await p.evaluate(`(() => { const r = document.querySelector('[data-strip]').getBoundingClientRect(); return r.top > 0 ? [innerWidth, r.top] : [r.left, innerHeight]; })()`);
  check(`${at}: room for two cats three tiles apart`, Math.min(...free) >= 4 * 48, free.join(' × '));
  await p.press('Tab'); await p.press('Enter');
  check(`${at}: kept with the keyboard`, await p.until(`!${BUTTON} && ${LOG}.includes('Kept')`, 3), await p.evaluate(LOG));
  await sleep(300);
  await p.shot(`shots/next-${SAMPLES.indexOf(cat)}-${width}-kept.png`);
  await p.reload(); await p.until(READY);
  check(`${at}: an owned cat after a reload`, await p.evaluate('kedi.arrival.owner') && ids === await p.evaluate(IDS));
  check(`${at}: no page error`, !p.errors.length, p.errors.join('\n'));
  await p.close();
}

async function longName() {
  await Promise.all(SIZES.map(async ([width, height, dpr]) => {
    const p = await browser.page({ width, height, dpr });
    await p.go(`${next}#${pack({ ...SAMPLES[1], name: 'WWWWWWWWWWWW' })}`); await p.until(READY); await p.until(BUTTON, 15);
    const over = await p.evaluate(`(() => { const s = document.querySelector('.strip').getBoundingClientRect(), t = document.querySelector('[data-clock]').getBoundingClientRect(); return [document.documentElement.scrollWidth - innerWidth, document.querySelector('.paper').scrollWidth - document.querySelector('.paper').clientWidth, Math.max(0, t.right - s.right), Math.max(0, -s.left)]; })()`);
    check(`a long name at ${width}px does not widen the page`, over.every((v) => v <= 0), over.join());
    await p.shot(`shots/next-long-${width}.png`);
    await p.evaluate(`(() => { const log = document.querySelector('[data-log]'); for (let i = 0; i < 12; i++) log.append(log.lastElementChild.cloneNode(true)); })()`);
    const below = await p.evaluate(`document.querySelector('[data-act] button').getBoundingClientRect().bottom - innerHeight`);
    check(`a full strip at ${width}px keeps its button in the window`, below <= 0, below);
    await p.close();
  }));
}

async function blocked() {
  const p = await browser.page({ before: NO_STORAGE }), digits = pack(SAMPLES[1]);
  await p.go(`${next}#${digits}`); await p.until(READY); await sleep(300);
  check('blocked storage: both cats', (await p.evaluate(IDS)).split(',').length === 2);
  check('blocked storage: it says so', (await p.evaluate(LOG)).includes(NOT_KEPT), await p.evaluate(LOG));
  check('blocked storage: the link stays in the address', (await p.evaluate('location.hash')) === `#${digits}`);
  await p.until(BUTTON, 15); await p.evaluate(`document.querySelector('[data-act] button').click()`);
  check('blocked storage: the button stays', (await p.evaluate(BUTTON)) === 'Keep this kitten');
  check('blocked storage: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

async function fullLater() {
  const p = await browser.page({ before: FULL_LATER });
  await p.go(next); await p.until(BUTTON); await p.evaluate(`document.querySelector('[data-act] button').click()`);
  await p.until(`${LOG}.includes('Kept')`, 3); await p.evaluate(`localStorage.setItem('full', '1')`);
  await p.go(`${next}#${pack(SAMPLES[1])}`);
  check('an owner with full storage: the visitor comes', await p.until(`${READY} === '${SAMPLES[1].name}'`, 5) && await p.evaluate('kedi.arrival.owner && !kedi.arrival.saved'), await p.evaluate(LOG));
  check('an owner with full storage: not told their cat is lost', !(await p.evaluate(LOG)).includes(NOT_KEPT), await p.evaluate(LOG));
  await p.close();
}

/** One failed drawing, on the very first frame or later, must not stop the garden. */
async function badFrame(n) {
  const p = await browser.page({ before: FAULT.replace('FAULT_AT', n) });
  await p.go(`${next}#${pack(SAMPLES[1])}`);
  check(`a bad frame (drawing ${n}): the visit goes on`, await p.until(`${BUTTON} === 'Keep this kitten' && document.querySelector('link[href="css/fonts.css"]')`, 15), p.errors.join('\n'));
  check(`a bad frame (drawing ${n}): it is reported once`, p.errors.length === 1 && p.errors[0].includes('one bad frame'), p.errors.join('\n'));
  await p.close();
}

async function still() {
  const p = await browser.page({ reduced: true });
  await p.go(`${next}#${pack(SAMPLES[2])}`); await p.until(READY); await p.until(BUTTON, 15);
  const styles = await p.evaluate(`['[data-log] li', '[data-act] button'].map((q) => getComputedStyle(document.querySelector(q))).map((c) => c.animationName + ' ' + c.transitionDuration).join()`);
  check('reduced motion: nothing on the strip moves', styles === 'none 0s,none 0s', styles);
  check('reduced motion: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

async function others() {
  const p = await browser.page();
  await p.go(`${next}#${pack(SAMPLES[0]).slice(0, 50)}`); await p.until(READY);
  check('a cut link: a kitten and a line', (await p.evaluate(LOG)).includes('This code could not be read.') && (await p.evaluate(IDS)).split(',').length === 1, await p.evaluate(LOG));
  check('a cut link: the kitten can be kept at once', (await p.evaluate(BUTTON)) === 'Keep this kitten');
  await p.evaluate(`location.hash = '${pack(SAMPLES[4])}'`);
  check('another link in the same tab opens', await p.until(`${READY} === '${SAMPLES[4].name}'`, 5), await p.evaluate(LOG).catch(String));
  check('links in one tab: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

async function root() {
  const [cat, plain] = await Promise.all([browser.page(), browser.page()]);
  await cat.go(`${browser.url}#${pack(SAMPLES[1])}`);
  check('a cat link at the root ends at /next/', await cat.until(`location.pathname === '/next/' && document.querySelector('[data-name]')?.textContent === '${SAMPLES[1].name}'`));
  await plain.go(browser.url);
  check('the root alone opens the live game', await plain.until(`location.pathname === '/' && document.body.dataset.mode === 'play'`), await plain.evaluate('location.href'));
  await plain.evaluate(`location.hash = '${pack(SAMPLES[2])}'`);
  check('a cat link pasted over the live game ends at /next/', await plain.until(`location.pathname === '/next/' && document.querySelector('[data-name]')?.textContent === '${SAMPLES[2].name}'`, 5), await plain.evaluate('location.href'));
  check('the root: no page error', !cat.errors.length && !plain.errors.length, [...cat.errors, ...plain.errors].join('\n'));
  await cat.close(); await plain.close();
}

async function codes() {
  const p = await browser.page({ width: 1440, height: 900, dpr: 1 });
  await p.go(`${browser.url}next/codes.html`);
  check('the page with the codes', (await p.until(`document.querySelectorAll('[data-code]').length`)) === SAMPLES.length);
  check('its links are the cats\' own, at this address', (await p.evaluate(`[...document.querySelectorAll('.cat a')].map((a) => a.href).join()`)) === SAMPLES.map((cat) => linkFor(cat, browser.url)).join());
  check('its codes open the address it is served from', (await p.evaluate(`document.querySelector('[data-site]').textContent`)).includes(browser.url));
  await sleep(500); await p.shot('shots/next-codes.png');
  check('the codes: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

try {
  await Promise.all([visit(SAMPLES[0], SIZES[0]), visit(SAMPLES[1], SIZES[0]), visit(SAMPLES[2], SIZES[1]), visit(SAMPLES[3], SIZES[2]), visit(SAMPLES[4], SIZES[2]), visit(SAMPLES[1], SIZES[3]), longName(), blocked(), fullLater(), badFrame(1), badFrame(200), still(), others(), root(), codes()]);
} finally { await browser.close(); }
console.log(bad ? `${bad} failed` : 'all good');
process.exitCode = bad ? 1 : 0;
