// The clip people send: the picture of a meeting, with the garden above the paper moving. The page keeps what it drew; here
// that is drawn again, handed to the browser's own encoder, and put into a file.

import { postcard } from './picture.js';
import { mp4 } from '../core/mp4.js';

const FPS = 30, KEY = 60;                                // every so many pictures one that needs none of those before it
/** H.264 in its simplest form, which every phone plays, and which can't put the pictures out of order. */
const ENCODER = { codec: 'avc1.42E028', bitrate: 4e6, framerate: FPS, avc: { format: 'avc' } };
const QUEUE = 4, BREATH = 8;                             // pictures that may wait in the encoder; after so many the page gets a turn
const SILENT = 5000, NAP = 250;                          // ms without a picture, and the encoder is gone; a page that slept counts as this much

/** For each picture of the film the last moment that is not later. @param {{t: number}[]} reel in order; t in seconds */
export function filmed(reel, fps = FPS) {
  const from = reel[0].t, last = Math.round((reel.at(-1).t - from) * fps);
  let i = 0;
  return Array.from({ length: last + 1 }, (_, k) => {
    while (i + 1 < reel.length && (k === last || reel[i + 1].t <= from + k / fps + 1e-6)) i++;
    return reel[i];
  });
}

const turn = () => new Promise((go) => { setTimeout(go); });

/**
 * @param {{reel: object[]}} o the moments to show, and with them what picture() takes: its state is the height, and decides the view
 * @returns {Promise<Blob>} an MP4. Rejects where the browser can't, or when a phone takes its encoder away, also silently
 */
export async function clip({ reel, ...o }) {
  const film = filmed(reel), { canvas, show } = await postcard(o), { width, height } = canvas, config = { ...ENCODER, width, height };
  if (!(await VideoEncoder.isConfigSupported(config)).supported) throw new Error('No encoder for this film.');
  const frames = []; let description = null, failed = null, latest = -1, waited = 0;
  const encoder = new VideoEncoder({
    output(chunk, about) {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data); frames.push({ data, key: chunk.type === 'key' }); description ??= about?.decoderConfig?.description;
      if (chunk.timestamp <= latest) failed ??= new Error('The pictures came out of order.');
      latest = chunk.timestamp; waited = 0;
    },
    error(err) { failed ??= err; },
  });
  /** Wait for the encoder, but not for ever: a phone may take it away without a word. */
  async function until(done) {
    for (let at = performance.now(), now; !failed && !done(); at = now) {
      await turn(); now = performance.now(); waited += Math.min(NAP, now - at);
      if (waited > SILENT) failed ??= new Error('The encoder has gone silent.');
    }
    if (failed) throw failed;
  }
  try {
    encoder.configure(config);
    for (const [k, state] of film.entries()) {
      show(state, k ? 1 / FPS : 0);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(k * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      try { encoder.encode(frame, { keyFrame: k % KEY === 0 }); } finally { frame.close(); }
      if (k % BREATH === BREATH - 1) await turn();
      await until(() => encoder.encodeQueueSize <= QUEUE);
    }
    let flushed = false;
    encoder.flush().then(() => { flushed = true; }, (err) => { failed ??= err; });
    await until(() => flushed);
  } finally { if (encoder.state !== 'closed') encoder.close(); }
  return mp4({ width, height, fps: FPS, description, frames });
}
