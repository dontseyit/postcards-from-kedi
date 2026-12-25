// Opens the page in a real browser and checks a visit from start to end: node tests/tools/page.mjs, or one part of it:
// node tests/tools/page.mjs today. Pictures go to shots/.

import fs from 'node:fs';
import { open, sleep } from './browser.mjs';
import { pack, unpack, linkFor, PASSPORT } from '../../js/travel/record.js';
import { SAMPLES } from '../samples.js';
import { READY, BUTTON, LOG, PAGE, STATUS, WORDS, FOCUS, NOT_KEPT, NO_STORAGE, owning, checks } from './strip.mjs';

const SIZES = [[390, 844, 3], [360, 640, 3], [1440, 900, 1], [852, 340, 3]];   // the last: a phone held sideways, under a browser's bars
const FULL_LATER = `try { if (localStorage.getItem('full')) { ${NO_STORAGE} } } catch {}`;
const FAULT = `{ const draw = CanvasRenderingContext2D.prototype.drawImage; let n = 0;
  CanvasRenderingContext2D.prototype.drawImage = function (...a) { if (this.canvas.isConnected && ++n === FAULT_AT) throw new Error('one bad frame'); return draw.apply(this, a); }; }`;
const IDS = 'kedi.sim.state.cats.map((c) => c.cat.id).join()';


const browser = await open(), next = `${browser.url}?debug`;
const { check, end } = checks();
fs.mkdirSync('shots', { recursive: true });

