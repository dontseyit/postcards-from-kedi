// A visit is one story in five parts: the visitor walks in, shows its nature, meets the cat of the house, something
// happens between them, and it shows its habit. Each part has a latest end, so nothing can hold the story up. Below the
// story is what a cat can do on its own: the live game's behaviours that need no player, its nature, its habit, and what
// the things around it offer.

import { BEHAVIOURS } from '../../../js/sim/cat/behaviours.js';
import { lookAt } from '../../../js/sim/cat/body.js';
import { nearest } from '../../../js/sim/nav.js';
import { GAIT } from '../../../js/sim/cat/tuning.js';
import { N4 } from '../../../js/core/grid.js';
import { THINGS, USES } from './things.js';

/** The parts of a visit, and when each is over at the latest, in seconds from the start. */
export const PARTS = { enter: 4, nature: 11, contact: 14, scene: 24, habit: 30 };

const USED = new Set('drink eat nap groom loaf sit sitBy toy fish watch chase zoomies wander flee scared'.split(' '));
const NATURE_SCORE = 0.45, HABIT_SCORE = 0.35;           // a nature counts the more, the further it is from the middle
const SOON = 4, LEAVES = 3;                              // seconds a way may take within a visit; leaves lying about at most

/** A cat's traits as those behaviours read them, 0 to 1 instead of 0 to 7. Looked up each time, so a changed cat changes at once. */
export const oldTraits = (cat) => ({
  get curious() { return cat.traits.curious / 7; }, get playful() { return cat.traits.lively / 7; },
  get lazy() { return 1 - cat.traits.lively / 7; }, get affectionate() { return cat.traits.friendly / 7; },
});

/* ---------- scenes: go somewhere, or hold a pose ---------- */

/** Come to within `far` steps of the other cat. Skipped when already that close, or when there is no way. */
export const go = (far, gait, pose = 'walk') => ({ far, gait, pose });
/** Go to the tile that pick(ctx, other) gives; -1 skips the scene. */
export const walk = (pick, gait, pose = 'walk') => ({ pick, gait, pose });
/** Hold a pose for some seconds, or until(ctx, other). turn: 1 faces the other cat, -1 turns its back, 0 stays as it is. */
export const hold = (pose, sec, { until, turn = 1 } = {}) => ({ pose, sec, until, turn });
/** Scenes that depend on the garden, chosen when their time comes: choose(ctx, other) → scenes, or null when it can't be done here. */
const show = (what, name, choose) => ({ what, name, choose });
/** Something that happens at once, between two scenes. do(ctx, other) may give more scenes, which come next. */
const then = (act) => ({ choose: (ctx, other) => { const more = act(ctx, other); return Array.isArray(more) ? more : []; } });

function setOff(ctx, other, { far, gait, pick }) {
  let goal;
  if (pick) goal = pick(ctx, other);
  else {
    if (Math.abs(ctx.cx() - other.cx()) + Math.abs(ctx.cy() - other.cy()) <= far) return false;
    const from = other.dist();
    goal = nearest(ctx.dist(), ctx.reachable().filter((i) => from[i] === far), ctx.rnd, Infinity, 1);
  }
  return goal >= 0 && goal !== ctx.cell() && ctx.walkTo(goal, gait);
}

/** Play run.scenes for one step. @returns {boolean} false when there are none left */
function play(ctx, run, dt, other = null) {
  while (run.scenes.length) {
    const scene = run.scenes[0], { body } = ctx;
    if (scene.choose) {
      const scenes = scene.choose(ctx, other) ?? [];
      run.scenes.splice(0, 1, ...scenes);
      if (scenes.length && scene.what) { run.shown = scene.what; ctx.did(scene.what, scene.name); }
      continue;
    }
    if (scene.gait) {
      scene.going ??= setOff(ctx, other, scene);
      if (scene.going && ctx.walk(dt, {}) === 'moving') { body.pose = scene.pose; return true; }
    } else {
      if (scene.turn && other) lookAt(body, body.x + scene.turn * (other.body.x - body.x));
      body.pose = scene.pose; scene.sec -= dt;
      if (scene.sec > 0 && !scene.until?.(ctx, other)) return true;
    }
    run.scenes.shift();
  }
  return false;
}

/* ---------- places ---------- */

