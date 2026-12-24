// The new page: which module may import which, what is loaded before the first frame, and how much. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const importsOf = (file) => [...read(file).matchAll(/^(?:import|export)\b(?:[^'";]*?\bfrom)?\s*['"]([^'"]+)['"]/gm)].map((m) => path.join(path.dirname(file), m[1]));
const LEVELS = [['js/'], ['next/js/mind/', 'next/js/travel/'], ['next/js/sim/', 'next/js/render/', 'next/js/keep/', 'next/js/count.js'], ['next/js/ui/'], ['next/js/first.js']];
const levelOf = (file) => LEVELS.findIndex((folders) => folders.some((f) => file.startsWith(f)));

function reach(file, seen = new Set()) {
  if (!seen.has(file)) { seen.add(file); importsOf(file).forEach((f) => reach(f, seen)); }
  return seen;
}
const linked = (rel) => [...read('index.html').matchAll(/<link\b[^>]*>/g)].map(([tag]) => tag).filter((tag) => tag.includes(`rel="${rel}"`)).map((tag) => path.normalize(tag.match(/href="([^"]+)"/)[1]));

export default [
  ['imports go down only', () => {
    const files = fs.readdirSync(path.join(ROOT, 'next/js'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => `next/js/${f}`);
    assert.ok(files.length > 12);
    for (const file of files) for (const target of importsOf(file)) {
      assert.ok(levelOf(target) >= 0 && fs.existsSync(path.join(ROOT, target)), `${file} imports ${target}`);
      assert.ok(levelOf(target) < levelOf(file) || path.dirname(target) === path.dirname(file), `${file} imports ${target}, which is not below it`);
    }
  }],
  ['the preload list is right', () => {
    assert.deepEqual(linked('modulepreload').sort(), [...reach('next/js/first.js')].sort());
  }],
  ['the first load is small', () => {
    const files = ['index.html', ...linked('stylesheet'), ...reach('next/js/first.js')];
    const size = files.reduce((sum, f) => sum + zlib.gzipSync(read(f)).length, 0) / 1024;
    assert.ok(files.length <= 40, `${files.length} files`);
    assert.ok(size <= 120, `${size.toFixed(1)} KB`);
  }],
  ['the old editor and generator are not needed for the first frame', () => {
    const early = reach('next/js/first.js');
    assert.deepEqual(['generator', 'edit', 'store', 'roles', '../core/rng'].map((f) => path.join('js/world', `${f}.js`)).filter((f) => early.has(f)), []);
  }],
  ['the pages wait until after the first frame', () => {
    const early = [...reach('next/js/first.js'), ...linked('modulepreload'), ...linked('stylesheet')], late = ['next/js/count.js', 'next/js/ui/desk.js', 'next/js/ui/kit.js', 'next/js/ui/lists.js', 'next/css/pages.css'];
    for (const file of late) assert.ok(fs.existsSync(path.join(ROOT, file)) && !early.includes(file), file);
    assert.match(read('next/js/first.js'), /import\('\.\/ui\/desk\.js'\)/);
    assert.deepEqual(early.filter((f) => f.startsWith('next/js/ui/')), Array(2).fill('next/js/ui/strip.js'));
  }],
  ['the styles and the code agree on where the strip hangs', () => {
    const [, query] = read('next/js/ui/strip.js').match(/WIDE = '([^']+)'/);
    assert.ok(read('next/css/strip.css').includes(`@media ${query} {`), query);
  }],
  ['the root is the new game, and search engines may know it', () => {
    const page = read('index.html');
    assert.match(page, /<script type="module" src="next\/js\/first\.js"><\/script>/); assert.doesNotMatch(page, /noindex/);
    assert.match(page, /<link rel="canonical" href="https:\/\/postcardsfromkedi\.com\/">/);
  }],
  ['the old game is at /old/, with everything it needs', () => {
    const page = read('old/index.html'), files = [...page.matchAll(/(?:href|src)="([^"#]+)"/g)].map((m) => m[1]);
    assert.match(page, /<meta name="robots" content="noindex">/); assert.doesNotMatch(page, /canonical|onhashchange/);
    assert.ok(files.length >= 6); for (const file of files) assert.ok(fs.existsSync(path.join(ROOT, 'old', file)), file);
  }],
  ['/next/ sends everyone on, with the cat in the link', () => {
    const page = read('next/index.html'), [, script] = page.match(/<script>(.+?)<\/script>/), digits = '103000264918269229312352213361583999748112020243517603337368';
    for (const more of ['', `#${digits}`, '?debug', `?debug#${digits}`]) {
      const at = new URL(`https://postcardsfromkedi.com/next/${more}`), went = []; new Function('location', script)({ search: at.search, hash: at.hash, replace: (to) => went.push(new URL(to, at).href) });
      assert.deepEqual(went, [`https://postcardsfromkedi.com/${more}`]);
    }
    assert.match(page, /noindex/); assert.match(page, /<a href="\.\.\/">/, 'a way on without scripts');
  }],
  ['a link in a chat has a picture', () => {
    const page = read('index.html'), of = (name) => page.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]+)">`))?.[1], home = 'https://postcardsfromkedi.com/';
    assert.deepEqual([of('og:title'), of('og:description'), of('og:type'), of('og:url'), of('twitter:card')], ['Postcards from Kedi', 'Scan my code, and my cat visits your world.', 'website', home, 'summary_large_image']);
    assert.ok(of('og:image').startsWith(home) && of('og:image:alt'));
    const file = fs.readFileSync(path.join(ROOT, of('og:image').slice(home.length)));
    assert.equal(file.toString('latin1', 1, 4), 'PNG'); assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [1200, 630]);
    assert.deepEqual([of('og:image:width'), of('og:image:height')], ['1200', '630']); assert.ok(file.length < 300 * 1024, `${file.length} bytes`);
  }],
];
