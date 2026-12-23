// The garden code in mixed segments: letters, digits and bytes in one QR code. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import { qrMatrix } from '../next/js/travel/qr.js';
import { qrPixels, QR_LOOKS } from '../next/js/travel/qrlook.js';
import { codeFor } from '../next/js/travel/record.js';
import { catSmall } from '../next/js/travel/look.js';
import { SAMPLES } from '../next/js/travel/samples.js';
import { fnv } from './tools/png.mjs';
import { qrMatrix as liveMatrix, qrBytes } from '../js/share/qr.js';

/** Hashes of the test cats' pictures, each just read back by macOS Vision at full size and at 250 px: node tests/tools/codes.mjs. */
const READ_BACK = ['c979c502', '422b446b', '75aff3a7', '2f46db63', '9cc954d4'];
const rows = (m) => m.map((r) => r.join('')).join('\n');

export default [
  ['bytes alone match the live encoder', () => {
    for (const text of ['https://postcardsfromkedi.com/', 'k'.repeat(100), 'ş'.repeat(125)]) {
      assert.equal(rows(qrMatrix([['byte', text]])), rows(liveMatrix(qrBytes(text))), `${text.length} characters`);
    }
  }],
  ['the codes stay small', () => {
    assert.deepEqual(SAMPLES.map((c) => qrMatrix(codeFor(c)).length), [41, 41, 41, 41, 45]);
  }],
  ['the cat stays big enough', () => {
    assert.deepEqual(SAMPLES.map((c) => qrPixels(codeFor(c), QR_LOOKS[0], catSmall(c)).cat), [11, 11, 11, 11, 9]);
  }],
  ['the pictures are the ones a scanner read', () => {
    assert.deepEqual(SAMPLES.map((c, i) => fnv(qrPixels(codeFor(c), QR_LOOKS[i % 3], catSmall(c)).data)), READ_BACK);
  }],
  ['text that does not fit its mode throws', () => {
    assert.throws(() => qrMatrix([['alpha', 'kedi']]), RangeError);
    assert.throws(() => qrMatrix([['digits', '12a']]), RangeError);
  }],
];
