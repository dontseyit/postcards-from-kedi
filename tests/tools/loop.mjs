// The whole loop in a real browser: two phones, each with its own storage. Keep a kitten, name it, send it, see it on the
// other phone. node tests/tools/loop.mjs. The Mac's own QR reader reads the codes from pictures of the screen. Pictures go
// to shots/.

import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { open, sleep } from './browser.mjs';
import { READY, BUTTON, LOG, PAGE, OPEN, ANSWER, STATUS, FOCUS, NO_STORAGE, owning, checks } from './strip.mjs';
import { pack, unpack, linkFor } from '../../next/js/travel/record.js';
import { SAMPLES } from '../../next/js/travel/samples.js';

const [KEDI, BONCUK, DUMAN] = SAMPLES;
/** The clipboard and the share sheet, noted instead of used. globalThis.sheet decides what the person does with the sheet. */
const HANDS = `Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => { globalThis.copied = text; } } });
  Object.defineProperty(navigator, 'share', { configurable: true, value: async (data) => { globalThis.shared = data.url ?? data.files?.map((f) => f.name).join(); if (globalThis.sheet) throw Object.assign(new Error(), { name: globalThis.sheet }); } });`;
const FULL_LATER = `try { if (localStorage.getItem('full')) { ${NO_STORAGE} } } catch {}`;
const MINE = `kedi.arrival.mine`, STORED = `JSON.parse(localStorage.getItem('next:kedi:me')).cats`;
const { check, end } = checks(), browser = await open(), next = `${browser.url}next/?debug`;
fs.mkdirSync('shots', { recursive: true });

/** Pictures for the QR reader, and the cat each must show. Read together: starting the reader takes seconds. */
const codes = [];
async function photo(p, file, cat) { await p.shot(file); codes.push({ file, cat }); }
async function readCodes() {
  const { stdout } = await promisify(execFile)('swift', ['tests/tools/read.swift', ...codes.map((c) => c.file)]);
  stdout.trim().split('\n').forEach((text, i) => {
    const { file, cat } = codes[i], [site, digits] = text.split('#'), found = unpack(digits)?.cat;
    check(`${file} opens ${cat.name}`, site === browser.url.toUpperCase() && found && pack(found) === pack(cat), text);
  });
}
/** Open a page by its word on the strip. */
async function word(p, label) { await p.evaluate(`[...document.querySelectorAll('[data-words] button')].find((b) => b.textContent === '${label}').click()`); await p.until(`${OPEN} === '${label.toLowerCase()}'`, 5); }
/** Replace what is in a field, as typing does. */
async function write(p, selector, text) { await p.evaluate(`(() => { const f = document.querySelector('${selector}'); f.focus(); f.select(); })()`); await p.type(text); }
const stored = async (p) => unpack((await p.evaluate(`${STORED}[0].code`))).cat;

async function twoPhones() {
  const [one, two] = await Promise.all([browser.page({ before: HANDS }), browser.page({ before: HANDS })]);
  await one.go(`${next}#${pack(BONCUK)}`); await one.until(`${BUTTON} === 'Keep this kitten'`, 15);
  await one.tap('[data-act] button');
  check('keeping the kitten opens Cat', await one.until(`${OPEN} === 'cat'`, 5));
  check('a kitten starts as Kedi', (await one.evaluate(`document.querySelector('.field input').value`)) === 'Kedi');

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
  await one.tap('.two .act:nth-child(2) button');
  check('the link is copied, and says so', await one.until(`${ANSWER} === 'Copied' && ${STATUS} === 'Copied'`, 2), await one.evaluate(ANSWER));
  const link = await one.evaluate('globalThis.copied');
  check('the link is my cat', link === linkFor(await stored(one), browser.url), link);
  await one.tap('.two .act button');
  check('Send link opens the share sheet with the link alone', await one.until(`globalThis.shared === '${link}'`, 2));

  await two.go(link); await two.until(`document.querySelector('[data-name]')?.textContent === 'Simit'`);
  check('the other phone: Simit is visiting', (await two.evaluate(LOG)).includes('Simit is visiting') && (await two.evaluate('location.pathname')) === '/next/', await two.evaluate(LOG));

  await word(one, 'Cat'); await write(one, '.field input', 'Poğaça'); await one.press('Enter');
  await word(one, 'Send'); await one.tap('.two .act:nth-child(2) button'); await one.until(`globalThis.copied !== '${link}'`, 2);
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
  await p.evaluate(`globalThis.sheet = 'AbortError'; globalThis.copied = null`); await p.tap('.two .act button'); await sleep(200);
  check('closing the share sheet is not an error', (await p.evaluate(ANSWER)) !== 'Copied' && (await p.evaluate('globalThis.copied')) === null, await p.evaluate(ANSWER));
  await p.evaluate(`globalThis.sheet = 'NotAllowedError'`); await p.tap('.two .act button');
  check('a refused share copies the link', await p.until(`${ANSWER} === 'Copied' && globalThis.copied.includes('#')`, 2));
  await p.evaluate(`navigator.clipboard.writeText = async () => { throw new Error('no'); }`); await p.tap('.two .act:nth-child(2) button');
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
  check('no share sheet: one button', (await plain.evaluate(`[...${PAGE}.querySelectorAll('button')].map((b) => b.textContent).join()`)) === 'Copy link');
  await plain.tap('.page .act button');
  check('no clipboard: the link to copy by hand', await plain.until(`document.activeElement.className === 'link' && document.activeElement.value.includes('#')`, 2));
  check('plain http: no page error', !plain.errors.length, plain.errors.join('\n'));
  await plain.close();
}

/** Every page at every size: nothing wider than the paper, and enough garden left. */
async function sizes() {
  await Promise.all([[390, 844, 3], [360, 640, 3], [852, 340, 3], [1440, 900, 1]].map(async ([width, height, dpr]) => {
    const p = await browser.page({ width, height, dpr, before: owning({ ...KEDI, name: 'WWWWWWWWWWWW' }, BONCUK, DUMAN) });
    await p.go(next); await p.until(READY);
    for (const label of ['Cat', 'Send']) {
      await word(p, label); await sleep(250);
      const [wide, sky, foot] = await p.evaluate(`(() => { const s = document.querySelector('.paper'), g = ${PAGE}, r = s.getBoundingClientRect(); return [Math.max(document.documentElement.scrollWidth - innerWidth, s.scrollWidth - s.clientWidth, g.scrollWidth - g.clientWidth), Math.max(r.top, r.left), document.querySelector('[data-words]').getBoundingClientRect().bottom - innerHeight]; })()`);
      check(`${label} at ${width}×${height}: fits, with garden left`, wide <= 0 && sky >= 130 && foot <= 0, [wide, sky, foot].join());
      if (label === 'Send') {
        const hidden = await p.evaluate(`(() => { const c = document.querySelector('.big canvas').getBoundingClientRect(), g = ${PAGE}.getBoundingClientRect(); return [g.top - c.top, c.bottom - g.bottom, 170 - c.width]; })()`);
        check(`Send at ${width}×${height}: the whole code is in sight, 170px or more`, hidden.every((v) => v <= 0), hidden.join());
      }
      await p.shot(`shots/loop-${label.toLowerCase()}-${width}.png`);
    }
    await p.close();
  }));
}

try { await Promise.all([twoPhones().then(readCodes), trouble(), sizes()]); } finally { await browser.close(); }
end();
