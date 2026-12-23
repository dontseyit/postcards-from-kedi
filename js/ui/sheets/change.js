// The Change sheet: ready-made choices. Pick Kedi's coat; regrow this world with three plain knobs and a
// creature count; grow a new world from a preset; switch palettes.

import { COATS, applyCoat, coatOf } from '../../world/cats.js';
import { regrow } from '../../world/edit.js';
import { poseSprite } from '../../world/query.js';
import { sideOf } from '../../world/format.js';
import { nudgeRecipe, CREATURES_MAX } from '../../world/generator.js';
import { usePalette } from '../../world/palette.js';
import { el, button, section, note, segmented, preview } from '../sheet.js';
import { PRESETS } from './worlds.js';

const KNOB = [{ value: '-1', label: 'Less' }, { value: '0', label: 'As is' }, { value: '1', label: 'More' }];

/** Kedi as drawn in this world (the sit pose), in a coat's colours, 48 px across. */
function portrait(world, coat) {
  const cv = el('canvas', { class: 'portrait', width: 48, height: 48, 'aria-hidden': 'true' });
  const x = cv.getContext('2d'), px = world.byId.get(poseSprite(world, 'sit'))?.px || [], n = sideOf(px), S = 48 / n;
  const hex = { ...(world.palettes.find((p) => p.id === world.activePalette)?.hex || {}), ...coat };
  px.forEach((k, i) => { if (k && hex[k]) { x.fillStyle = hex[k]; x.fillRect((i % n) * S, Math.floor(i / n) * S, S, S); } });
  return cv;
}

function coats(app, rerender) {
  const w = app.world, worn = coatOf(w);
  return section("Kedi's coat",
    el('div', { class: 'cats' }, COATS.map((c) => el('button', {
      type: 'button', class: 'cat-pick', 'aria-pressed': String(c.id === worn),
      onclick: () => {
        if (c.id === worn) return;
        app.edit((x) => applyCoat(x, c.id));
        rerender();
      },
    }, portrait(w, c.coat), el('span', { class: 'cat-pick__name', text: c.name })))),
    note('Draw a look of your own for Kedi in the builder.'));
}

function regrowBlock(app) {
  const knobs = { water: 0, trees: 0, flowers: 0 };
  let creatures = app.world.recipe.creatureCount;
  const num = el('output', { class: 'label stepper__num', 'aria-live': 'polite', text: String(creatures) });
  const step = (d) => { creatures = Math.max(0, Math.min(CREATURES_MAX, creatures + d)); num.textContent = String(creatures); };
  const knob = (key, label) => segmented(label, KNOB, '0', (v) => { knobs[key] = Number(v); });
  return section('This world',
    note('Grows new ground from the same recipe. Kedi, the bond and the spots stay.'),
    knob('water', 'Water'), knob('trees', 'Trees'), knob('flowers', 'Flowers'),
    el('div', { class: 'stepper', role: 'group', 'aria-label': 'Creatures' },
      el('span', { class: 'label seg__legend', text: 'Creatures' }),
      el('div', { class: 'stepper__row' },
        button('−', () => step(-1), 'secondary', { 'aria-label': 'Fewer creatures', class: 'btn btn--secondary btn--square' }),
        num,
        button('+', () => step(1), 'secondary', { 'aria-label': 'More creatures', class: 'btn btn--secondary btn--square' }))),
    button('Regrow this world', () => {
      app.edit((w) => {
        w.recipe = nudgeRecipe(w.recipe, knobs);
        w.recipe.creatureCount = creatures;
        regrow(w);
      });
      app.toast(`Grew new ground. ${/Mac|iP/.test(navigator.platform) ? 'Cmd' : 'Ctrl'}+Z undoes it.`);
    }, 'primary'));
}

function presets(app, ui) {
  let pick = '0';
  return section('New world',
    segmented('Start from', PRESETS, pick, (v) => { pick = v; }),
    button('Grow a new world', () => { try { app.growNew(Number(pick)); ui.close(); } catch (err) { app.toast(err.message); } }));
}

function palettes(app, rerender) {
  const w = app.world;
  return section('Palette',
    el('ul', { class: 'rows', role: 'list' }, w.palettes.map((p) => el('li', { class: 'rows__item' },
      el('button', { type: 'button', class: 'row__main', 'aria-pressed': String(p.id === w.activePalette),
        onclick: () => { if (p.id !== w.activePalette) { app.edit((x) => usePalette(x, p.id)); rerender(); } } },
      preview(w, app.sim.state, { palette: p.id }),
      el('span', { class: 'row__text' }, el('span', { class: 'row__name', text: p.name }),
        el('span', { class: 'label row__meta', text: p.id === w.activePalette ? 'In use' : 'Use this palette' })))))));
}

export default {
  title: 'Change',
  build(app, ui) {
    const root = el('div', { class: 'sheet__stack' });
    const render = () => root.replaceChildren(coats(app, render), regrowBlock(app), palettes(app, render), presets(app, ui));
    render();
    return root;
  },
};
