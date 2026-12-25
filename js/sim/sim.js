// The running garden: a list of cats, each with its own body, feelings, needs and brain, and the garden's creatures.
// Steps of 0.1 s; positions are drawn between steps. The behaviours read the object made by
// makeCat, so it offers exactly what they ask for. No DOM, no timers.

import { createEmitter } from '../core/emitter.js';
import { bfs, N4, nearest } from '../core/grid.js';
import { CAT_TAGS, cellsFor, catActor, sprite, spriteAt, isOpenIdx, inBounds, hasTag } from '../world/query.js';
import { NEEDS_DEFAULT, GIFT_KINDS } from '../world/format.js';
import { line } from '../content/lines.js';
import { STEP, MAX_FRAME, BRAIN, EMOTION, MARK, SCARY, PAUSE, CALL_ODDS, TOUCH } from '../mind/tuning.js';
import { phaseAt, lightOf } from '../core/clock.js';
import { drift, amuse } from '../mind/needs.js';
import { createEmotion, push, settle } from '../mind/emotion.js';
import { createBody, setRoute, stop, advance, stepOf } from '../mind/body.js';
import { createBrain } from '../mind/brain.js';
import { route } from './nav.js';
import { createCreatures, renewCreatures, habitatFields, stepCreatures, moveOut } from './creatures.js';
import { createThings } from './things.js';
import { PARTS, behavioursFor, oldTraits, visitPlan } from '../mind/visit.js';
import { MEETINGS } from '../mind/scenes.js';
import { meet } from '../mind/meeting.js';
import { comfortable, levelOf } from '../mind/day.js';
import { shownName } from '../travel/record.js';

const AWAKE = 120;                     // seconds during which nobody naps, so that nobody sleeps through a visit
const cheb = (ax, ay, bx, by) => Math.max(Math.abs(ax - bx), Math.abs(ay - by));
const SHORE = 1.5, UP = 8;             // how much more a tile beside water costs the least curious cat; what one on top of a thing costs, which is no way to anywhere else
const NEAR = 3;                        // steps from my cat at which Feed and Play put things
const REACH = 4;                       // tiles between a place that was tapped and where a cat can go for it
const STROKES = { most: 6, within: 10, again: 8 };   // more than `most` in `within` seconds is too much; after `again` seconds it is a new time
const SPOTS = 3, CLOSE = 2;             // favourite spots; two that are closer than this are one
const INVITED = 60;                    // seconds after Play in which playing with the yarn is playing with you
/** "the other Kedi" may open a sentence. A name that opens one stays as its owner wrote it. */
const opening = (text) => text.replace(/(^|[.!?] )the other /g, '$1The other ');
const STEPPING = new Set(['walk', 'tailup']);

/**
 * @param {object} world from format.fromJSON
 * @param {{cat: import('../travel/record.js').Cat, role: 'mine'|'guest'}[]} residents mine first, the newest guest last
 * @param {{now?: () => number, random?: () => number, things?: import('../mind/things.js').Thing[], meeting?: number|null, needs?: import('../mind/day.js').Needs, bond?: () => number, greets?: boolean, waits?: {kind: string, gift?: string}|null, spots?: number[]}} [o]
 *   needs: how mine is now. bond: how close the two of you are. greets: it is glad that you are back.
 *   waits: a gift that lies there, or a pot that fell while you were away.
 *   spots: my cat's favourite tiles, where the two of you have been together.
 *   meeting: which meeting it is of mine and the newest guest; null when they have met today, and nothing is staged
 */
