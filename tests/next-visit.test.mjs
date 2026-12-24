// The first 30 seconds of a visit: the cat walks in, shows its nature, meets mine and shows its habit, always on time.
// Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { garden, everywhere, walled, cell } from './tools/garden.mjs';
import { SAMPLES } from '../next/js/travel/samples.js';
import { natureOf, behavioursFor } from '../next/js/mind/visit.js';
import STARTERS from '../js/content/starters.js';
import { fromJSON } from '../js/world/format.js';
import { hasTag } from '../js/world/query.js';

const MIDDLE = { curious: 4, lively: 4, bold: 4, friendly: 4, bossy: 4 }, TRAITS = Object.keys(MIDDLE);
/** A cat with one trait at the end of its scale and the others in the middle. */
const only = (trait, value, more) => ({ ...SAMPLES[2], name: `${trait} ${value}`, traits: { ...MIDDLE, [trait]: Number(value) }, habit: 0, ...more });
const EXTREMES = TRAITS.flatMap((trait) => [only(trait, 7), only(trait, 0)]);
/** Everything the visitor and the story tell: each with its time. */
function listen({ sim }) {
  const heard = { did: [], met: [], over: [] };
  for (const what of Object.keys(heard)) sim.on(what, (e) => heard[what].push({ ...e, t: sim.state.t }));
  return heard;
}