/** One of the reachable tiles on the ground that fit: the one with the highest worth, or any when nothing tells them apart. */
function best(ctx, fits, worth) {
  const dist = ctx.dist(), tiles = ctx.reachable().filter((i) => dist[i] > 0 && !ctx.things.level(i) && fits(i, dist[i])).map((i) => [worth(i, dist[i]), i]);
  const top = Math.max(...tiles.map(([w]) => w)), among = tiles.filter(([w]) => w === top);
  return among.length ? among[Math.floor(ctx.rnd() * among.length)][1] : -1;
}
const xy = (ctx, i) => [i % ctx.w, Math.floor(i / ctx.w)];
const apart = (ctx, i, cat) => { const [x, y] = xy(ctx, i); return Math.max(Math.abs(x - cat.cx()), Math.abs(y - cat.cy())); };

/** `steps` away from where it is, and as far from the other cat as that allows. */
const aside = (steps) => (ctx, other) => best(ctx, (_, d) => d === steps, (i) => (other ? apart(ctx, i, other) : 0));
/** To the other side of the other cat, past it. */
const around = (ctx, other) => { const from = other.dist(); return best(ctx, (i) => from[i] === 1, (i, d) => d); };
/** Exactly `steps` from the other cat, by the shortest way. */
const atSteps = (steps) => (ctx, other) => { const from = other.dist(); return best(ctx, (i) => from[i] === steps, (_, d) => -d); };
/** Somewhere to dash to: 6 to 9 steps away, and in sight if there is such a place. */
const farOff = (ctx, other) => best(ctx, (_, d) => d >= 6 && d <= 9, (i) => (apart(ctx, i, other ?? ctx) <= 4 ? 1 : 0));
/** In the open, with the most room around it. */
const inTheOpen = (ctx, other) => best(ctx, (_, d) => d >= 2 && d <= 5, (i) => {
  const [x, y] = xy(ctx, i); let free = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (x + dx >= 0 && x + dx < ctx.w && y + dy >= 0 && y + dy < ctx.h && ctx.open((y + dy) * ctx.w + x + dx)) free++;
  return free - apart(ctx, i, other) / 10;
});
/** Beside a hiding place close by, or else as far off as four steps go: a slow cat gets no further in its time. */
const outOfTheWay = (ctx, other) => {
  const hides = new Set(ctx.targets('hide'));
  if (hides.has(ctx.cell()) && apart(ctx, ctx.cell(), other) >= 3) return -1;   // it is well hidden already
  const shy = (i, d) => d <= 4 && apart(ctx, i, other) >= 2;
  const cover = best(ctx, (i, d) => hides.has(i) && shy(i, d), (i) => apart(ctx, i, other));
  return cover >= 0 ? cover : best(ctx, shy, (i) => apart(ctx, i, other));
};
/** Beside the nearest thing with a name that is a few steps away. */
const something = (ctx) => {
  const named = new Set(['food', 'toy', 'home', 'hide', 'water'].flatMap((tag) => ctx.targets(tag)));
  return best(ctx, (i, d) => named.has(i) && d >= 2, (_, d) => -d);
};

/* ---------- what things offer ---------- */

