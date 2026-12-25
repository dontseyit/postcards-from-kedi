// What a cat does on its own: each behaviour scores itself from the cat's needs, traits, emotion and surroundings, and
// runs as a short list of tasks (walk somewhere, hold a pose, do something on arrival). Scores ≥ BRAIN.urgent interrupt
// at once. What a visit adds to them is in visit.js.

import { GAIN, URGENT, TIME, RANGE, BRAIN, DAY, BEAT, EMOTION } from './tuning.js';
import { nearest } from '../core/grid.js';
import { lookAt, stop } from './body.js';
import { amuse } from './needs.js';

const U = BRAIN.urgent;
const between = (ctx, [a, b]) => a + ctx.rnd() * (b - a);
const chance = (ctx, p) => ctx.rnd() < p;
const pickOne = (ctx, list) => list[Math.floor(ctx.rnd() * list.length)];

/** Is any of the cells reachable within r steps (no randomness, safe to call while scoring)? */
const within = (dist, cells, r = Infinity) => cells.some((i) => dist[i] > 0 ? dist[i] <= r : dist[i] === 0);
const crep = (ctx) => (ctx.phase === 'dawn' || ctx.phase === 'dusk' ? DAY.playDawnDusk : 1);
const zest = (ctx) => 0.7 + ctx.em.arousal * 0.6;
const content = (n) => n.fun > 50 && n.love > 45 && n.hunger < 60 && n.thirst < 60;

/* ---------- tasks: walk, hold a pose, do something ---------- */

const go = (cell, gait = 'walk', more) => ({ go: cell, gait, ...more });
const act = (pose, dur, more) => ({ pose, dur, ...more });
const run = (fn) => ({ fn });

/** Run a behaviour's task list. Tasks: {go, gait, pauses, fun, say}, {pose, dur, every, say}, {fn}. */
function tasks(ctx, r, dt) {
  for (let guard = 0; guard < 12; guard++) {
    const k = r.tasks[0];
    if (!k) return 'done';
    if (!k.begun) {
      k.begun = true; k.left = k.dur; k.t = 0;
      if (k.say && k.go == null) ctx.say(...[].concat(k.say));
      if (k.fn) {
        r.tasks.shift();
        const out = k.fn(ctx, r);
        if (out === false) return 'failed';
        if (Array.isArray(out)) r.tasks.unshift(...out);
        continue;
      }
      if (k.go != null) {
        if (!ctx.walkTo(k.go, k.gait)) return 'failed';
        if (k.say && ctx.body.route.length) ctx.say(...[].concat(k.say));  // no "heads over" when already there
      }
    }
    if (k.go != null) {
      const res = ctx.walk(dt, k);
      if (res === 'blocked') return 'failed';
      if (res === 'moving') return 'running';
      r.tasks.shift();
      continue;
    }
    k.t += dt; k.left -= dt;
    const poses = [].concat(k.pose);
    ctx.body.pose = poses[Math.floor(k.t / BEAT) % poses.length];
    const res = k.every?.(ctx, r, dt, k);
    if (res === 'stop') return 'done';
    if (res === 'done' || k.left <= 0) r.tasks.shift();
    return 'running';
  }
  return 'running';
}

/** A behaviour made of tasks. `plan(ctx, run)` returns the task list or false. */
function planned(id, label, score, plan, more = {}) {
  return {
    id, label, score, ...more,
    start(ctx, r) { const list = plan(ctx, r); if (!list) return false; r.tasks = list; return true; },
    step: (ctx, r, dt) => tasks(ctx, r, dt),
  };
}

/** Now and then a quick lick while it sits. */
function idle(ctx, r, dt, k) {
  if (k.glance > 0) { k.glance -= dt; ctx.body.pose = 'groom'; } else if (k.pose === 'sit' && k.left > 0.8 && chance(ctx, 0.1 * dt)) k.glance = BEAT;
}

/* ---------- needs ---------- */

const drink = planned('drink', 'Drinking', (ctx) => {
  const t = ctx.needs.thirst, cells = ctx.targets('water');
  if (!cells.length || !within(ctx.dist(), cells)) return 0;
  return t > URGENT.thirst ? U + t / 100 : t > 45 ? t / 100 : 0;
}, (ctx) => {
  const g = nearest(ctx.dist(), ctx.targets('water'), ctx.rnd);
  if (g < 0) return false;
  return [go(g, 'walk', { say: 'go.drink' }), act('crouch', TIME.drinkMax, {
    say: 'drink', every: (c, r, dt) => { c.needs.thirst = Math.max(0, c.needs.thirst - GAIN.drink * dt); return c.needs.thirst <= 0 ? 'done' : null; },
  })];
}, { need: true });

