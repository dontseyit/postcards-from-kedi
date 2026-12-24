// The picture people send: the garden at the height of a meeting, and on a torn strip of paper below it the cat's name and
// its code. 1080 × 1350 is the tallest that picture feeds show whole.

import { createScene } from './scene.js';
import { shownName } from '../travel/record.js';

const W = 1080, H = 1350, EDGE = 72, GAP = 48, TOOTH = 12, DPR = 3;
const INK = '#1d1d1b', SOFT = '#5e5e58', PAPER = '#fbfbf8';
const NAME = '900 96px Doto, "DM Mono", monospace', TEXT = '400 30px "DM Mono", monospace', SMALL = '400 26px "DM Mono", monospace';
const TILE = { arrival: 144, home: 96 };                 // pixels per tile in this picture, for each zoom of the scene

/** The closest view that holds both cats with a little air around them, or none. */
const zoomFor = ([a, b], height) => (b ? Object.keys(TILE).find((zoom) => (Math.abs(a.x - b.x) + 1.5) * TILE[zoom] <= W && (Math.abs(a.y - b.y) + 2.5) * TILE[zoom] <= height) : null);

/**
 * @param {{world:object, state:object, cat:import('../travel/record.js').Cat, other:import('../travel/record.js').Cat|null, day:number, date:Date, code:HTMLCanvasElement, site:string}} o
 *   state: one from the sim. other: the cat it is with. code: from codeCanvas(), 2 pixels for each of its own; here it takes exactly one, the size it was drawn at
 * @returns {Promise<Blob>} a PNG
 */
export async function picture({ world, state, cat, other, day, date, code, site }) {
  const size = code.width / 2, top = H - size - 2 * EDGE, room = W - 2 * EDGE - size - GAP;
  const card = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = card.getContext('2d');
  await Promise.all([document.fonts.load(NAME, cat.name), document.fonts.load(TEXT, `with ${other?.name}`)]).catch(() => {});   // the next best font will do

  const both = [cat, other].map((c) => state.cats.find((s) => s.cat.id === c?.id)).filter(Boolean), zoom = zoomFor(both, top);
  const garden = document.createElement('canvas'), scene = createScene(garden, world, { day, reduced: false });
  scene.resize({ width: W / DPR, height: (top + TOOTH) / DPR, dpr: DPR, zoom: zoom ?? 'arrival', inset: { top: 0, right: 0, bottom: TOOTH / DPR, left: 0 } });
  scene.draw(zoom ? { ...state, cats: both } : state, 0);
  const { e, f } = new DOMMatrix(garden.style.transform), px = (css) => parseFloat(css) * DPR;
  g.imageSmoothingEnabled = false;
  g.drawImage(garden, e * DPR, f * DPR, px(garden.style.width), px(garden.style.height));

  g.fillStyle = PAPER; g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += TOOTH) g.lineTo(x, top + ((x / TOOTH) % 2 ? 0 : TOOTH));
  g.lineTo(W, H); g.fill();
  g.drawImage(code, W - EDGE - size, top + EDGE, size, size);

  /** A line on the left. One that is too long gets narrower. */
  const write = (text, y, font, colour) => { g.font = font; g.fillStyle = colour; g.fillText(text, EDGE, y, room); };
  const lines = [...(zoom ? [`with ${shownName(other, cat)}`] : []), date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })];
  write(cat.name, top + EDGE + 74, NAME, INK);
  lines.forEach((text, i) => write(text, top + EDGE + 140 + 42 * i, TEXT, SOFT));
  ['Scan my code,', 'and my cat visits', 'your world.'].forEach((text, i) => write(text, H - EDGE - 134 + 42 * i, TEXT, INK));
  write(new URL(site).host, H - EDGE - 4, SMALL, SOFT);
  return new Promise((done, fail) => { card.toBlob((blob) => (blob ? done(blob) : fail(new Error('No room for the picture.'))), 'image/png'); });
}
