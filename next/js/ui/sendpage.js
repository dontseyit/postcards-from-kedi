// Send: the code large for a friend's camera, and the link.

import { linkFor } from '../travel/record.js';
import { markSent } from '../keep/mine.js';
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
