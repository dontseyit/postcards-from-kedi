// What happens on a word, typed or tapped. Loaded after the first frame, with everything the pages need.

import { pack } from '../travel/record.js';
import { newOwn } from '../keep/store.js';
import { change, markOffered, offerPassport } from '../keep/mine.js';
import { todayBlocks, firstSteps } from './todaypage.js';
import { catPage } from './catpage.js';
import { familyOf, familyPage } from './familypage.js';
import { drawPage, createUndo } from './drawpage.js';
import { sendPage, savePage, canClip } from './sendpage.js';
import { quoted } from './kit.js';
import { catsPage, visitorsPage, bringPage, forgetPage, aboutPage, helpPage } from './lists.js';

const NO_ROOM = 'There is no room for it', NOT_LOADED = 'Could not load this. Try again later';
/** The pages about the garden, with all that can change a world: most visits don't need them. */
const late = (page) => (...all) => import('./gardenpages.js').then((pages) => pages[page](...all));
const piecePage = (...all) => import('./piecepage.js').then((page) => page.piecePage(...all));
/** What a newcomer sees: the welcome, and then two steps that are no words, for they come one after the other. */
const start = (page) => (...all) => import('./startpages.js').then((pages) => pages[page](...all));
/** Pages that lie in the middle, with a title of their own. Somebody without a cat has no name and no words to keep in sight, so bringing one is one too. */
const STEPS = { look: start('lookPage'), nature: start('naturePage') };
const SHEETS = { welcome: ['Postcards from Kedi'], look: ['Make your cat', '1 of 2'], nature: ['Make your cat', '2 of 2'] }, BRING = ['Bring your cat'];
/** It takes a moment, so it says so; the page that is open stays until the clip is there. */
async function clipPage(app, desk) {
  if (!canClip()) { app.strip.answer("This browser can't make clips"); return undefined; }
  app.strip.answer('Making the clip', true);
  return (await import('./clippage.js')).clipPage(app, desk);
}

/**
 * Every word and the page it opens. A page is made anew each time: (app, desk, what followed the word) → its nodes, or a promise of them, or null to show the log. A promise of undefined changes nothing.
 * @type {Record<string, (app: object, desk: ReturnType<typeof createDesk>, rest: string) => Node[]|Promise<Node[]>|null>}
 */
export const WORDS = {
  today: () => null,
  build: late('buildPage'),
  map: late('mapPage'),
  cat: catPage,
  family: familyPage,
  draw: (app, desk, rest) => (rest ? piecePage(app, desk, rest) : drawPage(app, desk)),
  colours: (app, desk) => piecePage(app, desk, '', 'Colours'),
  send: sendPage,
  clip: clipPage,
  cats: catsPage,
  visitors: visitorsPage,
  worlds: late('worldsPage'),
  grow: late('growPage'),
  export: late('exportPage'),
  import: late('importPage'),
  save: savePage,
  bring: bringPage,
  'forget everything': forgetPage,
  about: aboutPage,
  welcome: start('welcomePage'),
  help(app, desk) { const { clip, ...rest } = WORDS; return helpPage({ ...ACTS, ...rest, ...canClip() && { clip } })(app, desk); },
};

/** What happens in the garden on a word, and the answer to it: (app) → text. No page opens, and an open one closes: the garden is what there is to see. */
export const ACTS = {
  feed: ({ sim }) => ({ here: 'Here is a fish', already: 'There is a fish already', nowhere: NO_ROOM })[sim.feed()],
  play: ({ sim }) => ({ here: 'Here is the yarn', already: 'The yarn is there already', nowhere: NO_ROOM })[sim.play()],
  call: ({ sim }) => ({ yes: 'Coming', no: 'Not now', busy: 'Busy' })[sim.call()],
  stroke: ({ sim }) => ({ yes: 'Purring', no: 'Not now', busy: 'Busy' })[sim.stroke()],
  tidy({ sim }) { sim.tidy(); return 'Everything is in its place'; },
  'zoom in': ({ zoomBy }) => (zoomBy(1) ? 'Closer' : 'No closer than this'),
  'zoom out': ({ zoomBy }) => (zoomBy(-1) ? 'Further away' : 'No further than this'),
  pause({ sim, strip, buttons }) {
    sim.pause(true);
    strip.actions([{ label: 'Go on', fn() { sim.pause(false); buttons(); } }]);
    return 'Paused';
  },
};