/** The tiles a thing is used from. */
function placesFor(ctx, { at }, thing) {
  if (at === 'on') return [ctx.things.tile(thing)];
  return N4.map(([dx, dy]) => [thing.x + dx, thing.y + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < ctx.w && y < ctx.h).map(([x, y]) => y * ctx.w + x).filter((i) => ctx.things.level(i) === thing.level);
}
const nearestPlace = (ctx, use, thing) => nearest(ctx.dist(), placesFor(ctx, use, thing), ctx.rnd, Infinity, 1);
/** It is stealing only when another cat is nearer to it. Nothing is stolen twice, or it would go back and forth forever. */
function canSteal(ctx, thing) {
  const place = nearestPlace(ctx, USES.steal, thing), theirs = ctx.other()?.dist()[ctx.things.tile(thing)] ?? -1;
  return !thing.stolen && place >= 0 && theirs >= 0 && theirs < ctx.dist()[place];
}
const strength = (ctx, trait) => (trait === 'hungry' ? ctx.needs.hunger / 100 : ctx.cat.traits[trait] / 7);

/** The thing here that this cat would most like to use that way. @returns {{thing: object, score: number, steps: number}|null} */
function offer(ctx, name, worth = () => 0) {
  const use = USES[name], keen = use.base * (1 + Object.entries(use.traits).reduce((sum, [trait, weight]) => sum + weight * strength(ctx, trait), 0));
  let top = null;
  for (const thing of ctx.things.list) {
    if (!THINGS[thing.kind].offers.includes(name) || (name === 'steal' && !canSteal(ctx, thing))) continue;
    const place = nearestPlace(ctx, use, thing), steps = place < 0 ? -1 : ctx.dist()[place], score = keen / (1 + steps / 8) + worth(thing);
    if (steps >= 0 && (!top || score > top.score)) top = { thing, steps, score };
  }
  return top;
}

const EFFECT = {
  fall: (ctx, thing) => ctx.things.fall(thing),
  roll(ctx, thing) {
    const away = [Math.sign(thing.x - ctx.cx()), Math.sign(thing.y - ctx.cy())], n = 1 + Math.floor(ctx.rnd() * 3);
    [away, ...N4].some(([dx, dy]) => ctx.things.roll(thing, dx, dy, n));
  },
  eaten(ctx, thing) { ctx.things.take(thing); ctx.needs.hunger = Math.max(0, ctx.needs.hunger - 40); },
  /** Away with it, and down with it somewhere else. */
  take(ctx, thing) { thing.stolen = true; ctx.hold(thing); return [walk(aside(5), 'trot'), then(() => ctx.layDown()), ...using('eat', thing)]; },
};

/** Go to a thing and use it, `times` over. Skipped as soon as the thing is gone or out of reach. */
function using(name, thing, { sec = USES[name].sec, gait = 'walk', times = USES[name].times ?? 1 } = {}) {
  const use = USES[name], ready = (ctx) => ctx.things.has(thing) && placesFor(ctx, use, thing).includes(ctx.cell());
  const once = (first) => [walk((ctx) => (ctx.things.has(thing) ? nearestPlace(ctx, use, thing) : -1), gait), then((ctx) => {
    if (!ready(ctx)) return [];
    if (first) ctx.tell(`use.${name}`, use.word);
    lookAt(ctx.body, thing.x + 0.5);
    const poses = use.poses.map((pose) => hold(pose, sec / use.poses.length, { turn: 0, until: (c) => use.effect === 'eaten' && !c.things.has(thing) }));
    const effect = then((c) => (c.things.has(thing) && use.effect ? EFFECT[use.effect](c, thing) : [])), last = poses.pop();
    return use.effect === 'eaten' ? [...poses, last, effect] : [...poses, { ...last, sec: 0.3 }, effect, last];
  })];
  return Array.from({ length: times }, (_, k) => once(!k)).flat();
}
/** The same, when the way there takes no longer than `within` seconds. @returns {object[]|null} */
function soon(ctx, name, within = Infinity, more = {}, worth) {
  const found = offer(ctx, name, worth);
  return found && found.steps / GAIT.trot <= within ? using(name, found.thing, { gait: 'trot', ...more }) : null;
}
/** Up to the highest seat there is. */
const climb = (ctx, within, sec) => soon(ctx, 'perch', within, { sec }, (thing) => 10 * THINGS[thing.kind].level);

/* ---------- how it walks in, its nature and its habit ---------- */

/** Come closer the way it is: a friend with its tail up, a shy cat slowly and low. */
const approach = ({ bold, friendly }, far) => [go(far, bold <= 2 ? 'sneak' : 'walk', friendly >= 5 ? 'tailup' : bold <= 2 ? 'crouch' : 'walk')];
function entering({ bold, lively, friendly }) {
  if (bold <= 2) return [...approach({ bold, friendly }, 4), hold('crouch', 0.6), ...approach({ bold, friendly }, 2)];
  return [go(2, bold >= 5 ? (lively >= 6 ? 'dash' : 'trot') : 'walk', friendly >= 5 ? 'tailup' : 'walk'), hold('sit', 1)];
}

/** On a tie the first counts: the ones that are easier to see. */
const CLEAREST = ['friendly', 'bossy', 'bold', 'lively', 'curious'];
/** @returns {{trait: string, high: boolean}} the trait furthest from the middle */
export function natureOf(traits) {
  const far = (trait) => Math.abs(traits[trait] - 3.5), trait = CLEAREST.reduce((a, b) => (far(b) > far(a) ? b : a));
  return { trait, high: traits[trait] > 3.5 };
}

/** What shows a nature, in about six seconds: trait → [a high number, a low one], each (ctx, other, first). first: in a visit's story. */
const NATURE = {
  curious: [
    () => [walk(something, 'walk'), hold('crouch', 1.6, { turn: 0 }), walk(something, 'walk'), hold('crouch', 2, { turn: 0 })],
    () => [hold('loaf', 6, { turn: 0 })],
  ],
  lively: [
    () => [walk(farOff, 'dash'), hold('crouch', 0.4), go(2, 'dash'), hold('pounce', 0.8), hold('crouch', 0.4), hold('pounce', 0.8)],
    () => [hold('stretch', 1.4, { turn: 0 }), hold('loaf', 5, { turn: 0 })],
  ],
  bold: [
    (ctx, other, first) => climb(ctx, first ? SOON : Infinity, 4) ?? [walk(inTheOpen, 'trot'), hold('sit', 4, { turn: 0 })],
    () => [walk(outOfTheWay, 'sneak', 'crouch'), hold('crouch', 5)],
  ],
  friendly: [
    () => [go(1, 'walk', 'tailup'), hold('sit', 0.4), walk(around, 'walk', 'tailup'), hold('roll', 2.5)],
    () => [walk(atSteps(3), 'walk'), hold('sit', 5, { turn: -1 })],
  ],
  bossy: [
    (ctx, other, first) => {                             // one swat in a whole visit is enough
      const seat = other.cell(), push = first && soon(ctx, 'knock', SOON);
      return push ? [...push, hold('groom', 4, { turn: 0 })] : [go(1, 'trot'), hold('crouch', 0.6), ...first ? [hold('swat', 0.7)] : [], hold('sit', 2, { until: () => other.cell() !== seat }), walk(() => seat, 'walk'), hold('groom', 3, { turn: 0 })];
    },
    () => [go(2, 'walk'), hold('crouch', 1.5), walk(aside(1), 'sneak'), hold('crouch', 2.5)],
  ],
};

/** What shows a habit, in about five seconds, by its number: (ctx, other, within), where other may be null. */
const HABITS = {
  0: (ctx, other, within) => soon(ctx, 'knock', within),                                       // pushes things off
  1: (ctx, other, within) => climb(ctx, within, 6),                                            // takes the highest seat
  2: (ctx, other) => {                                                                         // brings gifts: a leaf from close by
    if (ctx.things.list.filter((t) => t.kind === 'leaf').length >= LEAVES) return null;
    const home = other ? -1 : nearest(ctx.dist(), ctx.targets('home'), ctx.rnd, Infinity, 1);
    if (!other && home < 0) return null;
    return [walk(aside(2), 'trot'), hold('crouch', 0.5, { turn: 0 }), then(() => ctx.hold({ kind: 'leaf' })), other ? go(1, 'trot', 'tailup') : walk(() => home, 'walk'), hold('crouch', 0.4), then(() => ctx.layDown()), hold('sit', 2)];
  },
  3: (ctx) => {                                                                                // follows people: comes to the front
    const at = ctx.cy() + 3;
    return [walk(() => best(ctx, (i, d) => d <= 6, (i) => { const [x, y] = xy(ctx, i); return -Math.abs(y - at) - Math.abs(x - ctx.cx()) / 2; }), 'trot'), hold('sit', 4, { turn: 0 })];
  },
  4: (ctx) => {                                                                                // sleeps in odd places: on the bowl, or in the flowers
    const bowl = nearest(ctx.dist(), ctx.targets('food'), ctx.rnd, 6, 1), odd = bowl >= 0 ? bowl : best(ctx, (i, d) => d <= 8 && !!ctx.thingAt(i), (_, d) => -d);
    return odd >= 0 ? [walk(() => odd, 'walk'), hold('loaf', 4, { turn: 0 })] : null;
  },
  5: (ctx) => {                                                                                // goes fishing
    const shore = nearest(ctx.dist(), ctx.targets('water'), ctx.rnd, Infinity, 1);
    return shore >= 0 ? [walk(() => shore, 'trot'), ...['crouch', 'pounce', 'crouch', 'pounce'].map((pose) => hold(pose, pose === 'crouch' ? 1.4 : 0.7, { turn: 0 }))] : null;
  },
  6: () => [walk(farOff, 'dash'), hold('crouch', 0.3, { turn: 0 }), walk(farOff, 'dash'), hold('sit', 2, { turn: 0 })],   // dashes in the evening
  7: () => [hold('sit', 5, { turn: 0 })],                                                      // stares at one spot
};

/* ---------- the story ---------- */

/** Both have begun the same part. */
const inPart = (ctx, other) => other.brain.run?.part === ctx.brain.run.part;
const rests = (ctx, other) => !!other.brain.run?.rests;
const watching = () => hold('sit', 30, { until: rests });
/** Leaves its place to a cat that stands before it, low or with its paw out, and won't go away. */
const pressed = (ctx, other) => inPart(ctx, other) && Math.abs(ctx.cx() - other.cx()) + Math.abs(ctx.cy() - other.cy()) <= 1 && ['swat', 'sit'].includes(other.body.pose);
const yielding = () => [hold('sit', 30, { until: (ctx, other) => rests(ctx, other) || pressed(ctx, other) }), then((ctx, other) => (pressed(ctx, other) ? [walk(aside(2), 'trot'), hold('crouch', 1)] : [])), watching()];
/** The other has come as close as it means to: it holds its last pose in this part. Only then does mine go: two that walk at once end up in one tile. */
const settled = (ctx, other) => inPart(ctx, other) && other.brain.run.scenes.length <= 1;

/**
 * Who does what in each part. @param {import('../travel/record.js').Cat} guest @param {import('../travel/record.js').Cat} mine
 * @returns {{guest: Record<string, object[]>, mine: Record<string, object[]>}}
 */
export function visitPlan(guest, mine) {
  const { trait, high } = natureOf(guest.traits), shy = guest.traits.bold <= 2, goes = mine.traits.curious + mine.traits.friendly >= 6;
  const act = (first) => (ctx, other) => NATURE[trait][high ? 0 : 1](ctx, other, first), pushy = trait === 'bossy' && high;
  /** Where the garden has no place for its habit, its nature shows once more. */
  const again = { choose: (ctx, other) => (ctx.brain.run.shown === 'habit' ? null : act(false)(ctx, other)) };
  return {
    guest: {
      enter: entering(guest.traits),
      nature: [show('nature', trait, act(true))],
      contact: [...approach(guest.traits, shy ? 3 : 2), hold(shy ? 'crouch' : 'sit', 3, { until: rests })],
      habit: [show('habit', guest.habit, (ctx, other) => HABITS[guest.habit]?.(ctx, other, SOON)), again],
    },
    mine: {
      enter: [hold('sit', 0.6, { turn: 0 }), hold('crouch', 1), watching()],
      nature: pushy ? yielding() : [watching()],
      contact: pushy ? [hold('crouch', 2.5)] : goes ? [hold('sit', 2, { until: settled }), go(1, 'sneak'), hold('crouch', 0.8), hold('sit', 0.6)] : [hold('sit', 2.5)],
      habit: pushy ? yielding() : [watching()],
    },
  };
}

/** Plays the parts of a story as the garden calls them. It never starts by itself: brain.force('visit', {other, story}, ctx). */
const visit = {
  id: 'visit', label: 'Visiting', score: () => 0, interruptible: false,
  start(ctx, run) { run.only = []; },                   // nothing cuts it short
  step(ctx, run, dt) {
    const { other, story } = run.data;
    if (!story.part) return 'done';
    if (run.part !== story.part) { ctx.layDown(); run.part = story.part; run.scenes = [...story.plan[ctx.role][story.part] ?? []]; }
    run.rests = !play(ctx, run, dt, other);
    return 'running';
  },
};

/** The same acts, on its own: towards the nearest cat, and its habit. */
const nature = {
  id: 'nature', label: 'Its nature', interruptible: true,
  score(ctx) { const { traits } = ctx.cat; return ctx.other() ? NATURE_SCORE * Math.abs(traits[natureOf(traits).trait] - 3.5) / 3.5 : 0; },
  start(ctx, run) { const { trait, high } = natureOf(ctx.cat.traits); run.other = ctx.other(); run.scenes = NATURE[trait][high ? 0 : 1](ctx, run.other, false); },
  step: (ctx, run, dt) => (play(ctx, run, dt, run.other) ? 'running' : 'done'),
};
const habit = {
  id: 'habit', label: 'Its habit', interruptible: true,
  score: (ctx) => (HABITS[ctx.cat.habit] && !(ctx.cat.habit === 6 && ctx.phase === 'day') ? HABIT_SCORE : 0),
  start(ctx, run) { run.other = ctx.other(); run.scenes = HABITS[ctx.cat.habit]?.(ctx, run.other); return !!run.scenes; },
  step: (ctx, run, dt) => (play(ctx, run, dt, run.other) ? 'running' : 'done'),
};
/** One for each use a thing can have. */
const uses = Object.keys(USES).map((name) => ({
  id: `use.${name}`, label: USES[name].word, interruptible: true, need: !!USES[name].need,
  score: (ctx) => offer(ctx, name)?.score ?? 0,
  start(ctx, run) { run.other = ctx.other(); run.scenes = soon(ctx, name, Infinity, { gait: USES[name].need ? 'trot' : 'walk' }); return !!run.scenes; },
  step: (ctx, run, dt) => (play(ctx, run, dt, run.other) ? 'running' : 'done'),
}));

/** The list for createBrain. @param {number} awakeFor seconds without a nap, so nobody sleeps through a visit */
export function behavioursFor(awakeFor = 0) {
  const list = BEHAVIOURS.filter((b) => USED.has(b.id)).map((b) => (b.id === 'nap' ? { ...b, score: (ctx) => (ctx.t < awakeFor ? 0 : b.score(ctx)) } : b));
  return [...list, visit, nature, habit, ...uses];
}
