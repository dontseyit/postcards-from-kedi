// Clip: the last moment as a short film with the cat's code in it, to look at and to send. Loaded, with all that makes a
// film, when somebody asks for one.

import { clip } from '../render/clip.js';
import { shownName } from '../travel/record.js';
import { markSent } from '../keep/mine.js';
import { el, act, codeCanvas } from './kit.js';
import { fileOf, handOver, onPhone } from './sendpage.js';

const SAYS = { failed: 'The clip could not be made', held: 'Look in your downloads' };
let making = null, url = null;                           // the one that is being made; where the last one can be played from

async function make({ keep, mine, strip, world, day, moment, counted }, desk) {
  const { others, ...seen } = moment(), names = [mine.name, ...others.map((other) => shownName(other, mine))], who = [names.slice(0, -1).join(', '), names.at(-1)].filter(Boolean).join(' and ');
  let file;
  try { file = await fileOf(`clip-${mine.name}`, clip({ ...seen, others, world, cat: mine, day, code: codeCanvas(desk.own(), desk), site: desk.site })); } catch { strip.answer(SAYS.failed); return undefined; }
  markSent(keep, mine.id);                               // its code is about to leave: the next change makes a new version
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(file);
  const film = el('video', { muted: true, loop: true, playsInline: true, controls: true, autoplay: !matchMedia('(prefers-reduced-motion: reduce)').matches, 'aria-label': `A clip of ${who}`, src: url });
  async function send() { if (['shared', 'saved'].includes(await handOver(file, strip, SAYS))) counted('sent'); }
  return [el('div', { className: 'big' }, film), act(navigator.share && onPhone() ? 'Send clip' : 'Save clip', send)];
}

/** Asked for twice, it is made once. @param {object} app @param {ReturnType<import('./desk.js').createDesk>} desk @returns {Promise<Node[]|undefined>} undefined when it could not be made */
export const clipPage = (app, desk) => (making ??= make(app, desk).finally(() => { making = null; }));
