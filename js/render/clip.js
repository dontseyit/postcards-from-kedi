// The clip people send: the picture of a meeting, with the garden above the paper moving. The page keeps what it drew; here
// that is drawn again, handed to the browser's own encoder, and put into a file.

import { postcard } from './picture.js';
import { mp4 } from '../core/mp4.js';

const FPS = 30, KEY = 60;                                // every so many pictures one that needs none of those before it
/** H.264 in its simplest form, which every phone plays, and which can't put the pictures out of order. */
const ENCODER = { codec: 'avc1.42E028', bitrate: 4e6, framerate: FPS, avc: { format: 'avc' } };
const QUEUE = 4, BREATH = 8;                             // pictures that may wait in the encoder; after so many the page gets a turn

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
 * @returns {Promise<Blob>} an MP4. Rejects where the browser can't, or when a phone takes its encoder away
 */
export async function clip({ reel, ...o }) {
  const film = filmed(reel), { canvas, show } = await postcard(o), { width, height } = canvas, config = { ...ENCODER, width, height };
  if (!(await VideoEncoder.isConfigSupported(config)).supported) throw new Error('No encoder for this film.');
  const frames = []; let description = null, failed = null, latest = -1;
  const encoder = new VideoEncoder({
    output(chunk, about) {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data); frames.push({ data, key: chunk.type === 'key' }); description ??= about?.decoderConfig?.description;
      if (chunk.timestamp <= latest) failed ??= new Error('The pictures came out of order.');
      latest = chunk.timestamp;
    },
    error(err) { failed ??= err; },
  });
  try {
    encoder.configure(config);
    for (const [k, state] of film.entries()) {
      show(state, k ? 1 / FPS : 0);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(k * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      try { encoder.encode(frame, { keyFrame: k % KEY === 0 }); } finally { frame.close(); }
      if (k % BREATH === BREATH - 1) await turn();
      while (!failed && encoder.encodeQueueSize > QUEUE) await turn();
      if (failed) throw failed;
    }
    await encoder.flush();
    if (failed) throw failed;
  } finally { if (encoder.state !== 'closed') encoder.close(); }
  return mp4({ width, height, fps: FPS, description, frames });
}
