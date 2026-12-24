// The running garden: a list of cats, each with its own body, feelings, needs and brain, and the garden's creatures.
// Steps of 0.1 s; positions are drawn between steps. The behaviours come from the live game and read the object made by
// makeCat, so it offers exactly what they ask for. No DOM, no timers.

import { createEmitter } from '../../../js/core/emitter.js';
import { N4 } from '../../../js/core/grid.js';
import { CAT_TAGS, cellsFor, catActor, sprite, spriteAt, isOpenIdx, inBounds, hasTag } from '../../../js/world/query.js';
import { line } from '../../../js/content/lines.js';
import { STEP, MAX_FRAME, EMOTION, MARK, SCARY, PAUSE } from '../../../js/sim/cat/tuning.js';
import { phaseAt, lightOf } from '../../../js/sim/clock.js';
import { nearest } from '../../../js/sim/nav.js';
import { drift, amuse } from '../../../js/sim/cat/needs.js';
import { createEmotion, push, settle } from '../../../js/sim/cat/emotion.js';
import { createBody, setRoute, stop, advance, stepOf } from '../../../js/sim/cat/body.js';
import { createBrain } from '../../../js/sim/cat/brain.js';
import { reach, route } from './nav.js';
import { createCreatures, habitatFields, stepCreatures } from './creatures.js';
import { PARTS, behavioursFor, oldTraits, visitPlan } from '../mind/visit.js';
import { shownName } from '../travel/record.js';

const AWAKE = 120;                     // seconds during which nobody naps, so that nobody sleeps through a visit
const cheb = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
const SHORE = 1.5;                     // how much more a tile beside water costs the least curious cat
const nothing = () => {}, STEPPING = new Set(['walk', 'tailup']);

/**
 * @param {object} world from format.fromJSON
 * @param {{cat: import('../travel/record.js').Cat, role: 'mine'|'guest'}[]} residents mine first, the newest guest last
 */
