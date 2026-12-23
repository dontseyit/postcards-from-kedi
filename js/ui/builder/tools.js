// The builder's left rail (Paint B, Erase E, Fill F, the cat spots layer, Grid G) and everything the pointer does on
// the map: painting strokes (cells joined along a line between samples, one undo step per stroke), placing the cat
// and creatures, a big home as a 2×2 block (the hovered cell is its top-left), the hover readout, and dropping an
// element dragged from the library.

import { el } from '../sheet.js';
import { glyphSvg } from '../glyph.js';
import { lineCells } from '../../core/grid.js';
import { paintCell, eraseCell, fillAt, paintZone, fillZone, placeActor, zoneById, blockProblem } from '../../world/edit.js';

const TOOLS = [
  { id: 'paint', label: 'Paint', key: 'B' },
  { id: 'erase', label: 'Erase', key: 'E' },
  { id: 'fill', label: 'Fill', key: 'F' },
];

/** Would this tool change the cell? (So a stroke that changes nothing leaves no undo step.) */
function wouldChange(world, { tool, layer, brush, spot }, x, y) {
  const i = y * world.width + x;
  if (layer) return tool === 'erase' ? world.zoneMap[i] != null : world.zoneMap[i] !== spot;
  if (tool === 'erase') return world.map[i] != null || world.actors.some((a) => a.x === x && a.y === y);
  return !!world.byId.get(brush)?.actor || world.map[i] !== brush;
}

/**
 * @param {Object} b the builder context (state, app, set, toast)
 * @returns {{el:HTMLElement, refresh():void, detach():void, cellAt(cx:number, cy:number):{x:number,y:number}|null,
 *   drop(cx:number, cy:number, id:string):void}}
 */