const eat = planned('eat', 'Eating', (ctx) => {
  const h = ctx.needs.hunger, cells = ctx.targets('food');
  if (!cells.length || !within(ctx.dist(), cells)) return 0;
  return h > URGENT.hunger ? U + h / 100 : h > 55 ? h / 100 : 0;
}, (ctx) => {
  const g = nearest(ctx.dist(), ctx.targets('food'), ctx.rnd);
  if (g < 0) return false;
  return [go(g, 'walk', { say: ['go.eat', { thing: ctx.thingAt(g) }] }), act('crouch', TIME.eatMax, {
    say: ctx.thingAt(g) ? ['eat.from', { thing: ctx.thingAt(g) }] : 'eat',
    every: (c, r, dt) => {
      c.needs.hunger -= Math.min(c.needs.hunger, GAIN.eat * dt);
      if (c.needs.hunger > 0.01) return null;
      c.flags.groomSoon = true;
      return 'done';
    },
  })];
}, { need: true });

function napSpot(ctx) {
  const dist = ctx.dist(), favs = ctx.favCells().filter((i) => dist[i] >= 0);
  if (favs.length && chance(ctx, 0.5)) { const g = nearest(dist, favs, ctx.rnd, 30, 1); if (g >= 0) return g; }
  const g = nearest(dist, ctx.targets('nap'), ctx.rnd);
  return g >= 0 ? g : ctx.cell();
}

const nap = planned('nap', 'Napping', (ctx) => {
  const e = ctx.needs.energy, T = ctx.traits, night = ctx.phase === 'night';
  if (e < URGENT.energyBase + T.lazy * URGENT.energyLazy) return U + (1 - e / 100);
  if (e >= (night ? 70 : 55)) return 0;
  return (1 - e / 100) * (0.25 + T.lazy) * (night ? DAY.napNight : 1) * (1.2 - ctx.em.arousal * 0.4);
}, (ctx) => {
  const sleep = [
    run((c, r) => { r.only = []; r.asleep = true; c.sayAt('nap.start', 'nap'); }),
    act('sleep', TIME.napMax, { every: (c) => (c.needs.energy >= 100 ? 'done' : null) }),
    run((c, r) => { r.only = null; r.asleep = false; c.say('wake'); c.flags.groomSoon = chance(c, 0.5); }),
    act('stretch', TIME.stretch),
  ];
  return [go(napSpot(ctx), 'walk', { say: 'go.nap' }), run((c) => {
    if (c.level() >= 1 && !c.flags.kneaded && chance(c, 0.5)) {
      c.flags.kneaded = true;
      return [act(['crouch', 'loaf'], TIME.knead, { say: 'knead' }), ...sleep];
    }
    c.flags.kneaded = false;
    return sleep;
  })];
}, { need: true });

/* ---------- resting ---------- */

const groom = planned('groom', 'Grooming', (ctx) => (ctx.flags.groomSoon ? 0.7 : 0.1), (ctx) => {
  ctx.flags.groomSoon = false;
  return [act(['groom', 'sit'], between(ctx, TIME.groom), { say: 'groom' })];
});

const loaf = planned('loaf', 'Loafing', (ctx) => (content(ctx.needs) ? 0.15 + ctx.traits.lazy * 0.5 : 0.1),
  (ctx, r) => { r.loafing = true; return [act('loaf', between(ctx, TIME.loaf), { say: 'loaf', every: idle })]; });

const sit = planned('sit', 'Sitting', () => 0.15, (ctx) => {
  const shade = ctx.thingBy('hide');
  return [act('sit', between(ctx, TIME.sit), { say: shade ? ['sit.by', { thing: shade }] : 'sit', every: idle })];
});

const sitBy = planned('sitBy', 'Resting', (ctx) => {
  const cells = ctx.targets('hide');
  return cells.length && within(ctx.dist(), cells, RANGE.hide) ? 0.12 + ctx.traits.affectionate * 0.12 : 0;
}, (ctx, r) => {
  const g = nearest(ctx.dist(), ctx.targets('hide'), ctx.rnd, RANGE.hide);
  if (g < 0) return false;
  const thing = ctx.besideName(g, 'hide');
  if (chance(ctx, 0.5)) {
    return [go(g, 'walk', { say: ['go.rub', { thing }] }), act(['loaf', 'sit'], TIME.rub, { say: ['rub', { thing }] })];
  }
  return [go(g, 'walk', { say: ['go.sit', { thing }] }), act('sit', between(ctx, TIME.sitBy), { say: ['sit.arrive', { thing }], every: idle })];
});

