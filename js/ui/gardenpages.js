// The pages about the garden: building in it, its map, all of them, out as a file, and in again. Loaded when one is
// opened, with the old editor.

import { exportName, fileStem, activePalette } from '../world/format.js';
import { sprite, inBounds, hasTag, isBig } from '../world/query.js';
import { bakePixels } from '../world/bake.js';
import { tooBig } from '../world/store.js';
import { download } from '../core/download.js';
import { openGardens, goods, place, takeAway, copyOf, putBack } from '../keep/garden.js';
import { namesOf, findPiece, newPiece, amounts } from '../keep/pieces.js';
import { THINGS } from '../mind/things.js';
import { el, act, button, thing, radios, capital, level } from './kit.js';
import { again, note } from './lists.js';
import { share, onPhone } from './sendpage.js';

const KINDS = ['Garden', 'Bog', 'Shore'];
/** A line for what went wrong, or right: too long for the prompt's. */
const report = () => el('p', { className: 'note', role: 'status' });
/** Change what is stored. It throws a sentence when that doesn't work. */
function attempt(change, said, then) { try { then(change()); } catch (err) { said.textContent = err.message; } }

/**
 * The open garden has changed: it goes on as it is now, and is saved at once. @param {ReturnType<typeof copyOf>|null} before as it was, for a step back
 * @returns {boolean} whether it is stored. If not, the strip says so
 */
export function keepChange({ keep, storage, strip, sim, mine, garden, changed }, desk, before = null) {
  if (before) desk.built.push(before);
  sim.survey(garden.things); changed();
  const done = openGardens(storage, keep, mine.style).saveOpen(garden);
  if (done === 'full') strip.answer('This change was not saved');
  if (done === 'changed') {
    desk.run('today'); strip.print('This garden was changed in another tab', true);
    strip.actions([{ label: 'Open it again', fn: () => location.reload() }]);
  }
  return done === 'saved';
}
/** Undo the last change, on whichever page it was made. */
export function stepBack(app, desk) {
  const step = desk.built.pop(), done = putBack(app.garden, step, app.sim.taken());
  if (done === true) keepChange(app, desk); else { desk.built.push(step); app.strip.answer(done); }
}

/** What there is to build with: choose one, and tap where it goes. Every change is saved at once. */
export function buildPage(app, desk, rest) {
  const { strip, sim, garden, world, hold } = app, W = world.width; let all, names, choice;
  const nameOf = ({ word, tile }) => (tile ? names.get(tile) : capital(word)), find = (good) => all.findIndex(({ word, tile }) => (good?.tile ? tile === good.tile : !tile && word === good?.word));   // a piece may have another name by now
  /** What was typed after "build": one of the words, or a piece by its name. */
  const asked = () => { const piece = findPiece(world, rest); return all.find(({ word }) => word === rest) ?? all.find(({ tile }) => tile === piece?.id) ?? all.find(({ word }) => rest.endsWith(` ${word}`)); };
  function picture({ word, tile }) {
    if (!tile) return word === 'clear' ? el('i', { className: 'empty' }) : thing(word, { scale: 2, up: 6 });
    const canvas = bakePixels(sprite(world, tile).px, activePalette(world).hex);
    canvas.className = 'drawn'; canvas.style.width = canvas.style.height = '32px';
    return canvas;
  }
  const back = button('Undo', () => {                   // a piece may be there again, or gone, or have its old name
    const was = choice, { tile } = desk.good, { scrollTop } = was;
    stepBack(app, desk); back.disabled = !desk.built.size;
    was.replaceWith(list()); choice.scrollTop = scrollTop; if (desk.good.tile !== tile) inSight();
  }, 'undo');
  back.disabled = !desk.built.size;

  function build(x, y) {
    if (!inBounds(world, x, y)) return;
    const { word, tile } = desk.good, tapped = y * W + x, clears = word === 'clear' && !tile, animal = clears && sim.creatureAt(tapped), i = clears && !animal ? sim.clear(tapped) : tapped;
    if (i === null) return;
    const before = copyOf(garden), done = animal ? takeAway(garden, animal) : place(garden, desk.good, i % W, Math.floor(i / W), sim.taken());
    if (done !== true) strip.answer(done);
    else if (word === 'fish' && !tile) { if (sim.feed(i) === 'already') strip.answer('There is a fish already'); }
    else { keepChange(app, desk, before); back.disabled = false; }
  }

  /** An empty piece, on the easel at once. */
  function fresh() {
    const before = copyOf(garden), id = newPiece(world);
    if (!id) { strip.answer('There is no room for it'); return; }
    keepChange(app, desk, before);
    if (choice.isConnected) desk.drawPiece(id);
  }

  const easel = button('Draw it', () => desk.drawPiece(desk.good.tile), 'tag');
  /** All there is now, and what is chosen of it. */
  function list(wanted = null) {
    all = goods(world); names = namesOf(world);
    desk.good = wanted?.() ?? all[Math.max(0, find(desk.good))]; easel.disabled = !desk.good.tile;
    return choice = radios({ group: 'good', label: 'What to build', className: 'goods', value: find(desk.good), pick(i) { desk.good = all[i]; easel.disabled = !all[i].tile; },
      options: all.map((good) => ({ name: nameOf(good), looks: [picture(good), el('span', { textContent: nameOf(good) })] })) });
  }
  const inSight = () => choice.querySelector(':checked')?.closest('label').scrollIntoView({ block: 'nearest' });
  list(rest ? asked : null); hold(back, build);
  strip.answer('Tap where it goes');
  requestAnimationFrame(inSight);                        // once it is on the page
  return [choice, el('div', { className: 'row' }, back, easel, button('New', fresh, 'tag'), button('Done', () => desk.run('today'), 'tag'))];
}

