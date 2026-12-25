// The picture people send: the garden at the height of a meeting, and on a torn strip of paper below it the cat's name and
// its code. 1080 × 1350 is the tallest that picture feeds show whole.

import { createScene } from './scene.js';
import { shownName } from '../travel/record.js';

const W = 1080, H = 1350, EDGE = 72, GAP = 48, TOOTH = 12, DPR = 3;
const INK = '#1d1d1b', SOFT = '#5e5e58', PAPER = '#fbfbf8';
const NAME = '900 96px Doto, "DM Mono", monospace', TEXT = '400 30px "DM Mono", monospace', SMALL = '400 26px "DM Mono", monospace';
const TILE = { arrival: 144, home: 96 };                 // pixels per tile in this picture, for each zoom of the scene

/** The closest view that holds these cats with a little air around them, or none. */
function zoomFor(cats, height) {
  const long = (axis) => Math.max(...cats.map((c) => c[axis])) - Math.min(...cats.map((c) => c[axis]));
  return cats.length > 1 ? Object.keys(TILE).find((zoom) => (long('x') + 1.5) * TILE[zoom] <= W && (long('y') + 2.5) * TILE[zoom] <= height) ?? null : null;
}

/**
 * The card with its paper, and the garden above it as it is in any moment.
 * @typedef {{world:object, state:object, cat:import('../travel/record.js').Cat, others:import('../travel/record.js').Cat[], day:number, date:Date, code:HTMLCanvasElement, site:string}} Postcard
 *   state: one from the sim, with everybody it is about; it decides the view. others: the cats it is with. code: from codeCanvas(), 2 pixels for each of its own; here it takes exactly one, the size it was drawn at
 * @param {Postcard} o
 * @returns {Promise<{canvas: HTMLCanvasElement, show(state: object, dt: number): void}>} dt: seconds since the moment shown before
 */
export async function postcard({ world, state, cat, others, day, date, code, site }) {
  const size = code.width / 2, top = H - size - 2 * EDGE, room = W - 2 * EDGE - size - GAP;
  const sheet = () => { const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }); return { canvas, g: canvas.getContext('2d') }; };
  const card = sheet(), paper = sheet(), here = others.filter((other) => state.cats.some((c) => c.cat.id === other.id)), who = [cat, ...here].map((c) => c.id), zoom = zoomFor(state.cats.filter((c) => who.includes(c.cat.id)), top);
  const names = here.map((other) => shownName(other, cat)).join(' and ');
  await Promise.all([document.fonts.load(NAME, cat.name), document.fonts.load(TEXT, `with ${names}`)]).catch(() => {});   // the next best font will do

  const { g } = paper;
  g.fillStyle = PAPER; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += TOOTH) g.lineTo(x, top + ((x / TOOTH) % 2 ? 0 : TOOTH));
  g.lineTo(W, H); g.fill();
  g.imageSmoothingEnabled = false; g.drawImage(code, W - EDGE - size, top + EDGE, size, size);

  /** A line on the left. One that is too long gets narrower. */
  const write = (text, y, font, colour) => { g.font = font; g.fillStyle = colour; g.fillText(text, EDGE, y, room); };
  const lines = [...(zoom ? [`with ${names}`] : []), date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })];
  write(cat.name, top + EDGE + 74, NAME, INK);
  lines.forEach((text, i) => write(text, top + EDGE + 140 + 42 * i, TEXT, SOFT));
  ['Scan my code,', 'and my cat visits', 'your world.'].forEach((text, i) => write(text, H - EDGE - 134 + 42 * i, TEXT, INK));
  write(new URL(site).host, H - EDGE - 4, SMALL, SOFT);

  const garden = document.createElement('canvas'), scene = createScene(garden, world, { day, reduced: false });
  scene.resize({ width: W / DPR, height: (top + TOOTH) / DPR, dpr: DPR, zoom: zoom ?? 'arrival', inset: { top: 0, right: 0, bottom: TOOTH / DPR, left: 0 } });
  card.g.imageSmoothingEnabled = false;
  return {
    canvas: card.canvas,
    show(now, dt) {
      scene.draw(zoom ? { ...now, cats: now.cats.filter((c) => who.includes(c.cat.id)) } : now, dt);
      const { e, f } = new DOMMatrix(garden.style.transform), px = (css) => parseFloat(css) * DPR;
      card.g.drawImage(garden, e * DPR, f * DPR, px(garden.style.width), px(garden.style.height));
      card.g.drawImage(paper.canvas, 0, 0);
    },
  };
}

/** @param {Postcard} o @returns {Promise<Blob>} a PNG */
export async function picture(o) {
  const { canvas, show } = await postcard(o);
  show(o.state, 0);
  return new Promise((done, fail) => { canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error('No room for the picture.'))), 'image/png'); });
}
