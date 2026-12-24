// The pages about the garden: all of them, out as a file, and in again. Loaded when one is opened, with the old editor.

import { exportName, fileStem } from '../../../js/world/format.js';
import { tooBig } from '../../../js/world/store.js';
import { download } from '../../../js/core/download.js';
import { openGardens } from '../keep/garden.js';
import { el, act, button } from './kit.js';
import { again, note } from './lists.js';
import { share, onPhone } from './sendpage.js';

const KINDS = ['Garden', 'Bog', 'Shore'];
/** A line for what went wrong, or right: too long for the prompt's. */
const report = () => el('p', { className: 'note', role: 'status' });
/** Change what is stored. It throws a sentence when that doesn't work. */
function attempt(change, said, then) { try { then(change()); } catch (err) { said.textContent = err.message; } }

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
    el('div', {}, note('New garden'), el('div', { className: 'tags' }, ...KINDS.map((kind, i) => button(kind, () => start(() => gardens.grow(i) !== null))))),
    el('div', { className: 'tags' }, button('Export', () => desk.run('export')), button('Import', () => desk.run('import'))),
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
