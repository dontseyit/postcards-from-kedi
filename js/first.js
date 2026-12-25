// The page: read the link, put the cats in a garden, draw them, and print on the strip who came. The first frame is the
// goal; the fonts and the pages of the strip wait until after it.

import { line, GIFT_NAMES } from './content/lines.js';
import { cellsFor } from './world/query.js';
import { BOND, AWAY } from './mind/tuning.js';
import { asParent, dayOf, pack, shownName } from './travel/record.js';
import { openStorage, createKeep, WORLDS } from './keep/store.js';
import { arrive, keepKitten } from './keep/arrive.js';
import { adopt, story, befriend, isHere, leave, warm, keepGift, take, ROOM } from './keep/mine.js';
import { needsNow, whileAway, DOINGS, MISSED } from './mind/day.js';
import { USES } from './mind/things.js';
import { createSim } from './sim/sim.js';
import { createScene } from './render/scene.js';
import { createStrip } from './ui/strip.js';

const LATER = 'Could not load this. Try again later', NOT_KEPT = "This browser won't keep your cat after you leave.", UNREAD = 'This code could not be read.', OTHER_TAB = 'This garden was changed in another tab', FULL = `There is room for ${ROOM} cats.`;
const SAY_GAP = 5000;   // ms between two lines about what the cats do

const debug = new URLSearchParams(location.search), clock = () => Date.now() + (debug.has('debug') ? Number(debug.get('ahead')) || 0 : 0) * 3600e3;   // ?debug&ahead=9: nine hours later, for the checks
const now = clock(), day = dayOf(now), storage = openStorage(), keep = createKeep(storage);
/** Somebody who played the old game brings their Kedi along. If that can't be loaded, the next opening tries again. */
const moved = storage?.getItem(WORLDS) && !keep.me().cats.length ? await import('./keep/old.js').then(({ bringOver }) => bringOver(keep, storage, now)).catch(() => null) : null;
const arrival = arrive({ hash: location.hash, keep, rnd: Math.random, now }), { mine, guests, owner, news, saved, asked, known, newer, waits } = arrival;
const visitor = news === 'home' ? null : guests.at(-1) ?? null;
const past = visitor && story(keep, mine.id, visitor.id, day);
const staged = visitor && !asked && (news === 'visit' || !past.today);   // a passport's cat may be mine: nothing begins before the answer
const meeting = staged && (news === 'visit' || !owner);                   // the strip waits until the two have met

const garden = keep.garden(mine.style), { world } = garden, has = (tag) => cellsFor(world, tag).length > 0;
const own = keep.me().cats.find(({ cat }) => cat.id === mine.id), needs = needsNow(mine, own?.rest ?? null, now, { hasWater: has('water'), hasFood: has('food') });
const since = own?.rest?.at ?? now, greets = !staged && !asked && now - since >= AWAY.greetAfter * 1000;
let bond = own?.life.bond ?? 0;
const sim = createSim(world, [{ cat: mine, role: 'mine' }, ...guests.map((cat) => ({ cat, role: 'guest' }))], { now: clock, needs, bond: () => bond, greets, waits, things: garden.things, spots: garden.spots, meeting: staged ? past.n : null });
let height = null, company = [visitor];                  // the last meeting at its best, for the picture and the clip; who is in it with mine
for (const what of ['moment', 'family']) sim.on(what, (state) => { height = { state, others: company, date: new Date(), reel: null }; });
const FILM = { long: 6, after: 2 };                      // seconds of the garden in a clip, and how many of them come after the height
let reel = [];
/** Keep what was drawn, about 30 times in a second of the garden's own time, which stands still while it is paused. */
function film(state) {
  if (reel.length && state.t - reel.at(-1).t < 1 / 31) return;
  reel.push(state);
  while (state.t - reel[0].t > FILM.long) reel.shift();
  if (height && !height.reel && state.t >= height.state.t + FILM.after) height.reel = [...reel];
}
const moment = () => ({ ...height ?? { state: sim.state, others: guests.slice(-1), date: new Date() }, reel: height?.reel ?? reel });
sim.on('over', ({ outcome }) => { if (isHere(keep, visitor.id, day)) befriend(keep, mine.id, visitor, outcome, day); });
const over = staged && new Promise((done) => { sim.on('over', done); });   // after that line: what is stored then decides whether a kitten comes
const [ground, edge, paper] = ['garden', 'frame', 'strip'].map((part) => document.querySelector(`[data-${part}]`));
const scene = createScene(ground.querySelector('canvas'), world, { day, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches });
const strip = createStrip(paper, clock);
const alone = !owner && !asked && !visitor && !news && saved;   // a newcomer with nobody to meet: once the garden is there, the welcome comes by itself
let zoom = meeting || asked || !owner ? 'arrival' : 'home';