export function createTools(b) {
  const { app } = b, canvas = document.querySelector('[data-world]'), coord = document.querySelector('[data-coord]');
  const btn = (id, label, key, glyph, toggle) => {
    const node = el('button', { type: 'button', class: 'tool', 'data-tip': `${label} · ${key}`, 'aria-keyshortcuts': key, 'aria-pressed': 'false', 'data-tool': id },
      el('span', { class: 'glyph glyph--tool', 'aria-hidden': 'true' }, glyphSvg(glyph)),
      el('span', { class: 'tool__key', 'aria-hidden': 'true', text: key }),
      el('span', { class: 'sr-only', text: label }));
    node.addEventListener('click', toggle);
    return node;
  };
  canvas.style.cursor = '';                                    /* the play view's cursor and tag don't belong here */
  document.querySelector('[data-world-tag]').hidden = true;
  const toolBtns = TOOLS.map((t) => btn(t.id, t.label, t.key, t.id, () => b.set({ tool: t.id })));
  const layerBtn = btn('spots', 'Cat spots layer', 'S', 'spots', () => b.setLayer(!b.state.layer));
  const gridBtn = btn('grid', 'Grid', 'G', 'grid', () => b.set({ grid: !b.state.grid }));
  const bar = el('span', { class: 'tools__bar', 'aria-hidden': 'true' });
  const root = el('nav', { class: 'b-rail', 'aria-label': 'Map tools' },
    el('div', { class: 'tools b-rail__tools' }, toolBtns, bar),
    el('span', { class: 'b-rail__rule', 'aria-hidden': 'true' }),
    el('div', { class: 'b-rail__toggles' }, layerBtn, gridBtn));

  /* ---------- where the pointer is ---------- */

  function cellAt(cx, cy) {
    const w = app.world, p = app.renderer.cellAt(cx, cy), x = Math.floor(p.x), y = Math.floor(p.y);
    return x >= 0 && y >= 0 && x < w.width && y < w.height ? { x, y } : null;
  }
  function readout(c) {
    if (!c) { coord.textContent = 'X -- · Y --'; return; }
    const w = app.world, pad = (v) => String(v).padStart(2, '0'), i = c.y * w.width + c.x;
    const actor = w.actors.find((a) => a.x === c.x && a.y === c.y);
    const thing = w.byId.get(actor?.sprite) || w.byId.get(w.map[i]);
    const spot = zoneById(w, w.zoneMap[i]);
    coord.textContent = [`X ${pad(c.x)}`, `Y ${pad(c.y)}`, thing?.name, spot?.name].filter(Boolean).join(' · ');
  }

  /* ---------- strokes ---------- */

  let stroke = null;
  /** The element the pointer paints with (null for erasing and the cat spots layer), for the 2×2 hover of a big home. */
  const painting = () => (!b.state.layer && b.state.tool !== 'erase' ? b.state.brush : null);
  /** Can a big home go here? Says why not, once a stroke. */
  function fits(w, id, x, y, engine, said) {
    const why = blockProblem(w, x, y, id, engine);
    if (why && !said.told) { said.told = true; b.toast(why); }
    return why === null;
  }
  function apply(x, y) {
    const w = app.world, s = b.state;
    if (!wouldChange(w, s, x, y) || (painting() && !fits(w, s.brush, x, y, stroke.engine, stroke))) return;
    if (!stroke.pushed) { app.history.push(w); stroke.pushed = true; }
    if (s.layer) {
      if (s.tool === 'fill') fillZone(w, x, y, s.spot);
      else paintZone(w, x, y, s.tool === 'erase' ? null : s.spot);
    } else if (s.tool === 'erase') eraseCell(w, x, y);
    else if (s.tool === 'fill') fillAt(w, x, y, s.brush, stroke.engine);
    else paintCell(w, x, y, s.brush, stroke.engine);
  }
  /** Can the current tool act at all? Says why not. */
  function ready() {
    const s = b.state;
    if (s.layer && s.tool !== 'erase' && !zoneById(app.world, s.spot)) { b.toast('Pick a cat spot in Spots first.'); b.showTab('spots'); return false; }
    if (!s.layer && s.tool !== 'erase' && !app.world.byId.get(s.brush)) { b.toast('Pick an element in the library first.'); b.showTab('library'); return false; }
    return true;
  }

  const on = (type, fn) => { canvas.addEventListener(type, fn); return () => canvas.removeEventListener(type, fn); };
  const offs = [
    on('pointerdown', (e) => {
      if (e.button > 0) return;
      const c = cellAt(e.clientX, e.clientY);
      if (!c || !ready()) return;
      canvas.setPointerCapture(e.pointerId);
      stroke = { id: e.pointerId, last: c, pushed: false, engine: {} };
      apply(c.x, c.y);
      if (b.state.tool === 'fill') stroke.last = null;          /* a fill is one click, never a drag */
      b.hover(c, painting());
    }),
    on('pointermove', (e) => {
      const c = cellAt(e.clientX, e.clientY);
      b.hover(c, painting()); readout(c);
      if (!stroke || stroke.id !== e.pointerId || !stroke.last || !c) return;
      lineCells(stroke.last.x, stroke.last.y, c.x, c.y).slice(1).forEach(([x, y]) => apply(x, y));
      stroke.last = c;
    }),
    on('pointerup', (e) => end(e)),
    on('pointercancel', (e) => end(e)),
    on('pointerleave', (e) => { if (!stroke || stroke.id !== e.pointerId) { b.hover(null); readout(null); } }),
  ];
  function end(e) {
    if (!stroke || stroke.id !== e.pointerId) return;
    const pushed = stroke.pushed; stroke = null;
    if (pushed) app.changed();
  }

  /** Drop an element dragged from the library on the map: paints one cell, or places the cat or a creature. */
  function drop(cx, cy, id) {
    const c = cellAt(cx, cy), w = app.world, s = w.byId.get(id);
    if (!c || !s) return;
    if (!fits(w, id, c.x, c.y, {}, {})) { readout(c); return; }
    const changed = s.actor ? true : w.map[c.y * w.width + c.x] !== id;
    if (changed) app.edit((world) => (s.actor ? placeActor(world, c.x, c.y, id) : paintCell(world, c.x, c.y, id)));
    readout(c);
  }

  return {
    el: root, cellAt, drop,
    refresh() {
      const s = b.state;
      toolBtns.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.tool === s.tool)));
      layerBtn.setAttribute('aria-pressed', String(s.layer));
      gridBtn.setAttribute('aria-pressed', String(s.grid));
      const on = toolBtns.find((t) => t.dataset.tool === s.tool);
      bar.style.transform = `translateY(${on.offsetTop}px)`;
    },
    detach() { offs.forEach((off) => off()); readout(null); },
  };
}
