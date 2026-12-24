// Draw a piece of the garden: a pine, a butterfly, one of your own. It is drawn once, and every one of them in the garden
// changes with it. Loaded when it is opened, like the other pages about the garden.

import { activePalette, sideOf } from '../../../js/world/format.js';
import { sprite } from '../../../js/world/query.js';
import { copyOf } from '../keep/garden.js';
import { nameOf, findPiece, paintLine, pictures, addPicture, removePicture } from '../keep/pieces.js';
import { keepChange, stepBack } from './gardenpages.js';
import { el, button, radios, quoted } from './kit.js';

const EASEL = 225, NOTHING = 'Nothing';                  // CSS pixels: 224 for the drawing, and the last line
const STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** @param {object} app @param {ReturnType<import('./desk.js').createDesk>} desk @param {string} rest a piece's name; without one it is desk.piece */
export function piecePage(app, desk, rest) {
  const { world, garden, strip, scene, hold } = app, id = rest ? findPiece(world, rest)?.id : desk.piece;
  if (!sprite(world, id)) { strip.answer(`No piece called ${quoted(rest)}`); return undefined; }   // what was open stays
  desk.piece = id;
  let shown = 0, ink = sprite(world, id).px.find(Boolean) ?? null, at = [0, 0];   // the picture on the easel, a colour's key, and the pixel the keys are on
  const picture = () => sprite(world, pictures(world, id)[shown]), colour = (key) => world.slots.find((slot) => slot.key === key)?.name ?? NOTHING;

  /* ---------- the easel ---------- */

  function paint() {
    const { px } = picture(), n = sideOf(px), cell = (EASEL - 1) / n, { hex } = activePalette(world), g = easel.getContext('2d'), box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    easel.dataset.side = n;
    g.setTransform(2, 0, 0, 2, 0, 0); box(hex[world.background], 0, 0, EASEL, EASEL);
    px.forEach((key, i) => { if (key) box(hex[key], (i % n) * cell, Math.floor(i / n) * cell, cell, cell); });
    for (let i = 0; i <= n; i++) { box('rgba(29, 29, 27, .14)', i * cell, 0, 1, EASEL); box('rgba(29, 29, 27, .14)', 0, i * cell, EASEL, 1); }
    if (!easel.matches(':focus-visible')) return;
    g.lineWidth = 2;
    for (const [c, by] of [['#fbfbf8', 3], ['#1d1d1b', 1]]) { g.strokeStyle = c; g.strokeRect(at[0] * cell + by, at[1] * cell + by, cell + 1 - 2 * by, cell + 1 - 2 * by); }   // to be seen on any colour
  }
  const pixelAt = (e) => { const r = easel.getBoundingClientRect(), n = sideOf(picture().px); return [Math.floor((e.clientX - r.left) / r.width * n), Math.floor((e.clientY - r.top) / r.height * n)]; };
  function keep(before) { keepChange(app, desk, before); render(); }

  /** From where a finger comes down until it lifts: a line in the garden at once, but one step of undo, and stored once. */
  function press(e) {
    if (!e.isPrimary || e.button) return;
    const before = copyOf(garden), till = new AbortController(); let from = pixelAt(e), changed = false;
    const draw = (to) => { if (paintLine(picture(), from, to, ink)) { changed = true; paint(); scene.invalidate(); } from = to; };
    const lift = () => { till.abort(); if (changed) keep(before); };
    draw(from);
    // on the window: a finger may leave the easel, and Escape may take the page away under it
    addEventListener('pointermove', (m) => { if (m.pointerId !== e.pointerId) return; if (m.buttons) draw(pixelAt(m)); else lift(); }, { signal: till.signal });
    for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (m) => { if (m.pointerId === e.pointerId) lift(); }, { signal: till.signal });
  }
  function key(e) {
    const step = STEPS[e.key], { px } = picture(), n = sideOf(px);
    if (!step && e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (step) at = at.map((v, i) => Math.min(n - 1, Math.max(0, v + step[i])));
    else { const before = copyOf(garden); if (paintLine(picture(), at, at, ink)) keep(before); }
    paint();
    strip.answer(`Row ${at[1] + 1}, column ${at[0] + 1}, ${colour(picture().px[at[1] * n + at[0]])}`);
  }
  const easel = el('canvas', { className: 'easel paint', width: EASEL * 2, height: EASEL * 2, tabIndex: 0, role: 'application', onpointerdown: press, onkeydown: key, onfocus: () => paint(), onblur: () => paint() });

  /* ---------- below it ---------- */

  function change(what) { const before = copyOf(garden), done = what(); if (done) keep(before); return done; }
  function more() {
    if (!change(() => { const made = addPicture(world, id, picture().id); if (made) shown = pictures(world, id).indexOf(made); return made; })) strip.answer('There is no room for it');
  }
  const TABS = {
    Pixels() {
      const all = pictures(world, id), keys = [null, ...world.slots.map((slot) => slot.key)], { hex } = activePalette(world);
      return [
        radios({ group: 'ink', label: 'Colour', className: 'palette inks', value: keys.indexOf(ink), pick: (i) => { ink = keys[i]; }, options: keys.map((k) => ({ name: colour(k), looks: k ? [] : [el('i', { className: 'none' })], style: k ? `--c: ${hex[k]}` : '' })) }),
        el('div', { className: 'row' },
          radios({ group: 'picture', label: 'Which picture', className: 'chips pictures', value: shown, pick: (i) => { shown = i; render(); }, options: all.map((_, i) => ({ name: `Picture ${i + 1}`, looks: [el('span', { textContent: i ? i + 1 : 'Picture 1' })] })) }),
          ...(all[shown] === id ? [] : [button('Remove it', () => change(() => removePicture(world, all[shown])), 'tag')]),
          ...(all.length < 4 ? [button('One more', more, 'tag')] : [])),
      ];
    },
  };
  let tab = 'Pixels';
  const back = button('Undo', () => { stepBack(app, desk); if (sprite(world, id)) render(); else if (easel.isConnected) desk.run('build'); }, 'undo');
  const build = button('Build', () => { desk.good = { word: '', tile: id }; desk.run('build'); }, 'tag');
  const panel = el('div', { className: 'panel' });

  function render() {
    shown = Math.min(shown, pictures(world, id).length - 1);
    if (!world.slots.some((slot) => slot.key === ink)) ink = null;
    const held = panel.contains(document.activeElement) && document.activeElement;
    panel.replaceChildren(...TABS[tab]());
    if (held) (panel.querySelector(`[name=${held.name || 'none'}]:checked`) ?? [...panel.querySelectorAll('button')].find((b) => b.textContent === held.textContent) ?? panel.querySelector('[name=picture]:checked'))?.focus({ preventScroll: true });
    easel.setAttribute('aria-label', `${nameOf(world, sprite(world, id))}. Arrows move, space paints`);
    back.disabled = !desk.built.size; paint();
  }
  ink ??= world.slots[0].key;
  render(); hold(easel);
  if (world.map.includes(id) || world.actors.some((a) => a.sprite === id)) strip.answer(`Every ${nameOf(world, sprite(world, id)).toLowerCase()} here changes`);
  return [el('div', { className: 'draw piece' }, easel, el('div', { className: 'side' }, el('div'), el('div', { className: 'foot' }, back, build))), panel];
}
