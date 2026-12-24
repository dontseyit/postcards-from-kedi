// Your hand in the garden: calling, stroking, and what a cat makes of it. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { createSim } from '../next/js/sim/sim.js';
import { thingsOf } from '../next/js/mind/things.js';
import { fromJSON, GIFT_KINDS } from '../js/world/format.js';
import { isOpenIdx } from '../js/world/query.js';
import { mulberry32 } from '../js/core/rng.js';
import STARTERS from '../js/content/starters.js';
import { SAMPLES } from '../next/js/travel/samples.js';
import { garden, walled, NOON } from './tools/garden.mjs';
import { tellings } from './tools/strip.mjs';

const [KEDI, BONCUK] = SAMPLES;
/** My cat alone in a garden, with a bond. */
function alone({ friendly = 7, bond = 80, seed = 1, style = 0, needs, world = fromJSON(STARTERS[style]), things = thingsOf(style), name = 'Kedi', waits = null, greets = false } = {}) {
  const cat = { ...KEDI, name, traits: { ...KEDI.traits, friendly } }, said = [], warm = [], gifts = [], took = [];
  const sim = createSim(world, [{ cat, role: 'mine' }], { now: () => NOON, random: mulberry32(seed), things, needs, bond: () => bond, waits, greets });
  sim.on('say', (s) => said.push(s)); sim.on('warm', ({ act }) => warm.push(act)); sim.on('gift', (g) => gifts.push(g)); sim.on('took', () => took.push(sim.state.t));
  return { sim, world, said, warm, gifts, took, cat: () => sim.state.cats[0], run(sec, each = () => {}) { for (let k = 0; k < sec * 10; k++) { sim.update(0.1); each(sim.state); } } };
}
const isLine = (key, text, name = 'Kedi') => tellings(key, { name }).includes(text);
const TIRED = { energy: 5, hunger: 10, thirst: 10, fun: 60, love: 60 };
function asleep(options) { const g = alone({ needs: TIRED, ...options }); for (let k = 0; k < 600 && !g.cat().marks.includes('zzz'); k++) g.run(0.1); assert.ok(g.cat().marks.includes('zzz'), 'it sleeps'); g.said.length = 0; return g; }

