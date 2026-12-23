// What a cat can do in step 1: the live game's behaviours that need no player, and the staged first seconds of a visit.
// A visitor walks up and sits; the cat of the house notices, waits, and goes to it or keeps its distance.

import { BEHAVIOURS } from '../../../js/sim/cat/behaviours.js';
import { lookAt } from '../../../js/sim/cat/body.js';
import { nearest } from '../../../js/sim/nav.js';

const USED = new Set('drink eat nap groom loaf sit sitBy toy fish watch chase zoomies wander flee scared'.split(' '));

/** A cat's traits as those behaviours read them, 0 to 1 instead of 0 to 7. Looked up each time, so a changed cat changes at once. */
export const oldTraits = (cat) => ({
  get curious() { return cat.traits.curious / 7; }, get playful() { return cat.traits.lively / 7; },
  get lazy() { return 1 - cat.traits.lively / 7; }, get affectionate() { return cat.traits.friendly / 7; },
});

/* A visit is a list of scenes: go to within `far` steps of the other cat, or hold a pose for some seconds, facing it. */
const go = (far, gait) => ({ far, gait });
const hold = (pose, sec, until) => ({ pose, sec, until });

/** Set off for a tile `far` steps from the other cat. False when already that close, or when there is no way. */
function setOff(ctx, other, { far, gait }) {
  if (Math.abs(ctx.cx() - other.cx()) + Math.abs(ctx.cy() - other.cy()) <= far) return false;
  const from = other.dist(), goal = nearest(ctx.dist(), ctx.reachable().filter((i) => from[i] === far), ctx.rnd, Infinity, 1);
  return goal >= 0 && ctx.walkTo(goal, gait);
}

/** A behaviour made of scenes. It never starts by itself: brain.force(id, {other}, ctx), where other is the other cat's ctx. */
const staged = (id, label, plan) => ({
  id, label, score: () => 0, interruptible: false,
  start(ctx, run) { run.scenes = plan(ctx.cat.traits, run.data.other); },
  step(ctx, run, dt) {
    const scene = run.scenes[0], { other } = run.data;
    if (scene.gait) {
      scene.going ??= setOff(ctx, other, scene);
      if (scene.going && ctx.walk(dt, {}) === 'moving') return 'running';
    } else {
      lookAt(ctx.body, other.body.x);
      ctx.body.pose = scene.pose; scene.sec -= dt;
      if (scene.sec > 0 && !scene.until?.()) return 'running';
    }
    run.scenes.shift();
    return run.scenes.length ? 'running' : 'done';
  },
});

const arrive = staged('arrive', 'Visiting', (t) => [go(2, t.bold >= 5 ? 'trot' : t.bold <= 2 ? 'sneak' : 'walk'), hold('sit', 3)]);

const notice = staged('notice', 'Looking', (t, other) => [
  hold('crouch', 1), hold('sit', 4, () => other.brain.current?.id !== 'arrive' || other.body.pose === 'sit'),
  ...(t.curious + t.friendly >= 6 ? [go(1, 'sneak'), hold('crouch', 1.2), hold('sit', 1.5)] : [hold('sit', 3)]),
]);

/** The list for createBrain. @param {'mine'|'guest'} role @param {number} awakeFor seconds without a nap, so nobody sleeps through a visit */
export function behavioursFor(role, awakeFor = 0) {
  const list = BEHAVIOURS.filter((b) => USED.has(b.id)).map((b) => (b.id === 'nap' ? { ...b, score: (ctx) => (ctx.t < awakeFor ? 0 : b.score(ctx)) } : b));
  return [...list, role === 'mine' ? notice : arrive];
}
