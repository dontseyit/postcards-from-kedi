// What a cat does on a stage: scenes, one after the other. A scene goes somewhere or holds a pose; some are chosen only when
// their time comes, from what the garden offers. Below them the places to go to, how things are used, how two cats come
// together, and the eight ways a meeting can go.

import { lookAt } from '../../../js/sim/cat/body.js';
import { nearest } from '../../../js/sim/nav.js';
import { GAIT } from '../../../js/sim/cat/tuning.js';
import { N4 } from '../../../js/core/grid.js';
import { THINGS, USES } from './things.js';

/* ---------- scenes: go somewhere, or hold a pose ---------- */

/** Come to within `far` steps of the other cat. Skipped when already that close, or when there is no way. */
export const go = (far, gait, pose = 'walk') => ({ far, gait, pose });
/** Go to the tile that pick(ctx, other) gives; -1 skips the scene. */
export const walk = (pick, gait, pose = 'walk') => ({ pick, gait, pose });
/** Hold a pose for some seconds, or until(ctx, other). turn: 1 faces the other cat, -1 turns its back, 0 stays as it is. */
export const hold = (pose, sec, { until, turn = 1 } = {}) => ({ pose, sec, until, turn });
/** Scenes that depend on the garden, chosen when their time comes: choose(ctx, other) → scenes, or null when it can't be done here. */
export const show = (what, name, choose) => ({ what, name, choose });
/** Something that happens at once, between two scenes. do(ctx, other) may give more scenes, which come next. */
export const then = (act) => ({ choose: (ctx, other) => { const more = act(ctx, other); return Array.isArray(more) ? more : []; } });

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
export function play(ctx, run, dt, other = null) {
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
export function best(ctx, fits, worth) {
  const dist = ctx.dist(), tiles = ctx.reachable().filter((i) => dist[i] > 0 && !ctx.things.level(i) && fits(i, dist[i])).map((i) => [worth(i, dist[i]), i]);
  const top = Math.max(...tiles.map(([w]) => w)), among = tiles.filter(([w]) => w === top);
  return among.length ? among[Math.floor(ctx.rnd() * among.length)][1] : -1;
}
export const xy = (ctx, i) => [i % ctx.w, Math.floor(i / ctx.w)];
export const apart = (ctx, i, cat) => { const [x, y] = xy(ctx, i); return Math.max(Math.abs(x - cat.cx()), Math.abs(y - cat.cy())); };

/** `steps` away from where it is, and as far from the other cat as that allows. */
export const aside = (steps) => (ctx, other) => best(ctx, (_, d) => d === steps, (i) => (other ? apart(ctx, i, other) : 0));
/** To the other side of the other cat, past it. */
export const around = (ctx, other) => { const from = other.dist(); return best(ctx, (i) => from[i] === 1, (i, d) => d); };
/** `steps` to the left or right of the other cat, where the two are seen side by side, or else that far off anywhere. It stays when it is there. */
export const beside = (steps) => (ctx, other) => {
  if (ctx.cy() === other.cy() && Math.abs(ctx.cx() - other.cx()) === steps) return -1;
  const from = other.dist();
  return best(ctx, (i) => from[i] === steps, (i, d) => (xy(ctx, i)[1] === other.cy() ? 4 : 0) - d);
};
/** Next to where the other cat is, or is going. */
const after = (ctx, other) => { const [x, y] = xy(ctx, other.place()); return best(ctx, (i) => { const [p, q] = xy(ctx, i); return Math.abs(p - x) + Math.abs(q - y) === 1; }, (_, d) => -d); };
/** Somewhere to dash to: 6 to 9 steps away, and in sight if there is such a place. */
export const farOff = (ctx, other) => best(ctx, (_, d) => d >= 6 && d <= 9, (i) => (apart(ctx, i, other ?? ctx) <= 4 ? 1 : 0));
/** In the open, with the most room around it. */
export const inTheOpen = (ctx, other) => best(ctx, (_, d) => d >= 2 && d <= 5, (i) => {
  const [x, y] = xy(ctx, i); let free = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (x + dx >= 0 && x + dx < ctx.w && y + dy >= 0 && y + dy < ctx.h && ctx.open((y + dy) * ctx.w + x + dx)) free++;
  return free - apart(ctx, i, other) / 10;
});
/** Beside a hiding place close by, or else as far off as four steps go: a slow cat gets no further in its time. */
export const outOfTheWay = (ctx, other) => {
  const hides = new Set(ctx.targets('hide'));
  if (hides.has(ctx.cell()) && apart(ctx, ctx.cell(), other) >= 3) return -1;   // it is well hidden already
  const shy = (i, d) => d <= 4 && apart(ctx, i, other) >= 2;
  const cover = best(ctx, (i, d) => hides.has(i) && shy(i, d), (i) => apart(ctx, i, other));
  return cover >= 0 ? cover : best(ctx, shy, (i) => apart(ctx, i, other));
};
/** Beside the nearest thing with a name that is a few steps away. */
export const something = (ctx) => {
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
export function offer(ctx, name, worth = () => 0) {
  const use = USES[name], keen = use.base * (1 + Object.entries(use.traits).reduce((sum, [trait, weight]) => sum + weight * strength(ctx, trait), 0));
  let top = null;
  for (const thing of ctx.things.list) {
    if (!THINGS[thing.kind].offers.includes(name) || (name === 'steal' && !canSteal(ctx, thing))) continue;
    const place = nearestPlace(ctx, use, thing), steps = place < 0 ? -1 : ctx.dist()[place], score = keen / (1 + steps / 8) + worth(thing);
    if (steps >= 0 && (!top || score > top.score)) top = { thing, steps, score };
  }
  return top;
}

/** What becomes of a thing that was used. */
const EFFECT = {
  fall: (ctx, thing) => ctx.things.fall(thing),
  roll(ctx, thing) {
    const away = [Math.sign(thing.x - ctx.cx()), Math.sign(thing.y - ctx.cy())], n = 1 + Math.floor(ctx.rnd() * 3);
    [away, ...N4].some(([dx, dy]) => ctx.things.roll(thing, dx, dy, n));
  },
  eaten(ctx, thing) { ctx.things.take(thing); ctx.needs.hunger = Math.max(0, ctx.needs.hunger - 40); },
  /** Away with it, and down with it somewhere else. */
  take(ctx, thing) {
    thing.stolen = true; ctx.hold(thing);
    return [walk(aside(5), 'trot', 'tailup'), then((c) => c.layDown()), ...(thing.kind === 'fish' ? using('eat', thing) : [hold('loaf', 5, { turn: 0 })])];
  },
};

/** Go to a thing and use it, `times` over. Skipped as soon as the thing is gone or out of reach. */
export function using(name, thing, { sec = USES[name].sec, gait = 'walk', times = USES[name].times ?? 1 } = {}) {
  const use = USES[name], ready = (ctx) => ctx.things.has(thing) && placesFor(ctx, use, thing).includes(ctx.cell());
  const once = (first) => [walk((ctx) => (ctx.things.has(thing) ? nearestPlace(ctx, use, thing) : -1), gait), then((ctx) => {
    if (!ready(ctx)) return [];
    if (first) ctx.tell(`use.${name}`, use.word);
    lookAt(ctx.body, thing.x + 0.5); ctx.moment(use.moment);
    const poses = use.poses.map((pose) => hold(pose, sec / use.poses.length, { turn: 0, until: (c) => use.effect === 'eaten' && !c.things.has(thing) }));
    const effect = then((c) => (c.things.has(thing) && use.effect ? EFFECT[use.effect](c, thing) : [])), last = poses.pop();
    return ['eaten', 'take'].includes(use.effect) ? [...poses, last, effect] : [...poses, { ...last, sec: 0.3 }, effect, last];
  })];
  return Array.from({ length: times }, (_, k) => once(!k)).flat();
}
/** The same, when the way there takes no longer than `within` seconds. @returns {object[]|null} */
export function soon(ctx, name, within = Infinity, more = {}, worth) {
  const found = offer(ctx, name, worth);
  return found && found.steps / GAIT.trot <= within ? using(name, found.thing, { gait: 'trot', ...more }) : null;
}
/** Up to the highest seat there is. */
export const climb = (ctx, within, sec) => soon(ctx, 'perch', within, { sec }, (thing) => 10 * THINGS[thing.kind].level);

/* ---------- signs between two cats in a story ---------- */

/** Both have begun the same part. */
export const inPart = (ctx, other) => other.brain.run?.part === ctx.brain.run.part;
export const rests = (ctx, other) => !!other.brain.run?.rests;
/** Tell the other cat to go on: signed is what it waits for. Two that walk at once end up in one tile. */
export const sign = then((ctx) => { ctx.brain.run.signed = ctx.brain.run.part; });
export const signed = (ctx, other) => other.brain.run?.signed === ctx.brain.run.part;
const near = (steps) => (ctx, other) => Math.abs(ctx.cx() - other.cx()) + Math.abs(ctx.cy() - other.cy()) <= steps;
/** Another cat stands before it, low, sitting or with its paw out, and won't go away. */
export const pressed = (ctx, other) => inPart(ctx, other) && near(1)(ctx, other) && ['swat', 'sit'].includes(other.body.pose);
/** The one swat a whole visit has. On its own a cat has none. */
const swat = then((ctx) => { const story = ctx.brain.run.data?.story; if (!story || story.swatted) return []; story.swatted = true; return [hold('swat', 0.7)]; });
/** Takes the other cat's place, and washes there. paw: how it makes itself clear. */
export function shove(other, paw = [swat]) {
  const seat = other.cell();
  return [go(1, 'trot'), hold('crouch', 0.6), ...paw, hold('sit', 2, { until: () => other.cell() !== seat }), walk(() => seat, 'walk'), hold('groom', 3, { turn: 0 })];
}

/* ---------- two cats meet ---------- */

/**
 * How they come together, in about three seconds. Friends come with their tails up and touch noses; others stop two steps
 * apart, the shyer one low. The guest goes first.
 */
export function contact(friendly, role, shyer) {
  if (!friendly) return role === 'mine' ? [hold(shyer ? 'crouch' : 'sit', 2.5)] : [walk(beside(2), shyer ? 'sneak' : 'walk', shyer ? 'crouch' : 'walk'), hold(shyer ? 'crouch' : 'sit', 3, { until: rests })];
  const noses = [hold('crouch', 0.8), hold('sit', 0.4)];
  if (role === 'guest') return [go(2, 'trot', 'tailup'), sign, hold('sit', 3, { until: (ctx, other) => signed(ctx, other) || rests(ctx, other) }), ...noses];
  return [hold('sit', 2, { until: signed }), then((ctx) => (ctx.brain.run.data.story.swatted ? [hold('crouch', 2)] : [walk(beside(1), 'trot', 'tailup'), sign, ...noses]))];
}

/** The height of a scene: a picture of it shows what it was about. */
const moment = (sec) => then((ctx) => ctx.moment(sec));
/** At the yarn if it is close, or else towards the other cat. */
const leap = then((ctx) => soon(ctx, 'bat', 2, { gait: 'dash', times: 1 }) ?? [hold('crouch', 0.6), moment(0.2), hold('pounce', 0.8)]);
/** Away from the other cat if there is a way, never past it, and waits there. Its laps tell the other one when to come. */
const run = () => [then((ctx) => { const { run: me } = ctx.brain; me.laps = (me.laps ?? 0) + 1; }),
  walk((ctx, other) => best(ctx, (_, d) => d >= 5 && d <= 8, (i, d) => (d < other.dist()[i] ? 2 : 0) + (apart(ctx, i, other) <= 6 ? 1 : 0)), 'dash', 'tailup'), hold('crouch', 3, { until: near(2) })];
/** After the other cat, once it is off on that lap. */
const follow = (lap) => [hold('crouch', 2, { until: (_, other) => other.brain.run?.laps >= lap }), hold('crouch', 0.3), walk(after, 'trot', 'tailup'), hold('sit', 0.3)];
/** Half hidden by a crate, or beside a hiding place. */
function cover(ctx, other) {
  const hides = new Set(ctx.targets('hide')), crate = (i) => ctx.things.level(i + ctx.w) === 1;
  const den = best(ctx, (i, d) => (hides.has(i) || crate(i)) && d <= 5 && apart(ctx, i, other) >= 2, (i, d) => (crate(i) ? 5 : 0) - d);
  return den >= 0 ? den : outOfTheWay(ctx, other);
}
const oneStepOut = (ctx, other) => best(ctx, (i, d) => d === 1 && apart(ctx, i, other) >= 2, (i) => -apart(ctx, i, other));

/**
 * The eight meetings, about ten seconds each: outcome → {word, leader, other}. leader() and other() give the scenes of the
 * two cats; which of them leads, and who is the shyer one that hides, comes from meet().
 */
export const MEETINGS = {
  cuddle: { word: 'cuddling',
    leader: () => [hold('loaf', 10, { until: rests })],
    other: () => [walk(beside(1), 'walk', 'tailup'), hold('groom', 3), moment(1), hold('loaf', 5)] },
  play: { word: 'playing',
    leader: () => [leap, hold('roll', 2), leap, hold('roll', 2), leap],
    other: () => [hold('crouch', 0.5), walk(after, 'trot', 'tailup'), hold('roll', 2), leap, hold('roll', 2), leap] },
  chase: { word: 'chasing each other',
    leader: () => [moment(0.7), ...run(), ...follow(1), ...run(), ...follow(2)],
    other: () => [...follow(1), ...run(), ...follow(2), ...run()] },
  'sit apart': { word: 'sitting apart',
    leader: () => [hold('sit', 6, { turn: -1, until: signed }), hold('sit', 2.5), hold('sit', 5, { turn: -1, until: rests })],
    other: () => [walk(beside(3), 'walk'), hold('groom', 3, { turn: -1 }), sign, moment(1), hold('sit', 2.5), hold('groom', 2, { turn: -1 })] },
  ignore: { word: 'ignoring each other',
    leader: () => [then((ctx) => climb(ctx, 8, 5) ?? [walk(inTheOpen, 'walk'), moment(0.5), hold('loaf', 5, { turn: -1 })])],
    other: () => [hold('groom', 10, { turn: -1, until: rests })] },
  'hide and peek': { word: 'hiding',
    leader: () => [hold('sit', 10, { turn: -1, until: rests })],
    other() {
      let den = -1;
      const peek = () => [walk(oneStepOut, 'sneak', 'crouch'), moment(0.3), hold('crouch', 1.2)];
      return [walk(cover, 'sneak', 'crouch'), then((ctx) => { den = ctx.cell(); }), hold('crouch', 1), ...peek(), walk(() => den, 'walk', 'crouch'), hold('crouch', 0.8), ...peek()];
    } },
  theft: { word: 'stealing',
    leader: () => [then((ctx, other) => {
      const prize = ['fish', 'yarn'].map((kind) => ctx.things.list.find((thing) => thing.kind === kind)).find((thing) => thing && nearestPlace(ctx, USES.steal, thing) >= 0);
      return prize ? using('steal', prize, { gait: 'dash' }) : [moment(3), ...shove(other, [])];
    })],
    other: () => [hold('sit', 5, { until: (ctx, other) => other.holds || pressed(ctx, other) }),
      then((ctx, other) => (other.holds ? [walk((c, o) => best(c, (_, d) => d === 3, (i) => -apart(c, i, o)), 'trot'), hold('sit', 0.8)] : [walk(aside(2), 'trot'), hold('crouch', 1)])), hold('groom', 3, { turn: 0 })] },
  'stand-off': { word: 'staring',
    leader: () => [moment(1.5), hold('puff', 3), go(1, 'trot', 'puff'), swat, sign, hold('sit', 5, { until: rests })],
    other: () => [hold('puff', 6, { until: signed }), walk(aside(3), 'trot', 'crouch'), hold('sit', 3)] },
};
