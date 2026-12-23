// Test runner: node tests/run.mjs runs every tests/*.test.mjs, each in its own process, side by side; exit code 1 on
// any failure. node tests/run.mjs engine.test.mjs runs one file.
// A test file default-exports either an object {name: fn} or an array of [name, fn]; fn may be async and
// fails by throwing (use node:assert).

import { readdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const self = fileURLToPath(import.meta.url), dir = dirname(self), only = process.argv[2];
let passed = 0, failed = 0;

async function runFile(f) {
  let tests;
  try { tests = (await import(pathToFileURL(join(dir, f)).href)).default; } catch (err) {
    failed++; console.log(`FAIL ${f}: could not load\n     ${err.stack || err}`); return;
  }
  const list = Array.isArray(tests) ? tests : Object.entries(tests || {});
  for (const [name, fn] of list) {
    try { await fn(); passed++; console.log(`ok   ${f} › ${name}`); }
    catch (err) { failed++; console.log(`FAIL ${f} › ${name}\n     ${(err && err.stack) || err}`); }
  }
}

/** One file in a process of its own. A process that dies without its summary counts as a failure. */
const inProcess = (f) => new Promise((done) => execFile(process.execPath, [self, f], { maxBuffer: 1 << 26 }, (err, out, errors) => {
  const sum = out.match(/\n(\d+) passed, (\d+) failed\n$/);
  if (sum) { passed += +sum[1]; failed += +sum[2]; out = out.slice(0, sum.index).trimEnd(); } else { failed++; out += `FAIL ${f}: stopped early\n     ${errors || err}`; }
  if (out) console.log(out);
  done();
}));

if (only) await runFile(only);
else await Promise.all(readdirSync(dir).filter((f) => f.endsWith('.test.mjs')).sort().map(inProcess));
console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
