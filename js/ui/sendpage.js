// Send: the code large for a friend's camera, the link, and a picture or a clip of the last meeting. Save: the passport, a picture that brings the cat back.

import { download } from '../core/download.js';
import { linkFor, PASSPORT } from '../travel/record.js';
import { picture } from '../render/picture.js';
import { markSent, markSaved } from '../keep/mine.js';
import { el, act, codeCanvas } from './kit.js';

/** Open the phone's share sheet. @returns {Promise<'shared'|'cancelled'|'missing'>} missing: there is none, or it refused */
export async function share(data, nav = navigator) {
  if (!nav.share || nav.canShare?.(data) === false) return 'missing';
  try { await nav.share(data); return 'shared'; } catch (err) { return ['AbortError', 'InvalidStateError'].includes(err.name) ? 'cancelled' : 'missing'; }   // the second: tapped twice, it is open already
}

export const onPhone = () => matchMedia('(pointer: coarse)').matches;

/** Whether this browser may be able to make a clip. */
export const canClip = () => typeof VideoEncoder === 'function';

/** A picture or a clip with a name. Nothing is said about one that can't be made until it is asked for. @param {Promise<Blob>} making */
export function fileOf(name, making) {
  const file = making.then((blob) => new File([blob], `${name.replace(/[\\/:*?"<>|]/g, '')}.${blob.type.split('/')[1]}`, { type: blob.type }));
  file.catch(() => {});
  return file;
}

const PICTURE = { failed: 'The picture could not be made', held: 'Not saved? Hold the picture' };
/**
 * A file leaves the page, by a phone's share sheet or as a download, and the strip says so.
 * @param {File|Promise<File>} made @param {{failed: string, held: string}} says when there is none; and when a phone may not have kept it
 * @returns {Promise<'shared'|'cancelled'|'saved'|'unsure'>} unsure: a phone's download, which an app's own browser may drop
 */
export async function handOver(made, strip, { failed, held } = PICTURE) {
  const file = await Promise.resolve(made).catch(() => null);
  if (!file) { strip.answer(failed); return 'unsure'; }
  const sheet = onPhone() ? await share({ files: [file] }) : 'missing';
  if (sheet !== 'missing') return sheet;
  const { ok, message } = await download(file.name, file);   // ok: it was tried. No page hears whether a file arrived
  if (ok) strip.answer(onPhone() ? held : 'Look in your downloads'); else if (message) strip.answer(message);
  return ok && !onPhone() ? 'saved' : 'unsure';
}

/** @param {object} app @param {ReturnType<import('./desk.js').createDesk>} desk */
export function sendPage({ keep, mine, strip, sim, world, day, moment, counted }, desk) {
  const own = desk.own(), url = linkFor(mine, desk.site), canShare = !!navigator.share, code = codeCanvas(own, desk);
  markSent(keep, mine.id);                             // the next change makes a new version
  const field = el('input', { className: 'link', value: url, readOnly: true, hidden: true, 'aria-label': 'The link' }), big = el('div', { className: 'big' }, code);
  async function copy() {
    try { await navigator.clipboard.writeText(url); strip.answer('Copied'); counted('sent'); } catch {   // refused, or missing: browsers keep it for https
      field.hidden = false; field.focus(); field.select(); strip.answer('Copy it from here');
    }
  }
  /* made as soon as the page is seen: a share sheet opens only right after a tap. And once more when the meeting is at its height, or a kitten has joined them */
  const make = () => fileOf(`postcard-${mine.name}`, new Promise((seen) => { setTimeout(seen, 50); }).then(() => picture({ ...moment(), world, cat: mine, day, code, site: desk.site })));
  let file = make();
  for (const what of ['moment', 'family']) sim.on(what, () => { if (big.isConnected) file = make(); });
  async function sendPicture() {
    const end = await handOver(file, strip);
    if (end === 'shared' || end === 'saved') counted('sent');
    if (end !== 'unsure') return;
    const made = await file.catch(() => null);
    if (made) big.replaceChildren(el('img', { src: URL.createObjectURL(made), alt: `${mine.name}, and its code` }));   // to hold a finger on
  }
  const sendLink = act('Send link', async () => { const end = await share({ url }); if (end === 'shared') counted('sent'); else if (end === 'missing') copy(); });
  const asPicture = act(canShare && onPhone() ? 'Send picture' : 'Save picture', sendPicture, 'plain'), asClip = canClip() ? [act('Make a clip', () => desk.run('clip'), 'plain')] : [];
  return [
    el('p', { className: 'lead', textContent: `Ask a friend to scan this. ${mine.name} walks into their garden, and stays in yours too.` }),
    big,
    el('div', { className: 'sends' }, ...canShare ? [sendLink, asPicture, ...asClip, act('Copy link', copy, 'plain')] : [act('Copy link', copy), asPicture, ...asClip]),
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
  const card = el('img', { className: 'card', alt: `The passport of ${mine.name}` });   // a picture, so holding a finger on it saves it too
  const file = fileOf(`passport-${mine.name}`, passport(desk.own(), desk.site));
  file.then((made) => { card.src = URL.createObjectURL(made); }, () => {});
  async function save() {
    const end = await handOver(file, strip);
    if (end === 'shared') strip.answer('Saved');
    if (end === 'shared' || end === 'saved') markSaved(keep, mine.id);
  }
  return [card, act('Save picture', save), el('p', { className: 'note', textContent: `Scan it to bring ${mine.name} back on any phone.` })];
}