/** What was typed, as a word of ours and what follows it. @returns {{word:string|null, rest:string}} */
export function parse(text) {
  const typed = text.trim().toLowerCase().replace(/\s+/g, ' ');
  const word = [...Object.keys(ACTS), ...Object.keys(WORDS)].find((w) => typed === w || typed.startsWith(`${w} `)) ?? null;
  return { word, rest: word ? typed.slice(word.length + 1) : typed };
}

export const noWord = (text) => `No word ${quoted(text)}. Try help`;

/** Shows pages, also those that come later, as long as no other was asked for meanwhile. @param {(nodes: Node[]|null, word: string) => void} show @param {(why: string) => void} fail */
export function lateShow(show, fail) {
  let turn = 0;
  return (page, word) => {
    const mine = ++turn;
    if (page instanceof Promise) page.then((nodes) => { if (mine === turn && nodes !== undefined) show(nodes, word); }, () => { if (mine === turn) fail(NOT_LOADED); }); else show(page, word);
  };
}

/**
 * @param {{keep, storage, strip, sim, scene, clock: () => number, garden: ReturnType<import('../keep/store.js').createKeep>['garden'], world: object, mine: import('../travel/record.js').Cat, day: number, changed: () => void, sending: () => void, buttons: () => void, hold: (page: Node, tap?: (x: number, y: number) => void) => void, zoomBy: (step: 1|-1) => boolean, moment: () => {state: object, others: import('../travel/record.js').Cat[], date: Date, reel: object[]}, counted: (event: string) => void, alone: boolean, make: () => void}} app
 *   changed: call it when mine has new values, or the garden. sending: call it when Send opens. buttons: shows again those that are due under the log. hold: for a page that needs the garden: until it closes a drag moves the view, and a tap is for the page. moment: the height of the last meeting, or else the garden as it is, and in reel the seconds around it. counted: for the owner's counts. alone: the welcome came by itself. make: the cat in the garden becomes mine
 */
export function createDesk(app) {
  const { keep, strip, mine, day } = app;
  const take = (stored, cat = mine) => { if (pack(stored) !== pack(cat)) { Object.assign(cat, stored); app.changed(); } };
  const show = lateShow((nodes, word) => { strip.show(nodes, word, nodes && (SHEETS[word] ?? (word === 'bring' && !keep.me().cats.length ? BRING : null))); if (!nodes) today.renew(); }, strip.answer);
  let offered = null;                                  // that button
  /** Under the log, when no other button is there: a passport for a cat worth keeping that has none. Not before the first steps are done. */
  function offer() {
    const there = offered?.isConnected;
    if (app.sim.paused || (!there && !strip.free()) || firstSteps(app).length) return;
    if (offerPassport(desk.own(), day)) { offered = strip.actions([{ label: `Save a passport for ${mine.name}`, fn: () => desk.run('save'), quiet: true }]); markOffered(keep, mine.id, day); }
    else if (there) strip.actions([]);
  }
  const desk = {
    /** Where codes and links lead: the copy of the game this page came from. */
    site: `${location.origin}/`,
    undo: createUndo(),
    /** What was built and drawn in the garden, with what, and the piece that is drawn: its id. */
    built: createUndo(), good: null, piece: null,
    drawPiece(id) { desk.piece = id; show(piecePage(app, desk, ''), 'draw'); },
    family(cat) { show(familyOf(app, desk, cat), 'family'); },
    /** @param {'look'|'nature'} name */
    step(name) { show(STEPS[name](app, desk), name); },
    run(text) {
      const { word, rest } = parse(text);
      if (ACTS[word]) { desk.run('today'); strip.answer(ACTS[word](app)); }
      else if (word) { if (word === 'send') app.sending(); show(WORDS[word](app, desk, rest), word); if (word === 'today') offer(); }
      else if (text.trim()) strip.answer(noWord(text));
    },
    /** My cat as it is stored now: another tab may have changed it. @returns {import('../keep/store.js').Own} */
    own() {
      const own = keep.me().cats.find((o) => o.cat.id === mine.id);
      if (own) take(own.cat);
      return own ?? newOwn(mine);
    },
    /** Change my cat, or another one of mine, in storage, on the strip and in the garden. @returns {boolean} false when it was not saved; the answer says so */
    edit(patch, cat = mine) {
      const own = change(keep, cat.id, patch);
      if (own) take(own.cat, cat); else strip.answer('This change was not saved');
      return !!own;
    },
  };
  const today = todayBlocks(app, desk.run);
  strip.today(today.nodes);
  offer();
  return desk;
}