const fav = planned('fav', 'Favourite spot', (ctx) => {
  const d = ctx.dist();
  return ctx.favCells().some((i) => d[i] > 0 && d[i] < RANGE.fav) ? (content(ctx.needs) ? 0.3 : 0.15) : 0;
}, (ctx, r) => {
  const d = ctx.dist(), favs = ctx.favCells().filter((i) => d[i] > 0 && d[i] < RANGE.fav);
  if (!favs.length) return false;
  const g = pickOne(ctx, favs), thing = ctx.besideName(g, 'hide') || ctx.besideName(g, 'nap');
  return [go(g, 'walk', { say: thing ? ['go.favBy', { thing }] : 'go.fav' }), run(() => { r.loafing = true; }),
    act('loaf', between(ctx, TIME.loaf), { say: thing ? ['fav.arriveBy', { thing }] : 'fav.arrive', every: idle })];
});

/* ---------- play and curiosity ---------- */

const toy = planned('toy', 'Playing', (ctx) => {
  const cells = ctx.targets('toy'), n = ctx.needs;
  if (!cells.length || n.energy <= 25 || !within(ctx.dist(), cells, RANGE.toy)) return 0;
  return (1 - n.fun / 100) * (0.25 + ctx.traits.playful) * 0.8 * crep(ctx) * zest(ctx);
}, (ctx, r) => {
  const g = nearest(ctx.dist(), ctx.targets('toy'), ctx.rnd, RANGE.toy);
  if (g < 0) return false;
  r.play = true;
  return [go(g, 'trot', { say: 'go.play' }), act(['crouch', 'pounce'], TIME.toy, {
    say: ['play', { thing: ctx.thingBy('toy') || ctx.besideName(g, 'toy') }],
    every: (c, rr, dt, k) => {
      amuse(c.needs, GAIN.toy * dt);
      if (Math.floor(k.t / (BEAT * 2)) !== Math.floor((k.t - dt) / (BEAT * 2))) c.body.face = -c.body.face;
      return null;
    },
  }), run((c) => { c.feel(EMOTION.push.play); })];
});

const fish = planned('fish', 'Fishing', (ctx) => {
  const n = ctx.needs, cells = ctx.targets('water');
  if (n.energy <= 30 || !cells.length || !within(ctx.dist(), cells, RANGE.shore)) return 0;
  return (0.15 + ctx.traits.curious * ctx.traits.playful) * (1 - n.fun / 120) * crep(ctx);
}, (ctx, r) => {
  const g = nearest(ctx.dist(), ctx.targets('water'), ctx.rnd, RANGE.shore);
  if (g < 0) return false;
  r.play = true;
  return [go(g, 'sneak', { say: 'go.fish' }), act(['crouch', 'pounce'], between(ctx, TIME.fish), {
    say: 'fish', every: (c, rr, dt) => { amuse(c.needs, GAIN.fish * dt); return null; },
  }), run((c) => { c.say('fish.miss'); })];
});

const closeCreatures = (ctx) => ctx.creatures.filter((c) => !c.scary && Math.abs(c.cx - ctx.cx()) + Math.abs(c.cy - ctx.cy()) <= RANGE.creature);

const watch = planned('watch', 'Watching', (ctx) => (ctx.em.fear < 0.3 && closeCreatures(ctx).length ? 0.12 + ctx.traits.curious * 0.2 : 0), (ctx, r) => {
  const list = closeCreatures(ctx);
  if (!list.length) return false;
  const c = pickOne(ctx, list), name = ctx.creatureName(c);
  return [act('crouch', between(ctx, TIME.watch), {
    say: ['watch', { creature: name }],
    every: (cc, rr, dt) => { lookAt(cc.body, c.x + 0.5); amuse(cc.needs, GAIN.watch * dt); return null; },
  }), run((cc, rr) => {
    if (cc.creatures.includes(c) && chance(cc, 0.3 + cc.traits.playful * 0.4)) rr.next = { id: 'chase', data: c };
  })];
});

