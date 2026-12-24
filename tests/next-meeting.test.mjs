// What two cats make of each other, and what it looks like. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { meet, FRIENDLY } from '../next/js/mind/meeting.js';
import { MEETINGS } from '../next/js/mind/scenes.js';
import { SAMPLES } from '../next/js/travel/samples.js';
import { TRAITS } from '../next/js/travel/tables.js';
import { garden, walled, sound } from './tools/garden.mjs';
import { tellings } from './tools/strip.mjs';
import { shownName } from '../next/js/travel/record.js';
import STARTERS from '../js/content/starters.js';
import { fromJSON } from '../js/world/format.js';
import { mulberry32 } from '../js/core/rng.js';

const LETTER = { cuddle: 'c', play: 'p', chase: 'r', 'sit apart': 'a', ignore: 'i', 'hide and peek': 'h', theft: 't', 'stand-off': 's' };
const anyCat = (rnd) => ({ id: Math.floor(rnd() * 2 ** 32), traits: Object.fromEntries(TRAITS.map((t) => [t, Math.floor(rnd() * 8)])) });

/** Visits that end in each outcome: a guest and a kitten, half of them led by each. habit 7 shows everywhere, so its beginning tells when the scene is over. */
const PAIRS = (() => {
  const rnd = mulberry32(11), found = Object.fromEntries(Object.keys(LETTER).map((o) => [o, []]));
  for (let k = 0; k < 20000; k++) {
    const guest = { ...SAMPLES[k % 5], ...anyCat(rnd), habit: 7 }, mine = anyCat(rnd), n = 1 + k % 3, { outcome, lead } = meet(guest, mine, n), list = found[outcome];
    if (list.length < 4 && list.filter((p) => p.leads === (lead === guest.id)).length < 2) list.push({ guest, mine, n, leads: lead === guest.id });
  }
  return found;
})();
/** One visit from start to end, with everything it told and where the cats were. */
function visit({ guest, mine, n }, { file, seed = 1, ...more } = {}) {
  const g = garden([guest], { ...(file ? { world: fromJSON(file) } : {}), seed, mine, meeting: n, ...more }), heard = { met: [], moment: [], over: [], did: [] }, seen = [];
  for (const what of Object.keys(heard)) g.sim.on(what, (e) => heard[what].push({ e, t: g.sim.state.t }));
  g.run(31, (state) => { sound(g.world, state, guest.name); seen.push({ t: state.t, cats: state.cats.map(({ x, y, pose, holds }) => ({ x, y, pose, holds })), things: state.things.map((t) => t.kind) }); });
  return { ...heard, seen, said: g.said };
}
/** Swats at a cat, not at the vase. */
function swats(seen, k) {
  let n = 0, since = null;
  for (const { cats, things } of seen) {
    const down = things.includes('fallen');
    if (cats[k].pose === 'swat') since ??= { down }; else if (since) { if (since.down === down) n++; since = null; }
  }
  return n;
}
const each = (fn) => Object.entries(PAIRS).forEach(([outcome, pairs]) => pairs.forEach((pair, k) => STARTERS.forEach((file) => [1, 2].forEach((seed) => fn(outcome, visit(pair, { file, seed }), `${outcome} ${k} in ${file.meta.name}, seed ${seed}`, pair)))));
const onTime = (outcome, { met, moment, over }, where) => {
  assert.deepEqual([met.length, moment.length, over.length], [1, 1, 1], where);
  assert.ok(met[0].t < 14.2 && over[0].t < 30.2 && met[0].t <= moment[0].t && moment[0].t <= over[0].t, `${where}: ${met[0].t}, ${moment[0].t}, ${over[0].t}`);
  assert.equal(over[0].e.outcome, outcome, where);
};

