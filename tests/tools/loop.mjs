// The whole loop in a real browser: two phones, each with its own storage. Make a cat, name it, send it, see it on the
// other phone. node tests/tools/loop.mjs, or one part of it: node tests/tools/loop.mjs gardens. The Mac's own QR reader reads the codes from pictures of the screen. Pictures go
// to shots/.

import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { open, sleep } from './browser.mjs';
import { tellings, READY, BUTTON, LOG, PAGE, OPEN, ANSWER, STATUS, WORDS, FOCUS, NO_STORAGE, NOT_KEPT, owning, checks } from './strip.mjs';
import { pack, unpack, linkFor, PASSPORT } from '../../js/travel/record.js';
import { SAMPLES } from '../samples.js';
import { catKeys, catHex } from '../../js/travel/look.js';
import { meet } from '../../js/mind/meeting.js';
import { MEETINGS } from '../../js/mind/scenes.js';
import { waiting, whileAway, DOINGS } from '../../js/mind/day.js';
import { dayOf } from '../../js/travel/record.js';
import { lineCells } from '../../js/core/grid.js';
import { kittenOf } from '../../js/travel/kitten.js';

const [KEDI, BONCUK, DUMAN, , SEKER] = SAMPLES;
/** The clipboard and the share sheet, noted instead of used. globalThis.sheet decides what the person does with the sheet. */
const HANDS = `Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { globalThis.copied = text; } } });
  Object.defineProperty(navigator, 'share', { configurable: true, value: async (data) => { globalThis.shared = data.url ?? data.files?.map((f) => f.name).join(); globalThis.sharedFile = data.files?.[0]; if (globalThis.sheet) throw Object.assign(new Error(), { name: globalThis.sheet }); } });`;
const FULL_LATER = `try { if (localStorage.getItem('full')) { ${NO_STORAGE} } } catch {}`;
const [LINK, PICTURE, CLIP, COPY] = [1, 2, 3, 4].map((n) => `.sends .act:nth-child(${n}) button`);
const STORED = `JSON.parse(localStorage.getItem('kedi:me')).cats`;
const { check, end } = checks(), browser = await open(), next = `${browser.url}?debug`;
fs.mkdirSync('shots', { recursive: true });

/** Pictures for the QR reader, and the cat each must show. Read together: starting the reader takes seconds. */
const pictures = [];
async function photo(p, file, cat) { await p.shot(file); pictures.push({ file, cat }); }
async function readCodes() {
  const codes = pictures.splice(0);
  if (!codes.length) return;                         // the other phones' reader has taken them along
  const { stdout } = await promisify(execFile)('swift', ['tests/tools/read.swift', ...codes.map((c) => c.file)]);
  stdout.trim().split('\n').forEach((text, i) => {
    const { file, cat, life } = codes[i], [site, digits] = text.split('#'), found = unpack(digits);
    check(`${file} opens ${cat.name}`, site === browser.url.toUpperCase() && found && pack(found.cat) === pack(cat) && (!life || JSON.stringify(found.life) === JSON.stringify(life)), text);
  });
}
/** Open a page by its word on the strip. */
async function word(p, label) { await p.evaluate(`[...document.querySelectorAll('[data-words] button')].find((b) => b.textContent === '${label}').click()`); await p.until(`${OPEN} === '${label.toLowerCase()}'`, 5); }
/** The same, typed. */
async function type(p, text) { await p.until(`document.querySelector('link[href$="css/pages.css"]')`); await p.evaluate(`document.querySelector('#word').focus()`); await p.type(text); await p.press('Enter'); }
/** Replace what is in a field, as typing does. */
async function write(p, selector, text) { await p.evaluate(`(() => { const f = document.querySelector('${selector}'); f.focus(); f.select(); })()`); await p.type(text); }
const stored = async (p) => unpack((await p.evaluate(`${STORED}[0].code`))).cat;

async function twoPhones() {
  const [one, two] = await Promise.all([browser.page({ before: HANDS }), browser.page({ before: HANDS })]);
  await one.go(`${next}#${pack(BONCUK)}`); await one.until(`${BUTTON} === 'Make it your cat'`, 15);
  await one.tap('[data-act] button');
  check('the first step opens', await one.until(`${OPEN} === 'look'`, 5));
  check('a kitten starts as Kedi', (await one.evaluate(`document.querySelector('.field input').value`)) === 'Kedi');
  await tapOn(one, 'Next: its nature'); await one.until(`${OPEN} === 'nature'`, 3); await tapOn(one, 'Let Kedi into the garden'); await one.until(`${PAGE}.hidden && ${WORDS}`, 3); await word(one, 'Cat');

  await write(one, '.field input', 'Simit');
  check('the name is on the strip at once', (await one.evaluate(READY)) === 'Simit' && (await stored(one)).name === 'Simit');
  await one.press('Enter');
  check('the button follows', await one.until(`document.querySelector('.page .act button').textContent === 'Send Simit'`, 2));
  await one.evaluate(`document.querySelector('[name=bold]').focus()`); await one.press('End');
  check('a trait by keyboard', (await stored(one)).traits.bold === 7 && (await one.evaluate(`document.querySelector('[name=bold]').getAttribute('aria-valuetext')`)) === '7 of 7');
  await one.tap('.line:has([name=bossy]) u:nth-child(3)');
  check('a trait by touch: the third bar is 3', (await stored(one)).traits.bossy === 3, (await stored(one)).traits.bossy);
  await one.evaluate(`(() => { const s = document.querySelector('.line select'); s.selectedIndex = 6; s.dispatchEvent(new Event('change')); })()`);
  check('a habit', (await stored(one)).habit === 6);
  await one.evaluate('document.activeElement.blur()'); await sleep(300);
  await photo(one, 'shots/loop-cat.png', await stored(one));

  await one.tap('.page .act button');
  check('Send opens from Cat', await one.until(`${OPEN} === 'send'`, 5));
  await sleep(300); await photo(one, 'shots/loop-send.png', await stored(one));
  await one.tap(COPY);
  check('the link is copied, and says so', await one.until(`${ANSWER} === 'Copied' && ${STATUS} === 'Copied'`, 2), await one.evaluate(ANSWER));
  const link = await one.evaluate('globalThis.copied');
  check('the link is my cat', link === linkFor(await stored(one), browser.url), link);
  await one.tap(LINK);
  check('Send link opens the share sheet with the link alone', await one.until(`globalThis.shared === '${link}'`, 2));

  await two.go(link); await two.until(`document.querySelector('[data-name]')?.textContent === 'Simit'`);
  check('the other phone: Simit is visiting', (await two.evaluate(LOG)).includes('Simit is visiting') && (await two.evaluate('location.pathname')) === '/', await two.evaluate(LOG));

  await word(one, 'Cat'); await write(one, '.field input', 'Poğaça'); await one.press('Enter');
  await word(one, 'Send'); await one.tap(COPY); await one.until(`globalThis.copied !== '${link}'`, 2);
  const after = await stored(one);
  check('a change after sending makes a new version', after.name === 'Poğaça' && after.rev === 1, `${after.name} ${after.rev}`);
  await two.go(`${next}${(await one.evaluate('globalThis.copied')).replace(/^.*#/, '#')}`); await two.until(READY);
  const guests = await two.evaluate(`kedi.arrival.guests.map((c) => c.name).join()`);
  check('the other phone has it once, with its new name', guests === 'Poğaça', guests);
  for (const p of [one, two]) { check('two phones: no page error', !p.errors.length, p.errors.join('\n')); await p.close(); }
}