/** For the owner's five counts. Not a word of it before the first frame, and if it can't be loaded nobody notices. */
const counted = (event) => { import('./count.js').then(({ count, cameBy }) => count(event ?? cameBy(arrival)), () => {}); };

/* ---------- the strip ---------- */

const cleanAddress = () => history.replaceState(null, '', location.pathname + location.search);

let deskIsHere;
const desk = new Promise((done) => { deskIsHere = done; });
/** Run a word. What is tapped before the pages have loaded waits for them. */
const run = (text) => desk.then(({ run: act }) => act(text), () => strip.answer(LATER));

let begun = false;
/** A newcomer's page is still open, and the cat was made in another tab: this one starts again as its owner's, or there would be two. */
const madeElsewhere = () => !owner && !asked && !begun && keep.me().cats.length > 0;
/** The words at the foot of the strip, and my cat's name at its head: from here on the page is mine. */
function begin() {
  begun = true; strip.name(mine.name); strip.begin(['Feed', 'Play', 'Build', 'Cat', 'Draw', 'Send'], run);
  zoom = 'home';
}

/** A newcomer's cat is theirs before they change anything, so nothing is lost when the page closes; and the words are there, whatever fails to load. */
function make() {
  if (madeElsewhere()) { location.reload(); return; }   // the other tab may have told this one while it slept
  if (!keepKitten(keep, mine)) { strip.show(null); strip.print(NOT_KEPT, true); return; }
  strip.actions([]); counted('made');
  begin(); fit(); desk.then(({ step }) => step('look'), () => strip.answer(LATER));
}
/** What a newcomer can do, and who came to see them. */
function offerThem() {
  const theirs = visitor && mine.parents?.includes(asParent(visitor)) ? 'takes after it, and ' : '';
  strip.actions([{ label: 'Make it your cat', fn: make }, { label: 'What is this?', fn: () => run('welcome'), quiet: true }, { label: 'I already have a cat', fn: () => run('bring'), quiet: true }],
    visitor ? `${visitor.name} is a friend's cat, here on a visit. The kitten ${theirs}can be yours.` : '');
}

/** Take a passport's cat, or a newer version of mine. The page starts again with it. */
function takeIn(sent) {
  const done = adopt(keep, sent);
  if (done === 'full') strip.print(FULL, true);
  else if (done === 'failed') strip.print(NOT_KEPT, true);
  else { cleanAddress(); location.reload(); }
}

let sendBack = false, keepOther = null;                  // whether the visitor waits for an answer; how to keep the kitten that came
/** The buttons that are due under the log, the first in red. While the garden is paused only "Go on" stands there, and that shows them again. */
function buttons() {
  if (sim.paused) return;
  const due = [
    ...newer ? [{ label: `Use this version of ${known.name}`, fn: () => takeIn(newer) }] : [],
    ...keepOther ? [{ label: 'Keep this kitten', fn: keepOther }] : [],
    ...sendBack ? [{ label: 'Send yours back', fn: () => run('send') }] : [],
  ];
  strip.actions(due.map((button, k) => ({ ...button, quiet: k > 0 })));
}
function sending() { if (sendBack) { sendBack = false; buttons(); } }

/** Whom the visitor takes after, if we know them. And when it and mine have grown close, a kitten that takes after both: after their story, or at once if that was earlier today. */
async function families() {
  const all = await import('./keep/family.js').catch(() => null);
  if (!all) return;                                      // it comes the next time
  const after = visitor ? all.family(visitor, all.known(keep)).above.filter(Boolean) : [];
  if (after.length) strip.print(`${visitor.name} takes after ${after.map((cat) => shownName(cat, visitor)).join(' and ')}`, true);
  await over;
  const { kitten, other } = all.kittenHere(keep, mine.id, day, guests) ?? {};
  if (!kitten) return;
  company = [other, kitten]; sim.join(kitten, other.id);
  strip.print(`A kitten has come. It takes after ${mine.name} and ${shownName(other, mine)}`, true);
  keepOther = () => {
    const done = all.keepToo(keep, kitten);
    if (done !== 'added') { strip.print(done === 'full' ? FULL : NOT_KEPT, true); return; }
    keepOther = null; buttons(); strip.print('Kept', true); counted('made');
    desk.then(({ family }) => family(kitten), () => {});   // to give it a name
  };
  buttons();
}

/** What happened while nobody looked, each at its own time. */
function catchUp() {
  const told = whileAway(mine, since, now).map(({ at, what }) => ({ at, text: DOINGS[what][0] }));
  if (sim.state.things.some(({ kind }) => kind === 'fallen')) told.push({ at: Math.max(since, now - MISSED / 2), text: USES.knock.word });
  for (const { at, text } of told.sort((a, b) => a.at - b.at)) strip.print(text[0].toUpperCase() + text.slice(1), false, at);
}