export default [
  ['the table of 20 pairs', () => {
    const rnd = mulberry32(20), pairs = SAMPLES.flatMap((a, i) => SAMPLES.slice(i + 1).map((b) => [a, b]));
    while (pairs.length < 20) pairs.push([anyCat(rnd), anyCat(rnd)]);
    assert.equal(pairs.map(([a, b]) => [1, 2, 3, 4, 5, 8].map((n) => LETTER[meet(a, b, n).outcome]).join('')).join(' '),
      'staacc aacccc rrpppp pppppp aaaccc tsrrpp appppp haappp hiaacc pppppp hiiaac aaaccc hiiirp aaaccc aaaccc staaac haaccc hiaccc stsaac hiiiac');
  }],
  ['the same from both sides', () => {
    const rnd = mulberry32(21);
    for (let k = 0; k < 2000; k++) { const a = anyCat(rnd), b = anyCat(rnd), n = 1 + k % 6; assert.deepEqual(meet(a, b, n), meet(b, a, n)); }
  }],
  ['everyone comes round', () => {
    const rnd = mulberry32(22), worst = (id, lively) => ({ id, traits: { curious: 0, lively, bold: 0, friendly: 0, bossy: 7 } });
    const pairs = Array.from({ length: 2000 }, (_, k) => (k % 2 ? [anyCat(rnd), anyCat(rnd)] : [worst(anyCat(rnd).id, 0), worst(anyCat(rnd).id, 7)]));
    for (const [a, b] of pairs) for (const n of [12, 13, 20, 300]) assert.ok(meet(a, b, n).warmth > FRIENDLY);
    for (const [a, b] of pairs) assert.notEqual(meet(a, b, 1).outcome, 'ignore', 'nobody is ignored at a first meeting');
  }],
  ['there is a scene for every outcome', () => {
    assert.deepEqual(Object.keys(MEETINGS).sort(), Object.keys(LETTER).sort());
    Object.entries(PAIRS).forEach(([outcome, pairs]) => assert.ok(pairs.length >= 2 && new Set(pairs.map((p) => p.leads)).size === 2, `${outcome}: ${pairs.length}`));
  }],
  ['every outcome plays, and ends as it should', () => {
    const last = {};
    each((outcome, v, where, { guest }) => {
      onTime(outcome, v, where);
      const end = v.did.find((d) => d.e.what === 'habit').t, apart = v.seen.filter(({ t }) => t > end - 3 && t <= end).map(({ cats: [a, b] }) => Math.hypot(a.x - b.x, a.y - b.y));
      (last[outcome] ??= []).push([apart.reduce((sum, d) => sum + d, 0) / apart.length, where]);
      assert.ok(swats(v.seen, 0) + swats(v.seen, 1) <= 1, `${where}: more than one swat`);
      const loud = v.said.filter((s) => s.loud).map((s) => s.text), name = shownName(guest, { name: 'Kedi' });
      assert.ok(loud.length === 1 && tellings(`meet.${outcome}`, { name, other: 'Kedi' }, `${name} and Kedi: ${MEETINGS[outcome].word}`).includes(loud[0]), `${where}: ${loud}`);
    });
    const within = (outcome, low, high) => last[outcome].forEach(([d, where]) => assert.ok(d >= low && d <= high, `${where}: ${d.toFixed(1)} tiles apart at the end`));
    within('cuddle', 0, 1.2); within('sit apart', 2, 4); within('stand-off', 1.5, 99); within('hide and peek', 2, 99);
  }],
  ['a chase: one runs, the other comes after it', () => PAIRS.chase.forEach((pair, k) => STARTERS.forEach((file) => [1, 2].forEach((seed) => {
    const { seen, met, did } = visit(pair, { file, seed }), scene = seen.filter(({ t }) => t > met[0].t && t < did.find((d) => d.e.what === 'habit').t), where = `${k} in ${file.meta.name}, seed ${seed}`;
    const far = scene.map(({ cats: [a, b] }) => Math.hypot(a.x - b.x, a.y - b.y)), ran = [0, 1].map((c) => scene.slice(1).reduce((sum, s, i) => sum + Math.hypot(s.cats[c].x - scene[i].cats[c].x, s.cats[c].y - scene[i].cats[c].y), 0));
    assert.ok(Math.max(...far) <= 8.5 && far.filter((d) => d > 5).length <= far.length / 4, `${where}: up to ${Math.max(...far).toFixed(1)} tiles apart, ${far.filter((d) => d > 5).length} of ${far.length} over 5`);
    assert.ok(Math.min(...ran) >= 6, `${where}: they ran ${ran.map((d) => d.toFixed(1))} tiles`);
  })))],
  ['the moment shows what it is about', () => each((outcome, { moment: [{ e }] }, where) => {
    const poses = e.cats.map((c) => c.pose).join(), one = (...list) => assert.ok(e.cats.some((c) => list.includes(c.pose)), `${where}: ${poses}`);
    if (outcome === 'cuddle') assert.equal(poses, 'loaf,loaf', where);
    if (outcome === 'stand-off') assert.equal(poses, 'puff,puff', where);
    if (outcome === 'play') one('pounce');
    if (outcome === 'chase') one('tailup', 'walk');
    if (outcome === 'theft') assert.ok(e.cats.some((c) => c.holds), `${where}: ${poses}`);
    if (outcome === 'ignore') assert.ok(e.cats.some((c) => c.level > 0), `${where}: ${poses}`);
  })],
  ['the moment belongs to the two who meet', () => Object.entries(PAIRS).filter(([outcome]) => ['cuddle', 'stand-off'].includes(outcome)).forEach(([outcome, pairs]) => pairs.forEach(({ guest, mine, n }, k) => STARTERS.forEach((file) => [1, 2, 3, 4, 5, 6, 7, 8].forEach((seed) => {
    const lively = { ...SAMPLES[3], id: 77, traits: { curious: 4, lively: 7, bold: 4, friendly: 4, bossy: 7 } }, g = garden([lively, guest], { world: fromJSON(file), seed, mine, meeting: n });
    g.sim.on('moment', ({ cats: [a, , b] }) => {
      const poses = [a.pose, b.pose].join(), where = `${outcome} ${k} in ${file.meta.name}, seed ${seed}, with a third cat: ${poses}`;
      assert.equal(poses, outcome === 'cuddle' ? 'loaf,loaf' : 'puff,puff', where);
    });
    g.run(31);
  }))))],
  ['after a long frame everyone is where they are', () => PAIRS.chase.concat(PAIRS.play).forEach((pair, k) => [1, 2, 3].forEach((seed) => {
    const g = garden([pair.guest], { seed, mine: pair.mine, meeting: pair.n });
    let last = null, frames = 0;
    g.sim.on('moment', (state) => { sound(g.world, state, `visit ${k}, seed ${seed}`); last = state; });
    while (frames++ < 70) { g.sim.update(0.5); if (last) { const now = g.sim.state; last.cats.forEach((c, i) => assert.ok(Math.hypot(c.x - now.cats[i].x, c.y - now.cats[i].y) <= 6 * 0.55, `visit ${k}, seed ${seed}: ${c.x},${c.y} and then ${now.cats[i].x},${now.cats[i].y}`)); last = null; } }
  }))],
  ['without props: still on time', () => Object.entries(PAIRS).forEach(([outcome, pairs]) => pairs.forEach((pair, k) => {
    onTime(outcome, visit(pair, { things: [] }), `${outcome} ${k}, nothing there`);
    onTime(outcome, visit(pair, walled()), `${outcome} ${k}, walled in`);
    onTime(outcome, visit(pair, { world: walled().world }), `${outcome} ${k}, walled in, with things out of reach`);
  }))],
  ['they have met today: nothing is staged', () => {
    const v = visit({ guest: SAMPLES[1], mine: {}, n: null });
    assert.deepEqual([v.met.length, v.moment.length, v.over.length, v.did.length], [0, 0, 0, 0]);
    assert.ok(new Set(v.seen.map((s) => s.cats[1].pose)).size > 1, 'and the visitor lives its life');
  }],
];