/** Names a person may type on the way, and sharing where it does not work. */
async function trouble() {
  const p = await browser.page({ before: `${owning(KEDI)}\n${HANDS}\n${FULL_LATER}` }), field = '.field input', value = `document.querySelector('${field}').value`;
  await p.go(next); await p.until(READY); await word(p, 'Cat');
  await write(p, field, 'abcdefghijklm');
  check('13 letters: marked, not saved', (await p.evaluate(`document.querySelector('${field}').getAttribute('aria-invalid')`)) === 'true' && (await stored(p)).name === 'Kedi');
  await p.evaluate(`document.activeElement.blur()`);
  check('13 letters: the old name comes back, with a reason', (await p.evaluate(value)) === 'Kedi' && (await p.evaluate(ANSWER)) === 'A name has 1 to 12 letters', await p.evaluate(ANSWER));
  await p.evaluate(`document.querySelector('${field}').select(); document.querySelector('${field}').focus()`);
  await p.s('Input.imeSetComposition', { text: 'ね', selectionStart: 1, selectionEnd: 1 });
  check('half a letter from an input method is not a name', (await stored(p)).name === 'Kedi', (await stored(p)).name);
  await p.type('ねこ');
  check('the whole word is', (await stored(p)).name === 'ねこ', (await stored(p)).name);
  await write(p, field, '🐈‍⬛');
  check('a black cat is a name', (await stored(p)).name === '🐈‍⬛', (await stored(p)).name);

  await word(p, 'Send');
  await p.evaluate(`globalThis.sheet = 'AbortError'; globalThis.copied = null`); await p.tap(LINK); await sleep(200);
  check('closing the share sheet is not an error', (await p.evaluate(ANSWER)) !== 'Copied' && (await p.evaluate('globalThis.copied')) === null, await p.evaluate(ANSWER));
  await p.evaluate(`globalThis.sheet = 'NotAllowedError'`); await p.tap(LINK);
  check('a refused share copies the link', await p.until(`${ANSWER} === 'Copied' && globalThis.copied.includes('#')`, 2));
  await p.evaluate(`navigator.clipboard.writeText = async () => { throw new Error('no'); }`); await p.tap(COPY);
  check('a refused copy shows the link, selected', await p.until(`document.activeElement.className === 'link' && document.activeElement.selectionEnd > 60 && ${ANSWER} === 'Copy it from here'`, 2));
  await sleep(200); await p.shot('shots/loop-copy.png');

  await word(p, 'Cat'); await p.evaluate(`localStorage.setItem('full', '1')`); await p.reload(); await p.until(READY); await word(p, 'Cat');
  await write(p, field, 'Simit');
  check('storage is full: the change is not saved and says so', (await p.evaluate(ANSWER)) === 'This change was not saved' && (await p.evaluate(value)) === '🐈‍⬛' && (await p.evaluate(READY)) === '🐈‍⬛', await p.evaluate(ANSWER));
  await p.evaluate(`document.querySelector('[name=curious]').focus()`); await p.press('Home');
  check('storage is full: a trait goes back', (await p.evaluate(`document.querySelector('[name=curious]').value`)) === String(KEDI.traits.curious));
  check('trouble: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();

  const plain = await browser.page({ before: `${owning(KEDI)}\nfor (const what of ['share', 'clipboard']) Object.defineProperty(navigator, what, { value: undefined });` });
  await plain.go(next); await plain.until(READY); await word(plain, 'Send');
  check('no share sheet: the link to copy, and a picture to save', (await plain.evaluate(`[...${PAGE}.querySelectorAll('button')].map((b) => b.textContent).join()`)) === 'Copy link,Save picture,Make a clip');
  await plain.tap('.page .act button');
  check('no clipboard: the link to copy by hand', await plain.until(`document.activeElement.className === 'link' && document.activeElement.value.includes('#')`, 2));
  check('plain http: no page error', !plain.errors.length, plain.errors.join('\n'));
  await plain.close();
}

const tab = async (p, name) => { await p.tap(`.tabs label[title=${name}]`); await p.until(`document.querySelector('.tabs label[title=${name}] input').checked`); };
/** The colours of the 256 pixels on the easel, and of the cat in the garden as it is drawn sitting. */
const EASEL_NOW = `(() => { const c = document.querySelector('.easel'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height), s = c.width / 225; return Array.from({ length: 256 }, (_, i) => { const x = Math.round((i % 16 * 14 + 8) * s), y = Math.round(((i >> 4) * 14 + 8) * s), j = (y * c.width + x) * 4; return d.data[j + 3] ? '#' + [0, 1, 2].map((k) => d.data[j + k].toString(16).padStart(2, '0')).join('') : null; }); })()`;
const looks = (cat) => { const hex = catHex(cat); return catKeys(cat, 'sit').map((k) => k && hex[k]).join(); };

async function drawing() {
  const cat = { ...BONCUK, parts: Array(10).fill(0), accessory: 0, mark: null, born: 10 };
  const p = await browser.page({ before: `${owning(cat)}\n${HANDS}\n${FULL_LATER}` }), two = await browser.page();
  await p.go(next); await p.until(READY); await word(p, 'Draw');
  const agree = async (what) => { const kept = await stored(p); check(`${what}: storage, easel and garden agree`, looks(kept) === (await p.evaluate(EASEL_NOW)).join() && JSON.stringify(await p.evaluate(`(({ rev, ...look }) => look)(kedi.sim.state.cats[0].cat)`)) === JSON.stringify((({ rev, ...look }) => look)(kept)), looks(kept)); return kept; };
  await agree('before');

  await p.tap('.easel', [4.5 / 16, 3.5 / 16]); await p.tap('.easel', [2.5 / 16, 9.5 / 16]);   // beside the cat, then the outline of its tail
  check('a tap on the tail picks it', (await p.evaluate(`document.querySelector('.row select').selectedIndex`)) === 9);
  await p.tap('.easel', [9.5 / 16, 3.5 / 16]);
  check('a tap on the face picks that', (await p.evaluate(`document.querySelector('.row select').selectedIndex`)) === 2);
  await p.tap('.easel', [1.5 / 16, 9.5 / 16]); await p.tap('.row label[title=Markings]');
  check('the tail takes the markings', (await agree('a part')).parts.join() === '0,0,0,0,0,0,0,0,0,2');
  await sleep(100); await p.shot('shots/draw-parts.png');

  await tab(p, 'Colours'); await p.evaluate(`document.querySelector('.palette :checked').focus()`);
  for (let i = 0; i < 3; i++) await p.press('ArrowRight');
  check('a coat colour by keyboard, three steps along, and the focus stays', (await agree('a colour')).coat === cat.coat + 3 && await p.evaluate(`document.activeElement.checked && document.activeElement.name === 'colour'`), (await stored(p)).coat);
  await p.shot('shots/draw-colours.png');
  await tab(p, 'Pattern'); await p.tap('.thumbs label[title=Half]');
  check('a pattern', (await agree('a pattern')).pattern === 12);
  await p.shot('shots/draw-pattern.png');

  await tab(p, 'Mark');
  const [x, y] = await p.evaluate(`(() => { const r = document.querySelector('.pad').getBoundingClientRect(); return [r.left + 12, r.top + 12]; })()`), at = (cx, cy) => [x + cx * 22, y + cy * 22];
  await p.drag([at(0, 1), at(5, 1), at(5, 4)]);                                              // in two jumps, as a quick finger
  const drawnMark = '000000' + '111111' + '000001' + '000001' + '000001' + '000000';
  check('a mark by dragging, with no gaps', (await agree('a mark')).mark?.pixels === drawnMark, (await stored(p)).mark?.pixels);
  await p.drag([at(5, 4), at(5, 2)]);
  check('starting on a painted pixel rubs out', (await stored(p)).mark.pixels === '000000' + '111111' + '0'.repeat(24), (await stored(p)).mark.pixels);
  await p.tap('.page .side .undo');
  check('a drag is one step of undo', (await agree('one step back')).mark.pixels === drawnMark);
  await p.drag([at(3, 5), at(3, 5.9), at(3, 9)]);                                            // let go below the pad, and come back with no button down
  for (const point of [at(3, 5), at(0, 3), at(4, 2)]) await p.s('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point[0], y: point[1], button: 'none', buttons: 0 });
  check('letting go outside the pad ends the line', (await stored(p)).mark.pixels === drawnMark.slice(0, 33) + '1' + '00', (await stored(p)).mark.pixels);
  await p.tap('.page .side .undo');
  await p.evaluate(`document.querySelectorAll('.pad input')[0].focus()`); await p.press(' ');
  check('a pixel by keyboard', (await stored(p)).mark.pixels[0] === '1' && await p.evaluate(`document.activeElement.getAttribute('aria-label') === 'Row 1, column 1'`));
  await p.tap('.places label[title=Forehead]');
  check('a mark on the forehead', (await agree('its place')).mark.place === 2);
  await p.shot('shots/draw-mark.png');

  await tab(p, 'Wear'); await p.tap('.thumbs label[title=Crown]'); await p.tap('.palette label:nth-child(43)');
  const crowned = await agree('a crown');
  check('a crown, in red', crowned.accessory === 11 && crowned.accessoryColour === 42);
  await p.shot('shots/draw-wear.png');
  await p.tap('.page .side .undo'); await p.tap('.page .side .undo');
  check('two steps back: no crown', (await agree('two steps back')).accessory === 0 && (await stored(p)).mark.place === 2);
  await tab(p, 'Mark'); await p.tap('.stack .undo');
  check('a cleared mark is no mark', (await agree('cleared')).mark === null);
  await p.tap('.page .side .undo'); await p.tap('.pad input:nth-child(1)');
  check('one tap on a pixel is one change', (await stored(p)).mark.pixels[0] === '0', (await stored(p)).mark.pixels);

  await word(p, 'Send'); await p.tap(COPY); await p.until('globalThis.copied', 2);
  await two.go(`${next}${(await p.evaluate('globalThis.copied')).replace(/^.*#/, '#')}`); await two.until(READY);
  check('the other phone draws the same cat', looks(await two.evaluate(`kedi.arrival.guests[0]`)) === looks(await stored(p)));

  await p.reload(); await p.until(READY); await word(p, 'Draw');
  const last = await agree('after a reload');
  await p.evaluate(`localStorage.setItem('full', '1')`); await p.reload(); await p.until(READY); await word(p, 'Draw');
  await p.tap('.easel', [9.5 / 16, 3.5 / 16]); await p.tap('.row label[title=Light]');
  check('storage is full: said at once, and the page goes back', (await p.evaluate(ANSWER)) === 'This change was not saved' && (await p.evaluate(`document.querySelector('.row [name=part]:checked').getAttribute('aria-label')`)) === 'Pattern' && looks(await agree('storage is full')) === looks(last));
  await tab(p, 'Mark'); await p.tap('.pad input:nth-child(20)');
  check('storage is full: the pad goes back too', !(await p.evaluate(`document.querySelectorAll('.pad input')[19].checked`)));
  for (const q of [p, two]) { check('drawing: no page error', !q.errors.length, q.errors.join('\n')); await q.close(); }
}

/** Draw is open here while the same cat is changed in another tab. */
async function otherTab() {
  const cat = { ...BONCUK, parts: Array(10).fill(0), accessory: 0, mark: null, born: 10 }, p = await browser.page({ before: owning(cat) });
  const elsewhere = async (patch) => { const code = pack({ ...(await stored(p)), ...patch }); await p.evaluate(`(() => { const me = JSON.parse(localStorage.getItem('kedi:me')); me.cats[0].code = '${code}'; localStorage.setItem('kedi:me', JSON.stringify(me)); })()`); };
  await p.go(next); await p.until(READY); await word(p, 'Draw');
  await elsewhere({ parts: Array(10).fill(3) });
  await p.tap('.easel', [1.5 / 16, 9.5 / 16]); await p.tap('.row label[title=Markings]');
  check('another tab coloured the parts: one more here keeps them', (await stored(p)).parts.join() === '3,3,3,3,3,3,3,3,3,2', (await stored(p)).parts);
  await elsewhere({ coat: 5 }); await p.tap('.page .side .undo');
  check("undo takes back this tab's step, not the other's", (await stored(p)).coat === 5 && (await stored(p)).parts.join() === '3,3,3,3,3,3,3,3,3,3', JSON.stringify(await stored(p)));
  await tab(p, 'Mark'); await elsewhere({ mark: { pixels: '1'.repeat(6) + '0'.repeat(30), colour: 2, place: 1 } });
  await p.tap('.pad input:nth-child(20)');
  check('another tab drew a mark: a finger here adds to it', JSON.stringify((await stored(p)).mark) === JSON.stringify({ pixels: '1'.repeat(6) + '0'.repeat(13) + '1' + '0'.repeat(16), colour: 2, place: 1 }), JSON.stringify((await stored(p)).mark));
  await elsewhere({ mark: { pixels: '1'.repeat(12) + '0'.repeat(24), colour: 2, place: 3 } });
  await p.evaluate(`document.querySelectorAll('.pad input')[35].focus()`); await p.press(' ');
  check('and so does the space bar', JSON.stringify((await stored(p)).mark) === JSON.stringify({ pixels: '1'.repeat(12) + '0'.repeat(23) + '1', colour: 2, place: 3 }), JSON.stringify((await stored(p)).mark));
  await elsewhere({ mark: { pixels: '1'.repeat(36), colour: 0, place: 0 } }); await p.tap('.places label[title=Forehead]');
  check('and its place', JSON.stringify((await stored(p)).mark) === JSON.stringify({ pixels: '1'.repeat(36), colour: 0, place: 2 }), JSON.stringify((await stored(p)).mark));
  check('another tab: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

/** Downloads, noted instead of done. */
const FILES = `globalThis.canDownload = []; HTMLAnchorElement.prototype.click = function () { if (this.download) globalThis.canDownload.push(this.download); };`;
/** Whether the garden in the shared file is, pixel by pixel, the one of the moment that the page noted. */
const SAME_GARDEN = `(async () => {
  const [{ picture }, { codeCanvas }, { default: STARTERS }, { fromJSON }, { dayOf }] = await Promise.all(['/js/render/picture.js', '/js/ui/kit.js', '/js/content/starters.js', '/js/world/format.js', '/js/travel/record.js'].map((f) => import(f)));
  const { mine, guests } = kedi.arrival, site = location.origin + '/', code = codeCanvas({ cat: mine }, { site });
  const garden = async (blob) => { const c = new OffscreenCanvas(1080, 600), g = c.getContext('2d'); g.drawImage(await createImageBitmap(blob), 0, 0); return g.getImageData(0, 0, 1080, 600).data; };
  const [a, b] = await Promise.all([await picture({ world: fromJSON(STARTERS[mine.style]), state: noted, cat: mine, others: [guests.at(-1)], day: dayOf(), date: new Date(), code, site }), sharedFile].map(garden));
  return a.every((v, i) => v === b[i]);
})()`;
/** The picture of the meeting, through a share sheet that takes it, is closed, refuses, or isn't there. */
async function postcard() {
  const p = await browser.page({ before: `${owning(KEDI)}\n${HANDS}\n${FILES}` }), ahead = (what, seconds) => p.evaluate(`new Promise((done) => { let k = 0; kedi.sim.on('${what}', () => { k = 1e9; }); while (k++ < ${seconds * 10}) kedi.step(0.1); done(); })`);
  await p.go(`${next}#${pack(BONCUK)}`); await p.until(READY); await p.evaluate(`kedi.step = kedi.sim.update; kedi.sim.update = () => {}`);   // time passes only when this check says so
  await ahead('met', 15); await p.until(`${BUTTON} === 'Send yours back' && document.querySelector('link[href$="css/pages.css"]')`, 3);
  await word(p, 'Send'); await p.evaluate(`document.querySelector('[data-words] .go').click()`); await p.until(`!${OPEN}`, 2);
  check('Send, opened by its word: "Send yours back" has done its work', !(await p.evaluate(BUTTON)), await p.evaluate(BUTTON));
  await p.evaluate(`kedi.sim.on('moment', (state) => { globalThis.noted = state; })`);
  await word(p, 'Send'); await sleep(300); await ahead('moment', 20); await sleep(300); await p.shot('shots/loop-picture.png');   // open before the height of the scene, as after "Send yours back"
  await p.tap(PICTURE); check('Send picture shares the picture alone', await p.until(`globalThis.shared === 'postcard-Kedi.png' && sharedFile.type === 'image/png'`, 5), await p.evaluate('globalThis.shared'));
  fs.writeFileSync('shots/postcard.png', Buffer.from(await p.evaluate(`(async () => btoa([...new Uint8Array(await sharedFile.arrayBuffer())].map((b) => String.fromCharCode(b)).join('')))()`), 'base64')); pictures.push({ file: 'shots/postcard.png', cat: await stored(p) });
  check('it shows the height of the meeting, though Send was open before', await p.evaluate(SAME_GARDEN), 'another picture');
  await p.evaluate(`globalThis.shared = ''; globalThis.sheet = 'AbortError'`); await p.tap(PICTURE); await p.until('globalThis.shared', 2); await sleep(100);
  check('closing the share sheet is not an error, and nothing is downloaded', !(await p.evaluate(ANSWER)) && !(await p.evaluate(`canDownload.length || document.querySelector('.big img')`)), await p.evaluate(ANSWER));
  await p.evaluate(`globalThis.sheet = 'NotAllowedError'`); await p.tap(PICTURE);
  check('a refused share: a download is tried, and the picture is there to hold', await p.until(`canDownload.join() === 'postcard-Kedi.png' && ${ANSWER} === 'Not saved? Hold the picture' && document.querySelector('.big img')?.naturalHeight === 1350`, 3), await p.evaluate(ANSWER));
  for (const [width, height] of [[390, 844], [360, 800], [320, 640], [852, 340]]) {
    await p.s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 3, mobile: true }); await sleep(150);
    const [over, shape] = await p.evaluate(`(() => { const i = document.querySelector('.big img').getBoundingClientRect(), g = ${PAGE}; return [Math.max(i.right - g.getBoundingClientRect().left - g.clientWidth, g.scrollWidth - g.clientWidth), i.width / i.height]; })()`);
    check(`the picture to hold at ${width}×${height}: all of it in its page`, over <= 0.5 && Math.abs(shape - 0.8) < 0.01, `${over} px too wide, shape ${shape}`);
  }
  await p.s('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await sleep(200); await photo(p, 'shots/loop-hold-picture.png', await stored(p));
  check('postcard: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();

  const desk = await browser.page({ width: 1440, height: 900, dpr: 1, before: `${owning(DUMAN)}\n${FILES}\nObject.defineProperty(navigator, 'share', { value: undefined });` });
  await desk.go(next); await desk.until(READY); await word(desk, 'Send'); await desk.tap(PICTURE);
  check('a computer: it is downloaded', await desk.until(`canDownload.join() === 'postcard-Duman.png' && ${ANSWER} === 'Look in your downloads'`, 5), await desk.evaluate(ANSWER));
  await desk.evaluate(`HTMLCanvasElement.prototype.toBlob = function (done) { done(null); }`); await desk.press('Escape'); await word(desk, 'Send'); await desk.tap(PICTURE);
  check('no room for a picture: it says so', await desk.until(`${ANSWER} === 'The picture could not be made'`, 5), await desk.evaluate(ANSWER));
  check('postcard on a computer: no page error', !desk.errors.length, desk.errors.join('\n'));
  await desk.close();
}

/** Every encoder a page starts, noted. globalThis.breakAt: the picture at which the phone takes it away; globalThis.unable: it can't do this size. */
const ENCODERS = `{ const Real = VideoEncoder; globalThis.encoders = []; globalThis.VideoEncoder = class extends Real {
  static isConfigSupported = async (c) => (globalThis.unable ? { supported: false } : Real.isConfigSupported(c));
  constructor(o) { super(o); this.failing = o.error; this.count = 0; encoders.push(this); }
  encode(...all) { if (++this.count >= 50 && globalThis.silent === 'pictures') return; if (this.count === globalThis.breakAt) { super.close(); this.failing(new DOMException('taken away', 'QuotaExceededError')); } else super.encode(...all); }
  get encodeQueueSize() { return this.count >= 50 && globalThis.silent === 'pictures' ? 99 : super.encodeQueueSize; }
  flush() { return globalThis.silent ? new Promise(() => {}) : super.flush(); }
}; }`;
const buttons = `[...document.querySelectorAll('.sends button')].map((b) => b.textContent).join()`;
/** How far the garden in the shared clip, at a moment of the garden, is from a picture of that moment and of now: the mean over all its pixels. */
const FROM_PICTURE = `(async () => {
  const [{ picture }, { codeCanvas }, { default: STARTERS }, { fromJSON }, { dayOf }] = await Promise.all(['/js/render/picture.js', '/js/ui/kit.js', '/js/content/starters.js', '/js/world/format.js', '/js/travel/record.js'].map((f) => import(f)));
  const { mine, guests } = kedi.arrival, site = location.origin + '/', code = codeCanvas({ cat: mine }, { site }), c = new OffscreenCanvas(1080, 600), g = c.getContext('2d', { willReadFrequently: true });
  const video = Object.assign(document.createElement('video'), { muted: true, src: URL.createObjectURL(sharedFile) }); await new Promise((done) => { video.onloadeddata = done; });
  await new Promise((done) => { video.onseeked = done; video.currentTime = noted.t - kedi.moment().reel[0].t; }); g.drawImage(video, 0, 0); const film = g.getImageData(0, 0, 1080, 600).data;
  const off = async (state) => { g.drawImage(await createImageBitmap(await picture({ world: fromJSON(STARTERS[mine.style]), state, cat: mine, others: [guests.at(-1)], day: dayOf(), date: new Date(), code, site })), 0, 0); return g.getImageData(0, 0, 1080, 600).data.reduce((sum, v, i) => sum + Math.abs(v - film[i]), 0) / film.length; };
  return [await off(noted), await off(kedi.sim.state)];
})()`;
/** A clip of the last meeting, made, shown and sent. */
async function film() {
  const start = async (before = '', options = {}) => {   // a page after its meeting, seven seconds past the height
    const p = await browser.page({ ...options, before: `${owning(KEDI)}\n${PUMP}\n${ENCODERS}\n${before}` });
    await p.go(`${next}#${pack(BONCUK)}`); await p.until('globalThis.kedi'); await p.evaluate(`kedi.sim.on('moment', (state) => { globalThis.noted = state; }); pump(2, 16)`);
    await p.until(`document.querySelector('link[href$="css/pages.css"]')`);
    await p.evaluate(`for (let k = 0; k < 40 * 60 && !globalThis.noted; k++) pump(1, 1000 / 60); pump(420, 1000 / 60)`); await p.until(WORDS, 3);
    return p;
  };
  const FILM = `document.querySelector('.page video')`, shown = `${OPEN} === 'clip' && ${FILM}?.readyState >= 2`, idle = `encoders.every((e) => e.state === 'closed')`;
  /** A phone may take the encoder away without a word. */
  const silence = Promise.all(['pictures', 'end'].map(async (what) => {
    const q = await start(); await word(q, 'Send'); await q.evaluate(`globalThis.silent = '${what}'`); await type(q, 'clip');
    check(`the encoder goes silent (${what}): it says so in the end`, await q.until(`${ANSWER} === 'The clip could not be made'`, 15) && (await q.evaluate(OPEN)) === 'send' && await q.evaluate(idle), `${await q.evaluate(ANSWER)}, ${await q.evaluate(OPEN)}`);
    await q.evaluate(`globalThis.silent = ''`); await type(q, 'clip'); check(`and the next try works (${what})`, await q.until(shown, 15), await q.evaluate(ANSWER));
    check('silence: no page error', !q.errors.length, q.errors.join('\n')); await q.close();
  }));
  const p = await start(`${HANDS}\n${FILES}`);
  await word(p, 'Send'); await sleep(200);
  check('Send: four ways to send', (await p.evaluate(buttons)) === 'Send link,Send picture,Make a clip,Copy link', await p.evaluate(buttons));
  check('and no clip is begun, nor its code loaded', !(await p.evaluate(`encoders.length || performance.getEntriesByType('resource').some((r) => /clip/.test(r.name))`)));
  await p.tap(CLIP); check('it says that it is at work', await p.until(`${ANSWER} === 'Making the clip'`, 2), await p.evaluate(ANSWER));
  check('then the clip is there', await p.until(shown, 15), await p.evaluate(ANSWER)); check('and the prompt is free again', !(await p.evaluate(ANSWER)));
  const [muted, loop, inline, controls, label, size] = await p.evaluate(`(({ muted, loop, playsInline, controls, ariaLabel, videoWidth, videoHeight }) => [muted, loop, playsInline, controls, ariaLabel, videoWidth + '×' + videoHeight])(${FILM})`);
  check('it plays by itself, without a sound, again and again', muted && loop && inline && controls && await p.until(`!${FILM}.paused && ${FILM}.currentTime > 0.1`, 3), [muted, loop, inline, controls].join()); check('a screen reader hears what it is', label === 'A clip of Kedi and Boncuk' && size === '1080×1350', `${label}, ${size}`);
  await p.shot('shots/loop-clip.png');
  await p.tap('.page .act button'); check('Send clip shares the clip alone', await p.until(`globalThis.shared === 'clip-Kedi.mp4' && sharedFile.type === 'video/mp4'`, 3), await p.evaluate('globalThis.shared'));
  const [then, now] = await p.evaluate(FROM_PICTURE); check('it shows the height of the meeting, not the garden as it is now', then < 6 && now > then * 1.5, `${then.toFixed(1)} from the height, ${now.toFixed(1)} from now`);
  await p.evaluate(`globalThis.shared = ''; globalThis.sheet = 'AbortError'`); await p.tap('.page .act button'); await p.until('globalThis.shared', 2); await sleep(100);
  check('closing the share sheet is not an error, and nothing is downloaded', !(await p.evaluate(ANSWER)) && !(await p.evaluate('canDownload.length')), await p.evaluate(ANSWER));
  await p.evaluate(`globalThis.sheet = 'NotAllowedError'`); await p.tap('.page .act button'); check('a refused share: it is downloaded', await p.until(`canDownload.join() === 'clip-Kedi.mp4' && ${ANSWER} === 'Look in your downloads'`, 3), await p.evaluate(ANSWER));

  await word(p, 'Send'); await p.evaluate(`globalThis.breakAt = 50`); await p.tap(CLIP);
  check('the phone takes the encoder away: it says so, and Send stays', await p.until(`${ANSWER} === 'The clip could not be made'`, 10) && (await p.evaluate(OPEN)) === 'send' && await p.evaluate(idle), `${await p.evaluate(ANSWER)}, ${await p.evaluate(OPEN)}`);
  await p.evaluate(`globalThis.breakAt = 0; globalThis.unable = true`); await sleep(100); await p.tap(CLIP); check('an encoder that can do less: the same', await p.until(`${ANSWER} === 'The clip could not be made'`, 5) && await p.evaluate(idle), await p.evaluate(ANSWER));
  await p.evaluate(`globalThis.unable = false; encoders.length = 0`); await p.tap(CLIP); await p.tap(CLIP); check('the next try works, and two taps make one clip', await p.until(shown, 15) && (await p.evaluate(`encoders.length === 1 && ${idle}`)), await p.evaluate('encoders.length'));
  await word(p, 'Send'); await p.evaluate(`encoders.length = 0`); await p.tap(CLIP); await p.until('encoders.length', 3); await word(p, 'Cat');
  check('another page opened meanwhile stays, and nothing is said', await p.until(`encoders.length && ${idle}`, 15) && (await sleep(300), await p.evaluate(OPEN)) === 'cat' && !(await p.evaluate(ANSWER)), `${await p.evaluate(OPEN)}, ${await p.evaluate(ANSWER)}`);
  await type(p, 'clip'); check('typed, it is the same clip', await p.until(shown, 15));
  for (const [width, height] of [[390, 844], [320, 568], [844, 390], [1280, 800]]) {
    await p.s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: width < 900 }); await sleep(200);
    const at = `at ${width}×${height}`, fits = (what) => p.evaluate(`(() => { const g = ${PAGE}, box = g.getBoundingClientRect(), s = document.querySelector('.paper').getBoundingClientRect(), r = document.querySelector('${what}').getBoundingClientRect(), b = [...g.querySelectorAll('button')].at(-1).getBoundingClientRect(); return { sky: Math.max(s.top, s.left), scroll: g.scrollHeight - g.clientHeight, wide: g.scrollWidth - g.clientWidth, shape: r.width / r.height, width: r.width, below: Math.max(r.bottom, b.bottom) - box.bottom }; })()`);
    const good = ({ sky, scroll, wide, below }) => sky >= 130 && scroll <= 0 && wide <= 0 && below <= 0.5;
    let f = await fits('.page video'); check(`the clip ${at}: all of it and its button in sight`, good(f) && Math.abs(f.shape - 0.8) < 0.01 && f.width >= 120, JSON.stringify(f)); await p.shot(`shots/loop-clip-${width}.png`);
    await word(p, 'Send'); await sleep(200); f = await fits('.big canvas'); const more = width === 320 ? 40 : height < 500 ? 60 : 0; check(`Send ${at}: the code and all four buttons${more ? ', and a little to scroll' : ''}`, good({ ...f, scroll: f.scroll - more, below: width === 320 ? f.below - 40 : f.below }) && f.width >= 170, JSON.stringify(f)); await p.shot(`shots/loop-send-${width}.png`);
    await type(p, 'clip'); await p.until(shown, 15); await sleep(100);
  }
  /* a piece that was in that moment is no longer in the garden */
  const gone = await p.evaluate(`import('/js/keep/pieces.js').then(({ removePiece }) => { const ids = [...new Set(kedi.moment().state.creatures.map((c) => c.sprite))]; ids.forEach((id) => removePiece(kedi.garden, id)); kedi.sim.survey(kedi.garden.things); kedi.scene.invalidate(); return ids.length; })`);
  await word(p, 'Send'); await sleep(300); await type(p, 'clip'); check('its animals were taken out of the garden since: there is still a clip', gone > 0 && await p.until(shown, 15), `${gone} ${await p.evaluate(ANSWER)}`);
  await word(p, 'Send'); await sleep(300); await p.evaluate(`globalThis.shared = ''; globalThis.sheet = ''`); await p.tap(PICTURE); check('and a picture', await p.until(`globalThis.shared === 'postcard-Kedi.png'`, 3), await p.evaluate(ANSWER));
  check('film: no page error', !p.errors.length, p.errors.join('\n')); await p.close(); await silence;

  const [still, old, desk] = await Promise.all([start('', { reduced: true }), start(`delete globalThis.VideoEncoder;\n${HANDS}`), start(`${FILES}\nObject.defineProperty(navigator, 'share', { value: undefined });`, { width: 1440, height: 900, dpr: 1 })]);
  await type(still, 'clip'); await still.until(shown, 20); await sleep(300); check('reduced motion: it waits to be started', await still.evaluate(`${FILM}.paused && ${FILM}.controls`));
  await word(old, 'Send'); await sleep(200); check('a browser without an encoder: Send as it was', (await old.evaluate(buttons)) === 'Send link,Send picture,Copy link', await old.evaluate(buttons));
  await type(old, 'help'); await old.until(`${OPEN} === 'help'`, 3); check('help has no clip there', !(await old.evaluate(`[...document.querySelectorAll('.tags button')].some((b) => b.textContent === 'clip')`)));
  await type(old, 'clip'); check('and the word is answered', await old.until(`${ANSWER} === "This browser can't make clips"`, 2) && (await old.evaluate(OPEN)) === 'help', await old.evaluate(ANSWER));
  await word(desk, 'Send'); await sleep(200); check('a computer: three ways', (await desk.evaluate(buttons)) === 'Copy link,Save picture,Make a clip', await desk.evaluate(buttons)); await desk.shot('shots/loop-send-computer.png');
  await desk.tap('.sends .act:nth-child(3) button'); await desk.until(shown, 15); await desk.tap('.page .act button');
  check('Save clip downloads it', await desk.until(`canDownload.join() === 'clip-Kedi.mp4' && ${ANSWER} === 'Look in your downloads'`, 3) && (await desk.evaluate(`document.querySelector('.page .act button').textContent`)) === 'Save clip', await desk.evaluate(ANSWER));
  for (const q of [still, old, desk]) { check('film elsewhere: no page error', !q.errors.length, q.errors.join('\n')); await q.close(); }
}

/** The frames of a page in the hand of the check: pump(n, ms) draws n of them, so many ms apart. */
const PUMP = `{ let waiting = [], at = performance.now(); globalThis.requestAnimationFrame = (fn) => waiting.push(fn); globalThis.pump = (n, ms) => { while (n--) { at += ms; const now = waiting; waiting = []; now.forEach((fn) => fn(at)); } }; }`;
/** What the page keeps for a clip. */
async function reel() {
  const p = await browser.page({ before: `${owning(KEDI)}\n${PUMP}` }), kept = () => p.evaluate(`(() => { const { reel, state } = kedi.moment(), t = reel.map((s) => s.t); return { n: t.length, long: t.at(-1) - t[0], end: t.at(-1), widest: Math.max(...t.slice(1).map((v, i) => v - t[i])), now: kedi.sim.state.t, height: state.t }; })()`), show = (r) => JSON.stringify(r);
  await p.go(`${next}#${pack(BONCUK)}`); await p.until('globalThis.kedi');
  await p.evaluate(`kedi.sim.on('moment', () => { globalThis.noted = true; }); pump(2, 16)`);
  await p.evaluate(`for (let k = 0; k < 40 * 60 && !globalThis.noted; k++) pump(1, 1000 / 60)`); let r = await kept();
  check('at the height of a meeting: a clip of the seconds before it', r.end >= r.height - 0.05 && r.long > 5.9 && r.long <= 6.01, show(r));
  await p.evaluate('pump(150, 1000 / 60)'); r = await kept();
  check('later: four seconds before the height and two after it', Math.abs(r.end - r.height - 2) < 0.06 && r.long > 5.9 && r.long <= 6.01 && r.now > r.end + 0.4, show(r));
  await p.close();

  const alone = await browser.page({ before: `${owning(KEDI)}\n${PUMP}` });
  await alone.go(next); await alone.until('globalThis.kedi');
  const look = () => alone.evaluate(`(() => { const t = kedi.moment().reel.map((s) => s.t); return { n: t.length, long: t.at(-1) - t[0], end: t.at(-1), widest: Math.max(...t.slice(1).map((v, i) => v - t[i])), now: kedi.sim.state.t }; })()`);
  await alone.evaluate('pump(120 * 120, 1000 / 120)'); r = await look();
  check('two minutes at 120 frames a second: still six seconds, 30 a second', r.n <= 187 && r.n >= 170 && r.long > 5.9 && r.long <= 6.01 && r.widest < 0.05 && r.now - r.end < 0.05, show(r));
  await alone.evaluate(`kedi.sim.pause(true); pump(600, 1000 / 60)`); const still = await look();
  check('a paused garden adds nothing', still.n === r.n && still.end === r.end, show(still));
  await alone.evaluate(`kedi.sim.pause(false); pump(600, 1000 / 24)`); r = await look();
  check('a slow screen: every frame of it', r.n > 140 && r.n < 150 && r.long <= 6.01, show(r));
  check('reel: no page error', !p.errors.length && !alone.errors.length, [...p.errors, ...alone.errors].join('\n'));
  await alone.close();
}

/** Tap the button that says this, on the strip. */
async function tapOn(p, text) {
  const mark = `(() => { document.querySelector('[data-tap]')?.removeAttribute('data-tap'); const b = [...document.querySelectorAll('[data-strip] button')].find((e) => e.offsetParent && e.textContent === ${JSON.stringify(text)}); b?.setAttribute('data-tap', ''); return !!b; })()`;
  if (!await p.until(mark, 5)) throw new Error(`No button says ${text}`);
  await p.tap('[data-tap]');
}
/** Somebody who has never been here: what this is, a cat of their own, and only then the garden. */
async function newcomer() {
  const TITLE = `[document.querySelector('[data-name]').textContent, document.querySelector('[data-clock]').textContent].join(' ').trim()`, BUTTONS = `[...document.querySelectorAll('[data-act] button, .page .act button')].filter((b) => b.offsetParent).map((b) => b.textContent).join()`;
  const LEAD = `document.querySelector('[data-act]:not([hidden]) .lead')?.textContent`, NO_SHEET = `!document.querySelector('.sheet') && getComputedStyle(document.querySelector('[data-strip]')).visibility === 'visible'`, THREE = 'Make it your cat,What is this?,I already have a cat';
  const FIRST = `{ const draw = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (...a) { if (!globalThis.first && this.canvas.matches?.('[data-world]')) globalThis.first = getComputedStyle(document.querySelector('[data-strip]')).visibility; return draw.apply(this, a); }; }`;
  const WELCOME = 'Postcards from Kedi', ONE = 'Make your cat 1 of 2', TWO = 'Make your cat 2 of 2', is = (p, title) => p.until(`${TITLE} === '${title}' && !${PAGE}.hidden`, 8), cats = (p) => p.evaluate(`${STORED}?.length ?? 0`).catch(() => 0);
  const ahead = (p, seconds) => p.evaluate(`for (let k = 0; k < ${seconds * 10}; k++) kedi.sim.update(0.1)`), done = async (p, name) => { check(`newcomer, ${name}: no page error`, !p.errors.length, p.errors.join('\n')); await p.close(); };
  const look = ({ coat, markings, light, outline, pattern, parts }) => JSON.stringify([coat, markings, light, outline, pattern, parts]), here = (p) => p.evaluate('kedi.arrival.mine'), colour = async (p, n) => { await p.tap('.tabs label[title=Colours]'); await p.tap(`.palette label:nth-child(${n + 1})`); };
  const alone = async (more = {}) => { const p = await browser.page(more); await p.go(next); await is(p, WELCOME); return p; }, make = async (p, button = 'Make your cat') => { await tapOn(p, button); await is(p, ONE); };

  async function fromTheStart() {
    const p = await alone({ before: `${HANDS}\n${FIRST}` });
    check('newcomer: the garden comes first, without the paper', (await p.evaluate('globalThis.first')) === 'hidden', await p.evaluate('globalThis.first'));
    check('newcomer: then the welcome, by itself', (await p.evaluate(TITLE)) === WELCOME && (await p.evaluate(BUTTONS)) === 'Make your cat,I already have a cat' && !await p.evaluate(WORDS), await p.evaluate(BUTTONS));
    check('newcomer: nothing is mine yet', (await cats(p)) === 0);
    await make(p); let cat = await stored(p);
    check('make: it is stored at once, the white Kedi', (await cats(p)) === 1 && look(cat) === look(KEDI) && cat.name === 'Kedi', JSON.stringify(cat));
    await write(p, '.who input', 'Simit'); check('make: a name, and the paper keeps its title', (await stored(p)).name === 'Simit' && (await p.evaluate(TITLE)) === ONE, await p.evaluate(TITLE));
    await p.press('Enter'); await colour(p, 30); cat = await stored(p);
    check('make: a colour, stored and in the garden', cat.coat === 30 && (await here(p)).coat === 30, cat.coat);
    await sleep(150); await p.shot('shots/newcomer-look.png');
    await tapOn(p, 'Surprise me'); const chance = await stored(p);
    check('make: "Surprise me" gives another look and leaves the name', look(chance) !== look(cat) && chance.name === 'Simit' && look(await here(p)) === look(chance));
    await tapOn(p, 'Undo'); check('make: Undo brings the one before back, exactly', pack(await stored(p)) === pack(cat) && look(await here(p)) === look(cat));
    await tapOn(p, 'Next: its nature'); check('make: then its nature', await is(p, TWO));
    await p.evaluate(`document.querySelector('[name=bold]').focus()`); await p.press('End'); await p.evaluate(`(() => { const s = document.querySelector('.line select'); s.selectedIndex = 6; s.dispatchEvent(new Event('change')); })()`);
    cat = await stored(p); check('make: a trait and a habit', cat.traits.bold === 7 && cat.habit === 6, JSON.stringify([cat.traits, cat.habit]));
    await sleep(150); await p.shot('shots/newcomer-nature.png');
    await tapOn(p, 'Back to its looks'); check('make: back to its looks, with its name', await is(p, ONE) && (await p.evaluate(`document.querySelector('.who input').value`)) === 'Simit');
    await tapOn(p, 'Next: its nature'); await is(p, TWO); await tapOn(p, 'Let Simit into the garden');
    check('make: in the garden, with its name and the words', await p.until(`${PAGE}.hidden && ${NO_SHEET} && ${WORDS} && ${READY} === 'Simit'`, 3) && (await p.evaluate(LOG)).endsWith('Simit is yours'), await p.evaluate(LOG));
    await sleep(200); await p.shot('shots/newcomer-garden.png');
    await p.reload(); await p.until(READY); await sleep(600);
    check('opened again: an owner, and no welcome', await p.evaluate(`kedi.arrival.owner && ${PAGE}.hidden && ${NO_SHEET} && ${WORDS}`) && pack(await here(p)) === pack(cat));
    await done(p, 'from the start');
  }
  async function afterAScan() {
    const p = await browser.page(), text = (cat, more) => `${cat.name} is a friend's cat, here on a visit. The kitten ${more}can be yours.`; await p.go(`${next}#${pack(BONCUK)}`); await p.until(READY); await sleep(500);
    check('after a scan: the cats, and nothing in front of them', await p.evaluate(`${NO_SHEET} && ${PAGE}.hidden && !(${BUTTON})`)); await ahead(p, 15);
    check('once they have met: who that is, and what one can do', await p.until(`${BUTTONS} === '${THREE}'`, 3) && (await p.evaluate(LEAD)) === text(BONCUK, 'takes after it, and '), `${await p.evaluate(LEAD)} ${await p.evaluate(BUTTONS)}`);
    await sleep(200); await p.shot('shots/newcomer-scanned.png');
    await tapOn(p, 'What is this?'); check('what is this: the welcome, and a way back', await is(p, WELCOME) && (await p.evaluate(BUTTONS)) === 'Make your cat,Back to the garden', await p.evaluate(BUTTONS));
    await tapOn(p, 'Back to the garden'); check('and back', await p.until(`${NO_SHEET} && ${BUTTONS} === '${THREE}'`, 2));
    await tapOn(p, 'I already have a cat'); check('bring: a sheet too', await is(p, 'Bring your cat')); await tapOn(p, 'Back'); check('bring: back to the strip', await p.until(`${NO_SHEET} && ${BUTTONS} === '${THREE}'`, 2));
    await make(p, 'Make it your cat'); const looksOf = [];
    for (let k = 0; k < 8; k++) { await tapOn(p, 'Surprise me'); looksOf.push(await stored(p)); }
    check('a surprise still takes after the visitor', looksOf.every((c) => (c.coat === BONCUK.coat || c.markings === BONCUK.markings) && c.parents[0] === BONCUK.id % 2 ** 24) && new Set(looksOf.map(look)).size > 4, looksOf.map(look).join());
    await done(p, 'after a scan');
    const q = await browser.page(); await q.go(`${next}#${pack(BONCUK)}`); await q.until(READY); await ahead(q, 15); await q.until(LEAD, 3); await q.evaluate(`location.hash = '${pack(DUMAN)}'`); await sleep(500); await q.until(READY); await ahead(q, 15);
    check('a second friend: the kitten is still the first one\'s', await q.until(`${LEAD} === ${JSON.stringify(text(DUMAN, ''))}`, 3), await q.evaluate(LEAD)); await done(q, 'two friends');
  }
  async function byKeys() {
    const p = await alone(), to = async (name) => { for (let k = 0; k < 60; k++) { await p.press('Tab'); if ((await p.evaluate(`(document.activeElement.getAttribute('aria-label') || document.activeElement.name || document.activeElement.textContent).trim()`)) === name) return true; } return false; };
    const way = [await to('Make your cat') && await p.press('Enter') || await is(p, ONE), await to('Surprise me') && await p.press('Enter') || look(await stored(p)) !== look(KEDI), await to('Next: its nature') && await p.press('Enter') || await is(p, TWO), await to('bold')];
    const bold = (await stored(p)).traits.bold; await p.press(bold > 3 ? 'ArrowLeft' : 'ArrowRight'); way.push((await stored(p)).traits.bold !== bold, await to('Let Kedi into the garden') && await p.press('Enter') || await p.until(`${PAGE}.hidden && ${WORDS}`, 3));
    check('with the keyboard alone, from the first button to the garden', way.every(Boolean), way.join()); await done(p, 'by keys');
  }
  /** The first day: three things to do, where the needs will be. */
  const TODAY = `document.querySelector('[data-today]')`, STEPS = `[...${TODAY}.querySelectorAll('.first button')].filter((b) => b.offsetParent).map((b) => b.querySelector('b').textContent).join()`, NEEDS = `${TODAY}.querySelectorAll('.needs [role=img]').length`;
  const intoTheGarden = async (p, button) => { await make(p, button); await tapOn(p, 'Next: its nature'); await is(p, TWO); await tapOn(p, 'Let Kedi into the garden'); await p.until(`${PAGE}.hidden && ${NO_SHEET}`, 3); };
  async function firstDay() {
    const p = await alone({ before: HANDS }); await make(p); await colour(p, 30); await write(p, '.who input', 'Simit'); await p.press('Enter'); await tapOn(p, 'Next: its nature'); await is(p, TWO); await tapOn(p, 'Let Simit into the garden');
    check('first steps: all three, with the new name, in the place of the needs', await p.until(`${STEPS} === 'Play with Simit,Build its garden,Send Simit to a friend' && !${NEEDS}`, 2) && !(await p.evaluate(BUTTON)), `${await p.evaluate(STEPS)} ${await p.evaluate(BUTTON)}`);
    await p.tap('.first button:nth-of-type(1)'); check('play: the yarn is there, and it is said', await p.until(`/^(Here is the yarn|The yarn is there already)$/.test(${ANSWER})`, 2), await p.evaluate(ANSWER));
    await p.evaluate(`document.querySelector('.first button').focus()`); for (let k = 0; k < 30 && !(await p.evaluate(`${STORED}[0].today?.did.length`)); k++) { await p.evaluate('kedi.sim.play()'); await ahead(p, 5); }
    check('play: once they have played it goes away, and the focus stays on the strip', await p.until(`${STEPS} === 'Build its garden,Send Simit to a friend' && document.activeElement.matches('[data-name]')`, 4), `${await p.evaluate(STEPS)} ${await p.evaluate(FOCUS)}`);
    await p.tap('.first button:nth-of-type(1)'); check('build: opens Build', await p.until(`${OPEN} === 'build'`, 5)); await p.press('Escape'); check('build: nothing built, so it stays', await p.until(`${STEPS} === 'Build its garden,Send Simit to a friend'`, 2));
    await p.tap('.first button:nth-of-type(1)'); await p.until(`${OPEN} === 'build'`, 5); await p.tap('.goods label[title=Rock]'); await sleep(900);
    for (const at of [[0.5, 0.2], [0.3, 0.25], [0.7, 0.25], [0.5, 0.1], [0.2, 0.1], [0.8, 0.15]]) if (!(await p.evaluate('kedi.garden.id'))) await p.tap('[data-garden]', at);
    await tapOn(p, 'Done'); check('build: gone after the first piece', await p.until(`${STEPS} === 'Send Simit to a friend'`, 2), `${await p.evaluate(STEPS)} ${await p.evaluate('kedi.garden.id')}`);
    check('no passport is offered while something is left', !(await p.evaluate(BUTTON)));
    await p.tap('.first button'); check('send: opens Send', await p.until(`${OPEN} === 'send'`, 5)); await p.press('Escape');
    check('then the needs are there, and a passport is offered', await p.until(`${NEEDS} === 4 && !${STEPS} && ${BUTTON} === 'Save a passport for Simit'`, 2), `${await p.evaluate(STEPS)} ${await p.evaluate(BUTTON)}`);
    await word(p, 'Draw'); await colour(p, 12); await p.press('Escape'); check('drawn again after that: no step comes back', await p.until(`${NEEDS} === 4 && !${STEPS}`, 2)); await done(p, 'the first day');
    const q = await browser.page(); await q.go(`${next}#${pack(BONCUK)}`); await q.until(READY); await ahead(q, 15); await intoTheGarden(q, 'Make it your cat');
    check('with a visitor: Send Kedi back', await q.until(`${STEPS}.endsWith('Send Kedi back')`, 2), await q.evaluate(STEPS)); await done(q, 'the first day, with a visitor');
  }
  async function firstDaySizes() {
    await Promise.all([[320, 568, 2], [390, 844, 3], [852, 340, 3], [1280, 800, 1]].map(async ([width, height, dpr]) => {
      const p = await alone({ width, height, dpr }); await intoTheGarden(p); await p.until(`${STEPS}.length`, 2); await sleep(400);
      const seen = await p.evaluate(`(() => { const box = (e) => e.getBoundingClientRect(), strip = box(document.querySelector('[data-strip]')), today = box(${TODAY}), log = box(document.querySelector('[data-log]')), line = box(document.querySelector('[data-log]').lastElementChild), inside = (r, o) => r.left >= o.left - 1 && r.right <= o.right + 1 && r.top >= o.top - 1 && r.bottom <= o.bottom + 1;
        return { steps: [...${TODAY}.querySelectorAll('.first button')].filter((b) => inside(box(b), today)).length, tall: Math.min(...[...${TODAY}.querySelectorAll('.first button')].map((b) => box(b).height)), text: [...${TODAY}.querySelectorAll('.first span')].filter((s) => s.offsetParent && inside(box(s), today)).length, line: inside(line, log), words: [...document.querySelectorAll('[data-words] button')].every((b) => inside(box(b), { left: strip.left, right: strip.right, top: 0, bottom: innerHeight })), sky: Math.max(strip.top, strip.left), over: document.querySelector('.paper').scrollWidth - document.querySelector('.paper').clientWidth }; })()`);
      check(`first steps at ${width}×${height}: all three, a line of the log and the words in sight, and 130px of garden`, seen.steps === 3 && seen.text === (height > 500 ? 3 : 0) && seen.tall >= (height > 500 ? 44 : 26) && seen.line && seen.words && seen.sky >= 130 && seen.over <= 0, JSON.stringify(seen));
      await p.shot(`shots/first-steps-${width}.png`); await done(p, `the first day at ${width}×${height}`);
    }));
  }
  async function brokenOff() {
    const p = await alone(); await make(p); await colour(p, 30); await p.reload(); await p.until(READY); await sleep(600);
    check('closed in the middle: it is mine, with its colour, in the garden', await p.evaluate(`kedi.arrival.owner && kedi.arrival.mine.coat === 30 && ${NO_SHEET} && ${PAGE}.hidden && ${WORDS}`)); await done(p, 'broken off');
    const q = await alone(); await make(q); await colour(q, 30); await q.evaluate(`location.hash = '${pack(BONCUK)}'`);
    check('a code scanned while making it: a visit, and nothing drawn is lost', await q.until(`globalThis.kedi?.arrival.guests.length === 1 && kedi.arrival.owner && kedi.arrival.mine.coat === 30`, 5) && (await cats(q)) === 1); await done(q, 'scanned while making');
    const r = await alone(); await r.evaluate(`location.hash = '${pack(BONCUK)}'`);
    check('a code scanned at the welcome: the cats first, and a kitten that takes after the visitor', await r.until(`globalThis.kedi?.arrival.news === 'visit' && kedi.arrival.mine.parents?.[0] === ${BONCUK.id % 2 ** 24} && ${NO_SHEET}`, 5) && (await cats(r)) === 0); await done(r, 'scanned at the welcome');
  }
  /** The welcome in one tab, a friend's code in another, and the cat is made in one of them: a different kitten waits in the other. */
  async function besideEachOther() {
    const HOME = `globalThis.kedi?.arrival.owner && ${NO_SHEET} && ${PAGE}.hidden && ${WORDS}`, DEAF = `addEventListener('storage', (e) => e.stopImmediatePropagation(), true);`;   // a phone may put a tab to sleep, and it never hears of it
    await Promise.all([['', 'welcome'], ['', 'visit'], [DEAF, 'welcome'], [DEAF, 'visit']].map(async ([before, first]) => {
      const one = await alone({ before }), two = await browser.page({ beside: one, before }), at = `two tabs, made at the ${first} first${before && ', and the other one doesn\'t hear of it'}`;
      await two.go(`${next}#${pack(BONCUK)}`); await two.until(READY); await ahead(two, 15); await two.until(`${BUTTON} === 'Make it your cat'`, 3);
      const [here, there] = first === 'welcome' ? [one, two] : [two, one]; await make(here, first === 'welcome' ? 'Make your cat' : 'Make it your cat'); await colour(here, 30);
      if (before) await tapOn(there, first === 'welcome' ? 'Make it your cat' : 'Make your cat');
      check(`${at}: the other shows that cat, in its garden`, await there.until(HOME, 5) && (await word(there, 'Cat'), await there.until(`kedi.arrival.mine.coat === 30`, 2)) && (await cats(there)) === 1, `${await cats(there)} ${await there.evaluate(TITLE)}`);
      await colour(here, 12); check(`${at}: and drawing goes on where it was`, (await here.evaluate(TITLE)) === ONE && (await stored(here)).coat === 12 && (await cats(here)) === 1, await here.evaluate(TITLE));
      check(`${at}: no page error`, !two.errors.length, two.errors.join('\n')); await done(one, at);   // and the tab beside it
    }));
  }
  /** The signal goes right after the first frame: nothing loads, and nothing fails. */
  async function stalled() {
    await Promise.all([['desk.js', false], ['pages.css', false], ['startpages.js', false], ['startpages.js', true]].map(async ([file, press]) => {
      const p = await browser.page(); await p.s('Fetch.enable', { patterns: [{ urlPattern: `*/${file}*` }] }); await p.go(next); await p.until('globalThis.kedi');
      const at = `${file} neither comes nor fails`; check(`${at}: after some seconds the paper is there, says so and has its buttons`, await p.until(`${NO_SHEET} && ${ANSWER} === 'Still loading' && ${BUTTONS} === '${THREE}'`, 7), `${await p.evaluate(ANSWER)} ${await p.evaluate(BUTTONS)} ${await p.evaluate(NO_SHEET)}`);
      await sleep(3300); check(`${at}: and goes on saying so`, (await p.evaluate(ANSWER)) === 'Still loading', await p.evaluate(ANSWER)); if (file === 'desk.js') await p.shot('shots/newcomer-stalled.png');
      if (press) { await tapOn(p, 'Make it your cat'); check(`${at}: the cat can be mine meanwhile`, await p.until(WORDS, 2) && (await cats(p)) === 1); }
      await p.s('Fetch.disable'); check(`${at}: once it is there, ${press ? 'the first step' : 'the welcome'} opens`, await is(p, press ? ONE : WELCOME) && !await p.evaluate(ANSWER), await p.evaluate(TITLE)); await done(p, at);
    }));
  }
  async function notLoaded() {
    await Promise.all(['startpages', 'desk'].map(async (file) => {
      const p = await browser.page(); await p.s('Network.setBlockedURLs', { urls: [`*/${file}.js*`] }); await p.go(next);
      check(`${file}.js does not load: the paper comes and says so, with its buttons`, await p.until(`${ANSWER} === 'Could not load this. Try again later' && ${NO_SHEET} && ${BUTTONS} === '${THREE}'`, 8), `${await p.evaluate(ANSWER)} ${await p.evaluate(BUTTONS)}`);
      const top = `document.querySelector('[data-act] button').getBoundingClientRect().top`, was = await p.evaluate(top); await sleep(3400);
      check(`${file}.js does not load: nothing moves under a finger later on`, (await p.evaluate(top)) === was, `${was} ${await p.evaluate(top)}`);
      await p.shot(`shots/newcomer-no-${file}.png`); await tapOn(p, 'Make it your cat');
      check(`${file}.js does not load: the cat is mine all the same, and the words are there`, await p.until(`${WORDS} && ${NO_SHEET} && ${ANSWER} === 'Could not load this. Try again later'`, 5) && (await cats(p)) === 1); await done(p, `without ${file}.js`);
    }));
  }
  async function noStorage() {
    const p = await browser.page({ before: NO_STORAGE }); await p.go(next); await p.until(READY); await sleep(600);
    check('storage is off: no welcome by itself, and it says why', await p.evaluate(`${NO_SHEET} && ${BUTTONS} === '${THREE}'`) && (await p.evaluate(LOG)).includes(NOT_KEPT), await p.evaluate(LOG)); await p.evaluate(`document.querySelector('[data-log]').replaceChildren()`);
    await tapOn(p, 'What is this?'); await is(p, WELCOME); await tapOn(p, 'Make your cat');
    check('storage is off: it says so again, and the buttons stay', await p.until(`${NO_SHEET} && ${PAGE}.hidden && ${BUTTONS} === '${THREE}'`, 3) && (await p.evaluate(LOG)) === NOT_KEPT, await p.evaluate(LOG)); await done(p, 'no storage');
    const q = await browser.page(); await q.go(`${next}#${pack(KEDI).slice(0, 50)}`); await q.until(READY); await sleep(600);
    check('a code that can\'t be read: the strip says so, and has the buttons', await q.evaluate(`${NO_SHEET} && ${BUTTONS} === '${THREE}'`) && (await q.evaluate(LOG)).includes('This code could not be read.') && !await q.evaluate(LEAD), await q.evaluate(LOG)); await done(q, 'unread');
  }
  async function already() {
    const p = await alone(); await tapOn(p, 'I already have a cat'); check('I already have a cat: a sheet', await is(p, 'Bring your cat')); await sleep(150); await p.shot('shots/newcomer-bring.png');
    await tapOn(p, 'Back'); check('bring: back to the welcome', await is(p, WELCOME)); await tapOn(p, 'I already have a cat'); await is(p, 'Bring your cat');
    await write(p, '.bring input', `my cat ${browser.url}#${pack(DUMAN, PASSPORT, { bond: 40, gifts: [0, 0, 0, 0, 0, 0] })}`); await p.press('Enter');
    check('bring: a passport asks', await p.until(`${NO_SHEET} && ${BUTTON} === 'Yes, this is my cat'`, 5)); await tapOn(p, 'Yes, this is my cat');
    check('bring: and is there, with the words', await p.until(`globalThis.kedi?.arrival.owner && ${READY} === 'Duman' && ${WORDS}`, 5)); await done(p, 'already');
  }
  await Promise.all([fromTheStart, afterAScan, byKeys, firstDay, firstDaySizes, brokenOff, besideEachOther, stalled, notLoaded, noStorage, already].map((part) => part()));
}

const cleared = `location.hash === '' && globalThis.kedi`;
/** Save a passport, lose everything, and bring the cat back. */
async function lostAndFound() {
  const simit = { ...SAMPLES[3], name: 'Simit', traits: { curious: 0, lively: 7, bold: 3, friendly: 5, bossy: 1 }, rev: 0 }, life = { bond: 40, gifts: [3, 0, 1, 0, 2, 0] };
  const me = `try { if (!localStorage.getItem('was')) { localStorage.setItem('was', '1'); localStorage.setItem('garden-cat:index', 'mine'); localStorage.setItem('other', 'mine'); localStorage.setItem('kedi:me', '${JSON.stringify({ v: 1, out: simit.id, cats: [{ code: pack(simit, PASSPORT, life) }, { code: pack(DUMAN) }] })}'); } } catch {}`;
  const [p, two] = await Promise.all([browser.page({ before: `${me}\n${HANDS}\n${FILES}` }), browser.page({ before: owning(KEDI) })]);
  await p.go(next); await p.until(READY);
  await p.until(`document.querySelector('link[href$="css/pages.css"]')`); await sleep(300);
  check('a cat that was never changed: no passport is offered', !(await p.evaluate(BUTTON)));
  await word(p, 'Cat'); await write(p, '.field input', 'Mavi'); await write(p, '.field input', 'Simit'); await p.press('Escape');
  check('once it was changed, one is', await p.until(`${BUTTON} === 'Save a passport for Simit'`, 2), await p.evaluate(BUTTON));
  await p.tap('[data-act] button'); await p.until(`${OPEN} === 'save' && document.querySelector('.card')?.naturalWidth`, 15);
  const wide = await p.evaluate(`document.querySelector('.card').naturalWidth - 144`), kept = { ...(await stored(p)) };
  check('the passport: its code is a whole number of pixels to a module', wide % 16 === 0 && wide >= 912, wide);
  await sleep(200); await photo(p, 'shots/loop-save.png', kept);
  await p.evaluate(`(async () => { const i = document.querySelector('.card'), c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); globalThis.card = c.toDataURL('image/png').split(',')[1]; })()`);
  fs.writeFileSync('shots/passport.png', Buffer.from(await p.evaluate('globalThis.card'), 'base64')); pictures.push({ file: 'shots/passport.png', cat: kept, life });
  const marks = async () => JSON.parse(await p.evaluate(`JSON.stringify(${STORED}[0])`));
  await p.evaluate(`globalThis.sheet = 'AbortError'`); await p.tap('.page .act button'); await sleep(200);
  check('closing the share sheet: not saved', !(await marks()).saved && (await p.evaluate('globalThis.shared')) === 'passport-Simit.png');
  await p.evaluate(`globalThis.sheet = 'NotAllowedError'`); await p.tap('.page .act button');
  check('a phone with no share sheet: a download is tried, and nobody says it worked', await p.until(`globalThis.canDownload.join() === 'passport-Simit.png' && ${ANSWER} === 'Not saved? Hold the picture'`, 2) && !(await marks()).saved, await p.evaluate(ANSWER));
  await sleep(100); await p.shot('shots/loop-hold.png');
  await p.evaluate(`globalThis.sheet = ''`); await p.tap('.page .act button');
  check('shared: saved', await p.until(`${ANSWER} === 'Saved'`, 2) && (await marks()).saved, await p.evaluate(ANSWER));
  await p.press('Escape'); await sleep(100);
  check('a saved cat: no more offers', !(await p.evaluate(BUTTON)));
  const desk = await browser.page({ width: 1440, height: 900, dpr: 1, before: `${owning(DUMAN)}\n${FILES}` });
  await desk.go(next); await desk.until(READY); await type(desk, 'save'); await desk.until(`document.querySelector('.card')?.naturalWidth`, 15); await desk.tap('.page .act button');
  check('a computer: it is downloaded', await desk.until(`globalThis.canDownload.join() === 'passport-Duman.png' && ${ANSWER} === 'Look in your downloads' && ${STORED}[0].saved`, 2), await desk.evaluate(ANSWER));
  await desk.close();

  await type(p, 'cats'); await p.until(`${OPEN} === 'cats'`, 3); await sleep(150); await p.shot('shots/loop-cats.png');
  await p.tap('.rows li:nth-child(2) button');
  check('cats: another one goes out', await p.until(`${READY} === 'Duman' && document.readyState === 'complete' && kedi.arrival.mine.name === 'Duman'`, 5));
  await type(p, 'cats'); await p.until(`${OPEN} === 'cats'`, 3); await p.tap('.rows li:nth-child(1) button'); await p.until(`${READY} === 'Simit'`, 5);

  await type(p, 'forget everything'); await p.until(`${OPEN} === 'forget everything'`, 3); await sleep(150); await p.shot('shots/loop-forget.png');
  await p.tap('.page .quiet');
  check('"Keep them" keeps them', await p.until(`${PAGE}.hidden`, 2) && (await p.evaluate(`${STORED}.length`)) === 2);
  await type(p, 'forget everything'); await p.until(`${OPEN} === 'forget everything'`, 3); await p.tap('.page .act button');
  check('forgotten: a newcomer again', await p.until(`${OPEN} === 'welcome' && !kedi.arrival.owner`, 5));
  check('forgotten: the old gardens too, and nothing that is not ours', await p.evaluate(`localStorage.getItem('garden-cat:index') === null && localStorage.getItem('other') === 'mine' && !localStorage.getItem('kedi:me')`));

  await tapOn(p, 'I already have a cat'); await p.until(`${OPEN} === 'bring'`, 5); await sleep(150); await p.shot('shots/loop-bring.png');
  await write(p, '.bring input', 'where is my cat'); await p.press('Enter');
  check('bring: a text with no cat', await p.until(`${ANSWER} === 'There is no cat in this text'`, 2));
  await p.tap('.page .tag');
  check('bring: Back leads to the welcome', await p.until(`${OPEN} === 'welcome'`, 2));
  await tapOn(p, 'I already have a cat'); await p.until(`${OPEN} === 'bring'`, 5);
  const digits = pack(kept, PASSPORT, life);
  await write(p, '.bring input', `my cat 😺 ${browser.url}#${digits} keep it`); await p.press('Enter');
  check('bring: a passport in a message asks', await p.until(`${BUTTON} === 'Yes, this is my cat' && ${READY} === 'Simit'`, 5), await p.evaluate(LOG));
  await p.tap('[data-act] button'); await p.until(`${cleared} && kedi.arrival.owner`, 5);
  const found = unpack(await p.evaluate(`${STORED}[0].code`));
  check('Simit is back: name, look, traits, bond and gifts', JSON.stringify(found) === JSON.stringify({ cat: kept, kind: PASSPORT, life }), JSON.stringify(found));

  await two.go(`${next}#${digits}`); await two.until(`${BUTTON} === 'Yes, this is my cat'`, 5); await two.tap('[data-act] .quiet');
  await two.until(`${cleared} && ${WORDS}`, 15);
  check('on another phone "No" is an ordinary visit', (await two.evaluate(`${STORED}.length`)) === 1 && (await two.evaluate('kedi.arrival.guests.map((c) => c.name).join()')) === 'Simit');
  await type(two, 'visitors'); await two.until(`${OPEN} === 'visitors'`, 3); await sleep(150); await two.shot('shots/loop-visitors.png');
  const text = await two.evaluate(`(() => { const r = document.createRange(), tag = document.querySelector('.rows .tag'); r.selectNodeContents(tag); return [r.getClientRects().length, Math.ceil(r.getBoundingClientRect().width - tag.getBoundingClientRect().width)]; })()`);
  check('"Send home" is on one line and whole', text[0] === 1 && text[1] <= 0, text.join());
  await two.tap('.rows .tag'); await two.until(`${READY} && kedi.arrival.guests.length === 0`, 5);
  check('sent home', (await two.evaluate('kedi.sim.state.cats.length')) === 1);
  await type(two, 'visitors'); await two.until(`${OPEN} === 'visitors'`, 3);
  check('nobody is left', (await two.evaluate(`${PAGE}.textContent`)) === 'Nobody is visiting today');
  for (const q of [p, two]) { check('lost and found: no page error', !q.errors.length, q.errors.join('\n')); await q.close(); }
}

/** A fish by button, everything in its place by word, and the pot by a finger. */
async function things() {
  const p = await browser.page({ before: owning({ ...KEDI, habit: 0, traits: { curious: 0, lively: 7, bold: 7, friendly: 0, bossy: 7 } }) }), kinds = `kedi.sim.state.things.map((t) => t.kind).join()`;
  const push = (label) => p.evaluate(`[...document.querySelectorAll('[data-words] button')].find((b) => b.textContent === '${label}').click()`);
  await p.go(next); await p.until(READY); await p.until(`document.querySelector('link[href$="css/pages.css"]')`);
  await word(p, 'Cat'); await push('Feed');
  check('Feed: a fish, the page closes, and it is said', await p.until(`${kinds}.includes('fish') && ${PAGE}.hidden && ${ANSWER} === 'Here is a fish' && ${STATUS}.includes('Here is a fish')`, 5), await p.evaluate(ANSWER));
  await p.evaluate('kedi.sim.pause(true)'); await sleep(700); await p.shot('shots/things-feed.png'); // or a slow computer gives the cat the time to eat it
  await push('Feed');
  check('Feed again: one is enough', await p.until(`${ANSWER} === 'There is a fish already'`, 2), await p.evaluate(ANSWER));
  await p.evaluate('kedi.sim.pause(false)');
  check('the cat eats it', await p.until(`!${kinds}.includes('fish')`, 20), await p.evaluate(kinds));
  await push('Play');
  check('Play: the yarn is close, and the cat goes to it', await p.until(`['Here is the yarn', 'The yarn is there already'].includes(${ANSWER}) && kedi.sim.state.things.some((t) => t.kind === 'yarn')`, 2), await p.evaluate(ANSWER));
  await sleep(1500); await p.shot('shots/things-play.png');

  /** Time passes until the pot is down, and then stops, or the cat might run off with the view. */
  await p.evaluate(`kedi.step = kedi.sim.update; kedi.sim.update = () => {}`);
  const knock = async () => { await p.evaluate(`(() => { for (let k = 0; k < 6000 && !${kinds}.includes('fallen'); k++) kedi.step(0.1); for (let k = 0; k < 5; k++) kedi.step(0.1); })()`); await sleep(1200); };
  await knock(); await p.shot('shots/things-fallen.png');
  const at = await p.evaluate(`(() => { const v = kedi.sim.state.things.find((t) => t.kind === 'fallen'), a = kedi.scene.tileAt(0, 0), b = kedi.scene.tileAt(innerWidth, innerHeight); return [(v.x + 0.5 - a.x) / (b.x - a.x), (v.y + 0.7 - a.y) / (b.y - a.y)]; })()`);
  check('the pot on the ground is in sight', at[0] > 0 && at[0] < 1 && at[1] > 0 && at[1] < 0.7, at.join());
  await p.tap('[data-garden]', [Math.min(0.98, at[0]), at[1]]);
  check('a finger on it puts it back', await p.until(`${kinds}.includes('pot') && !${kinds}.includes('fallen')`, 2), await p.evaluate(kinds));
  await knock(); await type(p, 'tidy');
  check('tidy, typed: everything is in its place', await p.until(`${kinds}.includes('pot') && ${ANSWER} === 'Everything is in its place'`, 2), await p.evaluate(`[${kinds}, ${ANSWER}].join()`));
  check('things: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

/** Calling and stroking, by touch and by word. */
async function hand() {
  const p = await browser.page({ before: `localStorage.getItem('kedi:me') ?? localStorage.setItem('kedi:me', '${JSON.stringify({ v: 1, out: KEDI.id, cats: [{ code: pack({ ...KEDI, traits: { ...KEDI.traits, friendly: 7 } }, PASSPORT, { bond: 74, gifts: [0, 0, 0, 0, 0, 0] }) }] })}')` }), me = `JSON.parse(localStorage.getItem('kedi:me')).cats[0]`;
  /** Where a place in tiles is on the screen, as a share of the garden. */
  const at = (place) => p.evaluate(`(() => { const [x, y] = (${place})(kedi.sim.state.cats[0]), a = kedi.scene.tileAt(0, 0), b = kedi.scene.tileAt(innerWidth, innerHeight); return [(x - a.x) / (b.x - a.x), (y - a.y) / (b.y - a.y)]; })()`);
  await p.go(next); await p.until(READY); await p.until(`document.querySelector('link[href$="css/pages.css"]')`); await sleep(1500);
  await p.evaluate('kedi.sim.pause(true)'); await p.tap('[data-garden]', await at('(c) => [c.x, c.y]')); await p.evaluate('kedi.sim.pause(false)');   // or it may walk on before the finger is there
  check('a finger on the cat: a heart, and it is said', await p.until(`kedi.sim.state.cats[0].marks.includes('heart') && ${STATUS} !== ''`, 2), await p.evaluate(LOG));
  await sleep(200); await p.shot('shots/hand-heart.png');
  check('best friends: it is said', (await p.evaluate(LOG)).includes('Kedi: Best friends'), await p.evaluate(LOG));   // and they always come
  check('the first stroke of the day counts', (await p.evaluate(`(({ today }) => today.did.join())(${me})`)) === 'stroke');
  await type(p, 'stroke');
  check('stroke, typed', await p.until(`${ANSWER} === 'Purring'`, 2), await p.evaluate(ANSWER));
  await sleep(3500);
  const from = await p.evaluate(`(({ x, y }) => [x, y])(kedi.sim.state.cats[0])`);
  await p.evaluate('kedi.sim.pause(true)'); await sleep(500); await p.tap('[data-garden]', await at('(c) => [c.x + (c.x > 8 ? -3 : 3), c.y]')); await p.evaluate('kedi.sim.pause(false)');
  check('a finger on the ground: it comes', await p.until(`(({ x, y }) => Math.hypot(x - ${from[0]}, y - ${from[1]}) > 1.2)(kedi.sim.state.cats[0])`, 15), await p.evaluate(LOG));
  await type(p, 'call');
  check('call, typed', await p.until(`['Coming', 'Not now'].includes(${ANSWER})`, 2), await p.evaluate(ANSWER));
  const code = await p.evaluate(`${me}.code`);
  await p.go(next); await p.until(READY);
  check('a reload keeps the bond', unpack(code).life.bond >= 75 && (await p.evaluate(`${me}.code`)) === code && (await p.evaluate(`Number.isFinite(${me}.rest.at)`)));
  await word(p, 'Cat');
  check('the cat page says how close we are', (await p.evaluate(`${PAGE}.textContent`)).includes('With youBest friends'));
  check('hand: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

/** Back after some hours: what happened, a greeting, and one thing that waits. */
async function comeBack() {
  const rest = { at: Date.now(), needs: { energy: 60, hunger: 20, thirst: 20, fun: 60, love: 60 } }, code = (cat) => pack(cat, PASSPORT, { bond: 30, gifts: [0, 2, 0, 0, 0, 0] });
  /** The hours until a thing of that kind waits for this cat. */
  const until = (kind, friends = []) => { for (let hours = 9; ; hours += 24) if (waiting({ cat: KEDI, day: dayOf(Date.now() + hours * 3600e3), hours, friends })?.kind === kind) return hours; };
  const friend = { code: pack(BONCUK), first: 1, met: { [KEDI.id]: { times: 1, last: 1, outcome: 'play' } } }, listed = [{ id: BONCUK.id, last: 1 }];
  const start = (friends) => `if (!localStorage.getItem('kedi:me')) { localStorage.setItem('kedi:me', '${JSON.stringify({ v: 1, out: KEDI.id, cats: [{ code: code(KEDI), rest }] })}'); localStorage.setItem('kedi:friends', '${JSON.stringify({ v: 1, list: friends })}'); }`;
  await Promise.all([['gift'], ['fallen'], ['friend', listed]].map(async ([kind, friends]) => {
    const p = await browser.page({ before: start(friends ? [friend] : []) }), hours = until(kind, friends), later = `${next}&ahead=${hours}`, at = Date.now() + hours * 3600e3;
    await p.go(later); await p.until(READY); await sleep(400);
    const log = await p.evaluate(LOG), told = whileAway(KEDI, rest.at, at).map(({ what }) => DOINGS[what][0]);
    check(`back after ${hours} hours, ${kind}: the log says what it did`, told.slice(-1).every((word) => log.includes(word)) && !log.includes('NaN'), `${log} (${told})`);
    await p.shot(`shots/back-${kind}.png`);
    if (kind === 'gift') {
      check('a gift: it is announced', / leaves (a|an) /.test(log), log);
      await p.evaluate('kedi.sim.pause(true)'); await sleep(500);   // the view follows the cat: nothing may move before the finger is there
      const spot = await p.evaluate(`(() => { const v = kedi.sim.state.things.find((t) => t.kind === kedi.arrival.waits.gift), a = kedi.scene.tileAt(0, 0), b = kedi.scene.tileAt(innerWidth, innerHeight); return [(v.x + 0.5 - a.x) / (b.x - a.x), (v.y + 0.6 - a.y) / (b.y - a.y)]; })()`);
      check('the gift is in sight', spot.every((v) => v > 0 && v < 1), spot.join());
      await p.tap('[data-garden]', spot); await p.evaluate('kedi.sim.pause(false)');
      check('a finger on it: it is mine, and counted', await p.until(`${LOG}.includes('3 gifts so far')`, 2), await p.evaluate(LOG));
      await word(p, 'Cat');
      check('the cat page shows the gifts', (await p.evaluate(`document.querySelectorAll('.gift').length`)) >= 1);
      await p.shot('shots/back-cat.png');
      await p.go(later); await p.until(READY);
      check('it does not come twice', (await p.evaluate(`kedi.arrival.waits === null && !${LOG}.includes('leaves a')`)), await p.evaluate(LOG));
    }
    if (kind === 'fallen') check('fallen: the pot is down, and the log knows', (await p.evaluate(`kedi.sim.state.things.some((t) => t.kind === 'fallen')`)) && log.includes('Pushing the flowerpot off'), log);
    if (kind === 'fallen') {
      await p.evaluate(`import('/js/keep/garden.js').then(({ openGardens }) => { const { garden, keep } = kedi; garden.things = garden.things.filter((t) => t.kind !== 'pot'); return openGardens(localStorage, keep, 0).saveOpen(garden); })`);
      await p.go(later); await p.until(READY); await sleep(400);
      check('fallen: no pot in the garden, and none in the log', !(await p.evaluate(`kedi.garden.things.some((t) => t.kind === 'pot')`)) && !(await p.evaluate(LOG)).includes('flowerpot'), await p.evaluate(LOG));
    }
    if (kind === 'friend') {
      check('a friend: nothing was scanned, and there it is', log.includes('Boncuk is visiting') && (await p.evaluate('kedi.arrival.news')) === 'friend' && (await p.evaluate(WORDS)), log);
      await type(p, 'visitors');
      check('visitors: it is here', await p.until(`${OPEN} === 'visitors' && ${PAGE}.textContent.includes('BoncukSend homeForget')`, 3), await p.evaluate(`${PAGE}.textContent`));
    }
    check(`back, ${kind}: no page error`, !p.errors.length, p.errors.join('\n'));
    await p.close();
  }));
  const p = await browser.page({ before: start([friend]) });
  await p.go(next); await p.until(READY); await type(p, 'visitors');
  check('visitors: friends who are away are listed too', await p.until(`${PAGE}.textContent === 'Nobody is visiting todayFriendsBoncukForget'`, 3), await p.evaluate(`${PAGE}.textContent`));
  await p.tap('.page .tag'); await p.tap('.page .tag');
  check('and can be forgotten', await p.until(`JSON.parse(localStorage.getItem('kedi:friends')).list.length === 0`, 5));
  await p.close();
}

/** Gardens: a new one, back to the first, out as a file, everything forgotten, and in again. */
async function gardens() {
  const p = await browser.page({ before: `${owning(KEDI)}\n${HANDS}` }), NAME = 'kedi.garden.world.meta.name', seed = 'kedi.garden.world.meta.seed', old = `JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('garden-cat:')))`;
  const fresh = async (what) => { await p.until(`!globalThis.kedi || !globalThis.before`, 5); return p.until(`globalThis.kedi && document.querySelector('[data-name]').textContent && (${what})`, 5); }, mark = () => p.evaluate('globalThis.before = true');
  await p.go(next); await p.until(READY);
  check('a new player has nothing of the old game', (await p.evaluate(old)) === '[]');
  await type(p, 'worlds'); await p.until(`${OPEN} === 'worlds'`, 5);
  check('worlds: three gardens, one open', (await p.evaluate(`[...document.querySelectorAll('.gardens li')].map((li) => li.querySelector('span').textContent + (li.className === 'open' ? '*' : '')).join()`)) === `${["Kedi's garden", 'Misty bog', 'Ukiyo-e shore'].map((n, i) => n + (i === KEDI.style ? '*' : '')).join()}`, await p.evaluate(`${PAGE}.textContent`));
  await sleep(200); await p.shot('shots/worlds.png');
  await mark(); await p.evaluate(`[...document.querySelectorAll('.tags button')].find((b) => b.textContent === 'Bog').click()`);
  check('a new bog, and the cat is in it', await fresh(`${NAME} === 'Misty bog 2'`), await p.evaluate(NAME));
  await sleep(500); await p.shot('shots/worlds-grown.png');
  const grown = await p.evaluate(seed);
  await mark(); await p.reload(); check('it is still there after a reload', await fresh(`${seed} === ${grown}`), await p.evaluate(NAME));
  check('a favourite spot, where it was stroked', await p.until(`kedi.garden.spots.length || (kedi.sim.stroke(), 0)`, 20));   // a shy cat steps back at first
  await type(p, 'export'); await p.until(`${OPEN} === 'export'`, 5); await sleep(150); await p.shot('shots/worlds-export.png'); await p.tap('.page .act .plain');
  await p.until('globalThis.sharedFile', 3); const text = await p.evaluate('sharedFile.text()'), file = JSON.parse(text);
  check('export: all four gardens in one file', file.worlds.length === 4 && (await p.evaluate('sharedFile.name')).endsWith('.kedi.json') && file.worlds.some((w) => w.spots?.length === 1), text.slice(0, 200));
  await type(p, 'worlds'); await p.until(`${OPEN} === 'worlds'`, 5);
  await p.tap('.gardens .open .tag'); await p.type("Balcony <b>"); await sleep(150); await p.shot('shots/worlds-rename.png'); await mark(); await p.press('Enter');
  check('another name', await fresh(`${NAME} === 'Balcony <b>'`), await p.evaluate(NAME));
  await type(p, 'worlds'); await p.until(`${OPEN} === 'worlds'`, 5); await mark(); await p.tap('.gardens li:not(.open) button');
  check('back in the first one', await fresh(`${NAME} === "Kedi's garden"`), await p.evaluate(NAME));
  await type(p, 'forget everything'); await p.until(`${OPEN} === 'forget everything'`, 5); await mark(); await p.tap('.page .act button');
  check('everything forgotten, the gardens too', await fresh('kedi.garden.id === null') && (await p.evaluate(old)) === '[]', await p.evaluate(old));   // `before` has brought the cat back
  await type(p, 'import'); await p.until(`${OPEN} === 'import'`, 5);
  const choose = (name, inside) => p.evaluate(`(() => { const f = document.querySelector('.page [type=file]'), t = new DataTransfer(); t.items.add(new File([${JSON.stringify(inside)}], ${JSON.stringify(name)})); f.files = t.files; f.dispatchEvent(new Event('change')); })()`), said = `document.querySelector('.page [role=status]').textContent`;
  await choose('cats.json', '{"hello":1}');
  check('import: a wrong file is named', await p.until(`${said}.startsWith("cats.json isn't")`, 3), await p.evaluate(said));
  await choose('gardens.json', text);
  check('import: all four are here', await p.until(`${said} === 'Added 4 worlds from gardens.json.'`, 3), await p.evaluate(said));
  await p.shot('shots/worlds-import.png'); await p.tap('.page > .tag'); await p.until(`${OPEN} === 'worlds'`, 5);
  check('import: seven gardens in the list', (await p.evaluate(`document.querySelectorAll('.gardens li').length`)) === 7);
  await mark(); await p.evaluate(`[...document.querySelectorAll('.gardens li button')].find((b) => b.textContent.startsWith('Misty bog 2')).click()`);
  check('the grown one is as it was', await fresh(`${seed} === ${grown} && kedi.garden.spots.length === 1`), await p.evaluate(`${NAME} + ${seed}`));
  await type(p, 'worlds'); await p.until(`${OPEN} === 'worlds'`, 5);
  await p.tap('.gardens .open .tag + .tag'); await mark(); await p.tap('.gardens .open .tag + .tag');
  check('and it can go', await fresh(`${seed} !== ${grown}`) && !(await p.evaluate(old)).includes('Misty bog 2'), await p.evaluate(NAME));
  await type(p, 'worlds'); await p.until(`${OPEN} === 'worlds'`, 5); await p.evaluate(`[...document.querySelectorAll('.tags button')].find((b) => b.textContent === 'Like this one').click()`);
  check('Like this one: rows for what grows here', await p.until(`${OPEN} === 'grow' && document.querySelectorAll('.page [type=range]').length === 8`, 5), await p.evaluate(OPEN)); const key = await p.evaluate('kedi.garden.id'), stays = await p.evaluate(`localStorage.getItem('garden-cat:world:${key}')`), many = await p.evaluate(`JSON.parse(localStorage.getItem('garden-cat:worlds')).list.length`);
  await p.evaluate(`document.querySelector('.page [name=water]').focus()`); await p.press('End'); check('more water, by keyboard', (await p.evaluate(`document.querySelector('.page [name=water]').getAttribute('aria-valuetext')`)) === '7 of 7');
  const rows = (value) => p.evaluate(`document.querySelectorAll('.page [type=range]').forEach((r) => { r.value = (${value})(r.name); r.dispatchEvent(new Event('input')); })`);
  await p.evaluate(`globalThis.soft = kedi.garden.world.sprites.filter((s) => !s.solid && !s.hidden && !s.actor && !s.tags.includes('food')); soft.forEach((s) => { s.solid = true; })`); await rows('() => 7'); await p.evaluate(`document.querySelector('.page .act button').click()`);   // nothing to walk on
  check('too full: it says so, and nothing is added', await p.until(`document.querySelector('.page [role=status]')?.textContent === 'Too full for a cat. Take less of something'`, 5) && (await p.evaluate(`JSON.parse(localStorage.getItem('garden-cat:worlds')).list.length`)) === many && !(await p.evaluate(`document.querySelector('.page .act button').disabled`)), await p.evaluate(`document.querySelector('.page [role=status]')?.textContent`));
  check('and the prompt no longer says that it grows', await p.evaluate(`document.querySelector('[data-answer]').textContent !== 'Growing'`));
  await p.evaluate(`soft.forEach((s) => { s.solid = false; })`); await rows("(name) => (name === 'water' ? 6 : 1)"); await p.tap('[name=size][aria-label="40"]'); await p.shot('shots/worlds-grow.png');
  await mark(); await p.tap('.page .act button'); check('a large garden with more water, and the cat is in it', await fresh('kedi.garden.world.width === 40') && await p.evaluate(`(({ map, byId }) => map.filter((id) => byId.get(id)?.tags.includes('water')).length > 300)(kedi.garden.world)`), await p.evaluate('kedi.garden.world.width'));
  check('the one it was made from is still there, as it was', (await p.evaluate(`localStorage.getItem('garden-cat:world:${key}')`)) === stays && (await p.evaluate(`JSON.parse(localStorage.getItem('garden-cat:worlds')).list.findIndex((w) => w.id === '${key}') + 1 === JSON.parse(localStorage.getItem('garden-cat:worlds')).list.findIndex((w) => w.id === kedi.garden.id)`))); await sleep(700); await p.shot('shots/worlds-large.png');
  check('gardens: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

/** Drawing a piece of the garden: by finger, by keyboard, a new one, a full storage, another tab, and somebody else's file. */
async function pieces() {
  const p = await browser.page({ before: `${owning(KEDI)}\n${FULL_LATER}` }), start = async () => { await p.until(READY); await p.until(`document.querySelector('link[href$="css/pages.css"]')`); await sleep(400); };
  const W = 'kedi.garden.world.width', px = (id) => p.evaluate(`kedi.garden.world.byId.get('${id}').px`), chosen = `document.querySelector('.goods :checked')?.getAttribute('aria-label')`, back = '.page .side .undo';
  const press = (text) => p.evaluate(`[...document.querySelectorAll('.page button')].find((b) => b.textContent === '${text}').click()`), key = `'garden-cat:world:' + JSON.parse(localStorage.getItem('garden-cat:worlds')).active`, kept = () => p.evaluate(`localStorage.getItem('garden-cat:worlds') && localStorage.getItem(${key})`);
  const cell = async (x, y, n = 8) => { const [l, t, w] = await p.evaluate(`(() => { const e = document.querySelector('.easel'); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left, r.top, r.width]; })()`); return [l + (x + 0.5) * w / n, t + (y + 0.5) * w / n]; };
  const ink = async (n) => { await p.tap(`.inks label:nth-child(${n})`); return p.evaluate(`kedi.garden.world.slots[${n - 2}]?.key ?? null`); };
  await p.go(next); await start(); await p.evaluate('kedi.sim.pause(true)');
  /** Every piece of 8 pixels in sight with nothing on or near it: its id, and its tiles; the most common first. */
  const inSight = () => p.evaluate(`(() => { const { world } = kedi.garden, s = kedi.scene.seen(), w = ${W}, { things, creatures } = kedi.sim.state, busy = [...kedi.sim.taken(), ...[...things, ...creatures].map((t) => Math.floor(t.y) * w + Math.floor(t.x))], found = {};
    world.map.forEach((id, i) => { const x = i % w, y = Math.floor(i / w); if (id && world.byId.get(id).px.length === 64 && !world.byId.get(id).frames && x > s.x && x < s.x + s.w - 1 && y > s.y + 1 && y < s.y + s.h - 1 && !busy.some((b) => Math.abs(b % w - x) < 3 && Math.abs(Math.floor(b / w) - y) < 3)) (found[id] ??= []).push([x, y]); });
    return Object.entries(found).sort((a, b) => b[1].length - a[1].length); })()`);
  const [[id]] = await inSight(), name = await p.evaluate(`kedi.garden.world.byId.get('${id}').name`); let tiles;
  /** The colours the garden's canvas has at one pixel of the piece, on each of those tiles. */
  const inGarden = async (x, y) => { await sleep(150); return p.evaluate(`(() => { const c = document.querySelector('[data-world]'), r = c.getBoundingClientRect(), a = kedi.scene.tileAt(r.left, r.top); return ${JSON.stringify(tiles)}.map(([tx, ty]) => [...c.getContext('2d').getImageData(Math.round((tx - a.x) * 16) + ${x * 2 + 1}, Math.round((ty - a.y) * 16) + ${y * 2 + 1}, 1, 1).data].join()); })()`); };

  await type(p, `draw ${name}`); check(`draw ${name}: its easel`, await p.until(`${OPEN} === 'draw' && !!document.querySelector('.inks')`, 5), await p.evaluate(ANSWER));
  check('it says what changes', (await p.evaluate(ANSWER)).startsWith('Every ') && (await p.evaluate(ANSWER)).endsWith(' here changes'), await p.evaluate(ANSWER));
  await sleep(1500); tiles = Object.fromEntries(await inSight())[id];                         // the view has moved up from under the paper
  const before = await px(id), was = await inGarden(4, 4), other = await p.evaluate(`kedi.garden.world.slots.findIndex(({ key }) => key !== kedi.garden.world.background && !kedi.garden.world.byId.get('${id}').px.includes(key))`), colour = await ink(other + 2);
  await p.drag([await cell(0, 1), await cell(7, 7)]);                                          // in one jump, as a quick finger
  const line = lineCells(0, 1, 7, 7), after = await px(id);
  check('a finger draws a line without gaps', line.every(([x, y]) => after[y * 8 + x] === colour) && after.filter((k, i) => k !== before[i]).length <= line.length, after.join());
  const [mx, my] = line.find(([x]) => x === 4), then = await inGarden(mx, my), text = await kept();
  check(`in the garden at once, on all ${tiles.length}`, tiles.length > 1 && new Set(then).size === 1 && then[0] !== was[0], `${mx},${my} ${was[0]} ${[...new Set(then)]}`);
  check('and stored', text && text === await p.evaluate('kedi.garden.text')); await p.shot('shots/pieces-line.png');
  await p.tap(back); check('one step takes the whole line away', (await px(id)).join() === before.join() && (await kept()) !== text);
  await ink(1); await p.drag([await cell(0, 3), await cell(7, 3)]); check('the first colour rubs out', (await px(id)).slice(24, 32).every((k) => k === null), (await px(id)).join());
  await p.drag([await cell(2, 2), [5, 300], await cell(2, 5)]); check('a finger may leave the easel', (await px(id))[42] === null);

  await p.evaluate(`document.querySelector('.easel').focus()`); await ink(other + 2); await p.evaluate(`document.querySelector('.easel').focus()`);
  await p.press('ArrowRight'); await p.press('ArrowDown'); await p.press('ArrowDown'); const [kx, ky] = await p.evaluate(`document.querySelector('[data-status]') && [...${ANSWER}.matchAll(/\\d+/g)].map((m) => m[0] - 1).reverse()`); await p.press(' ');
  check('by keyboard: arrows, space, and it is read out', (await px(id))[ky * 8 + kx] === colour && kx === 1 && ky === 2 && /^Row 3, column 2, ./.test(await p.evaluate(ANSWER)) && await p.until(`${STATUS}.includes('Row 3, column 2')`, 2), await p.evaluate(ANSWER));
  await p.shot('shots/pieces-keys.png');

  /* pictures */
  const shown = `document.querySelectorAll('.pictures label').length`; await press('One more'); check('one more picture, and it is the one to draw', (await p.evaluate(shown)) === 2 && (await p.evaluate(`document.querySelector('.pictures :checked').getAttribute('aria-label')`)) === 'Picture 2');
  await ink(other + 2); await p.tap('.easel', [15 / 16, 1 / 16]); check('only that one changes', (await px(id))[7] !== colour && await p.evaluate(`kedi.garden.world.byId.get(kedi.garden.world.byId.get('${id}').frames[1]).px[7] === '${colour}'`));
  await press('Remove it'); check('and it can go', (await p.evaluate(shown)) === 1 && !(await p.evaluate(`kedi.garden.world.byId.get('${id}').frames`)));

  const last = (await px(id)).join(); await p.reload(); await start(); check('after a reload the drawing is there', (await px(id)).join() === last);

  /* a new one */
  await word(p, 'Build'); await press('New'); check('New: an empty easel', await p.until(`${OPEN} === 'draw' && kedi.garden.world.byId.get('custom_1')?.px.every((k) => !k)`, 5));
  await p.tap(back); check('undone while it is open: back to Build', await p.until(`${OPEN} === 'build' && !kedi.garden.world.byId.has('custom_1')`, 5), await p.evaluate(OPEN));
  await press('New'); await p.until(`${OPEN} === 'draw'`, 5); await ink(4); await p.drag([await cell(1, 1), await cell(6, 6)]); await press('Build');
  check('Build has it chosen', await p.until(`${OPEN} === 'build' && ${chosen} === 'Piece'`, 5), await p.evaluate(chosen)); await sleep(900);
  const free = () => p.evaluate(`(() => { const s = kedi.scene.seen(), w = ${W}, busy = [...kedi.sim.taken(), ...kedi.sim.state.things.map((t) => Math.floor(t.y) * w + Math.floor(t.x))], a = kedi.scene.tileAt(0, 0), b = kedi.scene.tileAt(innerWidth, innerHeight); for (let y = Math.ceil(s.y) + 1; y < s.y + s.h - 2; y++) for (let x = Math.ceil(s.x) + 1; x < s.x + s.w - 2; x++) if (!kedi.garden.world.map[y * w + x] && !busy.includes(y * w + x)) return [y * w + x, (x + 0.5 - a.x) / (b.x - a.x), (y + 0.5 - a.y) / (b.y - a.y)]; })()`);
  const spot = await free();
  await p.tap('[data-garden]', spot.slice(1)); check('and a tap puts it there', (await p.evaluate(`kedi.garden.world.map[${spot[0]}]`)) === 'custom_1'); await sleep(200); await p.shot('shots/pieces-new.png');
  await press('Draw it'); check('Draw it: its easel again', await p.until(`${OPEN} === 'draw'`, 5));

  /* its use */
  const USE = '.panel select[name=use]', choose = (sel, text) => p.evaluate(`(() => { const s = document.querySelector('${sel}'); s.selectedIndex = [...s.options].findIndex((o) => o.text === '${text}'); s.dispatchEvent(new Event('change')); return s.isConnected ? s.selectedOptions[0].text : document.querySelector('${sel}').selectedOptions[0].text; })()`);
  const treeId = await p.evaluate(`kedi.garden.world.sprites.find((s) => s.solid && s.tags.includes('hide') && kedi.garden.world.map.includes(s.id)).id`), trees = `kedi.garden.world.map.filter((id) => id === '${treeId}').length`, animals = `kedi.garden.world.actors.filter((a) => a.sprite === '${treeId}').length`, stood = await p.evaluate(trees);
  await type(p, `draw ${await p.evaluate(`kedi.garden.world.byId.get('${treeId}').name`)}`); await sleep(500);                    // from one piece to another
  await tab(p, 'Use'); check('Use: as it is now', (await p.evaluate(`document.querySelector('${USE}').selectedOptions[0].text`)) === 'hides beside it' && !!(await p.evaluate(`document.querySelector('.panel select[name=grows]')?.selectedOptions[0].text`)));
  check('hides beside it → chases it: they are gone from the ground', (await choose(USE, 'chases it, it hops')) === 'chases it, it hops' && stood >= 3 && (await p.evaluate(trees)) === 0 && !(await p.evaluate(`!!document.querySelector('.panel select[name=grows]')`)), `${stood} ${await p.evaluate(trees)}`);
  await p.shot('shots/pieces-use.png'); await p.tap(back); check('and Undo brings them all back', (await p.evaluate(trees)) === stood && (await p.evaluate(animals)) === 0 && (await p.evaluate(`document.querySelector('${USE}').selectedOptions[0].text`)) === 'hides beside it');
  await p.evaluate(`(({ garden, sim }) => { sim.pause(true); const [i] = sim.taken(); garden.world.map[i] = 'custom_1'; sim.survey(garden.things); })(kedi)`); await word(p, 'Build'); await type(p, 'draw piece'); await p.until(`${OPEN} === 'draw'`, 5); await tab(p, 'Use');
  check('not while a cat stands on it: the choice goes back, and it says why', (await choose(USE, 'goes around it')) === 'walks over it' && (await p.evaluate(ANSWER)) === 'A cat is here', await p.evaluate(ANSWER)); await p.evaluate('kedi.sim.pause(false)');
  await write(p, '.panel input[name=name]', 'Old  willow '); await p.press('Enter'); check('its name', (await p.evaluate(`kedi.garden.world.byId.get('custom_1').name`)) === 'Old willow' && (await kept()).includes('Old willow'), await p.evaluate(`kedi.garden.world.byId.get('custom_1').name`));
  await write(p, '.panel input[name=name]', ' '); await p.press('Enter'); check('an empty name is none', (await p.evaluate(`document.querySelector('.panel input[name=name]').value`)) === 'Old willow');
  await write(p, '.panel input[name=name]', 'Birch'); await p.tap('.foot .tag'); check('a name is kept when the page is left by a tap, and Build has it', await p.until(`${OPEN} === 'build' && ${chosen} === 'Birch'`, 5), await p.evaluate(chosen));
  const undo = '.page .row .undo', onPage = (label) => p.evaluate(`!!document.querySelector('.goods label[title="${label}"]')`), again = async () => { await press('Draw it'); await p.until(`${OPEN} === 'draw'`, 5); await tab(p, 'Use'); };
  await p.evaluate(`document.querySelector('${undo}').focus()`); await p.press('Enter');
  check('Undo on Build: the piece has its old name there too, is still chosen, and the keyboard is where it was', (await p.evaluate(chosen)) === 'Willow' && !(await onPage('Birch')) && await p.evaluate(`document.activeElement === document.querySelector('${undo}')`), await p.evaluate(chosen));
  await sleep(900); const other3 = await free(); await p.tap('[data-garden]', other3.slice(1)); check('and a tap still puts it there', (await p.evaluate(`kedi.garden.world.map[${other3[0]}]`)) === 'custom_1', await p.evaluate(ANSWER));
  await p.evaluate(`{ const on = () => kedi.sim.taken().some((i) => kedi.garden.world.map[i] === 'custom_1'); for (let k = 0; k < 900 && on(); k++) kedi.sim.update(0.1); kedi.sim.pause(true); }`);   // nothing changes under a cat, also not back
  await again(); await press('Remove this piece'); check('Remove asks once more', await p.evaluate(`kedi.garden.world.byId.has('custom_1') && [...document.querySelectorAll('.panel button')].some((b) => b.textContent === 'Remove every willow?')`));
  await press('Remove every willow?'); check('and then it is gone, back to Build', await p.until(`${OPEN} === 'build' && !kedi.garden.world.byId.has('custom_1') && !kedi.garden.world.map.includes('custom_1')`, 5));
  await p.tap(undo); check('Undo on Build brings a removed piece back into the list', await onPage('Willow') && await p.evaluate(`kedi.garden.world.byId.has('custom_1')`), await p.evaluate(`[${ANSWER}, ${OPEN}, ${LOG}, kedi.garden.world.byId.has('custom_1'), document.querySelector('${undo}')?.disabled, [...document.querySelectorAll('.goods label')].map((l) => l.title).join('/')].join(' | ')`)); await p.evaluate('kedi.sim.pause(false)');
  await press('New'); await p.until(`${OPEN} === 'draw'`, 5); await press('Build'); await p.until(`${chosen} === 'Piece'`, 5); await p.tap(undo);
  check('and takes a new one out of it: another is chosen', !(await onPage('Piece')) && !!(await p.evaluate(chosen)), await p.evaluate(chosen));
  await type(p, 'draw hut'); await p.until(`document.querySelector('.easel')?.dataset.side === '16'`, 5); await tab(p, 'Use'); check('the hut: the cat lives in it, and it stays', (await p.evaluate(`document.querySelector('.panel').textContent`)).includes('lives in it') && !(await p.evaluate(`document.querySelectorAll('.panel select, .panel button').length`)));

  /* colours */
  await type(p, 'colours'); check('colours: the strips of three gardens', await p.until(`${OPEN} === 'colours' && document.querySelectorAll('.sets label').length === 3`, 5)); await sleep(1200);
  /** The top of the garden as it is drawn, once the view has stopped gliding. */
  const picture = async () => { for (let was = '', now; (now = await p.evaluate('JSON.stringify(kedi.scene.seen())')) !== was; was = now) await sleep(250); return p.evaluate(`(() => { const c = document.querySelector('[data-world]'); return [...c.getContext('2d').getImageData(0, 0, c.width, 60).data].join(); })()`); }, hexNow = () => p.evaluate(`(({ palettes, activePalette: id }) => palettes.find((o) => o.id === id).hex)(kedi.garden.world)`); await p.evaluate('kedi.sim.pause(true)'); await sleep(200);
  const own = await picture(), ownHex = await hexNow(); await p.tap('.sets label:nth-child(3)'); await sleep(200); check('another strip recolours the whole garden', (await picture()) !== own && (await hexNow()).g !== ownHex.g && (await p.evaluate(`document.querySelectorAll('.sets label').length`)) === 3); await p.shot('shots/pieces-colours.png');
  await p.tap(back); await sleep(200); check('and Undo brings it back', (await picture()) === own);
  await p.tap('.sets label:nth-child(2)'); const other2 = await hexNow(); await p.reload(); await start(); check('a reload keeps it', JSON.stringify(await hexNow()) === JSON.stringify(other2));
  await type(p, 'colours'); await p.until(`${OPEN} === 'colours'`, 5); await p.evaluate('kedi.sim.pause(true)'); await sleep(1200);
  const move = (value, event) => p.evaluate(`(() => { const f = globalThis.hue ??= document.querySelectorAll('.hues input')[0]; f.value = '${value}'; f.dispatchEvent(new Event('${event}')); })()`), still = await picture(), saved = await kept();
  await move('#aa0000', 'input'); await sleep(150); check('a colour is in the garden while the chooser is open, and not stored yet', (await picture()) !== still && (await kept()) === saved);
  for (const c of ['#00aa00', '#0000aa', '#123456']) await move(c, 'input'); await move('#123456', 'change'); await move('#234567', 'input'); await move('#234567', 'change');   // Safari says "change" at every step
  check('stored with the last one, and the chooser is still there', (await kept()).includes('#234567') && await p.evaluate('globalThis.hue.isConnected') && (await p.evaluate(`document.querySelectorAll('.sets label').length`)) >= 3);
  await p.tap(back); await sleep(200); check('and all of it is one step of Undo', (await picture()) === still && (await kept()) === saved);
  await p.tap('.hues button'); check('+ is one more colour, which begins as the last one drawn with', (await p.evaluate(`document.querySelectorAll('.hues input').length`)) === 18, await p.evaluate(`document.querySelectorAll('.hues input').length`)); await p.tap(back); await p.evaluate('kedi.sim.pause(false)');

  /* what may go wrong */
  const good = await kept(); await p.evaluate(`localStorage.setItem('full', '1')`); await p.reload(); await start(); await type(p, `draw ${name}`); await p.until(`!!document.querySelector('.inks')`, 5); await ink(5); await p.drag([await cell(0, 0), await cell(7, 0)]);
  check('storage is full: said, and what is stored is the last good garden', (await p.evaluate(ANSWER)) === 'This change was not saved' && (await kept()) === good, await p.evaluate(ANSWER));
  await p.evaluate(`localStorage.removeItem('full')`); await p.reload(); await start(); await type(p, `draw ${name}`); await p.until(`!!document.querySelector('.inks')`, 5);
  await p.evaluate(`(() => { const other = JSON.parse(kedi.garden.text); other.meta.note = 'another tab'; localStorage.setItem(${key}, JSON.stringify(other)); })()`);
  await ink(6); await p.drag([await cell(0, 0), await cell(7, 0)]);
  check('another tab changed the garden: it says so, and saves nothing', await p.until(`${BUTTON} === 'Open it again' && ${PAGE}.hidden && ${LOG}.includes('another tab')`, 3) && (await kept()).includes('another tab'), await p.evaluate(LOG));

  /* a file with as much in it as can be, and a name that is none */
  await p.evaluate(`(() => { const file = JSON.parse(localStorage.getItem(${key})), own = file.sprites.find((s) => s.id === '${id}');
    own.name = '<img src onerror=bad()>'; own.frames = ['${id}']; for (let k = 1; k < 64; k++) { file.sprites.push({ ...own, id: 'q' + k, name: 'q', hidden: true, frames: null }); own.frames.push('q' + k); }
    localStorage.setItem(${key}, JSON.stringify(file)); })()`);
  await p.reload(); await start(); await p.evaluate(`(async () => { const { addSlot } = await import('/js/world/palette.js'); while (kedi.garden.world.slots.length < 64 && addSlot(kedi.garden.world)); })()`);
  await type(p, 'draw <img src onerror=bad()>'); check("somebody else's file: all the colours it can have, 64 pictures, and the name is only a name", await p.until(`document.querySelectorAll('.pictures label').length === 64 && document.querySelectorAll('.inks label').length === kedi.garden.world.slots.length + 1 && kedi.garden.world.slots.length > 60`, 5) && !(await p.evaluate(`document.querySelectorAll('img').length`)), await p.evaluate(`[document.querySelectorAll('.pictures label').length, document.querySelectorAll('.inks label').length].join()`));
  check('nothing is wider than the paper', await p.evaluate(`${PAGE}.scrollWidth <= ${PAGE}.clientWidth`)); await p.shot('shots/pieces-full.png');
  check('pieces: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

/** A rock by touch, a drag, a step back, the map, closer and further, time standing still, and a second tab. */
async function building() {
  const p = await browser.page({ before: owning({ ...KEDI, habit: 7, traits: { curious: 7, lively: 0, bold: 7, friendly: 4, bossy: 0 } }) }), W = 'kedi.garden.world.width', count = 'kedi.garden.things.length';
  const corner = `(({ x, y }) => [x, y])(kedi.scene.tileAt(0, 0))`, share = (x, y) => p.evaluate(`(() => { const a = kedi.scene.tileAt(0, 0), b = kedi.scene.tileAt(innerWidth, innerHeight); return [(${x} + 0.5 - a.x) / (b.x - a.x), (${y} + 0.5 - a.y) / (b.y - a.y)]; })()`);
  /** A bare tile in sight, some steps from the cat, from its other side on. */
  const bare = async () => { for (let k = 0; k < 50; k++) { const at = await bareNow(); if (at) return at; await sleep(100); } throw new Error('No bare tile in sight.'); }, bareNow = () => p.evaluate(`(() => { const s = kedi.scene.seen(), w = ${W}, busy = [...kedi.sim.taken(), ...kedi.sim.state.things.map((t) => Math.floor(t.y) * w + Math.floor(t.x))]; for (let y = Math.ceil(s.y) + 1; y < s.y + s.h - 2; y++) for (let x = Math.ceil(s.x) + 2; x < s.x + s.w - 2; x++) if (kedi.garden.world.map[y * w + x] === null && !busy.some((i) => Math.abs(i % w - x) + Math.abs(Math.floor(i / w) - y) < 3)) return [x, y]; })()`);
  const rockAt = ([x, y]) => p.evaluate(`kedi.garden.things.some((t) => t.kind === 'rock' && t.x === ${x} && t.y === ${y}) && kedi.sim.state.things.some((t) => t.kind === 'rock' && t.x === ${x} && t.y === ${y})`);
  const choose = (name) => p.tap(`.goods label[title=${name}]`), start = async () => { await p.until(READY); await p.until(`document.querySelector('link[href$="css/pages.css"]')`); await sleep(1200); };
  await p.go(next); await start(); await word(p, 'Build'); await choose('Rock'); await sleep(900);
  const before = await p.evaluate(count), one = await bare(); await p.tap('[data-garden]', await share(...one));
  check('build: a finger puts a rock there', await rockAt(one) && (await p.evaluate(count)) === before + 1, await p.evaluate(`JSON.stringify(kedi.garden.things)`));
  await sleep(300); await p.shot('shots/building-rock.png');
  await sleep(2500); const still = await p.evaluate(corner); await sleep(1500); const later = await p.evaluate(corner);   // first it glides up from under the paper
  check('build: the view does not follow the cat', Math.hypot(later[0] - still[0], later[1] - still[1]) < 0.05, `${still} ${later}`);
  const way = still[0] < 20 - (await p.evaluate('kedi.scene.seen().w')) - 100 / 32 ? 1 : -1;   // to the side that has room
  await p.drag([[0, 200], [20, 190], [60, 170], [100, 140]].map(([x, y]) => [200 - way * x, y])); const moved = await p.evaluate(corner), down = Math.min(60 / 32, 20 - (await p.evaluate('kedi.scene.seen().h')) - still[1]);   // the garden's edge may be nearer
  check('build: a drag moves the view as far as the finger went, and builds nothing', Math.abs(moved[0] - still[0] - way * 100 / 32) < 0.2 && Math.abs(moved[1] - still[1] - down) < 0.2 && (await p.evaluate(count)) === before + 1, `${still} ${moved}`);
  const two = await bare(); await p.tap('[data-garden]', await share(...two)); check('build: and a second rock over there', await rockAt(two));
  await p.tap('.page .undo'); check('undo: it is gone again', !(await rockAt(two)) && await rockAt(one));
  /* the hut, and an animal */
  const HUT = `kedi.garden.world.map.findIndex((id) => kedi.garden.world.byId.get(id)?.tags.includes('home'))`, entries = `kedi.garden.world.actors.filter((a) => a.type === 'creature').length`, was = await p.evaluate(entries);
  /** Four bare tiles in sight, by their first. */
  const wide = () => p.evaluate(`(() => { const s = kedi.scene.seen(), w = ${W}, busy = [...kedi.sim.taken(), ...kedi.sim.state.things.map((t) => Math.floor(t.y) * w + Math.floor(t.x))]; for (let y = Math.ceil(s.y) + 1; y < s.y + s.h - 3; y++) for (let x = Math.ceil(s.x) + 1; x < s.x + s.w - 3; x++) { const i = y * w + x; if ([i, i + 1, i + w, i + w + 1].every((j) => kedi.garden.world.map[j] === null && !busy.includes(j))) return [x, y]; } })()`);
  await p.evaluate(`(({ map, byId, width: w }) => { const i = ${HUT}; for (const j of [i, i + 1, i + w, i + w + 1]) map[j] = null; kedi.sim.survey(kedi.garden.things); kedi.scene.invalidate(); })(kedi.garden.world)`);
  await p.evaluate(`document.querySelector('.goods label[title=Hut]').scrollIntoView()`); await choose('Hut'); const plot = await wide(); await p.tap('[data-garden]', await share(...plot));
  check('build: a finger puts the hut there, on four tiles', plot && (await p.evaluate(HUT)) === plot[1] * 20 + plot[0], `${plot} ${await p.evaluate(HUT)}`);
  await p.evaluate(`document.querySelector('.goods label[title=Butterfly]').scrollIntoView()`); await choose('Butterfly'); const three = await bare(); await p.tap('[data-garden]', await share(...three)); await p.evaluate('kedi.sim.pause(true)');   // or it may fly out of sight
  check('build: and a butterfly', (await p.evaluate(entries)) === was + 1 && (await p.evaluate('kedi.sim.state.creatures.length')) === was + 1, `${was} ${await p.evaluate(entries)}`); await sleep(300); await p.shot('shots/building-hut.png');
  await p.evaluate(`document.querySelector('.goods label[title=Clear]').scrollIntoView()`); await choose('Clear');
  const fly = await p.evaluate(`(({ x, y }) => [x - 0.5, y - 0.5])(kedi.sim.state.creatures.at(-1))`); await p.tap('[data-garden]', await share(...fly));
  check('clear: the butterfly under the finger goes', (await p.evaluate(entries)) === was && (await p.evaluate('kedi.sim.state.creatures.length')) === was, `${was} ${await p.evaluate(entries)}, at ${fly}, answer ${await p.evaluate(ANSWER)}, in sight ${await p.evaluate(`JSON.stringify(kedi.scene.seen())`)}`); await p.evaluate(`kedi.sim.pause(false)`);
  await p.tap('.page .undo'); check('undo: it is back', await p.until(`${entries} === ${was + 1}`, 3));
  await p.evaluate(`[...document.querySelectorAll('.page .row .tag')].find((b) => b.textContent === 'Done').click()`);
  check('done: the view goes back to the cat', await p.until(`(() => { const c = kedi.sim.state.cats[0], s = kedi.scene.seen(); return ${PAGE}.hidden && c.x > s.x && c.x < s.x + s.w && c.y > s.y && c.y < s.y + s.h; })()`, 5));
  await type(p, 'build tree'); check('build tree: the tree is chosen', await p.until(`${OPEN} === 'build' && document.querySelector('.goods :checked').getAttribute('aria-label') === 'Amber tree'`, 5));
  await p.go(next); await start(); check('after a reload the rock is there, and the hut and the butterfly', await rockAt(one) && (await p.evaluate(HUT)) === plot[1] * 20 + plot[0] && (await p.evaluate(entries)) === was + 1);
  const up = await p.evaluate(`(() => { for (let k = 0; k < 80000; k++) { kedi.sim.update(0.1); const c = kedi.sim.state.cats[0]; if (c.level === 1 && Math.floor(c.x) === ${one[0]} && Math.floor(c.y) === ${one[1]}) return k / 10; } return 0; })()`);
  check('and the cat climbs it', up > 0, `${up} ${one}`); await sleep(1500); await p.shot('shots/building-climb.png');

  await type(p, 'map'); await p.until(`${OPEN} === 'map'`, 5); await sleep(300);
  for (const at of [[0.05, 0.05], [0.95, 0.95]]) { await p.tap('.map canvas', at); await sleep(2500); check(`map: a finger looks there (${at})`, await p.evaluate(`(() => { const s = kedi.scene.seen(); return ${at[0] < 0.5 ? 's.x < 1 && s.y < 1' : `s.x + s.w > ${W} - 1 && s.y + s.h > ${W} - 1`}; })()`), await p.evaluate('JSON.stringify(kedi.scene.seen())')); }
  await p.press('Escape');
  const tile = () => p.evaluate('kedi.scene.tile / devicePixelRatio'), sizes = [await tile()];
  for (const [words, answer] of [['zoom out', 'Further away'], ['zoom out', 'No further than this'], ['zoom in', 'Closer'], ['zoom in', 'Closer'], ['zoom in', 'No closer than this']]) { await type(p, words); check(`${words}: ${answer}`, await p.until(`${ANSWER} === '${answer}'`, 2), await p.evaluate(ANSWER)); sizes.push(await tile()); }
  check('zoom: three sizes', sizes.join() === '32,16,16,32,48,48', sizes.join());
  await type(p, 'pause'); check('pause: Go on is there', await p.until(`${BUTTON} === 'Go on' && ${ANSWER} === 'Paused'`, 2)); await sleep(200);
  const t = await p.evaluate('kedi.sim.state.t'); await type(p, 'today'); await sleep(500);
  check('pause: time stands still, and the button stays', (await p.evaluate('kedi.sim.state.t')) === t && (await p.evaluate(BUTTON)) === 'Go on'); await p.tap('[data-act] button');
  check('go on: it goes on', await p.until(`kedi.sim.state.t > ${t} && ${BUTTON} !== 'Go on'`, 3));

  await word(p, 'Build'); await choose('Rock'); await sleep(900);
  const stored = await p.evaluate(`(() => { const key = Object.keys(localStorage).find((k) => localStorage.getItem(k) === kedi.garden.text), other = JSON.parse(kedi.garden.text); other.meta.note = 'another tab'; localStorage.setItem(key, JSON.stringify(other)); return key; })()`);
  await p.tap('[data-garden]', await share(...await bare()));
  check('another tab changed the garden: it says so, and saves nothing', await p.until(`${BUTTON} === 'Open it again' && ${LOG}.includes('another tab')`, 3) && (await p.evaluate(`localStorage.getItem('${stored}')`)).includes('another tab'), await p.evaluate(LOG));
  await p.shot('shots/building-changed.png'); await p.tap('[data-act] button');
  check('opened again: as the other tab left it', await p.until(`${READY} && kedi.garden.world.meta.note === 'another tab'`, 5));
  check('building: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
  const calm = await browser.page({ before: owning(KEDI), reduced: true });
  await calm.go(next); await calm.until(READY); await calm.until(`document.querySelector('link[href$="css/pages.css"]')`); await type(calm, 'map'); await calm.until(`${OPEN} === 'map'`, 5);
  for (const at of [[0.5, 0.5], [0.4, 0.5], [0.6, 0.6]]) { await calm.tap('.map canvas', at); await sleep(150); const s = await calm.evaluate(`(({ x, y, w, h }) => [x + w / 2, y + h / 2])(kedi.scene.seen())`); check(`reduced motion: looking at ${at} goes there at once`, Math.hypot(s[0] - at[0] * 20, s[1] - at[1] * 20) < 0.3, s.join()); }
  await calm.close();
}

/** Someone who played the old game: their browser holds what it left, and in the new one they find their Kedi. */
async function oldPlayers() {
  const LEFT = JSON.parse(fs.readFileSync('tests/old-player.json', 'utf8')), INDEX = 'garden-cat:worlds', { active, list } = JSON.parse(LEFT[INDEX]), first = list.find((w) => w.id !== active);
  await Promise.all([['', false], ['', true], [`#${pack(BONCUK)}`, false]].map(async ([hash, redrawn], n) => {
    // Kedi is drawn anew in the garden they had open; the other one is their first
    const left = { ...LEFT, [INDEX]: JSON.stringify({ ...JSON.parse(LEFT[INDEX]), active: redrawn ? active : first.id }) }, key = `garden-cat:world:${redrawn ? active : first.id}`, world = JSON.parse(left[key]);
    world.meta.life = { ...world.meta.life, bond: 64, gifts: { leaf: 2 } }; left[key] = JSON.stringify(world);
    const p = await browser.page({ before: `if (!localStorage.length) for (const [k, v] of Object.entries(${JSON.stringify(left)})) localStorage.setItem(k, v);` }), old = `JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith('garden-cat:')).sort())`, kedis = `kedi.sim.state.cats.map((c) => c.cat.name + ':' + c.role).join()`, at = `old player ${n + 1}`;
    const before = JSON.stringify(Object.entries(left).sort());
    await p.go(next + hash); await p.until(READY); await sleep(700); const log = await p.evaluate(LOG);
    check(`${at}: Kedi moved here, and it is said${redrawn ? ', with its new look' : ''}`, log.includes('Your Kedi moved here with you') && log.includes('It looks a little different now. Your drawing is still in its garden') === redrawn, log);
    check(`${at}: their Kedi, their garden, no kitten`, (await p.evaluate(`kedi.garden.world.meta.name`)) === world.meta.name && (await p.evaluate(`kedi.arrival.owner`)) && (await p.evaluate(kedis)) === (hash ? 'Kedi:mine,Boncuk:guest' : 'Kedi:mine'), await p.evaluate(kedis));
    check(`${at}: the bond and the gifts came along`, await p.evaluate(`(({ life }) => life.bond >= 64 && life.gifts[0] === 2)(kedi.keep.me().cats[0])`));
    check(`${at}: the old game's things are as they were`, (await p.evaluate(old)) === before);
    await p.shot(`shots/old-${n + 1}.png`);
    if (hash) check(`${at}: the visit is played`, await p.until(`${BUTTON} === 'Send yours back'`, 15), await p.evaluate(LOG));
    await p.go(next); await p.until(READY); await sleep(300);
    check(`${at}: it is said once`, !(await p.evaluate(LOG)).includes('moved here') && (await p.evaluate('kedi.keep.me().cats.length')) === 1);
    check(`${at}: no page error`, !p.errors.length, p.errors.join('\n'));
    await p.close();
  }));
}

/** The same garden in two tabs: what is built in one is never lost in the other without a word. */
async function twoTabs() {
  const one = await browser.page({ before: owning(KEDI) }), two = await browser.page({ beside: one }), OTHER = 'This garden was changed in another tab';
  const build = (p, word) => p.evaluate(`import('/js/keep/garden.js').then(({ openGardens, goods, place }) => {
    const { garden, keep, sim } = kedi, { world } = garden, good = goods(world).find((g) => g.word === '${word}'), i = world.map.findIndex((id, k) => id === null && place(garden, good, k % world.width, Math.floor(k / world.width), sim.taken()) === true);
    return [i < 0 ? 'nothing built' : openGardens(localStorage, keep, 0).saveOpen(garden), i]; })`);
  const wet = (i) => two.evaluate(`import('/js/keep/store.js').then(({ createKeep }) => !!createKeep(localStorage).garden(0).world.map[${i}])`);
  await one.go(next); await one.until(READY); check('the first change is saved', (await build(one, 'water'))[0] === 'saved');
  await two.go(next); await two.until(READY);
  const [done, pond] = await build(one, 'water'); check('a pond in one tab', done === 'saved' && await wet(pond), done);
  check('the other tab says so at once', await two.until(`${LOG}.includes('${OTHER}')`, 3), await two.evaluate(LOG));

  // a tab nobody looks at draws nothing; what it knows of the cat is old
  const rest = `${STORED}[0].rest.at`, leave = `dispatchEvent(new PageTransitionEvent('pagehide'))`;
  await one.evaluate('globalThis.requestAnimationFrame = () => 0'); await sleep(300); await one.evaluate(leave); const old = await one.evaluate(rest);
  await sleep(300); await two.evaluate(leave); const late = await two.evaluate(rest); await one.evaluate(leave);
  check('a hidden tab leaves alone what a later one has saved', late > old && (await one.evaluate(rest)) === late, `${old}, ${late}, ${await one.evaluate(rest)}`);
  for (const p of [one, two]) check('tabs: no page error', !p.errors.length, p.errors.join('\n'));
  await one.close();
}

/** A tab that slept for an hour starts a new visit. */
async function slept() {
  const p = await browser.page({ before: owning(KEDI) });
  await p.go(next); await p.until(READY);
  await p.evaluate(`globalThis.old = true; Object.defineProperty(navigator, 'onLine', { value: false, configurable: true }); globalThis.ahead = 3600e3; { const real = Date.now; Date.now = () => real() + ahead; }`);
  await sleep(1500); check('a tab that slept, and no network: it goes on as it is', await p.evaluate(`globalThis.old && ${READY} === 'Kedi'`));
  await p.evaluate(`Object.defineProperty(navigator, 'onLine', { value: true }); ahead *= 2;`);
  check('a tab that slept starts again', await p.until(`!globalThis.old && ${READY} === 'Kedi'`, 8));
  check('slept: no page error', !p.errors.length, p.errors.join('\n'));
  await p.close();
}

/** Every page at every size: nothing wider than the paper, and enough garden left. */
/** Two cats meet, and remember it. The garden's time runs ahead; the day stays. */
async function friends() {
  const p = await browser.page({ before: owning(KEDI) }), { outcome } = meet(KEDI, BONCUK, 1), may = tellings(`meet.${outcome}`, { name: 'Boncuk', other: 'Kedi' }, `Boncuk and Kedi: ${MEETINGS[outcome].word}`), told = (text) => may.some((t) => text.includes(t)), count = `(JSON.parse(localStorage.getItem('kedi:friends'))?.list ?? []).map((f) => f.met['${KEDI.id}'].times).join()`;
  const ahead = (seconds) => p.evaluate(`kedi.sim.pause(false); for (let k = 0; k < ${seconds * 10}; k++) kedi.sim.update(0.1); kedi.sim.pause(true)`), start = () => p.until(READY), log = () => p.evaluate(LOG);
  await p.go(`${next}#${pack(BONCUK)}`); await start(); await ahead(5);
  check('five seconds are no meeting yet', (await p.evaluate(count)) === '' && !told(await log()));
  await p.reload(); await start();
  check('opened again: the words at once', await p.evaluate(WORDS));
  await ahead(15); check('and the same meeting, told on the strip', told(await log()), await log());
  await sleep(200); await p.shot('shots/friends-meeting.png'); await ahead(16);
  check('they have met once', (await p.evaluate(count)) === '1', await p.evaluate(count));
  await p.evaluate(`location.hash = '${pack(BONCUK)}'`); await sleep(500); await start(); await ahead(31);
  check('scanned again today: they meet once more, and it counts as one', told(await log()) && (await p.evaluate(count)) === '1', `${await log()}; ${await p.evaluate(count)}`);
  await p.reload(); await start();
  check('opened again after that: the words at once', await p.evaluate(WORDS) && (await p.evaluate(BUTTON)) !== 'Send yours back');
  await ahead(31); check('and no second meeting', !told(await log()) && (await p.evaluate(`kedi.sim.state.cats.length`)) === 2, await log());
  const gone = `document.querySelector('.pair button:last-child')`;
  await type(p, 'visitors'); await p.until(`${OPEN} === 'visitors'`, 3); await p.tap('.pair button:last-child'); await sleep(150); await p.shot('shots/friends-forget.png');
  check('Forget asks first', (await p.evaluate(`${gone}.textContent + ' ' + ${gone}.getAttribute('aria-label')`)) === 'Forget for good? Forget Boncuk for good?' && (await p.evaluate(count)) === '1');
  await p.tap('.pair button:last-child'); await p.until(`${READY} && kedi.arrival.guests.length === 0`, 5);
  check('forgotten', (await p.evaluate(count)) === '', await p.evaluate(count));
  await p.evaluate(`location.hash = '${pack(DUMAN)}'`); await sleep(500); await start(); await ahead(20);
  await p.evaluate(`localStorage.setItem('kedi:visits', JSON.stringify({ ...JSON.parse(localStorage.getItem('kedi:visits')), guests: [] }))`); await ahead(12);
  check('forgotten in another tab while it plays: it stays forgotten', (await p.evaluate(count)) === '', await p.evaluate(count));
  await p.evaluate(`location.hash = '${pack(BONCUK)}'`); await sleep(500); await start(); await ahead(5);
  await p.evaluate(`location.hash = '${pack(DUMAN)}'`); await sleep(500); await start(); await ahead(31);
  check('two friends, one after the other: the second is met', (await p.evaluate(count)) === '1' && (await log()).includes('Duman'), await log());
  await p.reload(); await start(); await ahead(31);
  check('opened again: so is the first', (await p.evaluate(count)) === '1,1' && (await log()).includes('Boncuk is visiting'), `${await p.evaluate(count)}; ${await log()}`);
  check('friends: no page error', !p.errors.length, p.errors.join());
  await p.close();
}

/** Two cats play together, and a kitten comes that takes after both. */
async function kittens() {
  const COMES = 'A kitten has come. It takes after Kedi and Şeker', act = `[...document.querySelectorAll('[data-act] button')].map((b) => b.textContent + (b.className ? ' (' + b.className + ')' : '')).join()`, KEEP = '[data-act] button';
  const WROTE = `{ const write = CanvasRenderingContext2D.prototype.fillText; globalThis.wrote = []; CanvasRenderingContext2D.prototype.fillText = function (text, ...more) { globalThis.wrote.push(text); return write.call(this, text, ...more); }; }`;
  const ahead = (p, seconds) => p.evaluate(`kedi.sim.pause(false); for (let k = 0; k < ${seconds * 10}; k++) { kedi.sim.update(0.1); kedi.scene.draw(kedi.sim.state, 0.1); } new Promise((done) => { setTimeout(done, 50); }).then(() => kedi.sim.pause(true))`), third = `kedi.sim.state.cats[2]?.cat.id`, cats = `${STORED}.length`, log = (p) => p.evaluate(LOG);
  const p = await browser.page({ before: `${owning(KEDI)}\n${HANDS}\n${WROTE}` }), here = `${LOG}.includes('${COMES}')`;
  await p.go(`${next}#${pack(SEKER)}`); await p.until(READY);
  check('a visitor that takes after a cat known here: the strip says so', await p.until(`${LOG}.endsWith('Şeker is visiting / Şeker takes after Kedi')`, 3), await log(p));
  await ahead(p, 20); check('no kitten before the meeting is over', !(await p.evaluate(here)) && (await p.evaluate(third)) === undefined);
  await ahead(p, 11); check('then it comes, and the strip says so', await p.until(`${here} && ${third}`, 3), await log(p));
  check('it can be kept, and the visitor has its answer still', (await p.evaluate(act)) === 'Keep this kitten,Send yours back (quiet)', await p.evaluate(act)); const id = await p.evaluate(third);
  await ahead(p, 7); await sleep(200); await p.shot('shots/kittens-three.png');
  const [with3, row] = await p.evaluate(`(() => { const { others, state, reel } = kedi.moment(); return [others.map((c) => c.id), state.cats.map((c) => [Math.floor(c.x), Math.floor(c.y)])]; })()`);
  check('the moment to send is the three of them side by side', with3.join() === [SEKER.id, id].join() && row.length === 3 && new Set(row.map(([, y]) => y)).size === 1 && Math.abs(row[0][0] - row[1][0]) === 2, JSON.stringify([with3, row]));
  await p.evaluate('kedi.sim.pause(false)'); await word(p, 'Send'); await p.until(`wrote.some((text) => text.startsWith('with '))`, 5);
  check('the picture says who they are', await p.evaluate(`wrote.includes('with Şeker and the other Kedi')`), await p.evaluate(`wrote.join(' / ')`));
  await p.tap(PICTURE); await p.until('globalThis.sharedFile', 5); fs.writeFileSync('shots/kittens-picture.png', Buffer.from(await p.evaluate(`(async () => btoa([...new Uint8Array(await sharedFile.arrayBuffer())].map((b) => String.fromCharCode(b)).join('')))()`), 'base64'));
  await type(p, 'clip'); check('and the clip has a name for all three', await p.until(`document.querySelector('.page video')?.ariaLabel === 'A clip of Kedi, Şeker and the other Kedi'`, 15), await p.evaluate(`document.querySelector('.page video')?.ariaLabel`));
  await type(p, 'today'); check('Send has answered the visitor: only the kitten is left', (await p.evaluate(act)) === 'Keep this kitten', await p.evaluate(act));

  await p.reload(); await p.until(READY); check('reloaded: the same kitten is there again', await p.until(`${here} && ${third} === ${id} && ${BUTTON} === 'Keep this kitten'`, 3), await log(p));
  await p.evaluate('kedi.sim.pause(false)'); await type(p, 'pause'); check('paused: only Go on', await p.until(`${act} === 'Go on'`, 2), await p.evaluate(act)); await p.tap(KEEP);
  check('go on: the kitten can be kept', await p.until(`${act} === 'Keep this kitten'`, 2), await p.evaluate(act));
  await word(p, 'Build'); await p.until(`${OPEN} === 'build'`, 5); await type(p, 'today'); check('after Build too', await p.evaluate(`${act} === 'Keep this kitten' && !document.querySelector('[data-act]').hidden`), await p.evaluate(act));
  await p.evaluate(`globalThis.store = Storage.prototype.setItem; ${NO_STORAGE}`); await p.tap(KEEP); await sleep(150);
  check('storage is full: it says so, and the button stays', (await log(p)).endsWith(NOT_KEPT) && (await p.evaluate(BUTTON)) === 'Keep this kitten' && (await p.evaluate(cats)) === 1, await log(p)); await p.evaluate('Storage.prototype.setItem = store');
  const tab = await browser.page({ beside: p }); await tab.go(next); await tab.until(READY); check('a second tab shows the same one', await tab.until(`${third} === ${id} && ${BUTTON} === 'Keep this kitten'`, 3), await tab.evaluate(BUTTON));
  for (const q of [p, tab]) { await q.tap(KEEP); check('kept, and it is there once', await q.until(`document.querySelector('[data-log]').textContent.includes('Kept') && !document.querySelector('[data-act] button')`, 2) && (await q.evaluate(cats)) === 2, `${await log(q)}, ${await q.evaluate(cats)}`); check('its page opens, to give it a name', await q.until(`${OPEN} === 'family' && document.querySelector('.self input')?.value === 'Kedi' && ${PAGE}.textContent.startsWith('Takes afterKediŞeker') && ${PAGE}.textContent.endsWith('Let Kedi out')`, 3), await q.evaluate(`${PAGE}.textContent`)); }
  check('mine is still out, and there is no third one to come', (await p.evaluate(`JSON.parse(localStorage.getItem('kedi:me')).out`)) === KEDI.id);
  await tab.reload(); await tab.until(READY); await sleep(400); check('opened again: no kitten waits', !(await tab.evaluate(BUTTON)) && (await tab.evaluate(third)) === undefined, await tab.evaluate(BUTTON)); check('second tab: no page error', !tab.errors.length, tab.errors.join('\n'));

  /* somebody else is visiting too: their story comes first */
  const q = await browser.page({ before: owning(KEDI) }); await q.go(`${next}#${pack(SEKER)}`); await q.until(READY); await ahead(q, 31); await q.until(third, 3);
  await q.evaluate(`location.hash = '${pack(BONCUK)}'`); await sleep(500); await q.until(READY); await sleep(300); await ahead(q, 20);
  check('a new visitor while a kitten waits: first their meeting', (await q.evaluate(`kedi.sim.state.cats.length`)) === 3 && (await q.evaluate(BUTTON)) === 'Send yours back', await q.evaluate(act));
  await ahead(q, 11); check('then the kitten', await q.until(`kedi.sim.state.cats[3]?.cat.id === ${id} && ${act} === 'Keep this kitten,Send yours back (quiet)'`, 3), await q.evaluate(act)); await ahead(q, 14);   // from wherever they are, up to 10
  check('and the other visitor is not in the picture of the three', (await q.evaluate(`kedi.moment().others.map((c) => c.id).join()`)) === [SEKER.id, id].join(), await q.evaluate(`kedi.moment().others.map((c) => c.name).join()`));
  await type(q, 'pause'); await q.until(`${act} === 'Go on'`, 2); await word(q, 'Send'); await q.until(`${OPEN} === 'send'`, 3); await type(q, 'today'); check('paused, and Send opened and closed: Go on is still there', (await q.evaluate(act)) === 'Go on', await q.evaluate(act));
  await q.tap(KEEP); check('and then what is due, without the answered visitor', await q.until(`${act} === 'Keep this kitten' && !kedi.sim.paused`, 2), await q.evaluate(act));
  const crowd = JSON.stringify(Array.from({ length: 19 }, (_, k) => ({ code: pack({ ...DUMAN, id: 5000 + k }) }))); await q.evaluate(`{ const me = JSON.parse(localStorage.getItem('kedi:me')); me.cats.push(...${crowd}); localStorage.setItem('kedi:me', JSON.stringify(me)); }`);
  await q.tap(KEEP); await sleep(150); check('20 cats by now: there is no room for it', (await log(q)).endsWith('There is room for 20 cats.') && (await q.evaluate(cats)) === 20 && (await q.evaluate(BUTTON)) === 'Keep this kitten', await log(q));

  const none = await browser.page({ before: `${owning(KEDI)}\n${NO_STORAGE}` }), first = await browser.page(), boncuk = await browser.page({ before: owning(KEDI) });
  await Promise.all([[none, SEKER], [first, SEKER], [boncuk, BONCUK]].map(async ([r, cat]) => { await r.go(`${next}#${pack(cat)}`); await r.until(READY); await sleep(500); }));
  check('a newcomer, or a visitor of no family known here: not a word of it', !(await log(first)).includes('takes after') && !(await log(boncuk)).includes('takes after'), `${await log(first)}; ${await log(boncuk)}`);
  await ahead(none, 31); await sleep(300); check('storage is switched off: no kitten comes', (await none.evaluate(third)) === undefined && !(await none.evaluate(here)), await log(none));
  for (const r of [p, q, none, first, boncuk]) { check('kittens: no page error', !r.errors.length, r.errors.join('\n')); await r.close(); }
}

/** Who takes after whom: from cat to cat, naming one that is asleep, letting it out, and families that somebody made up. */
async function family() {
  const kid = kittenOf(KEDI, SEKER, dayOf()), low = (cat) => cat.id % 2 ** 24, nth = (id, more) => ({ ...DUMAN, id, ...more }), many = Array.from({ length: 5 }, (_, k) => nth(700 + k, { name: ['Mila', 'Kedi', 'WWWWWWWWWWWW', 'Tekir', 'قطة صغيرة'][k], parents: [low(BONCUK), 0] }));
  const odd = [nth(801, { name: '__proto__', parents: [802, 801] }), nth(802, { name: '<img src=x>', parents: [801, 801] })];
  const knowing = (...cats) => `try { if (!localStorage.getItem('kedi:friends')) localStorage.setItem('kedi:friends', '${JSON.stringify({ v: 1, list: cats.map((cat) => ({ code: pack(cat), first: 1, met: {} })) })}'); } catch {}`;
  const seen = `(() => { const g = ${PAGE}, self = g.querySelector('.self'), name = self?.querySelector('input'); return [...g.children].map((n) => (n === self ? '[' + (name ? 'name: ' + name.value : self.querySelector('.field span + span').textContent) + ']' : n.tagName === 'UL' ? [...n.children].map((li) => (li.querySelector('button') ? '' : '-') + li.textContent).join('+') : n.textContent)).join(' | '); })()`;
  const tap = (p, name) => p.evaluate(`[...${PAGE}.querySelectorAll('.kin button')].find((b) => b.textContent === '${name}').click()`), is = async (p, what, text) => check(what, await p.until(`${OPEN} === 'family' && ${seen} === ${JSON.stringify(text)}`, 3), await p.evaluate(`${OPEN} && ${seen}`));
  const NOBODY = 'When two cats cuddle or play, a kitten may come that takes after both.', names = async (p) => p.evaluate(`import('/js/keep/store.js').then(({ createKeep }) => createKeep(localStorage).me().cats.map((own) => own.cat.name).join())`);
  const p = await browser.page({ before: `${owning(KEDI, kid)}\n${knowing(SEKER, DUMAN, ...odd)}` }); await p.go(next); await p.until(READY);
  await word(p, 'Cat'); await p.evaluate(`[...document.querySelectorAll('.page .line')].find((l) => l.textContent === 'FamilyShow').querySelector('button').click()`);
  await is(p, 'from Cat: my cat, and who takes after it', '[name: Kedi] | Take after Kedi | Kedi+Şeker'); await p.shot('shots/family-mine.png');
  await tap(p, 'Kedi'); await is(p, 'its kitten, which is asleep, can be named and let out', `Takes after | Kedi+Şeker | [name: Kedi] | Let Kedi out`);
  await write(p, '.self input', 'Mila'); check('naming it changes that cat alone', (await names(p)) === 'Kedi,Mila' && (await p.evaluate(READY)) === 'Kedi', await names(p));
  await p.press('Enter'); check('and the button follows', await p.until(`${seen}.endsWith('Let Mila out')`, 2), await p.evaluate(seen));
  await write(p, '.self input', ' '); await p.press('Enter'); check('an empty name comes back', await p.until(`document.querySelector('.self input').value === 'Mila' && ${ANSWER} === 'A name has 1 to 12 letters'`, 2) && (await names(p)) === 'Kedi,Mila', await p.evaluate(ANSWER));
  await p.evaluate(`globalThis.store = Storage.prototype.setItem; ${NO_STORAGE}`); await write(p, '.self input', 'Simit'); check('storage is full: it says so, and the name goes back', await p.until(`${ANSWER} === 'This change was not saved' && document.querySelector('.self input').value === 'Mila'`, 2), await p.evaluate(ANSWER)); await p.evaluate('Storage.prototype.setItem = store');
  await tap(p, 'Şeker'); await is(p, "a friend's cat: its name is text, and one parent is not known here", "Takes after | Kedi+-A cat you don't know | [Şeker] | Take after Şeker | Mila"); await p.shot('shots/family-friend.png');
  await p.evaluate(`[...document.querySelectorAll('.kin button')].at(-1).focus()`); await p.press('Enter'); await is(p, 'on by keyboard', `Takes after | Kedi+Şeker | [name: Mila] | Let Mila out`); check('and the focus goes along', await p.evaluate(`document.activeElement === ${PAGE}`), await p.evaluate('document.activeElement.outerHTML.slice(0, 80)'));
  await type(p, 'family  ŞEKER'); await p.until(`${seen}.includes('[Şeker]')`, 3); check('by its word and a name', (await p.evaluate(seen)).includes('[Şeker]')); await type(p, 'family xyz'); check('nobody of that name: it says so, and the page stays', await p.until(`${ANSWER} === 'No cat called “xyz”'`, 2) && (await p.evaluate(seen)).includes('[Şeker]'), await p.evaluate(ANSWER));
  await type(p, 'family duman'); await is(p, 'a cat without any family: how one comes about', `[${DUMAN.name}] | ${NOBODY}`);
  await type(p, 'family __proto__'); for (let k = 0; k < 6; k++) { await p.until(`${seen}.includes('[${odd[k % 2].name}]')`, 3); if (!k) await is(p, 'a made-up family: each takes after the other', 'Takes after | <img src=x> | [__proto__] | Take after __proto__ | <img src=x>'); await tap(p, odd[(k + 1) % 2].name); } check('round and round, one step at a time', !(await p.evaluate(`document.querySelector('.page img')`)));
  await type(p, 'family mila'); await p.until(`${seen}.endsWith('Let Mila out')`, 3); await p.tap('.page .act button'); check('let out: the page starts again with it', await p.until(`${READY} === 'Mila' && kedi.arrival.mine.id === ${kid.id}`, 5), await p.evaluate(READY)); await type(p, 'family'); await is(p, 'the one that is out has no such button', `Takes after | Kedi+Şeker | [name: Mila]`);
  await write(p, '.self input', 'Simit'); check('renaming the one that is out', (await p.evaluate(READY)) === 'Simit' && (await names(p)) === 'Kedi,Simit', await names(p)); check('family: no page error', !p.errors.length, p.errors.join('\n')); await p.close();

  await Promise.all([[390, 844], [320, 568], [844, 390], [1280, 800]].map(async ([width, height]) => {
    const q = await browser.page({ width, height, dpr: 2, before: `${owning(KEDI, kid)}\n${knowing(SEKER, BONCUK, ...many)}` }), at = `at ${width}×${height}`; await q.go(next); await q.until(READY);
    for (const [who, tall] of [['', false], [String(kid.name), false], ['boncuk', true], ['wwwwwwwwwwww', false], ['قطة صغيرة', false]]) {
      if (who === 'Kedi') { await type(q, 'family'); await q.until(`${OPEN} === 'family'`, 3); await tap(q, 'Kedi'); await q.until(`${seen}.includes('Let')`, 3); } else { await type(q, `family ${who}`.trim()); await q.until(`${OPEN} === 'family' && ${seen}.toLowerCase().includes('${who || 'name: '}]'.replace('name: ]', 'name: '))`, 3); }
      await sleep(150); const f = await q.evaluate(`(() => { const g = ${PAGE}, s = document.querySelector('.paper'), r = s.getBoundingClientRect(); return { sky: Math.max(r.top, r.left), wide: Math.max(g.scrollWidth - g.clientWidth, s.scrollWidth - s.clientWidth), scroll: g.scrollHeight - g.clientHeight, foot: document.querySelector('[data-words]').getBoundingClientRect().bottom - innerHeight, small: Math.min(...[...g.querySelectorAll('.kin button')].map((b) => b.getBoundingClientRect().height)) }; })()`);
      check(`family ${who} ${at}: nothing sideways, garden left, and big enough to touch`, f.wide <= 0 && f.sky >= 130 && f.foot <= 0 && f.small >= 44, JSON.stringify(f)); if (!tall) check(`family ${who} ${at}: all in sight`, f.scroll <= 0, JSON.stringify(f));
      await q.shot(`shots/family-${who.length > 7 ? 'long' : who.toLowerCase() || 'mine'}-${width}.png`);
    }
    check(`family ${at}: no page error`, !q.errors.length, q.errors.join('\n')); await q.close();
  }));
}

async function sizes() {
  await Promise.all([[390, 844, 3], [360, 640, 3], [852, 340, 3], [1440, 900, 1], [320, 568, 2]].map(async ([width, height, dpr]) => {
    const p = await browser.page({ width, height, dpr, before: `${owning({ ...KEDI, name: 'WWWWWWWWWWWW' }, BONCUK, DUMAN)}\n${HANDS}` });
    await p.go(next); await p.until(READY);
    const row = await p.evaluate(`(() => { const all = [...document.querySelectorAll('[data-words] button')].map((b) => b.getBoundingClientRect()), paper = document.querySelector('.paper').getBoundingClientRect(); return [all.length, new Set(all.map((r) => Math.round(r.top))).size, Math.min(...all.slice(1).map((r, i) => r.left - all[i].right)), paper.right - all.at(-1).right]; })()`);
    check(`the words at ${width}×${height}: six in one row`, row[0] === 6 && row[1] === 1 && row[2] >= 9 && row[3] > 0, row.join());
    for (const label of ['Cat', 'Draw', 'Send', 'Save', 'Cats', 'Worlds', 'Export', 'Import', 'Bring', 'Forget everything', 'Help']) {
      if (['Cat', 'Draw', 'Send'].includes(label)) await word(p, label); else { await type(p, label); await p.until(`${OPEN} === '${label.toLowerCase()}'`, 5); }
      await sleep(250);
      const [wide, sky, foot] = await p.evaluate(`(() => { const s = document.querySelector('.paper'), g = ${PAGE}, r = s.getBoundingClientRect(); return [Math.max(document.documentElement.scrollWidth - innerWidth, s.scrollWidth - s.clientWidth, g.scrollWidth - g.clientWidth), Math.max(r.top, r.left), document.querySelector('[data-words]').getBoundingClientRect().bottom - innerHeight]; })()`);
      check(`${label} at ${width}×${height}: fits, with garden left`, wide <= 0 && sky >= 130 && foot <= 0, [wide, sky, foot].join());
      const over = await p.evaluate(`(() => { const all = [...${PAGE}.children].map((n) => [n, n.getBoundingClientRect()]).filter(([, r]) => r.width && r.height); return all.flatMap(([n, a], i) => all.slice(i + 1).filter(([, b]) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5).map(([m]) => (n.className || n.tagName) + ' and ' + (m.className || m.tagName))).join(); })()`);
      check(`${label} at ${width}×${height}: nothing lies on anything else`, !over, over);
      if (label === 'Send') {
        const hidden = await p.evaluate(`(() => { const c = document.querySelector('.big canvas').getBoundingClientRect(), g = ${PAGE}.getBoundingClientRect(); return [g.top - c.top, c.bottom - g.bottom, 170 - c.width]; })()`);
        check(`Send at ${width}×${height}: the whole code is in sight, 170px or more`, hidden.every((v) => v <= 0), hidden.join());
        const below = await p.evaluate(`(() => { const all = [...document.querySelectorAll('.sends button')], g = ${PAGE}.getBoundingClientRect(), out = all.filter((b) => b.getBoundingClientRect().bottom > g.bottom + 0.5); if (out.length) ${PAGE}.scrollTop = 1e4; const last = all.at(-1).getBoundingClientRect(), still = out.length && last.bottom > g.bottom + 0.5; ${PAGE}.scrollTop = 0; return [all.length, out.length, still]; })()`);
        check(`Send at ${width}×${height}: and every button${width === 320 ? ', the last ones after scrolling' : ''}`, below[0] === 4 && below[1] <= (width === 320 ? 2 : 0) && !below[2], below.join());
        check(`Send at ${width}×${height}: it says what to do with it${height < 500 ? ', below the code' : ''}`, await p.evaluate(`(() => { const l = ${PAGE}.querySelector('.lead'), g = ${PAGE}.getBoundingClientRect(); if (${height} < 500) l.scrollIntoView(); const r = l.getBoundingClientRect(); return l.textContent === 'Ask a friend to scan this. WWWWWWWWWWWW walks into their garden, and stays in yours too.' && r.top >= g.top - 0.5 && r.bottom <= g.bottom + 0.5; })()`)); await p.evaluate(`${PAGE}.scrollTop = 0`);
      }
      await p.shot(`shots/loop-${label.toLowerCase().split(' ')[0]}-${width}.png`);
    }
    await p.close();
  }));
}

const only = process.argv[2], parts = [twoPhones, newcomer, trouble, drawing, otherTab, twoTabs, lostAndFound, things, hand, slept, comeBack, gardens, building, pieces, oldPlayers, friends, postcard, reel, film, kittens, family, sizes].filter((part) => !only || part.name === only);
try { await Promise.all(parts.map((part) => part().then(() => ([twoPhones, lostAndFound, postcard].includes(part) ? readCodes() : null)))); } finally { await browser.close(); }
end();