export function createSim(world, residents, { now = Date.now, random: rnd = Math.random } = {}) {
  const W = world.width, H = world.height, events = createEmitter();
  const openTile = (i) => isOpenIdx(world, i), xOf = (i) => i % W, yOf = (i) => Math.floor(i / W);
  const cells = Object.fromEntries([...CAT_TAGS, 'home'].map((tag) => [tag, cellsFor(world, tag)]));
  const hab = habitatFields(world), creatures = createCreatures(world, rnd);
  /** The ground as one cat sees it: the less curious, the wider its way around water. */
  const shore = new Set(cells.water), groundFor = (open, curious = 7) => ({ w: W, h: H, open, level: () => 0, cost: (i) => (shore.has(i) ? 1 + SHORE * (1 - curious / 7) : 1) });
  const called = (s) => (s?.name || '').toLowerCase();
  let t = 0, acc = 0, phase = phaseAt(now());

  /* ---------- a cat, as its behaviours see it ---------- */

  function makeCat({ cat, role }, at) {
    let flow = null, wary = null;
    const ground = () => groundFor(c.open, cat.traits.curious);
    const traits = oldTraits(cat), body = createBody(xOf(at) + 0.5, yOf(at) + 0.5);
    const c = {
      cat, role, traits, body, px: body.x, py: body.y, moved: 0, walking: false, frightUntil: 0,
      em: createEmotion(), brain: createBrain(behavioursFor(residents.length > 1 ? AWAKE : 0)),
      needs: { energy: 85, hunger: 20, thirst: 25, fun: 70, love: 65 }, flags: {}, novel: [], items: {}, carry: null, wish: null,
      w: W, h: H, world, creatures, rnd,
      get t() { return t; }, get phase() { return phase; },
      get life() { return { bowl: 100 }; },   // a new one each time: the bowl never empties

      cx: () => Math.floor(body.x), cy: () => Math.floor(body.y), cell: () => c.cy() * W + c.cx(),
      /** Where it stands, or where it is going. */
      place() { const [x, y] = body.route.at(-1) ?? [body.x, body.y]; return Math.floor(y) * W + Math.floor(x); },
      /** For choosing and planning only: another cat's place is taken. Walking checks the world alone. */
      open: (i) => openTile(i) && !cats.some((o) => o !== c && o.place() === i),
      flow() {
        const from = c.cell();
        if (flow?.from !== from || t - flow.t > 1) flow = { from, t, ...reach(ground(), from) };
        return flow;
      },
      dist: () => c.flow().dist, reachable: () => c.flow().order,
      safe: (i) => !wary || t > wary.until || cheb(wary.x, wary.y, xOf(i), yOf(i)) > SCARY.sees + 1,
      targets(tag) { const ok = cells[tag].filter(c.safe); return ok.length || tag === 'toy' || tag === 'hide' ? ok : cells[tag]; },
      favCells: () => [],
      around: (x, y) => N4.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => inBounds(world, a, b) && c.open(b * W + a)).map(([a, b]) => b * W + a),
      thingAt: (i) => called(sprite(world, world.map[i])),
      besideName: (i, tag) => called(N4.map(([dx, dy]) => spriteAt(world, xOf(i) + dx, yOf(i) + dy)).find((s) => hasTag(s, tag))),
      thingBy: (tag) => (hasTag(sprite(world, world.map[c.cell()]), tag) ? c.thingAt(c.cell()) : c.besideName(c.cell(), tag)),
      /** The nearest other cat, or null. */
      other() { const far = (o) => Math.hypot(o.body.x - body.x, o.body.y - body.y); return cats.filter((o) => o !== c).sort((a, b) => far(a) - far(b))[0] ?? null; },
      creatureName: (cr) => called(sprite(world, cr.sprite)) || 'creature',
      pointerFresh: () => null, level: () => 0, maybeGift: () => false, likeSpot: nothing, bond: nothing, heart: nothing, mark: nothing, emit: nothing,
      feel: (p) => push(c.em, p),
      did: (what, name) => events.emit('did', { id: cat.id, what, name }),   // an act of a visit that shows who it is
      say(key, vars) {
        const text = line(key, { name: shownName(cat, residents[0].cat), ...vars }, rnd);
        if (text) events.emit('say', { id: cat.id, text: text.replace(/(^|[.!?] )(\p{Ll})/gu, (_, before, letter) => before + letter.toUpperCase()) });  // "the other Kedi" may open a sentence
      },
      sayAt(key, tag) {
        const zone = world.zones.find((z) => z.id === world.zoneMap[c.cell()] && z.tags?.includes(tag)), thing = c.thingBy(tag);
        if (zone) c.say(`${key}In`, { spot: zone.name }); else if (thing) c.say(`${key}By`, { thing }); else c.say(key);
      },

      walkTo(to, gait) {
        const points = route(ground(), body.x, body.y, to);
        if (points) setRoute(body, points, gait);
        return !!points;
      },
      walk(dt, task) {
        c.walking = true;
        if (!body.route.length) return 'arrived';
        if (task.pauses && body.pause <= 0 && body.route.length > 1 && rnd() < PAUSE.perSec * traits.curious * dt) body.pause = PAUSE.min + rnd() * (PAUSE.max - PAUSE.min);
        const moved = advance(body, dt);
        c.moved += moved;
        body.pose = body.pause > 0 ? 'crouch' : 'walk';
        if (task.funPerTile) amuse(c.needs, task.funPerTile * moved);
        if (task.funPerSec) amuse(c.needs, task.funPerSec * dt);
        if (!openTile(c.cell())) { stop(body); return 'blocked'; }
        return body.route.length ? 'moving' : 'arrived';
      },

      scared: () => ['flee', 'scared'].includes(c.brain.current?.id),
      /** A scary creature got close: run home, to a hiding place or just away, and keep clear of its post for a while. */
      scare(cr) {
        const creature = c.creatureName(cr), d = c.dist();
        const away = (i) => cheb(cr.cx, cr.cy, xOf(i), yOf(i)), far = (i) => away(i) > SCARY.sees && cheb(cr.hx, cr.hy, xOf(i), yOf(i)) > SCARY.sees;
        c.frightUntil = t + MARK.fright; c.feel(EMOTION.push.fright);
        wary = { x: cr.hx, y: cr.hy, until: t + SCARY.wary };
        if (cr.cx !== c.cx()) body.face = cr.cx > c.cx() ? -1 : 1;
        let key = 'scary.runHome', cell = nearest(d, cells.home.filter(far), rnd, 30, 1);
        const home = cell < 0 ? '' : c.besideName(cell, 'home');
        if (cell < 0) { key = 'scary.runHide'; cell = nearest(d, cells.hide.filter(far), rnd, 30, 1); }
        if (cell < 0) { key = 'scary.runAway'; cell = c.reachable().filter((i) => d[i] > 0 && d[i] <= 14).reduce((a, i) => (a < 0 || away(i) > away(a) ? i : a), -1); }
        if (cell < 0) { key = 'scary.freeze'; c.brain.force('scared', {}, c); } else c.brain.force('flee', { cell, where: home }, c);
        c.say(key, { creature, home });
      },
    };
    return c;
  }

  /* ---------- the start: mine where the garden puts it, guests a few steps away and in view ---------- */

  function places() {
    const a = catActor(world), wanted = a && inBounds(world, a.x, a.y) ? a.y * W + a.x : 0;
    const mine = reach(groundFor(() => true), wanted).order.find(openTile) ?? wanted, { dist, order } = reach(groundFor(openTile), mine), taken = [mine];
    const inView = (i) => { const dx = Math.abs(xOf(i) - xOf(mine)); return dist[i] >= 3 && dist[i] <= 6 && dx >= 1 && dx <= 3 && Math.abs(yOf(i) - yOf(mine)) <= 3; };
    for (let k = 1; k < residents.length; k++) {
      const free = order.filter((i) => !taken.includes(i)), seen = free.filter(inView);
      taken.push(seen.length ? seen[Math.floor(rnd() * seen.length)] : free.sort((p, q) => Math.abs(dist[p] - 4) - Math.abs(dist[q] - 4))[0] ?? mine);
    }
    return taken;
  }

  const cats = [], spots = places();
  residents.forEach((r, k) => cats.push(makeCat(r, spots[k])));
  const mine = cats[0], visitor = cats.length > 1 ? cats.at(-1) : null;
  /** The visit, part by part; no part once it is over. */
  const story = { part: visitor ? 'enter' : null, plan: visitor && visitPlan(visitor.cat, mine.cat) };
  if (visitor) {
    mine.body.face = visitor.body.x > mine.body.x ? -1 : 1;   // looking the other way, so that it can notice
    mine.brain.force('visit', { other: visitor, story }, mine); visitor.brain.force('visit', { other: mine, story }, visitor);
  }

  /* ---------- the step ---------- */

  function stepCat(c) {
    const { run } = c.brain;
    drift(c.needs, STEP, {
      asleep: !!run?.asleep, loafing: !!run?.loafing && c.body.pose === 'loaf', night: phase === 'night', traits: c.traits,
      effort: run?.play ? 'play' : c.moved > 0 ? 'walk' : 'idle', hasWater: cells.water.length > 0, hasFood: cells.food.length > 0,
    });
    settle(c.em, STEP, phase);
    c.walking = false; c.moved = 0;
    c.brain.step(c, STEP);
    if (!c.walking) stop(c.body);
  }

  function tick() {
    t += STEP; phase = phaseAt(now());
    for (const cr of creatures) {
      cr.px = cr.x; cr.py = cr.y;
      const from = (c) => Math.hypot(c.body.x - 0.5 - cr.x, c.body.y - 0.5 - cr.y), c = cats.reduce((a, b) => (from(b) < from(a) ? b : a));
      // during a visit creatures leave the cats alone: nothing may cut it short
      stepCreatures({ world, rnd, hab, open: openTile, cat: story.part ? null : { x: c.cx(), y: c.cy() }, catScared: c.scared, scare: c.scare, say: c.say }, [cr], STEP);
    }
    for (const c of cats) { c.px = c.body.x; c.py = c.body.y; stepCat(c); }
    if (story.part) tell();
  }

  /** On to the next part once both have played theirs, or when its time is up. */
  function tell() {
    if (t < PARTS[story.part] && ![mine, visitor].every((c) => c.brain.run?.rests)) return;
    const parts = Object.keys(PARTS), done = story.part;
    story.part = parts[parts.indexOf(done) + 1] ?? null;
    for (const c of [mine, visitor]) if (c.brain.run) c.brain.run.rests = false;
    if (done === 'contact') events.emit('met');
    if (done === 'habit') events.emit('over');
  }

  return {
    on: events.on,
    /** Advance by seconds, at most MAX_FRAME: time in a background tab is dropped, not caught up. */
    update(dt) {
      acc += Math.min(dt, MAX_FRAME);
      while (acc >= STEP) { acc -= STEP; tick(); }
    },
    /** For drawing. Positions are centres in tiles (cell 3 is 3.5), between the last two steps. */
    get state() {
      const a = acc / STEP, mid = (p, q) => p + (q - p) * a;
      return {
        t: t + acc, light: lightOf(phase),
        cats: cats.map(({ cat, role, body: b, px, py, moved, brain, frightUntil }) => ({
          cat, role, x: mid(px, b.x), y: mid(py, b.y), face: b.face, pose: STEPPING.has(b.pose) && !(b.v > 0 || moved > 0) ? 'sit' : b.pose, step: stepOf(b),
          marks: [...(brain.run?.asleep ? ['zzz'] : []), ...(t < frightUntil ? ['fright'] : [])],
        })),
        creatures: creatures.map((cr) => ({ sprite: cr.sprite, x: mid(cr.px ?? cr.x, cr.x) + 0.5, y: mid(cr.py ?? cr.y, cr.y) + 0.5, face: cr.face, frame: cr.frame })),
      };
    },
  };
}
