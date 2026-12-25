// Draw: the cat on an easel, and what can be changed about its look in five parts, one at a time. Every change is saved at
// once and shows in the garden.

import { COLOURS, PATTERNS, PARTS, ACCESSORIES } from '../travel/tables.js';
import { catKeys, catHex, partAt } from '../travel/look.js';
import { el, button, drawn, radios } from './kit.js';

const TABS = ['Parts', 'Colours', 'Pattern', 'Mark', 'Wear'];
const FOUR = ['coat', 'markings', 'light', 'outline'];                 // in the order of a mark's colours
const PLACES = ['Flank', 'Chest', 'Forehead', 'Back'], SIDE = 6;       // where a mark can be, and its pixels in a row
const ROWS = ['Warm grey', 'Cool grey', 'Brown', 'Ginger', 'Cream', 'Red and gold', 'Green', 'Blue'];   // of COLOURS
const EMPTY = '0'.repeat(SIDE * SIDE);
const ART = 16, CELL = 14, EASEL = ART * CELL + 1;                     // pixels of the cat, CSS pixels for each, and the lines between them
/** leftEar → Left ear */
const asName = (key) => { const text = key.replace(/([A-Z])/g, ' $1').toLowerCase(); return text[0].toUpperCase() + text.slice(1); };

/** What each change replaced, the newest first out. Entries are copies. */
export function createUndo(limit = 50) {
  const steps = [];
  return {
    push(had) { steps.push(structuredClone(had)); if (steps.length > limit) steps.shift(); },
    pop: () => steps.pop() ?? null,
    get size() { return steps.length; },
  };
}

/** The cat, large, on lines like graph paper, with one part framed in red. */
function paint(canvas, cat, part) {
  const g = canvas.getContext('2d'), sharp = canvas.width / EASEL, keys = catKeys(cat, 'sit'), hex = catHex(cat);
  const red = getComputedStyle(document.documentElement).getPropertyValue('--red'), box = (colour, x, y, w, h) => { g.fillStyle = colour; g.fillRect(x, y, w, h); };
  g.setTransform(sharp, 0, 0, sharp, 0, 0); g.clearRect(0, 0, EASEL, EASEL);
  keys.forEach((k, i) => { if (k) box(hex[k], (i % ART) * CELL, Math.floor(i / ART) * CELL, CELL, CELL); });
  for (let i = 0; i <= ART; i++) { box('rgba(29, 29, 27, .1)', i * CELL, 0, 1, EASEL); box('rgba(29, 29, 27, .1)', 0, i * CELL, EASEL, 1); }
  if (part < 0) return;
  const inside = (x, y) => partAt(x, y, false) === part;
  for (let y = 0; y < ART; y++) for (let x = 0; x < ART; x++) if (inside(x, y)) {
    const left = x * CELL - 1, top = y * CELL - 1, long = CELL + 2;
    if (!inside(x - 1, y)) box(red, left, top, 2, long);
    if (!inside(x + 1, y)) box(red, left + CELL, top, 2, long);
    if (!inside(x, y - 1)) box(red, left, top, long, 2);
    if (!inside(x, y + 1)) box(red, left, top + CELL, long, 2);
  }
}