export default [
  ['what it may do next', () => {
    const seen = new Set();
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const g = alone({ seed, style: seed % 3 });
      for (let k = 0; k < 60; k++) {
        g.run(5);
        const words = g.sim.likely();
        assert.ok(words.length <= 3 && new Set(words).size === words.length, words.join());
        for (const word of words) { assert.match(word, /^[A-Z][a-z]+( [a-z]+)*$/); assert.doesNotMatch(word, /^Its /); seen.add(word); }
      }
    }
    assert.ok(seen.size >= 5, [...seen].join());
    const hungry = alone({ needs: { energy: 90, hunger: 90, thirst: 5, fun: 60, love: 60 } });
    assert.equal(hungry.sim.likely()[0], 'Eating');
    hungry.run(0.2);
    assert.ok(!hungry.sim.likely().includes('Eating'), 'it is on its way already');
  }],
  ['it comes', () => {
    let came = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const g = alone({ seed, style: seed % 3 }), rnd = mulberry32(seed + 500); let i;
      g.run(1);
      do i = Math.floor(rnd() * g.world.map.length); while (!isOpenIdx(g.world, i) || Math.hypot(i % g.world.width + 0.5 - g.cat().x, Math.floor(i / g.world.width) + 0.5 - g.cat().y) < 3);
      const x = i % g.world.width + 0.5, y = Math.floor(i / g.world.width) + 0.5; let there = false;
      g.sim.touch(x, y);
      g.run(12, ({ cats: [c] }) => { there ||= Math.hypot(c.x - x, c.y - y) <= 1.5 && c.pose === 'sit' && g.warm.includes('call'); });
      came += there;
    }
    assert.ok(came >= 90, `${came} of 100`);
  }],
  ['it may not come', () => {
    let stayed = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const g = alone({ seed, friendly: 0, bond: 0 }); g.run(0.5);
      if (g.sim.call(3.5, 12.5) === 'no') { stayed++; assert.ok(isLine('call.ignore', g.said.at(-1).text) && g.said.at(-1).loud, g.said.at(-1)?.text); }
    }
    assert.ok(stayed >= 50 && stayed < 100, `${stayed} of 100`);
  }],
  ['asleep it stays asleep', () => {
    const g = asleep(); g.run(1);
    assert.equal(g.sim.call(3.5, 12.5), 'no'); assert.ok(isLine('call.asleep', g.said.at(-1).text));
    assert.equal(g.sim.stroke(), 'yes'); assert.ok(isLine('pet.asleep', g.said.at(-1).text));
    g.run(1); assert.deepEqual(g.cat().marks.sort(), ['heart', 'zzz']);
  }],
  ['stroked', () => {
    const g = alone(); g.run(0.5);
    const { love } = g.sim.needs(), { x, y } = g.cat();
    g.sim.touch(x + 0.4, y - 0.3); g.run(0.3);
    assert.ok(['sit', 'roll'].includes(g.cat().pose) && g.cat().marks.includes('heart'), g.cat().pose);
    assert.ok(g.sim.needs().love > love + 5); assert.deepEqual(g.warm, ['stroke']);
    assert.ok(isLine('pet', g.said.at(-1).text) || isLine('pet.roll', g.said.at(-1).text), g.said.at(-1).text);
    const before = g.said.length; g.sim.stroke(); g.sim.stroke();
    assert.equal(g.said.length, before, 'one line is enough');
    g.run(3); assert.ok(!g.cat().marks.includes('heart'));
  }],
  ['a shy cat steps back, or not', () => {
    let shy = 0;
    for (let seed = 1; seed <= 100; seed++) { const g = alone({ seed, friendly: 0, bond: 0 }); g.run(0.5); if (g.sim.stroke() === 'no') { shy++; assert.ok(isLine('pet.shy', g.said.at(-1).text)); assert.deepEqual(g.warm, []); } }
    assert.ok(shy > 40 && shy < 90, `${shy} of 100`);
  }],
  ['too much', () => {
    const g = alone(), poses = new Set(); g.run(0.5);
    const { x, y } = g.cat();
    const answers = Array.from({ length: 7 }, () => { const a = g.sim.stroke(); g.run(0.5); return a; });
    assert.deepEqual(answers, [...Array(6).fill('yes'), 'no']); assert.ok(isLine('pet.enough', g.said.at(-1).text));
    assert.equal(g.sim.stroke(), 'busy');
    g.run(3, ({ cats: [c] }) => poses.add(c.pose));
    assert.ok(Math.hypot(g.cat().x - x, g.cat().y - y) >= 1.5 && !poses.has('swat'), [...poses].join());
  }],
  ['nothing disturbs the story of a visit', () => {
    const over = (hand) => {
      const g = garden([BONCUK]); let at = 0, heart = false; g.sim.on('over', () => { at = g.sim.state.t; });
      g.run(32, ({ cats }) => { if (hand && !at) { assert.equal(g.sim.stroke(), 'yes'); assert.equal(g.sim.call(3, 3), 'busy'); heart ||= cats[0].marks.includes('heart'); } });
      return { at, heart, said: g.said.length };
    };
    const without = over(false), touched = over(true);
    assert.ok(touched.heart); assert.deepEqual([touched.at, touched.said], [without.at, without.said]);
  }],
  ['a guest likes it too, but it is not your bond', () => {
    const g = garden([{ ...BONCUK, traits: { ...BONCUK.traits, friendly: 7 } }], { meeting: null }), warm = []; g.sim.on('warm', (w) => warm.push(w)); g.run(0.5);
    const { x, y } = g.sim.state.cats[1];
    g.sim.touch(x, y); g.run(0.2);
    assert.ok(g.sim.state.cats[1].marks.includes('heart') && !g.sim.state.cats[0].marks.includes('heart')); assert.deepEqual(warm, []);
  }],
  ['a tap where no cat can go', () => {
    for (const style of [0, 1, 2]) {
      const g = alone({ style }), { width: w, map } = g.world, solid = map.findIndex((id, i) => !isOpenIdx(g.world, i) && i > w * 4); g.run(0.5);
      for (const [x, y] of [[solid % w + 0.5, Math.floor(solid / w) + 0.5], [-3, -3], [w + 9, 5]]) {
        const answer = g.sim.call(x, y), { text } = g.said.at(-1); g.run(10);
        assert.ok(isLine(answer === 'yes' ? 'go.come' : 'call.blocked', text), `${answer} ${text}`);
      }
    }
    const w = walled(), g = alone({ world: w.world, things: [] }); g.run(0.5);
    assert.equal(g.sim.call(2, 2), 'no'); g.run(5);
  }],
  ['eating what you gave it, and playing when you asked', () => {
    const g = alone(); g.run(0.5); g.sim.feed(); g.run(20);
    assert.ok(g.warm.includes('feed') && !g.warm.includes('play'), g.warm.join());
    g.sim.play(); g.run(20); assert.ok(g.warm.includes('play'), g.warm.join());
  }],
  ['a gift lies near the cat, and a tap takes it', () => {
    for (const style of [0, 1, 2]) for (const gift of GIFT_KINDS) {
      const g = alone({ style, waits: { kind: 'gift', gift } }), thing = g.sim.state.things.find((t) => t.kind === gift);
      assert.ok(thing && isOpenIdx(g.world, thing.y * g.world.width + thing.x) && Math.hypot(thing.x + 0.5 - g.cat().x, thing.y + 0.5 - g.cat().y) <= 4, gift);
      g.run(0.5); g.sim.touch(thing.x + 0.6, thing.y + 0.4);
      assert.deepEqual([g.gifts, g.took.length, g.warm], [[{ kind: gift, name: 'Kedi' }], 1, ['gift']]);
      assert.ok(!g.sim.state.things.some((t) => t.kind === gift));
    }
  }],
  ['the cat sits beside its gift, not on it', () => {
    for (const style of [0, 1, 2]) for (const seed of [1, 2, 3, 4]) {
      const g = alone({ style, seed, greets: true, waits: { kind: 'gift', gift: 'pebble' } }); g.run(4);
      const { x, y } = g.sim.state.things.find((t) => t.kind === 'pebble'), c = g.cat();
      assert.ok(Math.floor(c.x) !== x || Math.floor(c.y) !== y, `garden ${style}, seed ${seed}`);
      assert.ok(Math.hypot(c.x - x - 0.5, c.y - y - 0.5) <= 2.5, `garden ${style}, seed ${seed}: ${c.x},${c.y} and ${x},${y}`);
    }
  }],
  ['tidy keeps what lies about, a new morning does not take the gift away', () => {
    const g = alone({ waits: { kind: 'gift', gift: 'shell' } }); g.run(1); g.sim.tidy();
    assert.deepEqual([g.gifts.map((x) => x.kind), g.took.length], [['shell'], 1]);
  }],
  ['the pot was knocked over', () => {
    const g = alone({ waits: { kind: 'fallen' } }), down = g.sim.state.things.find((t) => t.kind === 'fallen');
    assert.ok(down && down.level === 0 && Number.isInteger(down.x) && Number.isInteger(down.y)); g.run(0.3);
    assert.deepEqual(g.took, []); g.sim.touch(down.x + 0.5, down.y + 0.5);
    assert.ok(g.took.length === 1 && g.sim.state.things.some((t) => t.kind === 'pot'));
    assert.equal(alone({ things: [], waits: { kind: 'fallen' } }).sim.state.things.length, 0, 'a garden without a pot');
  }],
  ['it greets you', () => {
    for (const style of [0, 1, 2]) for (const seed of [1, 2, 3]) {
      const g = alone({ style, seed, greets: true }); let up = false, heart = false;
      g.run(5, ({ cats: [c] }) => { up ||= c.pose.startsWith('tailup'); heart ||= c.marks.includes('heart') && c.pose === 'sit'; });
      assert.ok(up && heart, `garden ${style}, seed ${seed}: ${up} ${heart}`);
    }
  }],
  ['a name stays as its owner wrote it', () => {
    const g = alone({ name: 'ipek' }); g.run(0.5); g.sim.stroke();
    assert.ok(isLine(g.said.at(-1).text.includes('belly') ? 'pet.roll' : 'pet', g.said.at(-1).text, 'ipek') && g.said.at(-1).text.startsWith('ipek'), g.said.at(-1).text);
    const two = garden([{ ...BONCUK, name: 'Kedi' }], { name: 'Kedi' }); two.run(16);
    assert.ok(two.said.some((s) => s.text.startsWith('The other Kedi')) && !two.said.some((s) => /(^|[.!?] )the other/.test(s.text)), two.said.map((s) => s.text).join(' | '));
  }],
];
