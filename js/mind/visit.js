// A visit is one story in five parts: the visitor walks in, shows its nature, meets the cat of the house, something
// happens between them, and it shows its habit. Each part has a latest end, so nothing can hold the story up. Below the
// story is what a cat can do on its own: what every cat does (behaviours.js), its nature, its habit, and what the things
// around it offer.

import { BEHAVIOURS } from './behaviours.js';
import { nearest } from '../core/grid.js';
import { USES } from './things.js';
import { FRIENDLY } from './meeting.js';
import { MEETINGS, contact, go, walk, hold, show, then, play, best, xy, aside, beside, around, farOff, inTheOpen, outOfTheWay, something, offer, soon, climb, rests, pressed, shove } from './scenes.js';

/** The parts of a visit, and when each is over at the latest, in seconds from the start. */
export const PARTS = { enter: 4, nature: 11, contact: 14, scene: 24, habit: 30 };

const NATURE_SCORE = 0.45, HABIT_SCORE = 0.35;           // a nature counts the more, the further it is from the middle
const SOON = 4, LEAVES = 3;                              // seconds a way may take within a visit; leaves lying about at most

/** A cat's traits as those behaviours read them, 0 to 1 instead of 0 to 7. Looked up each time, so a changed cat changes at once. */
export const oldTraits = (cat) => ({
  get curious() { return cat.traits.curious / 7; }, get playful() { return cat.traits.lively / 7; },
  get lazy() { return 1 - cat.traits.lively / 7; }, get affectionate() { return cat.traits.friendly / 7; },
});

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
    () => [walk(beside(3), 'walk'), hold('sit', 5, { turn: -1 })],
  ],
  bossy: [
    (ctx, other, first) => { const push = first && soon(ctx, 'knock', SOON); return push ? [...push, hold('groom', 4, { turn: 0 })] : shove(other); },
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
    return [walk(aside(2), 'trot'), hold('crouch', 0.5, { turn: 0 }), then(() => ctx.hold({ kind: 'leaf', by: ctx.cat })), other ? go(1, 'trot', 'tailup') : walk(() => home, 'walk'), hold('crouch', 0.4), then(() => ctx.layDown()), hold('sit', 2)];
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

const watching = () => hold('sit', 30, { until: rests });
/** Leaves its place to a cat that wants it. */
const yielding = () => [hold('sit', 30, { until: (ctx, other) => rests(ctx, other) || pressed(ctx, other) }), then((ctx, other) => (pressed(ctx, other) ? [walk(aside(2), 'trot'), hold('crouch', 1)] : [])), watching()];

/**
 * Who does what in each part. @param {import('../travel/record.js').Cat} guest @param {import('../travel/record.js').Cat} mine
 * @param {ReturnType<import('./meeting.js').meet>} meeting what they make of each other
 * @returns {{guest: Record<string, object[]>, mine: Record<string, object[]>}}
 */
export function visitPlan(guest, mine, { outcome, warmth, lead, shyer }) {
  const { trait, high } = natureOf(guest.traits), act = (first) => (ctx, other) => NATURE[trait][high ? 0 : 1](ctx, other, first), pushy = trait === 'bossy' && high;
  /** Where the garden has no place for its habit, its nature shows once more. */
  const again = { choose: (ctx, other) => (ctx.brain.run.shown === 'habit' ? null : act(false)(ctx, other)) };
  const friendly = warmth > FRIENDLY, second = outcome === 'hide and peek' ? shyer : lead === guest.id ? mine.id : guest.id;
  const meeting = ({ id }, role) => ({ contact: contact(friendly, role, id === shyer), scene: MEETINGS[outcome][id === second ? 'other' : 'leader']() });
  return {
    guest: {
      enter: entering(guest.traits),
      nature: [show('nature', trait, act(true))],
      ...meeting(guest, 'guest'),
      habit: [show('habit', guest.habit, (ctx, other) => HABITS[guest.habit]?.(ctx, other, SOON)), again],
    },
    mine: {
      enter: [hold('sit', 0.6, { turn: 0 }), hold('crouch', 1), watching()],
      nature: pushy ? yielding() : [watching()],
      ...meeting(mine, 'mine'),
      habit: [...friendly ? [] : [then((ctx, other) => (Math.abs(ctx.cx() - other.cx()) + Math.abs(ctx.cy() - other.cy()) < 3 ? [walk(beside(3), 'walk')] : []))], ...pushy ? yielding() : [watching()]],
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
  id: 'nature', label: 'Its nature',
  score(ctx) { const { traits } = ctx.cat; return ctx.other() ? NATURE_SCORE * Math.abs(traits[natureOf(traits).trait] - 3.5) / 3.5 : 0; },
  start(ctx, run) { const { trait, high } = natureOf(ctx.cat.traits); run.other = ctx.other(); run.scenes = NATURE[trait][high ? 0 : 1](ctx, run.other, false); },
  step: (ctx, run, dt) => (play(ctx, run, dt, run.other) ? 'running' : 'done'),
};
const habit = {
  id: 'habit', label: 'Its habit',
  score: (ctx) => (HABITS[ctx.cat.habit] && !(ctx.cat.habit === 6 && ctx.phase === 'day') ? HABIT_SCORE : 0),
  start(ctx, run) { run.other = ctx.other(); run.scenes = HABITS[ctx.cat.habit]?.(ctx, run.other); return !!run.scenes; },
  step: (ctx, run, dt) => (play(ctx, run, dt, run.other) ? 'running' : 'done'),
};
/** One for each use a thing can have. */
const uses = Object.keys(USES).map((name) => ({
  id: `use.${name}`, label: USES[name].word, need: !!USES[name].need,
  score: (ctx) => offer(ctx, name)?.score ?? 0,
  start(ctx, run) { run.other = ctx.other(); run.scenes = soon(ctx, name, Infinity, { gait: USES[name].need ? 'trot' : 'walk' }); return !!run.scenes; },
  step: (ctx, run, dt) => (play(ctx, run, dt, run.other) ? 'running' : 'done'),
}));

/** What a cat does because of you. It never starts by itself: brain.force(id, data, ctx). Only a fright cuts it short. */
const because = (id, label, scenes) => ({
  id, label, score: () => 0, interruptible: false,
  start(ctx, run) { run.only = ['flee', 'scared']; run.scenes = scenes(ctx, run.data); },
  step: (ctx, run, dt) => (play(ctx, run, dt) ? 'running' : 'done'),
});
const answers = [
  because('come', 'Coming', ({ cat }, { to }) => [
    walk(() => to, 'trot', cat.traits.friendly >= 5 ? 'tailup' : 'walk'),
    then((ctx) => { if (ctx.cell() === to) { ctx.fond(4); ctx.warm('call'); ctx.say('come.arrive', {}, true); } }), hold('sit', 8),
  ]),
  because('greet', 'Greeting you', (ctx, { to }) => [walk(() => to, 'trot', 'tailup'), then((c) => c.heart()), hold('sit', 5)]),
  because('stroked', 'Purring', (ctx, { roll }) => [hold(roll ? 'roll' : 'sit', 3)]),
  because('shy', 'Stepping back', () => [hold('crouch', 0.6), walk(aside(1), 'walk'), hold('sit', 2)]),
  because('off', 'Walking off', () => [walk(aside(3), 'walk'), hold('sit', 3)]),
];

/** A kitten has come: it and the two it takes after sit down in a row, and it rolls over. It never starts by itself. data: seat: a tile; kitten: whether it is the kitten; others: the other two */
const joining = {
  id: 'join', label: 'Visiting', score: () => 0, interruptible: false,
  start(ctx, run) {
    const { seat, kitten, others } = run.data, theirs = (c) => (c.brain.current === joining ? c.brain.run : null);
    run.only = ['flee', 'scared'];
    run.scenes = [
      walk(() => seat, kitten ? 'dash' : 'trot', 'tailup', true), then((c) => { run.seated = c.cell() === seat; run.there = true; }),
      hold('sit', 12, { until: () => others.every((c) => !theirs(c) || theirs(c).there) }), hold('sit', 0.6),   // for one that was called away nobody waits
      ...(kitten ? [then((c) => { if (run.seated && others.every((o) => theirs(o)?.seated)) c.together(); }), hold('sit', 1), hold('roll', 2.5), hold('sit', 2)] : [hold('sit', 5.5)]),
    ];
  },
  step: (ctx, run, dt) => (play(ctx, run, dt, run.data.others[0]) ? 'running' : 'done'),
};

/** The list for createBrain. @param {number} awakeFor seconds without a nap, so nobody sleeps through a visit */
export function behavioursFor(awakeFor = 0) {
  const list = BEHAVIOURS.map((b) => (b.id === 'nap' ? { ...b, score: (ctx) => (ctx.t < awakeFor ? 0 : b.score(ctx)) } : b));
  return [...list, visit, nature, habit, ...uses, ...answers, joining];
}
