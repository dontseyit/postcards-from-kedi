// Send: the code large for a friend's camera, and the link. Save: the passport, a picture that brings the cat back.

import { download } from '../../../js/core/download.js';
import { linkFor, PASSPORT } from '../travel/record.js';
import { markSent, markSaved } from '../keep/mine.js';
import { el, act, codeCanvas } from './kit.js';

/** Open the phone's share sheet. @returns {Promise<'shared'|'cancelled'|'missing'>} missing: there is none, or it refused */
export async function share(data, nav = navigator) {
  if (!nav.share || nav.canShare?.(data) === false) return 'missing';
  try { await nav.share(data); return 'shared'; } catch (err) { return err.name === 'AbortError' ? 'cancelled' : 'missing'; }
}

/** @param {object} app @param {ReturnType<import('./desk.js').createDesk>} desk */
export function sendPage({ keep, mine, strip }, desk) {
  const own = desk.own(), url = linkFor(mine, desk.site), canShare = !!navigator.share;
  markSent(keep, mine.id);                             // the next change makes a new version
  const field = el('input', { className: 'link', value: url, readOnly: true, hidden: true, 'aria-label': 'The link' });
  async function copy() {
    try { await navigator.clipboard.writeText(url); strip.answer('Copied'); } catch {   // refused, or missing: browsers keep it for https
      field.hidden = false; field.focus(); field.select(); strip.answer('Copy it from here');
    }
  }
  const sendLink = act('Send link', async () => { if (await share({ url }) === 'missing') copy(); });
  return [
    el('div', { className: 'big' }, codeCanvas(own, desk)),
    canShare ? el('div', { className: 'two' }, sendLink, act('Copy link', copy, 'plain')) : act('Copy link', copy),
    field,
  ];
}

const EDGE = 72, INK = '#1d1d1b', PAPER = '#fbfbf8';                  // a black card: every other picture of a code is light

/** The passport as a picture. Its code is drawn at exactly 2 pixels for each of its own, so the card is as wide as that asks. @returns {Promise<Blob>} */
async function passport(own, site) {
  const code = codeCanvas(own, { site, kind: PASSPORT }), width = code.width + 2 * EDGE, { name } = own.cat;
  await Promise.all([document.fonts.load('900 96px Doto', name), document.fonts.load('400 34px "DM Mono"')]).catch(() => {});   // the next best font will do
  const card = el('canvas', { width, height: code.height + 394 }), g = card.getContext('2d'), right = width - EDGE, end = 190 + code.height;
  g.fillStyle = INK; g.fillRect(0, 0, card.width, card.height); g.fillStyle = PAPER;
  g.font = '400 34px "DM Mono", monospace'; g.textAlign = 'right'; g.fillText('Passport', right, 136); g.textAlign = 'left';
  g.fillText('Keep this one to yourself.', EDGE, end + 80); g.fillText(new URL(site).host, EDGE, end + 130);
  const room = right - EDGE - g.measureText('Passport').width - 40;
  g.font = '900 96px Doto, "DM Mono", monospace'; g.fillText(name, EDGE, 140, room);
  g.drawImage(code, EDGE, 190);
  return new Promise((done, fail) => { card.toBlob((blob) => (blob ? done(blob) : fail(new Error('The passport could not be drawn.'))), 'image/png'); });
}

/** @param {object} app @param {ReturnType<import('./desk.js').createDesk>} desk */
export function savePage({ keep, mine, strip }, desk) {
  const picture = el('img', { className: 'card', alt: `The passport of ${mine.name}` });   // a picture, so holding a finger on it saves it too
  const file = passport(desk.own(), desk.site).then((blob) => {
    picture.src = URL.createObjectURL(blob);
    return new File([blob], `passport-${mine.name.replace(/[\\/:*?"<>|]/g, '')}.png`, { type: 'image/png' });
  });
  const saved = (text) => { markSaved(keep, mine.id); strip.answer(text); };
  async function save() {
    const data = { files: [await file] }, touch = matchMedia('(pointer: coarse)').matches, sheet = touch ? await share(data) : 'missing';
    if (sheet === 'shared') saved('Saved');
    if (sheet !== 'missing') return;
    const { ok, message } = await download(data.files[0].name, data.files[0]);   // ok: it was tried. No page hears whether a file arrived
    if (!ok) { if (message) strip.answer(message); } else if (touch) strip.answer('Not saved? Hold the picture');   // an app's own browser may drop it
    else saved('Look in your downloads');
  }
  return [picture, act('Save picture', save), el('p', { className: 'note', textContent: `Scan it to bring ${mine.name} back on any phone.` })];
}