function greet() {
  if (asked) {
    strip.name(asked.cat.name); strip.print('Is this your cat?', true);
    strip.actions([{ label: 'Yes, this is my cat', fn: () => takeIn(asked) }, { label: 'No, just visiting', fn: () => location.replace(`#${pack(asked.cat)}`), quiet: true }]);
    return;
  }
  strip.name(meeting ? visitor.name : mine.name);
  if (news !== 'visit') catchUp();
  if (visitor) strip.print(`${visitor.name} is visiting`, true); else strip.print(line(greets ? 'visit.arrive' : 'look', { name: mine.name }), greets);
  if (waits?.kind === 'gift') strip.print(line('gift.leave', { name: mine.name, gift: GIFT_NAMES[waits.gift] }), true);
  if (moved) strip.print('Your Kedi moved here with you', true);
  if (moved?.redrawn) strip.print('It looks a little different now. Your drawing is still in its garden', true);
  if (known) strip.print(`${known.name} is already yours`, true);   // it may be asleep, and not in sight
  if (news === 'unread') strip.print(UNREAD, true);
  if (!saved && !owner) strip.print(NOT_KEPT, true);
  const next = owner
    ? () => { begin(); if (meeting) { sendBack = true; buttons(); } }
    : offerThem;
  if (meeting) sim.on('met', () => { next(); fit(); }); else next();
  if (newer) buttons();
  if (alone) { strip.away(); run('welcome'); }
}

let quietUntil = now + SAY_GAP;
sim.on('say', ({ text, loud }) => { if (loud || Date.now() >= quietUntil) { quietUntil = Date.now() + SAY_GAP; strip.print(text, loud); } });

sim.on('warm', ({ act }) => {
  const grown = warm(keep, mine.id, act, day);
  if (!grown) return;                                    // a kitten nobody has kept yet
  bond = grown.own.life.bond;
  if (grown.up >= 0) strip.print(`${mine.name}: ${BOND[grown.up].label}`, true);
});
sim.on('gift', ({ kind, name }) => {
  const gifts = keepGift(keep, mine.id, kind)?.life.gifts, total = gifts?.reduce((a, b) => a + b, 0);
  if (total) strip.print(line(total > 1 ? 'gift.kept' : 'gift.keptFirst', { name, gift: GIFT_NAMES[kind], total }), true);
});
sim.on('took', () => take(keep));
sim.on('spots', (spots) => { garden.spots = spots; keep.saveBeside(garden.beside, { spots }); });
let told = false;                                        // once: another tab may save every few seconds
addEventListener('storage', () => { if (madeElsewhere()) location.reload(); if (!told && keep.changedElsewhere(garden)) { told = true; strip.print(OTHER_TAB, true); } });

/* ---------- fingers in the garden ---------- */

let hand = null;                                         // the page that has the garden in hand, and what a tap is for
/** Until that page closes the view stays where it is, and a drag moves it. */
function hold(page, tap = null) { hand = { page, tap }; if (tap) scene.drag(0, 0); }
function letGo() { if (hand && !hand.page.isConnected) { hand = null; scene.look(null); } }

const SLOP = 6;                                          // CSS pixels a finger may move and still tap
let from = null, dragged = false, pointer = null;        // pointer: where it is, for the frame
ground.addEventListener('pointerdown', (e) => { letGo(); from = hand && [e.clientX, e.clientY]; dragged = false; });
ground.addEventListener('pointerleave', () => { pointer = null; });
ground.addEventListener('pointermove', (e) => {
  pointer = [e.clientX, e.clientY];
  if (!from || !e.buttons) return;
  const dx = e.clientX - from[0], dy = e.clientY - from[1];
  if (!dragged && Math.hypot(dx, dy) < SLOP) return;
  if (!dragged) { dragged = true; ground.setPointerCapture(e.pointerId); }
  scene.drag(dx, dy); from = [e.clientX, e.clientY];
});
ground.addEventListener('click', (e) => {
  if (dragged) return;
  letGo();
  const { x, y } = scene.tileAt(e.clientX, e.clientY);
  if (hand?.tap) hand.tap(Math.floor(x), Math.floor(y)); else sim.touch(x, y);
});

/* ---------- leaving ---------- */

let seen = now, noted = now;                             // when the garden was last drawn: a hidden page doesn't draw, and must not write its old news over another tab's
const left = () => { if (seen !== noted && leave(keep, mine.id, { at: seen, needs: sim.needs() })) noted = seen; };
setInterval(left, 20e3);                                 // a phone may close a page without a word
addEventListener('pagehide', left);
document.addEventListener('visibilitychange', () => { if (document.hidden) left(); });

