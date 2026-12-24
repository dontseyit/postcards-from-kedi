// The page: read the link, put the cats in a garden, draw them, and print on the strip who came. The first frame is the
// goal; the fonts and the pages of the strip wait until after it.

import STARTERS from '../../js/content/starters.js';
import { line } from '../../js/content/lines.js';
import { fromJSON } from '../../js/world/format.js';
import { cellsFor } from '../../js/world/query.js';
import { BOND } from '../../js/sim/cat/tuning.js';
import { dayOf, pack } from './travel/record.js';
import { openStorage, createKeep } from './keep/store.js';
import { arrive, keepKitten } from './keep/arrive.js';
import { adopt, story, befriend, isHere, leave, warm, ROOM } from './keep/mine.js';
import { needsNow, MISSED } from './mind/day.js';
import { thingsOf } from './mind/things.js';
import { createSim } from './sim/sim.js';
import { createScene } from './render/scene.js';
import { createStrip } from './ui/strip.js';

const NOT_KEPT = "This browser won't keep your cat after you leave.", UNREAD = 'This code could not be read.';
const SAY_GAP = 5000;   // ms between two lines about what the cats do

const debug = new URLSearchParams(location.search), clock = () => Date.now() + (debug.has('debug') ? Number(debug.get('ahead')) || 0 : 0) * 3600e3;   // ?debug&ahead=9: nine hours later, for the checks
const now = clock(), day = dayOf(now), storage = openStorage(), keep = createKeep(storage);
const arrival = arrive({ hash: location.hash, keep, rnd: Math.random, now }), { mine, guests, owner, news, saved, asked, known, newer } = arrival;
const visitor = news === 'home' ? null : guests.at(-1) ?? null;
const past = visitor && story(keep, mine.id, visitor.id, day);
const staged = visitor && !asked && (news === 'visit' || !past.today);   // a passport's cat may be mine: nothing begins before the answer
const meeting = staged && (news === 'visit' || !owner);                   // the strip waits until the two have met

const world = fromJSON(STARTERS[mine.style]), has = (tag) => cellsFor(world, tag).length > 0;
const own = keep.me().cats.find(({ cat }) => cat.id === mine.id), needs = needsNow(mine, own?.rest ?? null, now, { hasWater: has('water'), hasFood: has('food') });
let bond = own?.life.bond ?? 0;
const sim = createSim(world, [{ cat: mine, role: 'mine' }, ...guests.map((cat) => ({ cat, role: 'guest' }))], { now: clock, needs, bond: () => bond, things: thingsOf(mine.style), meeting: staged ? past.n : null });
let height = null;                                       // the last meeting at its best, for the picture
sim.on('moment', (state) => { height = { state, other: visitor, date: new Date() }; });
const moment = () => height ?? { state: sim.state, other: guests.at(-1) ?? null, date: new Date() };
sim.on('over', ({ outcome }) => { if (isHere(keep, visitor.id, day)) befriend(keep, mine.id, visitor, outcome, day); });
const garden = document.querySelector('[data-garden]'), paper = document.querySelector('[data-strip]');
const scene = createScene(garden.querySelector('canvas'), world, { day, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches });
const strip = createStrip(paper);
let zoom = meeting || asked || !owner ? 'arrival' : 'home';

/* ---------- the strip ---------- */

const cleanAddress = () => history.replaceState(null, '', location.pathname + location.search);

let deskIsHere;
const desk = new Promise((done) => { deskIsHere = done; });
/** Run a word. What is tapped before the pages have loaded waits for them. */
const run = (text) => desk.then(({ run: act }) => act(text), () => strip.answer('Could not load this. Try again later'));

/** The words at the foot of the strip, and my cat's name at its head: from here on the page is mine. */
function begin() {
  strip.name(mine.name); strip.begin(['Feed', 'Play', 'Cat', 'Draw', 'Send'], run);
  zoom = 'home';
}

function keepIt() {
  if (!keepKitten(keep, mine)) { strip.print(NOT_KEPT, true); return; }
  strip.actions([]); strip.print('Kept', true);
  begin(); fit(); run('cat');
}

/** Take a passport's cat, or a newer version of mine. The page starts again with it. */
function takeIn(sent) {
  const done = adopt(keep, sent);
  if (done === 'full') strip.print(`There is room for ${ROOM} cats.`, true);
  else if (done === 'failed') strip.print(NOT_KEPT, true);
  else { cleanAddress(); location.reload(); }
}