/** The whole visit of one cat at one size. */
async function visit(cat, [width, height, dpr]) {
  const p = await browser.page({ width, height, dpr }), at = `${cat.name} at ${width}×${height}`;
  await p.go(`${next}#${pack(cat)}`);
  const name = await p.until(READY);
  check(`${at}: the visitor's name is on the strip`, name === cat.name, name);
  check(`${at}: the address is clean`, await p.until(`location.hash === '' && location.pathname === '/'`, 3), await p.evaluate('location.href'));
  const ids = await p.evaluate(IDS);
  await sleep(1200);
  await p.shot(`shots/page-${SAMPLES.indexOf(cat)}-${width}.png`);
  await p.reload(); await p.until(READY);
  check(`${at}: the same two after a reload`, ids.split(',').length === 2 && ids === await p.evaluate(IDS), ids);
  check(`${at}: "Make it your cat" within 15 s`, await p.until(`${BUTTON} === 'Make it your cat'`, 15), await p.evaluate(LOG));
  await sleep(400);
  await p.shot(`shots/page-${SAMPLES.indexOf(cat)}-${width}-met.png`);
  const free = await p.evaluate(`(() => { const r = document.querySelector('[data-strip]').getBoundingClientRect(); return r.top > 0 ? [innerWidth, r.top] : [r.left, innerHeight]; })()`);
  check(`${at}: room for two cats three tiles apart`, Math.min(...free) >= 4 * 48, free.join(' × '));
  for (let k = 0; k < 2 && !(await p.evaluate(`document.activeElement.matches('[data-act] button')`)); k++) await p.press('Tab');   // a log with more lines than fit can be scrolled by key, so it comes first
  await p.press('Enter');
  check(`${at}: with the keyboard it is mine, and the first step opens`, await p.until(`!${BUTTON} && !${PAGE}.hidden && ${PAGE}.getAttribute('aria-label') === 'look' && localStorage.getItem('kedi:me')`, 5), await p.evaluate(LOG));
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
    await p.shot(`shots/page-long-${width}.png`);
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
  check('blocked storage: it says so again, and the button stays', (await p.evaluate(BUTTON)) === 'Make it your cat' && (await p.evaluate(LOG)).endsWith(NOT_KEPT), await p.evaluate(LOG));
  check('blocked storage: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

async function fullLater() {
  const p = await browser.page({ before: FULL_LATER });
  await p.go(next); await p.until(`${PAGE}.querySelector('.ways')`, 5); await p.evaluate(`${PAGE}.querySelector('.act button').click()`);
  await p.until(`localStorage.getItem('kedi:me')`, 3); await p.evaluate(`localStorage.setItem('full', '1')`);
  await p.go(`${next}#${pack(SAMPLES[1])}`);
  check('an owner with full storage: the visitor comes', await p.until(`${READY} === '${SAMPLES[1].name}'`, 5) && await p.evaluate('kedi.arrival.owner && !kedi.arrival.saved'), await p.evaluate(LOG));
  check('an owner with full storage: not told their cat is lost', !(await p.evaluate(LOG)).includes(NOT_KEPT), await p.evaluate(LOG));
  await p.close();
}

async function words() {
  const p = await browser.page({ before: owning(SAMPLES[0]) });
  await p.go(next);
  check('an owner alone: my cat and the words at once', (await p.until(READY)) === SAMPLES[0].name && await p.evaluate(WORDS));
  await p.until(`document.querySelector('link[href$="css/pages.css"]')`);
  await p.evaluate(`document.querySelector('#word').focus()`); await p.type('  HELP '); await p.press('Enter');
  check('help, typed: a page of words', await p.until(`!${PAGE}.hidden && ${PAGE}.querySelectorAll('button').length`, 3));
  check('help, typed: the focus is on the page', (await p.evaluate(FOCUS)) === 'help', await p.evaluate(FOCUS));
  await p.shot('shots/page-help.png');
  await p.press('Escape');
  check('Escape closes the page and keeps the focus on the strip', await p.until(`${PAGE}.hidden && document.activeElement.matches('[data-name]')`, 2), await p.evaluate(FOCUS));
  await p.evaluate(`document.querySelector('#word').focus()`); await p.type('help'); await p.press('Enter'); await p.until(`!${PAGE}.hidden`);
  await p.tap('[data-page] button');
  check('a word tapped in help runs', await p.until(`${PAGE}.hidden && ${STATUS} === 'Here is a fish'`, 2), await p.evaluate(STATUS));
  await p.evaluate(`document.querySelector('#word').focus()`); await p.type('about'); await p.press('Enter');
  check('about, typed: whose work is in it, and no word of a counter that is off', await p.until(`!${PAGE}.hidden && /Lospec/.test(${PAGE}.textContent) && !/counte[dr]/i.test(${PAGE}.textContent)`, 2), await p.evaluate(`${PAGE}.textContent`));
  await p.shot('shots/page-about.png'); await p.press('Escape');
  await p.evaluate(`document.querySelector('#word').focus()`); await p.type('buidl<b>'); await p.press('Enter');
  check('an unknown word is answered in its line', await p.until(`document.querySelector('[data-answer]').textContent === 'No word “buidl<b>”. Try help'`, 2));
  check('and a screen reader says so', await p.until(`${STATUS} === 'No word “buidl<b>”. Try help'`, 2), await p.evaluate(STATUS));
  check('the answer goes away', await p.until(`document.querySelector('[data-answer]').hidden && !document.querySelector('[data-prompt]').hidden`, 4));
  await p.evaluate(`document.querySelector('[data-name]').focus()`);
  const order = []; for (let i = 0; i < 7; i++) { await p.press('Tab'); order.push(await p.evaluate(FOCUS)); }
  check('Tab goes through the prompt and the words', order.join() === 'Type a word, or help,Feed,Play,Build,Cat,Draw,Send', order.join());
  check('words: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

/** Needs, what comes next and the day stand between the name and the log, and leave room for both the garden and the words. */
async function today() {
  const TODAY = `document.querySelector('[data-today]')`;
  await Promise.all([[320, 568, 2], [360, 780, 3], [390, 844, 3], [844, 390, 3], [1280, 800, 1]].map(async ([width, height, dpr]) => {
    const p = await browser.page({ width, height, dpr, before: owning(SAMPLES[0]) }), at = `today at ${width}×${height}`, wide = width === 1280, phone = width < 640;
    await p.go(next); await p.until(READY);
    check(`${at}: it is there`, await p.until(`${TODAY} && !${TODAY}.hidden && ${TODAY}.querySelectorAll('[role=img]').length >= 4`, 5));
    await p.evaluate(`(() => { const log = document.querySelector('[data-log]'), one = log.lastElementChild; one.lastElementChild.textContent = 'Kedi looks around the garden and sits down'; while (log.children.length < 4) log.append(one.cloneNode(true)); log.scrollTop = log.scrollHeight; })()`);
    await sleep(400);
    const seen = await p.evaluate(`(() => {
      const box = (e) => e.getBoundingClientRect(), strip = box(document.querySelector('[data-strip]')), log = box(document.querySelector('[data-log]')), lines = [...document.querySelectorAll('[data-log] li')].slice(-4).map(box), words = [...document.querySelectorAll('[data-words] button')].map(box);
      return { sky: strip.top, lines: lines.length === 4 && lines.every((r) => r.top >= log.top - 1 && r.bottom <= log.bottom + 1), words: words.length > 4 && words.every((r) => r.left >= strip.left && r.right <= strip.right && r.top >= 0 && r.bottom <= innerHeight),
        over: [...document.querySelectorAll('.paper, [data-today], [data-today] *')].filter((e) => box(e).width && (box(e).right > strip.right || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline')).map((e) => e.className || e.tagName).join(),
        needs: [...document.querySelectorAll('[data-today] .needs [role=img]')].map((e) => e.getAttribute('aria-label')).join(), next: [...document.querySelectorAll('[data-today] ol li')].filter((e) => e.offsetParent).length, bars: [...document.querySelectorAll('[data-today] .bars i')].filter((e) => e.offsetParent).length };
    })()`);
    check(`${at}: four needs, as text too`, /^Food [2-7] of 7,Play [2-7] of 7,Rest [2-7] of 7,Company [2-7] of 7$/.test(seen.needs), seen.needs);
    if (phone) check(`${at}: at least 130px of garden`, seen.sky >= 130, seen.sky);
    check(`${at}: the last four lines are in sight`, seen.lines);
    check(`${at}: all words are in sight`, seen.words);
    check(`${at}: nothing is wider than the strip`, !seen.over, seen.over);
    check(`${at}: ${wide ? 'what comes next, and the day' : 'the needs alone'}`, wide ? seen.next >= 1 && seen.next <= 3 && seen.bars === 24 : !seen.next && !seen.bars, `${seen.next} ${seen.bars}`);
    await p.shot(`shots/today-${width}.png`);
    await p.evaluate(`document.querySelector('#word').focus()`); await p.type('help'); await p.press('Enter');
    check(`${at}: a page takes its place`, await p.until(`!${PAGE}.hidden && ${TODAY}.hidden`, 3));
    await p.press('Escape');
    check(`${at}: and gives it back`, await p.until(`${PAGE}.hidden && !${TODAY}.hidden`, 3));
    check(`${at}: no page error`, !p.errors.length, p.errors.join('\n'));
    await p.close();
  }));
  const p = await browser.page();
  await p.go(next); await p.until(BUTTON); await sleep(500);
  check('a kitten nobody has kept: no needs yet', await p.evaluate(`${TODAY}.hidden`));
  await p.close();
}

/** The paper in the middle, or at the bottom of a phone, and what is on it. `reach`: whether everything on it can be scrolled into sight. */
const SHEET = `(() => {
  const box = (e) => e.getBoundingClientRect(), strip = box(document.querySelector('[data-strip]')), page = ${PAGE}, g = box(page), red = [...page.querySelectorAll('.act button')].find((b) => !b.classList.contains('quiet')), r = box(red), me = kedi.sim.state.cats[0], seen = kedi.scene.seen();
  const found = { left: strip.left, right: innerWidth - strip.right, top: strip.top, wide: strip.width, red: r.top >= g.top - 1 && r.bottom <= Math.min(g.bottom, innerHeight) + 1 && r.height >= 36, over: page.scrollWidth - page.clientWidth,
    cat: me.x >= seen.x && me.x <= seen.x + seen.w && me.y >= seen.y && me.y <= seen.y + seen.h, cut: [...document.querySelectorAll('.paper :is(h1, button, b, span, p, select)')].filter((e) => e.offsetParent && !e.closest('.unseen') && (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' || e.matches('.act button') && (() => { const t = document.createRange(); t.selectNodeContents(e); const r = t.getBoundingClientRect(); return r.height > 20 || r.width > e.clientWidth; })())).map((e) => e.textContent).join() };
  const away = [...page.querySelectorAll('button, input, select, .easel, .note, li')].filter((e) => { e.scrollIntoView({ block: 'nearest' }); const b = box(e), o = box(page); return b.bottom > o.bottom + 1 || b.right > o.right + 1 || b.left < o.left - 1 || (b.top < o.top - 1 && b.height < o.height); }).map((e) => e.getAttribute('aria-label') || e.textContent);
  page.scrollTop = 0; return { ...found, away: away.join() };
})()`;
const SHEETS = [[320, 568, 2], [390, 844, 3], [852, 340, 3], [900, 500, 1], [1280, 800, 1]];
const ARRIVED = `(() => { const me = kedi.sim.state.cats[0], s = kedi.scene.seen(); return me.x >= s.x && me.x <= s.x + s.w && me.y >= s.y && me.y <= s.y + s.h; })()`;   // the camera glides there
async function lies(at, p, width) {
  const seen = await p.until(`${ARRIVED} && ${SHEET}`, 2) || await p.evaluate(SHEET);   // in one look: it walks on
  check(`${at}: the red button is in sight, everything is in reach, nothing is cut or too wide`, seen.red && !seen.away && !seen.cut && seen.over <= 0, JSON.stringify(seen));
  check(`${at}: at least 130px of garden, and my cat is in it`, Math.max(seen.top, seen.left) >= 130 && seen.cat, JSON.stringify(seen));
  const g = await p.evaluate(`(() => { const r = document.querySelector('[data-garden]').getBoundingClientRect(); return { left: r.left, right: r.right, framed: matchMedia('(min-width: 900px) and (min-height: 501px)').matches }; })()`);
  if (g.framed) check(`${at}: the garden and the paper stand beside each other, in the middle`, Math.abs(g.left - seen.right) <= 1 && Math.abs(seen.left - g.right - 32) <= 1 && seen.wide === 460, JSON.stringify([g, seen]));
  else if (width >= 900) check(`${at}: in the middle`, Math.abs(seen.left - seen.right) <= 1 && seen.wide === 460, JSON.stringify(seen));
}

/** The welcome, at every size; an owner may read it again. */
async function start() {
  const HEAD = `[document.querySelector('[data-name]').textContent, document.querySelector('[data-clock]').textContent, !document.querySelector('[data-prompt]').hidden, ${WORDS}].join()`;
  await Promise.all(SHEETS.map(async ([width, height, dpr]) => {
    const p = await browser.page({ width, height, dpr, before: owning(SAMPLES[0]) }), at = `welcome at ${width}×${height}`, go = async () => { await p.evaluate(`document.querySelector('#word').focus()`); await p.type('welcome'); await p.press('Enter'); await p.until(`${PAGE}.getAttribute('aria-label') === 'welcome' && !${PAGE}.hidden`, 5); };
    await p.go(next); await p.until(READY); await p.until(`document.querySelector('link[href$="css/pages.css"]')`); await go();
    check(`${at}: it has a title, and neither time, prompt nor words`, (await p.evaluate(HEAD)) === 'Postcards from Kedi,,false,false', await p.evaluate(HEAD));
    check(`${at}: three things to do, and the way back`, (await p.evaluate(`[...${PAGE}.querySelectorAll('.ways b, button')].map((e) => e.textContent).join()`)) === 'Make your cat,Give it a garden,Send it to a friend,Back to the garden', await p.evaluate(`${PAGE}.textContent`));
    check(`${at}: a screen reader hears what it is`, await p.until(`${STATUS} === 'Postcards from Kedi'`, 2), await p.evaluate(STATUS));
    await p.evaluate(`document.activeElement.blur()`); await sleep(1500); await lies(at, p, width); await p.shot(`shots/start-welcome-${width}.png`);
    await p.evaluate(`kedi.strip.answer('Said on the paper')`);
    check(`${at}: an answer comes and goes`, (await p.evaluate(`(() => { const r = document.querySelector('[data-answer]').getBoundingClientRect(); return r.height > 0 && r.bottom <= innerHeight; })()`)) && await p.until(`document.querySelector('[data-prompt]').hidden`, 5));
    await p.tap(`.page .act button`);
    check(`${at}: back in the garden`, await p.until(`${PAGE}.hidden && /^Kedi,\\d\\d:\\d\\d,true,true$/.test(${HEAD}) && !document.querySelector('.sheet')`, 2), await p.evaluate(HEAD));
    await go(); await p.press('Escape');
    check(`${at}: Escape too, and the focus stays on the strip`, await p.until(`${PAGE}.hidden && ${WORDS} && document.activeElement.matches('[data-name]')`, 2), await p.evaluate(FOCUS));
    check(`${at}: no page error`, !p.errors.length, p.errors.join('\n')); await p.close();
  }));
  await Promise.all(SHEETS.map(async ([width, height, dpr]) => {
    const p = await browser.page({ width, height, dpr }), title = (text) => p.until(`document.querySelector('[data-name]').textContent + document.querySelector('[data-clock]').textContent === '${text}'`, 8), press = () => p.evaluate(`${PAGE}.querySelector('.act button').click()`), name = `document.querySelector('.who input')`;
    await p.go(next); await title('Postcards from Kedi'); await sleep(400); await lies(`first welcome at ${width}×${height}`, p, width); await p.shot(`shots/start-first-${width}.png`);
    await press(); await title('Make your cat1 of 2'); await p.evaluate(`${name}.focus(); ${name}.select()`); await p.type('WWWWWWWWWWWW'); const keys = Math.round(height * 0.4);
    if (width < 900) {
      const seen = await p.evaluate(`(() => { Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => innerHeight - ${keys} }); visualViewport.dispatchEvent(new Event('resize')); const r = ${name}.getBoundingClientRect(), size = parseFloat(getComputedStyle(${name}).fontSize); return [r.top, r.bottom, size]; })()`);
      check(`name at ${width}×${height}: with the phone's keyboard open it is in sight, in letters iOS leaves alone`, seen[0] >= 0 && seen[1] <= height - keys && seen[2] >= 16, seen.join());
      await p.evaluate(`Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => innerHeight }); visualViewport.dispatchEvent(new Event('resize'))`);
    }
    await p.evaluate('document.activeElement.blur()'); await sleep(1200); await lies(`look at ${width}×${height}`, p, width); await p.shot(`shots/start-look-${width}.png`);
    await press(); await title('Make your cat2 of 2'); await sleep(1200); await lies(`nature at ${width}×${height}`, p, width); await p.shot(`shots/start-nature-${width}.png`);
    check(`start at ${width}×${height}: no page error`, !p.errors.length, p.errors.join('\n')); await p.close();
  }));
}

/** On a computer the garden lies in a frame in the middle of the page, all of it where there is room. A phone is full of it. */
async function framed() {
  const SEEN = `(() => { const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * 100) / 100); }, f = document.querySelector('[data-frame]'), s = kedi.scene.seen(), c = document.querySelector('[data-world]').getBoundingClientRect(), g = box(document.querySelector('[data-garden]'));
    return { g, strip: box(document.querySelector('[data-strip]')), shown: getComputedStyle(f).display !== 'none', labels: [...f.children].map((e) => e.textContent), inside: [...f.children].every((e) => { const r = box(e); return r[0] >= 0 && r[1] >= 0 && r[2] <= innerWidth && r[3] <= innerHeight; }), tiles: [s.x, s.y, s.w, s.h].map((v) => Math.round(v * 100) / 100), tile: kedi.scene.tile / devicePixelRatio, filled: c.left <= g[0] + 0.01 && c.top <= g[1] + 0.01 && c.right >= g[2] - 0.01 && c.bottom >= g[3] - 0.01, ground: getComputedStyle(document.body).backgroundColor }; })()`;
  await Promise.all([[1440, 900, 1, 32], [1920, 1080, 1, 32], [1328, 760, 2, 32], [1280, 800, 1, 32], [1280, 620, 2, 24], [1100, 720, 2, 32], [1280, 620, 1, 32], [900, 600, 1, 32]].map(async ([width, height, dpr, tile]) => {
    const p = await browser.page({ width, height, dpr, before: owning(SAMPLES[0]) }), at = `framed at ${width}×${height}${dpr > 1 ? ', fine' : ''}`; await p.go(next); await p.until(READY); await p.until(`document.querySelector('[data-today] .needs')`, 5); await sleep(400);
    const v = await p.evaluate(SEEN), [left, top, right, bottom] = v.g, whole = v.tiles[2] === 20 && v.tiles[3] === 20, middle = (left + right) / 2 - width / 2;
    check(`${at}: a frame with the garden's size, on the page's own ground`, v.shown && v.inside && v.labels[0] === '20 × 20' && v.ground === 'rgb(239, 235, 226)' && v.filled && v.tile === tile, JSON.stringify(v));
    check(`${at}: ${right - left > 600 && height > 700 || tile === 24 ? 'all of the garden' : 'as much of the garden as there is room for'}`, whole === (tile * 20 + 80 <= height && tile * 20 + 368 <= width) && (!whole || v.tiles[0] === 0 && v.tiles[1] === 0), JSON.stringify(v));
    check(`${at}: in the middle of the page, or as near to it as the paper lets it`, Math.abs((top + bottom) / 2 - height / 2) <= 1 && right + 24 <= v.strip[0] + 0.5 && (Math.abs(middle) <= 1 || middle < 0 && Math.abs(right + 24 - v.strip[0]) <= 1) && left >= 32, JSON.stringify(v));
    const hover = [left + (right - left) * 0.75, top + (bottom - top) * 0.25]; await p.s('Input.dispatchMouseEvent', { type: 'mouseMoved', x: hover[0], y: hover[1] });
    check(`${at}: it says which place the pointer is on`, await p.until(`(({ x, y }) => 'X ' + String(Math.floor(x)).padStart(2, '0') + ' · Y ' + String(Math.floor(y)).padStart(2, '0'))(kedi.scene.tileAt(${hover})) === document.querySelector('[data-frame]').lastChild.textContent`, 2), (await p.evaluate(SEEN)).labels.join());
    if (!whole) { const ruler = await p.evaluate(`[...['--x', '--y'].map((v) => document.querySelector('[data-frame]').style.getPropertyValue(v)), kedi.scene.seen().x * kedi.scene.tile / devicePixelRatio, kedi.scene.seen().y * kedi.scene.tile / devicePixelRatio].map(parseFloat)`); check(`${at}: the ruler moves with the garden`, Math.abs(ruler[0] - ruler[2]) < 2 && Math.abs(ruler[1] - ruler[3]) < 2, ruler.join()); }
    await p.shot(`shots/framed-${width}x${height}.png`);
    await p.evaluate(`document.querySelector('#word').focus()`); await p.type('zoom in'); await p.press('Enter'); await sleep(400); const near = await p.evaluate(SEEN);
    check(`${at}: closer, it stays in its place`, near.tile === 48 && near.g[2] + 24 <= near.strip[0] + 0.5 && near.g[0] >= 32 - 0.01 && near.g[1] >= 40 - 0.01 && near.filled, JSON.stringify(near));
    check(`${at}: no page error`, !p.errors.length, p.errors.join('\n')); await p.close();
  }));
  const p = await browser.page({ width: 1440, height: 900, dpr: 1, before: owning(SAMPLES[0]) }), centred = `(() => { const r = document.querySelector('[data-garden]').getBoundingClientRect(); return r.width === 640 && Math.abs(r.left + r.right - innerWidth) <= 2 && Math.abs(r.top + r.bottom - innerHeight) <= 2; })()`;
  const sized = async (width, height, dpr) => { await p.s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile: false }); await sleep(200); return p.evaluate(SEEN); };
  await p.go(next); await p.until(READY); await p.until(`document.querySelector('[data-today] .needs')`, 5);
  await p.evaluate(`document.querySelector('#word').focus()`); await p.type('welcome'); await p.press('Enter'); await p.until(`${PAGE}.querySelector('.ways')`, 5);
  check('framed: a sheet moves the garden aside', await p.until(`!${centred}`, 2), JSON.stringify(await p.evaluate(SEEN))); await p.evaluate(`${PAGE}.querySelector('.act button').click()`);
  check('framed: and when it closes the garden is in the middle again', await p.until(centred, 2), JSON.stringify(await p.evaluate(SEEN)));
  await sized(1700, 900, 1); check('framed: in a wider window it moves to the middle, though nothing else changes', await p.evaluate(centred), JSON.stringify(await p.evaluate(SEEN)));
  const low = await sized(1000, 600, 1), slim = await sized(600, 800, 1);
  check('framed: it follows the size of the window', low.shown && low.filled && low.g[1] === 40 && low.g[3] === 560 && low.g[2] + 24 <= low.strip[0], JSON.stringify(low));
  check('framed: a narrow window has no frame, and a wide one has it again', !slim.shown && slim.filled && slim.g.join() === '0,0,600,800' && (await sized(1440, 900, 1)).shown && await p.evaluate(centred), JSON.stringify(slim)); await p.close();
  await Promise.all([[390, 844, 3], [844, 390, 3], [956, 440, 3], [768, 1024, 2]].map(async ([width, height, dpr]) => {
    const p = await browser.page({ width, height, dpr, before: owning(SAMPLES[0]) }); await p.go(next); await p.until(READY); await sleep(300); const v = await p.evaluate(SEEN);
    check(`no frame at ${width}×${height}: the garden fills it`, !v.shown && v.g.join() === [0, 0, width, height].join() && v.filled, JSON.stringify(v)); await p.close();
  }));
}

/** Nothing lies on the field that is typed in, nor on what the Tab key has reached: the red button stays where it is while the rest scrolls below it. */
async function uncovered() {
  const title = (p, step) => p.until(`document.querySelector('[data-clock]').textContent === '${step} of 2'`, 8), start = async (width, height, dpr) => { const p = await browser.page({ width, height, dpr }); await p.go(next); await p.until(`${PAGE}.querySelector('.ways')`, 8); await p.evaluate(`${PAGE}.querySelector('.act button').click()`); await title(p, 1); return p; };
  await Promise.all([[667, 375, 200], [740, 360, 190], [844, 390, 200], [320, 568, 230], [390, 844, 336]].map(async ([width, height, keys]) => {
    const p = await start(width, height, 2); await p.tap('.who input');
    const seen = await p.evaluate(`(async () => { Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => innerHeight - ${keys} }); visualViewport.dispatchEvent(new Event('resize')); await new Promise((r) => setTimeout(r, 100));
      const name = document.querySelector('.who input'), r = name.getBoundingClientRect(); return [r.top, r.bottom, [r.top + 2, r.bottom - 2].every((y) => document.elementFromPoint(r.left + 20, y) === name)]; })()`);
    check(`typing a name at ${width}×${height} over a keyboard of ${keys}px: all of the field is in sight`, seen[2] && seen[1] <= height - keys, seen.join()); await p.shot(`shots/typing-${width}.png`); await p.close();
  }));
  await Promise.all([[667, 375], [844, 390], [900, 500], [320, 568], [390, 844]].map(async ([width, height]) => {
    const p = await start(width, height, 1), under = [], tabs = async (n = 24) => { for (let k = 0; k < n; k++) { await p.press('Tab'); const at = await p.evaluate(`(() => { const e = document.activeElement, red = ${PAGE}.querySelector('.act:has(> button:not(.quiet))'); if (!${PAGE}.contains(e) || e === ${PAGE} || red.contains(e)) return ''; const a = e.getBoundingClientRect(), b = red.getBoundingClientRect(); return a.bottom > b.top + 1 && a.top < b.bottom ? (e.name || e.textContent) + ' ' + Math.round(a.bottom - b.top) : ''; })()`); if (at) under.push(at); } };
    await p.evaluate(`document.querySelector('.tabs label[title=Colours] input').click()`); for (let k = 0; k < 48; k += 8) { await p.evaluate(`document.querySelectorAll('.palette input')[${k}].click(); ${PAGE}.scrollTop = 0; document.querySelector('[name=field]').focus({ preventScroll: true })`); await tabs(1); }
    await p.evaluate(`document.querySelector('[data-name]').focus()`); await tabs();
    await p.evaluate(`${PAGE}.querySelector('.act button').click()`); await title(p, 2); await p.evaluate(`document.querySelector('[data-name]').focus()`); await tabs();
    check(`the Tab key at ${width}×${height}: what has the focus never lies under the red button`, !under.length, under.join()); await p.close();
  }));
}

/** Another garden like this one, at every size. */
async function grow() {
  await Promise.all([[320, 568, 2], [340, 640, 2], [390, 844, 3], [844, 390, 3], [1280, 800, 1]].map(async ([width, height, dpr], n) => {
    const p = await browser.page({ width, height, dpr, before: owning({ ...SAMPLES[0], style: n % 3 }) }), at = `grow at ${width}×${height}`;
    await p.go(next); await p.until(READY); await p.until(`document.querySelector('link[href$="css/pages.css"]')`);
    for (const word of ['grow', 'worlds']) {
      await p.evaluate(`document.querySelector('#word').focus()`); await p.type(word); await p.press('Enter');
      check(`${at}: ${word} is open`, await p.until(`${PAGE}.getAttribute('aria-label') === '${word}'`, 5)); await p.evaluate(`document.activeElement.blur()`); await sleep(300); await p.shot(`shots/${word}-${width}.png`);
      const seen = await p.evaluate(`(() => { const box = (e) => e.getBoundingClientRect(), page = ${PAGE}, all = [...page.querySelectorAll('button, input')], away = all.filter((e) => { e.scrollIntoView({ block: 'nearest' }); const r = box(e), o = box(page); return r.bottom > o.bottom + 1 || r.top < o.top - 1 || r.right > o.right + 1 || r.left < o.left - 1; }).map((e) => e.name || e.textContent), strip = box(document.querySelector('[data-strip]')); return { n: all.length, away, wide: page.scrollWidth - page.clientWidth, sky: Math.max(strip.top, strip.left) }; })()`);
      check(`${at}: ${word}: all in reach, nothing wider than the paper, 130px of garden`, seen.n > 5 && !seen.away.length && seen.wide <= 0 && seen.sky >= 130, JSON.stringify(seen));
    }
    check(`${at}: no page error`, !p.errors.length, p.errors.join('\n')); await p.close();
  }));
}

/** Drawing at every size, a piece of 8 pixels, one of 16, and the cat: the garden stays in sight, and every control can be reached. */
async function piece() {
  await Promise.all([[320, 568, 2], [340, 640, 2], [390, 844, 3], [844, 390, 3], [1280, 800, 1]].map(async ([width, height, dpr], n) => {
    const p = await browser.page({ width, height, dpr, before: owning({ ...SAMPLES[0], style: n % 3 }) });
    await p.go(next); await p.until(READY); await p.until(`document.querySelector('link[href$="css/pages.css"]')`);
    const small = await p.evaluate(`(({ world }) => world.byId.get(world.map.find((id) => id && world.byId.get(id).px.length === 64)).name)(kedi.garden)`);
    for (const [words, what] of [[`draw ${small}`, '8'], ['draw hut', '16'], ['draw', 'cat']]) {
      const at = `draw ${what} at ${width}×${height}`;
      await p.evaluate(`document.querySelector('#word').focus()`); await p.type(words); await p.press('Enter');
      check(`${at}: the easel is there`, await p.until(`document.querySelector('.easel') && !!document.querySelector('.inks') === ${what !== 'cat'} && (${what === 'cat'} || document.querySelector('.easel').dataset.side === '${what}')`, 5));
      await p.evaluate(`document.activeElement.blur()`); await sleep(300); await p.shot(`shots/piece-${what}-${width}.png`);
      const seen = await p.evaluate(`(() => {
        const box = (e) => e.getBoundingClientRect(), strip = box(document.querySelector('[data-strip]')), page = ${PAGE}, all = [...page.querySelectorAll('button, input, select, .easel')], found = { sky: Math.max(strip.top, strip.left), wide: page.scrollWidth - page.clientWidth, away: [], small: 0, colours: !page.querySelector('.inks') || box(page.querySelector('.inks label')).bottom <= box(page).bottom, said: (() => { const a = document.querySelector('[data-answer]'); return a.scrollWidth <= a.clientWidth; })() };
        for (const e of all) { e.scrollIntoView({ block: 'nearest' }); const r = box(e), o = box(page); if (r.bottom > o.bottom + 1 || r.right > o.right + 1 || r.left < o.left - 1 || (r.top < o.top - 1 && r.height < o.height)) found.away.push(e.getAttribute('aria-label') ?? e.textContent); }
        found.small = [...page.querySelectorAll('.inks label')].map(box).filter((r) => Math.min(r.width, r.height) < 22).length; page.scrollTop = 0;
        return found;
      })()`);
      check(`${at}: at least 130px of garden`, seen.sky >= 130, seen.sky);
      check(`${at}: a colour is in sight at once, for the easel takes every finger, and the answer is whole`, seen.colours && seen.said, JSON.stringify(seen));
      check(`${at}: nothing wider than the paper, everything can be reached, 22px for a colour`, seen.wide <= 0 && !seen.away.length && !seen.small, JSON.stringify(seen));
    }
    await p.evaluate(`document.querySelector('#word').focus()`); await p.type(`draw ${small}`); await p.press('Enter'); await p.until(`document.querySelector('.easel').dataset.side === '8'`, 5); await p.tap('.tabs label[title=Use]');
    await sleep(200); await p.shot(`shots/piece-use-${width}.png`); const keys = Math.round(height * 0.42);
    const use = await p.evaluate(`(() => {
      const box = (e) => e.getBoundingClientRect(), page = ${PAGE}, name = document.querySelector('.panel input[name=name]'), found = { wide: page.scrollWidth - page.clientWidth, cut: [...page.querySelectorAll('.line select')].filter((e) => e.scrollWidth > e.clientWidth).length, small: [...page.querySelectorAll('.line')].filter((e) => box(e).height < 24).length, letters: parseFloat(getComputedStyle(name).fontSize), touch: matchMedia('(pointer: coarse)').matches };
      Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => innerHeight - ${keys} }); name.focus(); visualViewport.dispatchEvent(new Event('resize')); const r = box(name); return { ...found, top: r.top, bottom: r.bottom };
    })()`);
    check(`use at ${width}×${height}: nothing wider than the paper, and rows to touch`, use.wide <= 0 && !use.small && !use.cut, JSON.stringify(use));
    if (width < 900) check(`use at ${width}×${height}: with the phone's keyboard open the name is in sight, in letters iOS leaves alone`, use.top >= 0 && use.bottom <= height - keys && (!use.touch || use.letters >= 16), JSON.stringify({ ...use, free: height - keys }));
    await p.evaluate(`Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => innerHeight }); visualViewport.dispatchEvent(new Event('resize'))`);
    for (const many of [false, true]) {
      if (many) await p.evaluate(`(async () => { const { addSlot } = await import('/js/world/palette.js'); while (addSlot(kedi.garden.world, 'g')); })()`);
      await p.evaluate(`document.querySelector('#word').focus()`); await p.type('today'); await p.press('Enter'); await p.type('colours'); await p.press('Enter'); await p.until(`document.querySelector('.hues')`, 5); await p.evaluate(`document.activeElement.blur()`); await sleep(200); await p.shot(`shots/piece-colours${many ? '-all' : ''}-${width}.png`);
      const seen = await p.evaluate(`(() => { const box = (e) => e.getBoundingClientRect(), page = ${PAGE}, all = [...page.querySelectorAll('.sets label, .hues > *')], away = all.filter((e) => { e.scrollIntoView({ block: 'nearest' }); const r = box(e), o = box(page); return r.bottom > o.bottom + 1 || r.top < o.top - 1 || r.right > o.right + 1; }).length, strip = box(document.querySelector('[data-strip]')); return { n: all.length, away, wide: page.scrollWidth - page.clientWidth, sky: Math.max(strip.top, strip.left), small: all.filter((e) => Math.min(box(e).width, box(e).height) < 22).length }; })()`);
      check(`${many ? 'all the colours there can be' : 'colours'} at ${width}×${height}: 22px each, in reach, nothing wider than the paper, 130px of garden`, seen.n > (many ? 60 : 20) && !seen.away && seen.wide <= 0 && !seen.small && seen.sky >= 130, JSON.stringify(seen));
    }
    check(`draw at ${width}×${height}: no page error`, !p.errors.length, p.errors.join('\n'));
    await p.close();
  }));
}

/** Build and the map at every size, one garden after the other: the garden stays in sight, and every good can be reached. */
async function build() {
  await Promise.all([[320, 568, 2], [360, 780, 3], [390, 844, 3], [844, 390, 3], [1280, 800, 1]].map(async ([width, height, dpr], n) => {
    const p = await browser.page({ width, height, dpr, before: owning({ ...SAMPLES[0], style: n % 3 }) }), at = `build at ${width}×${height}`;
    await p.go(next); await p.until(READY); await p.until(`document.querySelector('link[href$="css/pages.css"]')`);
    await p.evaluate(`[...document.querySelectorAll('[data-words] button')].find((b) => b.textContent === 'Build').click()`);
    check(`${at}: every piece is there, one chosen`, await p.until(`document.querySelectorAll('.goods label').length === 6 + kedi.garden.world.sprites.filter((s) => !s.hidden && s.actor !== 'cat').length && document.querySelectorAll('.goods :checked').length === 1`, 5));
    await sleep(500);
    const seen = await p.evaluate(`(() => {
      const box = (e) => e.getBoundingClientRect(), strip = box(document.querySelector('[data-strip]')), page = box(${PAGE}), list = box(document.querySelector('.goods')), labels = [...document.querySelectorAll('.goods label')], goods = labels.map(box), row = [...document.querySelectorAll('.page .row button, [data-words] button')].map(box);
      const inside = (r, o) => r.top >= o.top - 1 && r.bottom <= o.bottom + 1 && r.left >= o.left - 1 && r.right <= o.right + 1;
      const found = { sky: Math.max(strip.top, strip.left), small: goods.filter((r) => r.width < 44 || r.height < 44).length, first: goods.slice(0, 10).filter((r) => !inside(r, list) || !inside(r, page)).length,
        out: row.filter((r) => !inside(r, { ...strip.toJSON(), bottom: innerHeight })).length, wide: ${PAGE}.scrollWidth - ${PAGE}.clientWidth, cut: [...document.querySelectorAll('.goods span')].filter((e) => e.scrollWidth > e.clientWidth && e.textContent.length < 8).map((e) => e.textContent).join() };
      labels.at(-1).scrollIntoView({ block: 'nearest' }); found.last = inside(box(labels.at(-1)), list) && inside(box(labels.at(-1)), page); labels[0].scrollIntoView({ block: 'nearest' });
      return found;
    })()`);
    check(`${at}: at least 130px of garden`, seen.sky >= 130, seen.sky);
    check(`${at}: the first ten are in sight, the last can be scrolled to, 44px to touch`, !seen.small && !seen.first && seen.last && !seen.wide, JSON.stringify(seen));
    check(`${at}: Undo, Done and the words are in sight`, !seen.out, JSON.stringify(seen));
    check(`${at}: every short name in full`, !seen.cut, seen.cut);
    await p.shot(`shots/build-${width}.png`);
    await p.evaluate(`document.querySelector('#word').focus()`); await p.type('map'); await p.press('Enter');
    check(`${at}: the map too`, await p.until(`(() => { const c = document.querySelector('.map canvas')?.getBoundingClientRect(), g = ${PAGE}.getBoundingClientRect(); return c && c.width >= 120 && Math.abs(c.width - c.height) < 1 && c.bottom <= g.bottom + 1 && Math.max(g.top, g.left) >= 130; })()`, 5), await p.evaluate(`JSON.stringify(document.querySelector('.map canvas')?.getBoundingClientRect())`));
    await sleep(300); await p.shot(`shots/map-${width}.png`);
    check(`${at}: no page error`, !p.errors.length, p.errors.join('\n'));
    await p.close();
  }));
}

async function ownerVisited() {
  // on a slow computer the two have met before anyone can look, so the page notes what the strip showed
  const NOTES = `globalThis.seen = []; new MutationObserver(() => { if (document.querySelector('[data-status]') && document.querySelector('[data-name]').textContent) seen.push({ name: document.querySelector('[data-name]').textContent, words: ${WORDS}, status: ${STATUS} }); }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true });`;
  const p = await browser.page({ before: `${owning(SAMPLES[0])}\n${NOTES}` });
  await p.go(`${next}#${pack(SAMPLES[1])}`); await p.until(READY); await p.until(`${STATUS}.endsWith('Send yours back')`, 15);
  const seen = await p.evaluate('seen'), said = seen.find((s) => s.status);
  check('an owner with a visitor: its name, and no words yet', seen[0].name === SAMPLES[1].name && !seen[0].words, JSON.stringify(seen[0]));
  check('a screen reader hears who came', said.status === `${SAMPLES[1].name} is visiting` && !said.words, JSON.stringify(said));
  check('once they have met: my cat, the words, "Send yours back"', await p.until(`${BUTTON} === 'Send yours back' && ${WORDS} && ${READY} === '${SAMPLES[0].name}'`, 15));
  check('a screen reader hears how they get on, and that the button came', await p.until(`${STATUS}.length > 'Send yours back'.length + 5 && ${STATUS}.endsWith('. Send yours back')`, 2), await p.evaluate(STATUS));
  await sleep(400); await p.shot('shots/page-back.png');
  await p.reload(); await p.until(READY);
  check('opened again the same day: the words at once', (await p.evaluate(READY)) === SAMPLES[0].name && await p.evaluate(WORDS) && (await p.evaluate(LOG)).includes(`${SAMPLES[1].name} is visiting`), await p.evaluate(LOG));
  check('an owner with a visitor: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

async function passports() {
  const cat = SAMPLES[2], link = `${next}#${pack(cat, PASSPORT, { bond: 40, gifts: [3, 0, 1, 0, 2, 0] })}`, stored = `localStorage.getItem('kedi:me')`;
  const [a, b] = await Promise.all([browser.page(), browser.page({ before: owning(SAMPLES[0]) })]);
  for (const p of [a, b]) {
    await p.go(link); await p.until(READY);
    check('a passport asks', (await p.evaluate(LOG)).startsWith('Is this your cat?') && (await p.evaluate(READY)) === cat.name && (await p.evaluate(BUTTON)) === 'Yes, this is my cat', await p.evaluate(LOG));
    check('a passport stays in the address', (await p.evaluate('location.hash.length')) > 40);
  }
  await a.shot('shots/page-passport.png');
  await a.tap('[data-act] button');
  check('yes: the cat is mine and the address clean', await a.until(`location.hash === '' && globalThis.kedi?.arrival.owner && ${READY} === '${cat.name}' && ${WORDS}`, 5), await a.evaluate('location.href'));
  const cats = async () => JSON.parse(await b.evaluate(stored)).cats.map(({ code }) => pack(unpack(code).cat)).join(), before = await cats();
  await b.tap('[data-act] .quiet');
  check('no: an ordinary visit', await b.until(`location.hash === '' && globalThis.kedi?.arrival.news === 'visit' && ${READY} === '${cat.name}'`, 5), await b.evaluate('location.href'));
  check('no: my cats are as they were', (await cats()) === before);
  const full = await browser.page({ before: NO_STORAGE });
  await full.go(link); await full.until(READY); await full.tap('[data-act] button');
  check('yes, but nothing can be stored: it says so and the buttons stay', await full.until(`${LOG}.includes(${JSON.stringify(NOT_KEPT)}) && ${BUTTON} === 'Yes, this is my cat'`, 3), await full.evaluate(LOG));
  await b.go(`${next}#${pack({ ...SAMPLES[0], rev: 5, name: 'Pamuk' })}`);
  check('my own cat, newer: the words and an offer', await b.until(`${BUTTON} === 'Use this version of ${SAMPLES[0].name}' && ${WORDS} && ${READY} === '${SAMPLES[0].name}'`, 5), await b.evaluate(BUTTON));
  await b.tap('[data-act] button');
  check('taken: it is the new version', await b.until(`${READY} === 'Pamuk' && location.hash === '' && !${BUTTON}`, 5));
  const asleep = await browser.page({ before: owning(SAMPLES[0], cat) });
  await asleep.go(link); await asleep.until(READY);
  check('a passport of a cat of mine that is asleep: it says so', (await asleep.evaluate(LOG)).includes(`${cat.name} is already yours`) && (await asleep.evaluate(READY)) === SAMPLES[0].name && !(await asleep.evaluate(BUTTON)), await asleep.evaluate(LOG));
  await asleep.go(`${next}#${pack({ ...cat, rev: cat.rev + 1 })}`); await asleep.until(`${BUTTON}`, 5);
  check('a newer version of it: the button says of whom', (await asleep.evaluate(BUTTON)) === `Use this version of ${cat.name}` && (await asleep.evaluate(LOG)).includes(`${cat.name} is already yours`), await asleep.evaluate(BUTTON));
  await asleep.shot('shots/page-asleep.png');
  for (const p of [a, b, full, asleep]) { check('passports: no page error', !p.errors.length, p.errors.join('\n')); await p.close(); }
}

/** A phone's keyboard covers part of the window without making it smaller. */
async function keyboard() {
  const KEYBOARD = `Object.defineProperty(visualViewport, 'height', { get: () => innerHeight - (globalThis.keys || 0) });`;
  await Promise.all([[390, 844, 336], [360, 640, 280], [852, 340, 170]].map(async ([width, height, keys]) => {
    const p = await browser.page({ width, height, before: `${owning(SAMPLES[0])}\n${KEYBOARD}` });
    await p.go(next); await p.until(READY); await p.evaluate(`document.querySelector('#word').focus()`); await p.type('help'); await p.press('Enter'); await p.until(`!${PAGE}.hidden`);
    await p.evaluate(`document.querySelector('#word').focus(); globalThis.keys = ${keys}; visualViewport.dispatchEvent(new Event('resize'))`);
    const [top, bottom, paper] = await p.evaluate(`(() => { const r = document.querySelector('#word').getBoundingClientRect(), s = document.querySelector('[data-strip]').getBoundingClientRect(); return [r.top, r.bottom, s.top]; })()`);
    check(`a keyboard at ${width}×${height}: the prompt stays in sight`, top > 0 && bottom <= height - keys && paper >= 0, `${top} to ${bottom}, strip from ${paper}, free ${height - keys}`);
    await p.evaluate(`globalThis.keys = 0; visualViewport.dispatchEvent(new Event('resize'))`);
    check(`a keyboard at ${width}×${height}: put away again`, (await p.evaluate(`document.querySelector('[data-strip]').style.getPropertyValue('--keyboard')`)) === '0px');
    await p.close();
  }));
}

/** One failed drawing, on the very first frame or later, must not stop the garden. */
async function badFrame(n) {
  const p = await browser.page({ before: FAULT.replace('FAULT_AT', n) });
  await p.go(`${next}#${pack(SAMPLES[1])}`);
  check(`a bad frame (drawing ${n}): the visit goes on`, await p.until(`${BUTTON} === 'Make it your cat' && document.querySelector('link[href$="css/fonts.css"]')`, 15), p.errors.join('\n'));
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
  check('a cut link: the kitten can be mine at once', (await p.evaluate(BUTTON)) === 'Make it your cat');
  await p.evaluate(`location.hash = '${pack(SAMPLES[4])}'`);
  check('another link in the same tab opens', await p.until(`${READY} === '${SAMPLES[4].name}'`, 5), await p.evaluate(LOG).catch(String));
  check('links in one tab: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

/** Forward and back in the browser: a page it kept as it was would show an old garden. */
async function broughtBack() {
  const p = await browser.page({ before: owning(SAMPLES[2]) });
  await p.go(next); await p.until(READY); await p.evaluate(`globalThis.before = true; dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))`);
  check('brought back by the browser as it was: it starts anew', await p.until(`!globalThis.before && ${READY}`, 5));
  check('brought back: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

async function codes() {
  const p = await browser.page({ width: 1440, height: 900, dpr: 1 });
  await p.go(`${browser.url}tests/codes.html`);
  check('the page with the codes', (await p.until(`document.querySelectorAll('[data-code]').length`)) === SAMPLES.length);
  check('its links are the cats\' own, at this address', (await p.evaluate(`[...document.querySelectorAll('.cat a')].map((a) => a.href).join()`)) === SAMPLES.map((cat) => linkFor(cat, browser.url)).join());
  check('its codes open the address it is served from', (await p.evaluate(`document.querySelector('[data-site]').textContent`)).includes(browser.url));
  await sleep(500); await p.shot('shots/page-codes.png');
  check('the codes: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

try {
  const visits = () => Promise.all([[0, 0], [1, 0], [2, 1], [3, 2], [4, 2], [1, 3]].map(([cat, size]) => visit(SAMPLES[cat], SIZES[size]))), badFrames = () => Promise.all([badFrame(1), badFrame(200)]), only = process.argv[2];
  await Promise.all([visits, longName, blocked, fullLater, words, today, start, framed, uncovered, build, piece, grow, ownerVisited, passports, keyboard, badFrames, still, others, broughtBack, codes].filter((part) => !only || part.name === only).map((part) => part()));
} finally { await browser.close(); }
end();