/** @param {object} app @param {ReturnType<import('./desk.js').createDesk>} desk @param {(set: (patch: object) => void) => Node[]} [head] what stands above the easel; its changes can be undone too */
export function drawPage({ mine }, desk, head = () => []) {
  desk.own();
  const { undo } = desk;
  let tab = 0, part = PARTS.indexOf('tail'), field = 0;                  // what is open: a tab, a part of the body, one of the FOUR
  let mark = mine.mark ?? { pixels: EMPTY, colour: 1, place: 0 };   // also while it is empty, when the cat has none

  const easel = el('canvas', { className: 'easel', width: EASEL * 2, height: EASEL * 2, role: 'img', 'aria-label': 'Your cat. Tap a part to colour it', onclick(e) {
    const r = easel.getBoundingClientRect(), at = (v, from, size) => Math.floor((v - from) / size * EASEL / CELL), found = partAt(at(e.clientX, r.left, r.width), at(e.clientY, r.top, r.height));
    if (found >= 0) { part = found; tab = 0; tabs.querySelectorAll('input')[0].checked = true; render(); }
  } });
  const back = button('Undo', () => { const had = undo.pop(); if (had && !desk.edit(had)) undo.push(had); asStored(); }, 'undo');
  const tabs = radios({ group: 'tab', label: 'What to draw', options: TABS.map((name) => ({ name })), value: tab, pick: (i) => { tab = i; render(); }, className: 'tabs' });
  const panel = el('div', { className: 'panel' });

  /** Read the cat again. Before every change that builds on what is there: another tab may have drawn on it. */
  function read() { desk.own(); mark = mine.mark ?? { ...mark, pixels: EMPTY }; }
  function asStored() { read(); render(); }
  function set(patch) {
    desk.own();
    const had = Object.fromEntries(Object.keys(patch).map((key) => [key, mine[key]]));
    if (desk.edit(patch)) undo.push(had);
    asStored();
  }

  /* ---------- what each tab holds ---------- */

  const dot = (colour) => el('span', { className: 'dot', style: `--c: ${COLOURS[colour]}` });
  const four = (count, named) => FOUR.slice(0, count).map((key) => ({ name: asName(key), looks: [dot(mine[key]), ...(named ? [el('span', { textContent: asName(key) })] : [])] }));
  const palette = (label, value, pick) => radios({ group: 'colour', label, value, pick, className: 'palette', options: COLOURS.map((hex, i) => ({ name: `${ROWS[i >> 3]} ${(i & 7) + 1}`, looks: [], style: `--c: ${hex}` })) });
  const cats = (label, list, key) => radios({ group: key, label, value: mine[key], pick: (i) => set({ [key]: i }), className: 'thumbs', options: list.map((name, i) => ({ name: asName(name), looks: [drawn({ ...mine, mark: null, accessory: 0, [key]: i })] })) });

  const PANELS = [
    () => {
      const which = el('select', { 'aria-label': 'Part', onchange() { part = which.selectedIndex; render(); } }, ...PARTS.map((name) => new Option(asName(name))));
      which.selectedIndex = part;
      return [el('div', { className: 'row' }, which, radios({
        group: 'part', label: `Colour of the ${asName(PARTS[part]).toLowerCase()}`, options: [{ name: 'Pattern' }, ...four(3)], value: mine.parts[part],
        pick: (i) => { read(); set({ parts: mine.parts.map((v, at) => (at === part ? i : v)) }); }, className: 'chips',
      }))];
    },
    () => [
      radios({ group: 'field', label: 'Which colour', options: four(4, true), value: field, pick: (i) => { field = i; render(); }, className: 'chips named' }),
      palette(asName(FOUR[field]), mine[FOUR[field]], (i) => set({ [FOUR[field]]: i })),
    ],
    () => [cats('Pattern', PATTERNS, 'pattern')],
    () => [el('div', { className: 'mark' }, pad(), el('div', { className: 'stack' },
      radios({ group: 'ink', label: 'Colour of the mark', options: four(4), value: mark.colour, pick: (i) => setMark({ colour: i }), className: 'chips' }),
      radios({ group: 'place', label: 'Place of the mark', options: PLACES.map((name) => ({ name })), value: mark.place, pick: (i) => setMark({ place: i }), className: 'chips places' }),
      button('Clear', () => setMark({ pixels: EMPTY }), 'undo')))],
    () => [cats('Wear', ACCESSORIES, 'accessory'), palette('Colour of what it wears', mine.accessoryColour, (i) => set({ accessoryColour: i }))],
  ];

  /* ---------- the mark ---------- */

  const stored = (m) => (m.pixels.includes('1') ? m : null);           // an empty mark is no mark
  function setMark(patch) {
    read(); mark = { ...mark, ...patch };
    if (stored(mark) || mine.mark) set({ mark: stored(mark) }); else render();
  }

  /** 36 checkboxes. Dragging paints with what the first one became, and the whole drag is one step of undo. */
  function pad() {
    let ink = null, from = null;                                       // while a finger is down: what it paints, and where it was
    const stop = () => { ink = null; }, withPixel = (i, on) => mark.pixels.slice(0, i) + (on ? '1' : '0') + mark.pixels.slice(i + 1);
    const boxes = Array.from(mark.pixels, (on, i) => el('input', {
      type: 'checkbox', checked: on === '1', 'aria-label': `Row ${Math.floor(i / SIDE) + 1}, column ${i % SIDE + 1}`, onchange: (e) => { read(); setMark({ pixels: withPixel(i, e.target.checked) }); },   // by keyboard
    }));
    function draw(x, y) {
      const box = document.elementFromPoint(x, y);
      if (ink === null || !boxes.includes(box) || box.checked === ink) return;
      box.checked = ink; mark = { ...mark, pixels: withPixel(boxes.indexOf(box), ink) };
      if (desk.edit({ mark: stored(mark) })) show(); else { stop(); asStored(); }
    }
    return el('div', {
      className: 'pad', role: 'group', 'aria-label': 'The mark', style: `--on: ${COLOURS[mine[FOUR[mark.colour]]]}; --off: ${COLOURS[mine.coat]}`,
      onpointerdown(e) {
        if (!boxes.includes(e.target) || !e.isPrimary || e.button) return;
        read(); boxes.forEach((b, i) => { b.checked = mark.pixels[i] === '1'; });
        const had = { mark: mine.mark };
        ink = !e.target.checked; from = [e.clientX, e.clientY];
        draw(...from);
        if (ink !== null) { undo.push(had); show(); }
      },
      onpointermove(e) {
        if (!e.buttons) stop();                                         // a mouse let go outside the pad
        if (ink === null) return;
        const [x, y] = from, far = Math.ceil(Math.hypot(e.clientX - x, e.clientY - y) / 8);   // a quick finger jumps over pixels
        for (let k = 1; k <= far; k++) draw(x + (e.clientX - x) * k / far, y + (e.clientY - y) * k / far);
        from = [e.clientX, e.clientY];
      },
      onpointerup: stop, onpointercancel: stop,
      onclick(e) { if (e.detail) e.preventDefault(); },                 // a finger has painted already; the space bar still toggles
    }, ...boxes);
  }

  /* ---------- drawing the page ---------- */

  function show() { paint(easel, mine, tab === 0 ? part : -1); back.disabled = !undo.size; }
  function render() {
    const held = panel.contains(document.activeElement) && document.activeElement, at = held && [...panel.querySelectorAll('input, select, button')].indexOf(held);
    panel.replaceChildren(...PANELS[tab]());
    if (held) (held.type === 'radio' ? panel.querySelector(`[name=${held.name}]:checked`) : panel.querySelectorAll('input, select, button')[at])?.focus({ preventScroll: true });
    show();
  }
  render();
  return [...head(set), el('div', { className: 'draw' }, easel, el('div', { className: 'side' }, tabs, back)), panel];
}