const INK = { land: '#fbfbf8', wet: '#4b8aa2', tall: '#4d7a5d', line: '#1d1d1b' }, MAP = 240;   // the map's colours, and its CSS pixels at most
/** The whole garden, small. A finger on it looks there. */
export function mapPage({ sim, scene, garden, world, hold }) {
  const { width: w, height: h } = world, k = Math.max(4, Math.floor(MAP / Math.max(w, h))), half = Math.ceil(k / 2);
  const look = (e) => { if (e.buttons) { const r = canvas.getBoundingClientRect(); scene.look({ x: (e.clientX - r.left) / r.width * w, y: (e.clientY - r.top) / r.height * h }); } };
  const canvas = el('canvas', { width: w * k, height: h * k, className: 'drawn', role: 'img', 'aria-label': 'Map of the garden', onpointerdown: look, onpointermove: look }), g = canvas.getContext('2d');
  function draw() {
    const box = (colour, x, y, bw, bh) => { g.fillStyle = colour; g.fillRect(x, y, bw, bh); }, small = (x, y) => box(INK.tall, x * k + (half >> 1), y * k + (half >> 1), half, half);
    box(INK.land, 0, 0, canvas.width, canvas.height);
    world.map.forEach((id, i) => {
      const s = sprite(world, id), x = i % w, y = Math.floor(i / w), wet = hasTag(s, 'water');
      if (wet || isBig(s)) box(wet ? INK.wet : INK.tall, x * k, y * k, k, k); else if (s?.solid) small(x, y);
    });
    garden.things.filter(({ kind }) => THINGS[kind].level).forEach(({ x, y }) => small(x, y));
    for (const { x, y } of sim.state.cats) { const [cx, cy] = [Math.round(x * k), Math.round(y * k)]; box(INK.land, cx - 4, cy - 4, 8, 8); box(INK.line, cx - 3, cy - 3, 6, 6); }
    const seen = scene.seen(), [left, top] = [seen.x, seen.y].map((v) => Math.max(0, Math.round(v * k))), right = Math.min(canvas.width, Math.round((seen.x + seen.w) * k)), bottom = Math.min(canvas.height, Math.round((seen.y + seen.h) * k));
    g.strokeStyle = INK.line; g.lineWidth = 1; g.strokeRect(left + 0.5, top + 0.5, right - left - 1, bottom - top - 1);
  }
  hold(canvas); draw();
  const timer = setInterval(() => { if (canvas.isConnected) draw(); else clearInterval(timer); }, 200);
  return [el('div', { className: 'big map' }, canvas)];
}