const chase = {
  id: 'chase', label: 'Stalking',
  score: (ctx) => (ctx.em.fear < 0.3 && ctx.needs.energy > 30 && closeCreatures(ctx).length
    ? (1 - ctx.needs.fun / 100) * (0.35 + ctx.traits.playful) * crep(ctx) * zest(ctx) : 0),
  start(ctx, r) {
    const c = r.data || pickOne(ctx, closeCreatures(ctx));
    if (!c) return false;
    r.c = c; r.name = ctx.creatureName(c); r.repath = 0; r.play = true;
    ctx.say('chase.start', { creature: r.name });
    return true;
  },
  step(ctx, r, dt) {
    const c = r.c, body = ctx.body;
    if (r.pounced != null) { r.pounced -= dt; body.pose = 'pounce'; return r.pounced > 0 ? 'running' : 'done'; }
    if (!ctx.creatures.includes(c)) return 'done';
    const cx = ctx.cx(), cy = ctx.cy();
    if (Math.abs(c.cx - cx) + Math.abs(c.cy - cy) <= 1) {
      stop(body); lookAt(body, c.x + 0.5); body.pose = 'pounce'; r.pounced = TIME.pounce;
      c.flee = 4; amuse(ctx.needs, GAIN.creaturePounce); ctx.feel(EMOTION.push.play);
      ctx.say('pounce', { creature: r.name });
      return 'running';
    }
    if (ctx.t - r.t0 > TIME.chaseGiveUp) { ctx.say('chase.bored', { creature: r.name }); r.next = { id: 'sit' }; return 'done'; }
    const d = Math.abs(c.cx - cx) + Math.abs(c.cy - cy);
    if (d <= RANGE.crouchAt && r.crouched === undefined) { r.crouched = BEAT; stop(body); }
    if (r.crouched > 0) { r.crouched -= dt; body.pose = 'crouch'; return 'running'; }
    r.repath -= dt;
    if (r.repath <= 0) {
      r.repath = TIME.chaseRepath;
      const g = nearest(ctx.dist(), [c.cy * ctx.w + c.cx, ...ctx.around(c.cx, c.cy)], ctx.rnd, Infinity, 1);
      if (g < 0 || !ctx.walkTo(g, d <= RANGE.crouchAt ? 'sneak' : 'trot')) { ctx.say('chase.unreachable', { creature: r.name }); return 'failed'; }
    }
    return ctx.walk(dt, {}) === 'blocked' ? 'failed' : 'running';
  },
};

const zoomies = planned('zoomies', 'Zoomies', (ctx) => {
  const n = ctx.needs;
  return n.energy > 70 && n.fun < 75 ? ctx.traits.playful * 0.18 * crep(ctx) * zest(ctx) : 0;
}, (ctx, r) => {
  const d = ctx.dist(), far = ctx.reachable().filter((i) => d[i] >= RANGE.zoomies[0] && d[i] <= RANGE.zoomies[1]);
  if (!far.length) return false;
  r.play = true;
  return [go(pickOne(ctx, far), 'dash', { say: 'zoomies', funPerSec: GAIN.zoomies }), act('sit', TIME.zoomiesStop, { say: 'zoomies.end' })];
});

const wander = planned('wander', 'Exploring', (ctx) => 0.15 + ctx.traits.curious * 0.45, (ctx, r) => {
  const d = ctx.dist(), max = RANGE.wanderMax + Math.round(ctx.traits.curious * RANGE.wanderCurious);
  const cells = ctx.reachable().filter((i) => d[i] >= RANGE.wanderMin && d[i] <= max && ctx.safe(i));
  if (!cells.length) return false;
  return [go(pickOne(ctx, cells), 'walk', { say: 'go.wander', pauses: true, funPerTile: GAIN.wanderTile }), run((c) => {
    if (chance(c, 0.3 + c.traits.curious * 0.3)) return [act('crouch', TIME.sniffShort, { say: 'sniff' })];
    return [act('sit', between(c, TIME.wanderEnd), { every: idle })];
  })];
});

/* ---------- frights ---------- */

const flee = planned('flee', 'Running away', () => 0, (ctx, r) => {
  r.only = [];
  const g = r.data?.cell ?? -1;
  if (g < 0) { r.next = { id: 'scared' }; return [run(() => [])]; }
  return [go(g, 'dash'), run((c, rr) => { rr.next = { id: 'scared', data: { where: r.data.where } }; })];
}, { interruptible: false });

const scared = planned('scared', 'Hiding', () => 0, (ctx, r) => {
  r.only = [];
  if (r.data?.where !== undefined) { if (r.data.where) ctx.say('flee.hideBy', { thing: r.data.where }); else ctx.sayAt('flee.hide', 'hide'); }
  return [act('loaf', TIME.scared, { every: (c) => (c.em.fear < 0.05 ? 'done' : null) }),
    run((c) => { c.em.fear = 0; }), act('sit', TIME.calm, { say: 'calm' })];
}, { interruptible: false });

/** All of them, in no particular order (the brain scores them all). */
export const BEHAVIOURS = [drink, eat, nap, groom, loaf, sit, sitBy, fav, toy, fish, watch, chase, zoomies, wander, flee, scared];
