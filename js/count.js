// Five counts for the owner, and nothing else: GoatCounter, by one picture request each, without a script or a cookie.
// Loaded after the first frame. The parameters are described at https://www.goatcounter.com/help/pixel

import { QR, LINK } from './travel/record.js';

/** The owner's code at GoatCounter. Without one nothing is counted: switched off by the owner on 24 December 2026. With one, About says what is counted. */
export const CODE = '';
const HOST = 'postcardsfromkedi.com', EVENTS = ['arrive-qr', 'arrive-link', 'arrive-new', 'made', 'sent'];

/** @returns {(event: string) => void} each event counts once a page. Anything but the five is ignored, so no name or link can leave by mistake */
export function createCount({ code = CODE, host = globalThis.location?.hostname, refused = !!navigator.globalPrivacyControl, load = (src) => { Object.assign(new Image(), { referrerPolicy: 'no-referrer' }).src = src; } } = {}) {
  const open = new Set(code && host === HOST && !refused ? EVENTS : []);
  return (event) => {
    if (!open.delete(event)) return;
    try { load(`https://${code}.goatcounter.com/count?p=/${event}&e=true&rnd=${Math.floor(Math.random() * 1e9)}`); } catch { /* counting is never worth an error */ }
  };
}
export const count = createCount();

/** How somebody came. @param {ReturnType<import('./keep/arrive.js').arrive>} arrival @returns {string|null} null for a passport, and for who has been here before */
export const cameBy = ({ kind, owner, news, guests }) => ({ [QR]: 'arrive-qr', [LINK]: 'arrive-link' })[kind] ?? (owner || news || guests.length ? null : 'arrive-new');