/** My gardens: tap one to go there. The open one can get another name, or go. */
export function worldsPage({ keep, storage, strip, mine }, desk) {
  const gardens = openGardens(storage, keep, mine.style), all = gardens.list(), said = report(), start = (change) => attempt(change, said, (done) => again(done, strip));
  function openRow({ id, name }) {
    const row = el('li', { className: 'open' }), field = el('input', { value: name, maxLength: 60, 'aria-label': 'Name of the garden', autocomplete: 'off', enterKeyHint: 'done' });
    const form = el('form', { className: 'bring', onsubmit(e) { e.preventDefault(); if (field.value.trim()) start(() => gardens.rename(id, field.value)); } }, field, el('div', { className: 'act' }, el('button', { textContent: 'Rename' })));
    let sure = false;
    const away = button('Remove', () => { if (sure) start(() => gardens.remove(id)); else { sure = true; away.textContent = 'Remove for good?'; } }, 'tag');
    row.append(el('span', { textContent: name, dir: 'auto', 'aria-current': 'true' }), el('div', { className: 'pair' }, button('Rename', () => { row.replaceChildren(form); field.select(); }, 'tag'), ...all.length > 1 ? [away] : []));
    return row;
  }
  function otherRow({ id, name }) {
    const go = button('', () => start(() => gardens.go(id)));
    go.append(el('span', { textContent: name, dir: 'auto' }));
    return el('li', {}, go);
  }
  return [
    el('ul', { className: 'rows gardens' }, ...all.map((g) => (g.open ? openRow(g) : otherRow(g)))),
    said,
    el('div', {}, note('New garden'), el('div', { className: 'tags' }, ...KINDS.map((kind, i) => button(kind, () => start(() => gardens.grow(i) !== null))), button('Like this one', () => desk.run('grow')))),
    el('div', { className: 'tags' }, button('Export', () => desk.run('export')), button('Import', () => desk.run('import'))),
  ];
}

/** Another garden of the same pieces: how much of each, and how large. The open one stays as it is. */
export function growPage({ keep, storage, strip, mine, garden, world }) {
  const moved = {}, said = report(), SIZES = [20, 40]; let size = SIZES[Number(world.width > 30)];
  const rows = amounts(world).map(({ key, label, value }) => level(label, { name: key, value, set(now) { if (now === value) delete moved[key]; else moved[key] = now; return now; } }));
  const go = act('Grow it', async () => {
    let grown = false;
    go.firstChild.disabled = true; said.textContent = ''; strip.answer('Growing');
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));   // seen first: a slow phone needs seconds
    attempt(() => openGardens(storage, keep, mine.style).growLike(garden, { amounts: moved, size }), said, (id) => { if (id) { grown = true; location.reload(); } else said.textContent = 'Too full for a cat. Take less of something'; });
    if (!grown) { strip.answer('Nothing has grown'); go.firstChild.disabled = false; }   // or a second tap grows another
  });
  return [
    el('div', {}, ...rows, el('div', { className: 'line' }, 'Size', el('i'), radios({ group: 'size', label: 'Size', className: 'chips', value: SIZES.indexOf(size), pick(i) { size = SIZES[i]; }, options: SIZES.map((side) => ({ name: String(side) })) }))),
    said, go,
  ];
}

/** The garden as a file, or all of them. */
export function exportPage({ keep, storage, strip, mine, world }) {
  const gardens = openGardens(storage, keep, mine.style), all = gardens.list(), open = all.find((g) => g.open);
  async function save(text, name) {
    const file = new File([text], name, { type: 'application/json' });
    if (onPhone() && await share({ files: [file] }) !== 'missing') return;
    const { ok, message } = await download(name, file);
    strip.answer(ok ? 'Look in your downloads' : message ?? 'Not saved');
  }
  return [
    act('Save this garden', () => save(gardens.exportText(open.id), `${fileStem(world)}.kedi.json`)),
    ...all.length > 1 && keep.garden(mine.style).id !== null ? [act(`Save all ${all.length} gardens`, () => save(gardens.exportText(), exportName()), 'plain')] : [],
    note('Import brings it back, here or on another device.'),
  ];
}

/** Gardens from a file, beside the ones that are here. */
export function importPage({ keep, storage, mine }, desk) {
  const said = report(), field = el('input', { type: 'file', accept: '.json,application/json', hidden: true, async onchange() {
    const [file] = field.files, big = file && tooBig(file.name, file.size);
    if (!file || big) { said.textContent = big ?? ''; return; }
    const text = await file.text();
    field.value = '';                                  // the same file can be chosen again
    attempt(() => openGardens(storage, keep, mine.style).importText(text, file.name), said, ({ message }) => { said.textContent = message; });
  } });
  return [act('Choose a file', () => field.click()), field, said, button('Show my gardens', () => desk.run('worlds'), 'tag')];
}