export function createSim(world, residents, { now = Date.now, random: rnd = Math.random, things: list = [], meeting = 1, needs = NEEDS_DEFAULT, bond = () => 0, greets = false, waits = null, spots: favourites = [] } = {}) {
  const W = world.width, H = world.height, events = createEmitter();
  let t = 0, acc = 0, paused = false;
  const openGround = (i) => isOpenIdx(world, i), things = createThings(list, { w: W, h: H, open: openGround, time: () => t + acc });
  const openTile = (i) => openGround(i) && !things.closed(i), xOf = (i) => i % W, yOf = (i) => Math.floor(i / W);
  const flat = (i) => openTile(i) && !things.level(i), creatures = createCreatures(world, rnd), cells = {};
  let hab, shore, dry;                   // how far the creatures' places are; the tiles beside water; where a creature could walk when the garden was last looked at
  function measure() {
    for (const tag of [...CAT_TAGS, 'home']) cells[tag] = cellsFor(world, tag);
    hab = habitatFields(world); shore = new Set(cells.water); dry = world.map.map((_, i) => flat(i));
  }
  measure();
  /** Animals that can't fly leave the tiles where something solid is now; without another place they leave the garden. */
  function makeRoom(was, busy = []) {
    for (const cr of [...creatures]) {
      const i = cr.cy * W + cr.cx;
      if (cr.moves !== 'fly' && was(i) && !flat(i) && !moveOut({ world, hab, open: (j) => flat(j) && !busy.includes(j) }, cr)) creatures.splice(creatures.indexOf(cr), 1);
    }
  }
  makeRoom((i) => !hasTag(sprite(world, world.map[i]), 'water'));   // one that was put into the water belongs there
  for (const cr of creatures) { cr.x = cr.cx; cr.y = cr.cy; }
  const behaviours = behavioursFor(residents.length > 1 ? AWAKE : 0);
  /** The ground as one cat sees it: the less curious, the wider its way around water. */
  const groundFor = (c) => ({ w: W, h: H, open: roomFor(c), level: things.level, cost: (i) => (things.level(i) ? UP : shore.has(i) ? 1 + SHORE * (1 - c.cat.traits.curious / 7) : 1) });
  /** My cat and I were together here: one of its favourite spots from now on, the newest first. */
  function like(i) {
    if (favourites.some((j) => cheb(xOf(i), yOf(i), xOf(j), yOf(j)) <= CLOSE)) return;
    favourites = [i, ...favourites].slice(0, SPOTS); events.emit('spots', favourites);
  }
  const called = (s) => (s?.name || '').toLowerCase();
  /** Which day it is, when a day begins at dawn. A tab may sleep through the dawn itself. */
  const dayFromDawn = () => new Date(now() - 6 * 3600e3).toDateString();
  let invited = 0;                       // until when playing is playing with you
  let phase = phaseAt(now()), morning = dayFromDawn();

  /* ---------- a cat, as its behaviours see it ---------- */

  /** Where these cats can go, for choosing and planning only: another cat's place is taken. Walking checks the world alone. Good for one search: the places are looked up once. */
  function roomFor(...own) { const taken = cats.filter((o) => !own.includes(o)).map((o) => o.place()); return (i) => openTile(i) && !taken.includes(i); }
  function makeCat({ cat, role }, at) {
    let flow = null, wary = null;
    const traits = oldTraits(cat), body = createBody(xOf(at) + 0.5, yOf(at) + 0.5);
    const c = {
      cat, role, traits, body, things, px: body.x, py: body.y, moved: 0, walking: false, frightUntil: 0, heartUntil: 0, strokes: [],
      floor: 0, lift: 0, pLift: 0, leaping: false, holds: null, holdsFor: null,   // the height it stands on, how high it is just now; what it carries, and during which run
      em: createEmotion(), brain: createBrain(behaviours),
      needs: { ...(role === 'mine' ? needs : NEEDS_DEFAULT) }, flags: {},
      w: W, h: H, world, creatures, rnd,
      get t() { return t; }, get phase() { return phase; },

      cx: () => Math.floor(body.x), cy: () => Math.floor(body.y), cell: () => c.cy() * W + c.cx(),
      /** Where it stands, or where it is going: with a kitten to its seat, also before it has set off. */
      place() { const seat = c.brain.run?.data?.seat; if (seat >= 0) return seat; const [x, y] = body.route.at(-1) ?? [body.x, body.y]; return Math.floor(y) * W + Math.floor(x); },
      open: (i) => roomFor(c)(i),
      flow() {
        const from = c.cell();
        if (flow?.from !== from || t - flow.t > 1) flow = { from, t, ...bfs(W, H, from, roomFor(c)) };
        return flow;
      },
      dist: () => c.flow().dist, reachable: () => c.flow().order,
      safe: (i) => !wary || t > wary.until || cheb(wary.x, wary.y, xOf(i), yOf(i)) > SCARY.sees + 1,
      targets(tag) { const ok = cells[tag].filter(c.safe); return ok.length || tag === 'toy' || tag === 'hide' ? ok : cells[tag]; },
      favCells: () => (role === 'mine' ? favourites.filter(flat) : []),
      around: (x, y) => N4.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => inBounds(world, a, b) && c.open(b * W + a)).map(([a, b]) => b * W + a),
      thingAt: (i) => called(sprite(world, world.map[i])),
      besideName: (i, tag) => called(N4.map(([dx, dy]) => spriteAt(world, xOf(i) + dx, yOf(i) + dy)).find((s) => hasTag(s, tag))),
      thingBy: (tag) => (hasTag(sprite(world, world.map[c.cell()]), tag) ? c.thingAt(c.cell()) : c.besideName(c.cell(), tag)),
      /** The nearest other cat, or null. */
      other() { const far = (o) => Math.hypot(o.body.x - body.x, o.body.y - body.y); return cats.filter((o) => o !== c).sort((a, b) => far(a) - far(b))[0] ?? null; },
      creatureName: (cr) => called(sprite(world, cr.sprite)) || 'creature',
      level: () => (role === 'mine' ? levelOf(bond()) : 1),
      heart() { c.heartUntil = t + MARK.heart; },
      feel: (p) => push(c.em, p),
      /** The story's scene is at its height in `sec` seconds; the first one counts. A third cat has no say. */
      moment(sec = 0) { if (story.part === 'scene' && (c === mine || c === visitor)) story.height ??= t + sec; },
      /** The kitten and the two it takes after sit side by side. */
      together() { events.emit('family', look()); },
      fond(more) { c.needs.love = Math.min(100, c.needs.love + more); },
      /** Something the two of you did together. */
      warm(act) {
        if (c !== mine || (act === 'play' && t >= invited)) return;
        events.emit('warm', { act });
        if (act !== 'play' && act !== 'call') like(c.cell());
      },
      did: (what, name) => events.emit('did', { id: cat.id, what, name }),   // an act of a visit that shows who it is
      /** loud: it answers you, so it is always printed, and read out. */
      say(key, vars, loud = false) {
        const text = line(key, { name: shownName(cat, residents[0].cat), ...vars }, rnd);
        if (text) events.emit('say', { id: cat.id, text: opening(text), loud });
        return !!text;
      },
      /** Begins something new: a line by the owner if there is one, or else its name and the word for it. */
      tell(key, word) { if (!c.say(key)) events.emit('say', { id: cat.id, text: opening(`${shownName(cat, residents[0].cat)}: ${word}`) }); },
      sayAt(key, tag) {
        const zone = world.zones.find((z) => z.id === world.zoneMap[c.cell()] && z.tags?.includes(tag)), thing = c.thingBy(tag);
        if (zone) c.say(`${key}In`, { spot: zone.name }); else if (thing) c.say(`${key}By`, { thing }); else c.say(key);
      },

      walkTo(to, gait) {
        const points = route(groundFor(c), body.x, body.y, to);
        if (points) setRoute(body, points, gait);
        return !!points;
      },
      /** The garden has changed: another way to the same place, or something else to do. */
      replan() {
        flow = null;
        const way = body.route;
        if (!way.length || (c.leaping && way.length === 1)) return;
        const points = c.leaping ? null : route(groundFor(c), body.x, body.y, c.place());
        if (points) { body.route = points; return; }
        if (c.leaping) body.route = [way[0]]; else stop(body);   // first it lands
        if (c.brain.current?.id !== 'visit') c.brain.interrupt(c);
      },
      /** Along its way. To a point at another height it leaps, and rises or sinks as it goes. */
      move(dt) {
        const ahead = [...body.route], moved = advance(body, dt), passed = ahead[ahead.length - body.route.length - 1], next = body.route[0];
        const heightAt = ([x, y]) => things.level(Math.floor(y) * W + Math.floor(x));
        c.walking = true; c.moved += moved;
        if (passed) c.floor = heightAt(passed);
        const to = next ? heightAt(next) : c.floor;
        c.leaping = to !== c.floor;
        c.lift = c.leaping ? c.floor + (to - c.floor) * (1 - Math.min(1, Math.hypot(next[0] - body.x, next[1] - body.y))) : c.floor;
        return moved;
      },
      walk(dt, task) {
        c.walking = true;
        if (!body.route.length) return 'arrived';
        if (task.pauses && !c.leaping && body.pause <= 0 && body.route.length > 1 && rnd() < PAUSE.perSec * traits.curious * dt) body.pause = PAUSE.min + rnd() * (PAUSE.max - PAUSE.min);
        const moved = c.move(dt);
        body.pose = body.pause > 0 ? 'crouch' : 'walk';
        if (task.funPerTile) amuse(c.needs, task.funPerTile * moved);
        if (task.funPerSec) amuse(c.needs, task.funPerSec * dt);
        if (!openTile(c.cell())) { stop(body); return 'blocked'; }
        return body.route.length ? 'moving' : 'arrived';
      },

      hold(thing) { c.layDown(); things.take(thing); c.holds = thing; c.holdsFor = c.brain.run; },
      /** Down with what it carries, in front of it if there is room. */
      layDown() {
        if (!c.holds) return;
        const x = c.cx() + body.face, front = c.cy() * W + x;
        things.drop(c.holds, x >= 0 && x < W && things.free(front) ? front : c.cell()); c.holds = null;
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
    const mine = bfs(W, H, wanted, () => true).order.find(flat) ?? wanted, { dist, order } = bfs(W, H, mine, flat), taken = [mine];
    const inView = (i) => { const dx = Math.abs(xOf(i) - xOf(mine)); return dist[i] >= 3 && dist[i] <= 6 && dx >= 1 && dx <= 3 && Math.abs(yOf(i) - yOf(mine)) <= 3; };
    for (let k = 1; k < residents.length; k++) {
      const free = order.filter((i) => !taken.includes(i)), seen = free.filter(inView);
      taken.push(seen.length ? seen[Math.floor(rnd() * seen.length)] : free.sort((p, q) => Math.abs(dist[p] - 4) - Math.abs(dist[q] - 4))[0] ?? mine);
    }
    return taken;
  }

  const cats = [], spots = places();
  residents.forEach((r, k) => cats.push(makeCat(r, spots[k])));
  const mine = cats[0], visitor = cats.length > 1 && meeting !== null ? cats.at(-1) : null, met = visitor && meet(visitor.cat, mine.cat, meeting);
  /** The visit, part by part; no part once it is over. */
  const story = { part: visitor ? 'enter' : null, plan: visitor && visitPlan(visitor.cat, mine.cat, met) };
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
    comfortable(c.needs);
    settle(c.em, STEP, phase);
    c.walking = false; c.moved = 0;
    if (c.leaping) c.move(STEP);         // first it lands
    else {
      c.brain.step(c, STEP);
      if (c.holds && c.holdsFor !== c.brain.run) c.layDown();
    }
    if (!c.walking) stop(c.body);
  }

  function tick() {
    t += STEP; phase = phaseAt(now());
    if (morning !== (morning = dayFromDawn())) things.tidy();
    for (const cr of creatures) {
      cr.px = cr.x; cr.py = cr.y;
      const from = (c) => Math.hypot(c.body.x - 0.5 - cr.x, c.body.y - 0.5 - cr.y), c = cats.reduce((a, b) => (from(b) < from(a) ? b : a));
      // during a visit creatures leave the cats alone: nothing may cut it short
      stepCreatures({ world, rnd, hab, open: flat, cat: story.part ? null : { x: c.cx(), y: c.cy() }, catScared: c.scared, scare: c.scare, say: c.say }, [cr], STEP);
    }
    for (const c of cats) { c.px = c.body.x; c.py = c.body.y; c.pLift = c.lift; stepCat(c); }
    if (story.height <= t) showMoment();
    if (story.part) tell();
  }

  function showMoment() { story.height = Infinity; events.emit('moment', look()); }

  /** On to the next part once both have played theirs, or when its time is up. */
  function tell() {
    if (t < PARTS[story.part] && ![mine, visitor].every((c) => c.brain.run?.rests)) return;
    const parts = Object.keys(PARTS), done = story.part, name = (c) => shownName(c.cat, mine.cat);
    if (done === 'scene' && story.height !== Infinity) showMoment();   // it was cut short: better late than never
    story.part = parts[parts.indexOf(done) + 1] ?? null;
    for (const c of [mine, visitor]) if (c.brain.run) c.brain.run.rests = false;
    if (done === 'contact') {
      const text = line(`meet.${met.outcome}`, { name: name(visitor), other: name(mine) }, rnd) || `${name(visitor)} and ${name(mine)}: ${MEETINGS[met.outcome].word}`;
      events.emit('say', { id: visitor.cat.id, text: opening(text), loud: true });
      events.emit('met');
    }
    if (done === 'habit') events.emit('over', { outcome: met.outcome });
  }

  /** For drawing. Positions are centres in tiles (cell 3 is 3.5), between the last two steps. */
  function look() {
    const a = Math.min(1, acc / STEP), mid = (p, q) => p + (q - p) * a;
    return {
      t: t + acc, light: lightOf(phase),
      cats: cats.map(({ cat, role, body: b, px, py, pLift, lift, leaping, holds, moved, brain, frightUntil, heartUntil }) => ({
        cat, role, x: mid(px, b.x), y: mid(py, b.y), face: b.face, pose: leaping ? 'pounce' : STEPPING.has(b.pose) && !(b.v > 0 || moved > 0) ? 'sit' : b.pose, step: stepOf(b),
        level: mid(pLift, lift), holds: holds?.kind ?? null,
        marks: [...(brain.run?.asleep ? ['zzz'] : []), ...(t < frightUntil ? ['fright'] : t < heartUntil ? ['heart'] : [])],
      })),
      things: things.drawn(),
      creatures: creatures.map((cr) => ({ sprite: cr.sprite, x: mid(cr.px ?? cr.x, cr.x) + 0.5, y: mid(cr.py ?? cr.y, cr.y) + 0.5, face: cr.face, frame: cr.frame })),
    };
  }

  /* ---------- what the player does ---------- */

  const kept = (kind) => things.list.find((thing) => thing.kind === kind), held = (kind) => cats.some((c) => c.holds?.kind === kind);
  /** Steps from my cat, as if the others weren't there: one in a narrow place shuts mine in, but not for long. */
  const steps = () => bfs(W, H, mine.cell(), openTile).dist;
  /** My cat goes to it at once, unless it is in the middle of a visit's story or frightened. */
  const call = (use) => { if (!story.part && !mine.scared()) mine.brain.force(`use.${use}`, null, mine); };
  /** A free tile close to my cat, not right under its nose if there is another. */
  function spot() {
    const d = steps(), near = [...d.keys()].filter((i) => d[i] >= 1 && d[i] <= NEAR && things.free(i) && mine.open(i)), far = near.filter((i) => d[i] > 1), among = far.length ? far : near;
    return among.length ? among[Math.floor(rnd() * among.length)] : -1;
  }

  /** @returns {'yes'|'no'|'busy'} whether the cat likes it now */
  function stroke(c) {
    const { run, current } = c.brain, asleep = !!run?.asleep, told = !!story.part, first = !(t - c.strokes.at(-1) < STROKES.again);
    if (c.scared() || ['off', 'shy'].includes(current?.id)) return 'busy';
    if (!told && !asleep) {
      c.strokes = [...c.strokes.filter((at) => t - at < STROKES.within), t];
      const no = c.strokes.length > STROKES.most ? ['pet.enough', 'off'] : first && !c.level() && rnd() >= TOUCH.shyPat + c.cat.traits.friendly / 14 ? ['pet.shy', 'shy'] : null;
      if (no) { c.strokes = []; c.say(no[0], {}, true); c.brain.force(no[1], {}, c); return 'no'; }
      const roll = first ? (c.level() >= 2 || c.cat.traits.friendly >= 6) && rnd() < 0.4 : !!run?.data?.roll;
      if (first) c.say(roll ? 'pet.roll' : 'pet', {}, true);
      c.brain.force('stroked', { roll }, c);
    } else if (!told && first) { c.strokes = [t]; c.say('pet.asleep', {}, true); }
    c.heart(); c.fond(c.needs.love > 85 ? 3 : 12); c.warm('stroke');
    return 'yes';
  }

  /** The tile nearest to a place that my cat can get to. */
  function nearestTo(x, y) {
    const off = (i) => Math.hypot(xOf(i) + 0.5 - x, yOf(i) + 0.5 - y);
    return mine.reachable().reduce((a, b) => (off(b) < off(a) ? b : a), mine.cell());
  }

  /** My cat comes to the tile nearest to a place, if it likes. On its way already, it only changes its way. @returns {'yes'|'no'|'busy'} */
  function comeTo(x, y) {
    const c = mine, off = (i) => Math.hypot(xOf(i) + 0.5 - x, yOf(i) + 0.5 - y), coming = c.brain.current?.id === 'come';
    if (story.part || c.scared()) return 'busy';
    const to = nearestTo(x, y);
    const no = c.brain.run?.asleep ? 'call.asleep' : off(to) > REACH ? 'call.blocked' : !coming && rnd() >= CALL_ODDS[c.level()] * (0.7 + c.cat.traits.friendly / 14) ? 'call.ignore' : null;
    if (no) { c.say(no, {}, true); return 'no'; }
    if (!coming) c.say('go.come', {}, true);
    c.brain.force('come', { to }, c);
    return 'yes';
  }

  /* ---------- what waited for you ---------- */

  const front = nearestTo(mine.body.x, mine.body.y + 2);
  let waited = null;                     // the gift, or the pot, until it is taken or stands again
  if (waits?.kind === 'gift') {          // beside the place where the cat greets you
    const off = (i) => Math.abs(Math.abs(xOf(i) - xOf(front)) - 1) + 2 * Math.abs(yOf(i) - yOf(front)), free = mine.reachable().filter((i) => i !== front && things.free(i));
    waited = things.add(waits.gift, free.length ? free.reduce((a, b) => (off(b) < off(a) ? b : a)) : front);
  }
  if (waits?.kind === 'fallen') { waited = kept('pot') ?? null; if (waited) { things.fall(waited); waited.from = null; } }
  if (greets && !story.part) mine.brain.force('greet', { to: front }, mine);
  /** Say so when it is no longer there. */
  function settled() { if (waited && (waits.kind === 'gift' ? !things.has(waited) : waited.kind === 'pot')) { waited = null; events.emit('took'); } }
  /** Into your hand. */
  function pickUp(gift) { things.take(gift); mine.warm('gift'); events.emit('gift', { kind: gift.kind, name: shownName(gift.by ?? mine.cat, mine.cat) }); }

  /**
   * Three free tiles in a row where a and b can sit with a kitten between them: those they reach with the fewest steps together, if the kitten can come there too.
   * @returns {{row: number[], from: number}|null} a's tile, the middle one and b's; and where the kitten comes from
   */
  function seats(a, b) {
    const room = roomFor(a, b), ground = (i) => room(i) && !things.level(i), ways = (from, ...taken) => bfs(W, H, from, (i) => ground(i) && !taken.includes(i));
    const [da, db] = [a, b].map((c) => ways(c.cell()).dist), rows = [];
    for (let i = 0; i < W * H; i++) for (const step of [1, -1]) {
      const row = [i, i + step, i + 2 * step], [, , end] = row;
      if (yOf(i) === yOf(end) && row.every((j) => da[j] >= 0 && db[j] >= 0 && things.free(j))) rows.push({ row, steps: da[i] + db[end] });
    }
    for (const { row } of rows.sort((p, q) => p.steps - q.steps)) {   // nobody's way leads over a seat of the others
      const [left, middle, right] = row, from = comesFrom(ways(middle, left, right), [a, b]);
      if (from >= 0 && ways(a.cell(), middle, right).dist[left] >= 0 && ways(b.cell(), left, middle).dist[right] >= 0) return { row, from };
    }
    return null;
  }
  /** Where a kitten comes from: 5 to 12 steps away and as far to the side as that goes, or else anywhere but where these cats are. -1: nowhere */
  function comesFrom({ dist, order }, others) {
    const free = order.filter((i) => dist[i] > 0 && things.free(i) && !others.some((c) => c.cell() === i)), off = free.filter((i) => dist[i] >= 5 && dist[i] <= 12), [to] = order;
    const aside = (i) => Math.abs(xOf(i) - xOf(to)) - Math.abs(yOf(i) - yOf(to)) / 4;
    return (off.length ? off : free).reduce((p, q) => (p < 0 || aside(q) > aside(p) ? q : p), -1);
  }

  const actions = {
    on: events.on,
    /**
     * A kitten comes running, from as far to the side as twelve steps go, and sits down between mine and the one it is with. Then `family` is told.
     * @param {import('../travel/record.js').Cat} cat @param {number} otherId @returns {boolean} false when there is no place for the three. It comes all the same, if there is any for it
     */
    join(cat, otherId) {
      const other = cats.find((c) => c !== mine && c.cat.id === otherId), found = seats(mine, other), from = found?.from ?? comesFrom(mine.flow(), cats);
      if (from < 0) return false;
      const kitten = makeCat({ cat, role: 'guest' }, from);
      cats.push(kitten);
      if (found) [mine, kitten, other].forEach((c, k, all) => {
        if (c.scared()) return;
        if (!c.leaping) stop(c.body);
        c.brain.force('join', { seat: found.row[k], kitten: c === kitten, others: all.filter((o) => o !== c) }, c);
      });
      return !!found;
    },
    /** A fish near my cat, or on a tile. @returns {'here'|'already'|'nowhere'} */
    feed(i = spot()) {
      if (kept('fish') || held('fish')) return 'already';
      if (i < 0) return 'nowhere';
      things.add('fish', i); call('eat');
      return 'here';
    },
    /** The garden's one ball of yarn, brought near my cat. @returns {'here'|'already'|'nowhere'} */
    play() {
      invited = t + INVITED;
      const yarn = kept('yarn'), far = yarn ? steps()[things.tile(yarn)] : -1;
      if (held('yarn') || (far >= 0 && far <= NEAR)) { call('bat'); return 'already'; }
      const i = spot();
      if (i < 0) return 'nowhere';
      if (yarn) { things.take(yarn); things.drop(yarn, i); } else things.add('yarn', i);
      call('bat');
      return 'here';
    },
    /** Everything back in its place, and what a cat brought into your hand. @returns {boolean} whether there was anything to do */
    tidy() {
      const gifts = things.list.filter((thing) => GIFT_KINDS.includes(thing.kind));
      gifts.forEach(pickUp);
      const moved = things.tidy(); settled();
      return moved || gifts.length > 0;
    },
    /** A tap at a place in tiles: it puts back what fell there, takes the gift there, strokes the cat there, or calls mine. */
    touch(x, y) {
      const thing = things.list.find(({ kind, x: left, y: top }) => (kind === 'fallen' || GIFT_KINDS.includes(kind)) && Math.max(Math.abs(left + 0.5 - x), Math.abs(top + 0.5 - y)) <= 1);
      if (thing) { if (thing.kind === 'fallen') things.putBack(thing); else pickUp(thing); settled(); return; }
      const far = ({ body, lift }) => Math.hypot(body.x - x, body.y - lift / 2 - y), c = cats.reduce((a, b) => (far(b) < far(a) ? b : a));
      if (far(c) <= TOUCH.near) stroke(c); else comeTo(x, y);
    },
    stroke: () => stroke(mine),
    /** To a place in tiles, or to the front. */
    call: (x = mine.body.x, y = mine.body.y + 3) => comeTo(x, y),
    /** Tiles to leave alone while building: where a cat is, where it is going, and where it is about to land. */
    taken: () => [...new Set(cats.flatMap(({ cell, place, body }) => [cell(), place(), ...body.route.slice(0, 1).map(([x, y]) => Math.floor(y) * W + Math.floor(x))]))],
    /** The animal that is seen on tile i, or is on its way there, as it is written in the world: by the tile where it was put. @returns {{sprite: string, x: number, y: number}|null} */
    creatureAt(i) {
      const { creatures: seen } = look();
      return creatures.find((cr, k) => cr.cy * W + cr.cx === i || Math.floor(seen[k].y) * W + Math.floor(seen[k].x) === i)?.from ?? null;
    },
    /** The world has changed, or the things that belong to it. @param {import('../mind/things.js').Thing[]} list all of them now */
    survey(list) {
      const was = dry, busy = actions.taken();
      for (const c of cats) c.layDown();
      things.renew(list); measure();
      renewCreatures(world, creatures, rnd);
      makeRoom((i) => was[i], busy);
      for (const c of cats) c.replan();
    },
    /** Out of the way what only lies on tile i for now: eaten, in your hand, or back on its stump. @returns {number|null} the tile where the rest belongs, null when that was all */
    clear(i) {
      const thing = things.list.findLast((one) => things.tile(one) === i);
      if (!thing) return i;
      if (thing.own && thing.kind !== 'fallen') return thing.home;
      if (thing.kind === 'fallen') things.putBack(thing); else if (GIFT_KINDS.includes(thing.kind)) pickUp(thing); else things.take(thing);
      settled();
      return null;
    },
    /** Time stands still, or goes on. */
    pause(on) { paused = on; },
    get paused() { return paused; },
    /** Advance by seconds, at most MAX_FRAME: time in a background tab is dropped, not caught up. */
    update(dt) {
      if (paused) return;
      acc += Math.min(dt, MAX_FRAME);
      while (acc >= STEP) { acc -= STEP; tick(); }
    },
    /** Words for what mine may do next, the likeliest first: at most three, without what it is doing. */
    likely() {
      const word = ({ label }) => label[0].toUpperCase() + label.slice(1), { current, memory } = mine.brain;
      const lately = ({ id, need }) => !need && memory.some((m) => m.id === id && t - m.t < BRAIN.variety), told = ({ id }) => id !== 'nature' && id !== 'habit';
      const wanted = behaviours.filter((b) => told(b) && !lately(b)).map((b) => [b.score(mine), word(b)]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, w]) => w);
      return [...new Set(wanted)].filter((w) => !current || w !== word(current)).slice(0, 3);
    },
    /** Those of my cat. */
    needs: () => ({ ...mine.needs }),
    get state() { return look(); },
  };
  return actions;
}
