// How the cat feels: awake or calm (arousal) and afraid (fear), each 0 to 1, with slow decay.

import { EMOTION } from './tuning.js';

/** @returns {{arousal:number, fear:number}} */
export const createEmotion = () => ({ arousal: 0.2, fear: 0 });

const toward = (v, base, halfLife, dt) => base + (v - base) * Math.pow(0.5, dt / halfLife);

/** Add a push such as EMOTION.push.fright. */
export function push(em, { arousal, fear = 0 }) {
  em.arousal = Math.min(1, em.arousal + arousal); em.fear = Math.min(1, em.fear + fear);
}

/** Decay toward rest. @param {string} phase day phase (sets the resting arousal) */
export function settle(em, dt, phase) {
  em.arousal = toward(em.arousal, EMOTION.arousalBase[phase], EMOTION.arousalHalfLife, dt);
  em.fear = toward(em.fear, 0, EMOTION.fearHalfLife, dt);
}