/* ---------- drawing ---------- */

const COMPUTER = matchMedia('(min-width: 900px) and (min-height: 501px)');   // the same query is in strip.css
const LEFT = 32, ABOVE = 40, STRIP = 336, SHEET = 492;   // CSS pixels: room for the ruler and the words of the frame, and what the paper takes with the gap before it
edge.firstElementChild.textContent = `${world.width} × ${world.height}`;
/** A phone is full of garden. On a computer it lies in a frame in the middle of the page, unless the strip needs that room; and a sheet lies beside it. */
function fit() {
  const dpr = devicePixelRatio, { clientWidth: wide, clientHeight: high } = document.body, set = (name, px) => document.documentElement.style.setProperty(`--${name}`, `${px}px`);
  edge.hidden = !COMPUTER.matches;
  if (edge.hidden) scene.resize({ width: ground.clientWidth, height: ground.clientHeight, dpr, zoom, inset: strip.inset() });
  else {
    const sheet = paper.classList.contains('sheet'), sharp = (v) => Math.round(v * dpr) / dpr;   // on whole device pixels
    const { width, height } = scene.resize({ width: wide - (sheet ? SHEET + LEFT : STRIP) - LEFT, height: high - 2 * ABOVE, dpr, zoom, framed: true, inset: { top: 0, right: 0, bottom: 0, left: 0 } });
    set('left', sharp(sheet ? (wide - width - SHEET) / 2 : Math.min((wide - width) / 2, wide - STRIP - width))); set('top', sharp((high - height) / 2));
    set('wide', width); set('high', height);
  }
  scene.draw(sim.state, 0); rule();   // at once: a canvas that changes size is empty
}
let ruled = '';
/** The ruler moves with the garden, and the frame says which place the pointer is on. */
function rule() {
  const { x, y } = scene.seen(), tile = scene.tile / devicePixelRatio, news = [x, y, tile, pointer].join();
  if (edge.hidden || news === ruled) return;
  ruled = news;
  for (const [name, v] of Object.entries({ tile, x: x * tile, y: y * tile })) edge.style.setProperty(`--${name}`, `${v}px`);
  const at = pointer && scene.tileAt(...pointer), two = (v) => String(Math.floor(v)).padStart(2, '0');
  edge.lastElementChild.textContent = at ? `X ${two(at.x)} · Y ${two(at.y)}` : 'X -- · Y --';
}
const ZOOMS = ['far', 'home', 'near'];
/** Closer or further away. @returns {boolean} false at the end: some steps look the same */
function zoomBy(step) {
  const was = scene.tile;
  for (let k = ZOOMS.indexOf(zoom) + step; ZOOMS[k] && scene.tile === was; k += step) { zoom = ZOOMS[k]; fit(); }
  return scene.tile !== was;
}
let last = performance.now(), failed = false;
function frame(at) {
  if (clock() - seen > MISSED && navigator.onLine) { left(); location.reload(); return; }   // a tab that slept: a new visit begins, if the page can be had
  seen = clock();
  requestAnimationFrame(frame);   // before the rest, so one bad frame never stops the garden
  const dt = Math.max(0, at - last) / 1000;
  last = at; letGo();
  try { sim.update(dt); const { state } = sim; scene.draw(state, dt); rule(); film(state); } catch (err) { if (!failed) { failed = true; console.error(err); } }
}
/** Loaded or not: a page without its styles is still better than none. */
const styles = (name) => new Promise((done) => { document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL(`../css/${name}.css`, import.meta.url), onload: done, onerror: done })); });
const changed = () => { strip.name(mine.name); scene.invalidate(); };
requestAnimationFrame((at) => {
  frame(at); counted();
  styles('fonts');
  deskIsHere(Promise.all([import('./ui/desk.js'), styles('pages')]).then(([{ createDesk }]) => createDesk({ keep, storage, strip, sim, scene, clock, garden, world, mine, day, changed, sending, buttons, hold, zoomBy, moment, counted, alone, make })));
  const watch = new ResizeObserver(fit);
  watch.observe(document.body); watch.observe(ground); watch.observe(paper);
  if (owner && !asked) families();
});

/* ---------- the address ---------- */

if (saved && news && !asked) cleanAddress();   // the visit is stored; keep the link while it isn't, or while a passport waits for its answer
addEventListener('hashchange', () => location.reload());
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });   // brought back as it was, while another tab may have changed the garden
if (debug.has('debug')) globalThis.kedi = { sim, scene, strip, arrival, garden, keep, moment };

greet();
fit();   // the first picture; last, so everything else is in place if it fails
