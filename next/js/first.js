// The page: read the link, put the cats in a garden, draw them, and print on the strip who came. The first frame is the
// goal; fonts wait until after it.

import STARTERS from '../../js/content/starters.js';
import { line } from '../../js/content/lines.js';
import { fromJSON } from '../../js/world/format.js';
import { dayOf } from './travel/record.js';
import { openStorage, createKeep } from './keep/store.js';
import { arrive, keepKitten } from './keep/arrive.js';
import { createSim } from './sim/sim.js';
import { createScene } from './render/scene.js';
import { createStrip } from './ui/strip.js';

const NOT_KEPT = "This browser won't keep your cat after you leave.", UNREAD = 'This code could not be read.';
const SAY_GAP = 5000;   // ms between two lines about what the cats do

const now = Date.now(), keep = createKeep(openStorage());
const arrival = arrive({ hash: location.hash, keep, rnd: Math.random, now }), { mine, guests, owner, news, saved } = arrival;
const visitor = news === 'home' ? null : guests.at(-1) ?? null;

const world = fromJSON(STARTERS[mine.style]);
const sim = createSim(world, [{ cat: mine, role: 'mine' }, ...guests.map((cat) => ({ cat, role: 'guest' }))]);
const garden = document.querySelector('[data-garden]'), paper = document.querySelector('[data-strip]');
const scene = createScene(garden.querySelector('canvas'), world, { day: dayOf(now), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches });
const strip = createStrip(paper);
let zoom = owner && !visitor ? 'home' : 'arrival';

/* ---------- the strip ---------- */

function keepIt() {
  if (!keepKitten(keep, mine)) { strip.print(NOT_KEPT); return; }
  strip.name(mine.name); strip.action(null); strip.print('Kept');
  zoom = 'home'; fit();
}

strip.name((visitor ?? mine).name);
strip.print(visitor ? `${visitor.name} is visiting` : line('look', { name: mine.name }));
if (news === 'unread') strip.print(UNREAD);
if (!saved && !owner) strip.print(NOT_KEPT);
if (!owner) { if (visitor) sim.on('met', () => strip.action('Keep this kitten', keepIt)); else strip.action('Keep this kitten', keepIt); }
let quietUntil = now + SAY_GAP;
sim.on('say', ({ text }) => { if (Date.now() >= quietUntil) { quietUntil = Date.now() + SAY_GAP; strip.print(text); } });

/* ---------- drawing ---------- */

function fit() {
  scene.resize({ width: garden.clientWidth, height: garden.clientHeight, dpr: devicePixelRatio, zoom, inset: strip.inset() });
  scene.draw(sim.state, 0);   // at once: a canvas that changes size is empty
}
let last = performance.now(), failed = false;
function frame(at) {
  requestAnimationFrame(frame);   // first, so one bad frame never stops the garden
  const dt = Math.max(0, at - last) / 1000;
  last = at;
  try { sim.update(dt); scene.draw(sim.state, dt); } catch (err) { if (!failed) { failed = true; console.error(err); } }
}
requestAnimationFrame((at) => {
  frame(at);
  const fonts = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'css/fonts.css' });
  document.head.append(fonts);
  const watch = new ResizeObserver(fit);
  watch.observe(garden); watch.observe(paper);
});

/* ---------- the address ---------- */

if (saved && news) history.replaceState(null, '', location.pathname + location.search);   // the visit is stored; keep the link while it isn't
addEventListener('hashchange', () => location.reload());
if (new URLSearchParams(location.search).has('debug')) globalThis.kedi = { sim, scene, arrival };

fit();   // the first picture; last, so everything else is in place if it fails