let sendBack = false;                                    // whether that button is under the log
function sending() { if (sendBack) strip.actions([]); sendBack = false; }

function greet() {
  if (asked) {
    strip.name(asked.cat.name); strip.print('Is this your cat?', true);
    strip.actions([{ label: 'Yes, this is my cat', fn: () => takeIn(asked) }, { label: 'No, just visiting', fn: () => location.replace(`#${pack(asked.cat)}`), quiet: true }]);
    return;
  }
  strip.name(meeting ? visitor.name : mine.name);
  if (visitor) strip.print(`${visitor.name} is visiting`, true); else strip.print(line('look', { name: mine.name }));
  if (known) strip.print(`${known.name} is already yours`, true);   // it may be asleep, and not in sight
  if (news === 'unread') strip.print(UNREAD, true);
  if (!saved && !owner) strip.print(NOT_KEPT, true);
  const next = owner
    ? () => { begin(); if (meeting) { sendBack = true; strip.actions([{ label: 'Send yours back', fn: () => run('send') }]); } }
    : () => strip.actions([{ label: 'Keep this kitten', fn: keepIt }, { label: 'Already have a cat? Bring it here', fn: () => run('bring'), quiet: true }]);
  if (meeting) sim.on('met', () => { next(); fit(); }); else next();
  if (newer) strip.actions([{ label: `Use this version of ${known.name}`, fn: () => takeIn(newer) }]);
}

let quietUntil = now + SAY_GAP;
sim.on('say', ({ text, loud }) => { if (loud || Date.now() >= quietUntil) { quietUntil = Date.now() + SAY_GAP; strip.print(text, loud); } });

sim.on('warm', ({ act }) => {
  const grown = warm(keep, mine.id, act, day);
  if (!grown) return;                                    // a kitten nobody has kept yet
  bond = grown.own.life.bond;
  if (grown.up >= 0) strip.print(`${mine.name}: ${BOND[grown.up].label}`, true);
});
garden.addEventListener('click', (e) => { const { x, y } = scene.tileAt(e.clientX, e.clientY); sim.touch(x, y); });

/* ---------- leaving ---------- */

let seen = now;                                          // when the garden was last drawn: a hidden page doesn't draw
const left = () => { leave(keep, mine.id, { at: seen, needs: sim.needs() }); };
setInterval(left, 20e3);                                 // a phone may close a page without a word
addEventListener('pagehide', left);
document.addEventListener('visibilitychange', () => { if (document.hidden) left(); });

/* ---------- drawing ---------- */

function fit() {
  scene.resize({ width: garden.clientWidth, height: garden.clientHeight, dpr: devicePixelRatio, zoom, inset: strip.inset() });
  scene.draw(sim.state, 0);   // at once: a canvas that changes size is empty
}
let last = performance.now(), failed = false;
function frame(at) {
  if (clock() - seen > MISSED) { left(); location.reload(); return; }   // a tab that slept: a new visit begins
  seen = clock();
  requestAnimationFrame(frame);   // before the rest, so one bad frame never stops the garden
  const dt = Math.max(0, at - last) / 1000;
  last = at;
  try { sim.update(dt); scene.draw(sim.state, dt); } catch (err) { if (!failed) { failed = true; console.error(err); } }
}
/** Loaded or not: a page without its styles is still better than none. */
const styles = (href) => new Promise((done) => { document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href, onload: done, onerror: done })); });
const changed = () => { strip.name(mine.name); scene.invalidate(); };
requestAnimationFrame((at) => {
  frame(at);
  styles('css/fonts.css');
  deskIsHere(Promise.all([import('./ui/desk.js'), styles('css/pages.css')]).then(([{ createDesk }]) => createDesk({ keep, storage, strip, sim, world, mine, day, changed, sending, moment })));
  const watch = new ResizeObserver(fit);
  watch.observe(garden); watch.observe(paper);
});

/* ---------- the address ---------- */

if (saved && news && !asked) cleanAddress();   // the visit is stored; keep the link while it isn't, or while a passport waits for its answer
addEventListener('hashchange', () => location.reload());
if (debug.has('debug')) globalThis.kedi = { sim, scene, arrival };

greet();
fit();   // the first picture; last, so everything else is in place if it fails