export default [
  ['the trait furthest from the middle', () => {
    assert.deepEqual(SAMPLES.map((c) => { const { trait, high } = natureOf(c.traits); return `${c.name} ${trait} ${high ? 'high' : 'low'}`; }),
      ['Kedi curious high', 'Boncuk bossy high', 'Duman bold low', 'Zeytin lively high', 'Şeker friendly high']);
    assert.deepEqual(natureOf(MIDDLE), { trait: 'friendly', high: true });
  }],
  ['its nature shows early', () => everywhere(EXTREMES, (g, where) => {
    const { did } = listen(g), guest = g.sim.state.cats[1].cat;
    g.run(12);
    const acts = did.filter((d) => d.what === 'nature');
    assert.equal(acts.length, 1, where);
    assert.ok(acts[0].t < 11 && acts[0].id === guest.id && acts[0].name === natureOf(guest.traits).trait, `${where}: ${JSON.stringify(acts[0])}`);
  })],
  ['its habit shows', () => {                    // the first three: in next-things.test.mjs
    everywhere([3, 4, 5, 6, 7].map((habit) => only('bold', 4, { habit, name: `habit ${habit}` })), (g, where) => {
      const { did } = listen(g);
      g.run(30);
      assert.equal(did.filter((d) => d.what === 'habit').length, 1, where);
    });
    const dry = fromJSON(STARTERS[0]);
    dry.map.forEach((id, i) => { if (hasTag(dry.byId.get(id), 'water')) dry.map[i] = null; });
    const g = garden([only('bold', 4, { habit: 5 })], { world: dry }), { did } = listen(g);
    g.run(31);
    assert.deepEqual(did.map((d) => d.what), ['nature'], 'no water, no fishing');
  }],
  ['two natures do not look alike', () => {
    /** How much of its time a visitor spends in each pose until the two have met: what follows depends on both of them. */
    const poses = ([trait, value]) => {
      const share = {}; let all = 0;
      everywhere([only(trait, value)], ({ run, met }) => run(15, ({ cats: [, c] }) => { if (met.length) return; share[c.pose] = (share[c.pose] ?? 0) + 1; all++; }));
      return Object.fromEntries(Object.entries(share).map(([pose, n]) => [pose, n / all]));
    };
    const differ = (a, b) => Object.keys({ ...a, ...b }).reduce((sum, k) => sum + Math.abs((a[k] ?? 0) - (b[k] ?? 0)), 0) / 2;
    const seen = new Map(EXTREMES.map(({ name }) => [name, poses(name.split(' '))]));
    const told = (a, b) => assert.ok(differ(seen.get(a), seen.get(b)) >= 0.25, `${a} and ${b}: ${Math.round(100 * differ(seen.get(a), seen.get(b)))}% of the time in other poses`);
    TRAITS.forEach((trait) => told(`${trait} 7`, `${trait} 0`));
    const clips = ['curious 7', 'lively 7', 'bold 0', 'friendly 7', 'bossy 7'];   // the five that people are asked about
    clips.forEach((a, i) => clips.slice(i + 1).forEach((b) => told(a, b)));
  }],
  ['the story is on time', () => everywhere([...SAMPLES, ...EXTREMES], (g, where) => {
    const { met, over } = listen(g);
    g.run(31);
    assert.equal(met.length, 1, where); assert.equal(over.length, 1, where);
    assert.ok(met[0].t > 3 && met[0].t < 14.2 && over[0].t >= met[0].t && over[0].t < 30.2, `${where}: met at ${met[0].t}, over at ${over[0].t}`);
  })],
  ['never two in one place', () => everywhere([...SAMPLES, ...EXTREMES], (g, where) => {
    const { over } = listen(g); let both = 0;
    g.run(30, ({ cats: [mine, guest] }) => { if (!over.length && Math.hypot(mine.x - guest.x, mine.y - guest.y) < 0.6) both++; });
    assert.ok(both <= 5, `${where}: ${both / 10} s in one tile`);   // passing by is fine
  })],
  ['one swat at most, and only from a bossy cat or in a stand-off', () => [true, false].forEach((furnished) => everywhere(EXTREMES, ({ sim, run }, where) => {
    let swats = 0, since = null, outcome = ''; sim.on('over', (e) => { outcome = e.outcome; });   // whether the vase was down when the paw went out
    run(60, ({ cats: [, guest], things }) => {
      const down = things.some((t) => t.kind === 'fallen');
      if (guest.pose === 'swat') since ??= { down }; else if (since) { if (since.down === down) swats++; since = null; }   // or else it was meant for the vase
    });
    assert.ok(swats <= 1 && (swats === 0 || outcome === 'stand-off' || sim.state.cats[1].cat.traits.bossy === 7), `${where}: ${swats}`);
    if (!furnished && sim.state.cats[1].cat.traits.bossy === 7) assert.equal(swats, 1, where);
  }, furnished ? {} : { things: [] }))],
  ['a cat that was shoved away keeps its distance', () => everywhere([only('bossy', 7)], (g, where) => {
    const { met } = listen(g); let shoved = false, near = 0;
    g.run(14.2, ({ cats: [mine, guest] }) => {
      const far = Math.hypot(mine.x - guest.x, mine.y - guest.y);
      if (guest.pose === 'groom') shoved = true;
      if (shoved && !met.length && far < 1.3) near++;
    });
    assert.ok(shoved && near <= 3, `${where}: ${near / 10} s side by side`);
  }, { things: [] })],
  ['a nature lasts longer than the first act', () => {
    const nature = behavioursFor().find((b) => b.id === 'nature'), score = (traits, other = {}) => nature.score({ cat: { traits }, other: () => other });
    EXTREMES.forEach(({ traits, name }) => assert.ok(score(traits) >= 0.4, name));
    assert.ok(score(MIDDLE) < 0.1, 'an ordinary cat has other things to do');
    assert.equal(score(EXTREMES[0].traits, null), 0, 'alone');
  }],
  ['a friendly cat comes with its tail up, others do not', () => {
    const up = (value) => { let n = 0; everywhere([only('friendly', value)], ({ run }) => run(4, ({ cats }) => { if (cats[1].pose === 'tailup') n++; })); return n; };
    assert.ok(up(7) > 60, `${up(7)}`);
    assert.equal(up(0), 0);
  }],
  ['nowhere to go: still on time, and nobody moves', () => EXTREMES.forEach((guest) => {
    const { world, at } = walled(), g = garden([guest], { world }), { did, met, over } = listen(g);
    g.run(31, (state) => state.cats.forEach((c) => assert.equal(cell(c), at, guest.name)));
    assert.deepEqual([did.filter((d) => d.what === 'nature').length, met.length, over.length], [1, 1, 1], guest.name);
    assert.ok(met[0].t < 14.2 && over[0].t < 30.2);
  })],
];
