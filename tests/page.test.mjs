// The new page: which module may import which, what is loaded before the first frame, and how much. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const importsOf = (file) => [...read(file).matchAll(/^(?:import|export)\b(?:[^'";]*?\bfrom)?\s*['"]([^'"]+)['"]/gm)].map((m) => path.join(path.dirname(file), m[1]));
const LEVELS = [['js/content/', 'js/core/'], ['js/world/'], ['js/mind/', 'js/travel/'], ['js/sim/', 'js/render/', 'js/keep/', 'js/count.js'], ['js/ui/'], ['js/first.js']];
const levelOf = (file) => LEVELS.findIndex((folders) => folders.some((f) => file.startsWith(f)));

function reach(file, seen = new Set()) {
  if (!seen.has(file)) { seen.add(file); importsOf(file).forEach((f) => reach(f, seen)); }
  return seen;
}
const linked = (rel) => [...read('index.html').matchAll(/<link\b[^>]*>/g)].map(([tag]) => tag).filter((tag) => tag.includes(`rel="${rel}"`)).map((tag) => path.normalize(tag.match(/href="([^"]+)"/)[1]));

/** Every file a file asks for: modules, pages, style sheets, fonts and pictures, by name or by a late import. */
function asksFor(file) {
  const text = read(file), near = (to) => path.join(path.dirname(file), to), all = (re) => [...text.matchAll(re)].map((m) => m[1]);
  if (file.endsWith('.js')) return [...importsOf(file), ...all(/import\('([^']+)'\)/g).map(near), ...all(/\bstyles\('(\w+)'\)/g).map((name) => near(`../css/${name}.css`))];
  if (file.endsWith('.css')) return all(/url\(["']?([^"')]+)["']?\)/g).map(near);
  return [...all(/(?:href|src)="([^"#:]+)"/g), ...all(/(?:from|import) '([^']+)'/g)].map(near);
}

/** The names a line of `const a = …, b = …` gives: those that stand at its own level. */
function namesIn(rest) {
  const names = []; let deep = 0, quote = '', fresh = true;
  for (let i = 0; i < rest.length; i++) {
    const c = rest[i];
    if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; continue; }
    if (`'"\``.includes(c)) quote = c; else if ('([{'.includes(c)) deep++; else if (')]}'.includes(c)) deep--;
    else if (fresh && /\w/.test(c)) { const [name] = rest.slice(i).match(/^\w+/); if (/^\s*=[^=>]/.test(rest.slice(i + name.length))) names.push(name); i += name.length - 1; }
    fresh = !deep && !quote && (c === ',' || (fresh && c === ' '));
  }
  return names;
}

export default [
  ['one folder', () => {
    const files = execFileSync('git', ['ls-files', ':!docs/superpowers'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => f && fs.existsSync(path.join(ROOT, f))), gone = `${'next'}/`;
    assert.deepEqual(files.filter((f) => f.startsWith(gone) || (/\.(js|mjs|html|css|md)$/.test(f) && read(f).includes(gone))), []);
    assert.deepEqual(files.filter((f) => f.startsWith('js/') && levelOf(f) < 0), [], 'every module has its level');
  }],
  ['imports go down only', () => {
    const files = fs.readdirSync(path.join(ROOT, 'js'), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`);
    assert.ok(files.length > 12);
    for (const file of files) for (const target of importsOf(file)) {
      assert.ok(levelOf(target) >= 0 && fs.existsSync(path.join(ROOT, target)), `${file} imports ${target}`);
      assert.ok(levelOf(target) < levelOf(file) || path.dirname(target) === path.dirname(file), `${file} imports ${target}, which is not below it`);
    }
  }],
  ['the preload list is right', () => {
    assert.deepEqual(linked('modulepreload').sort(), [...reach('js/first.js')].sort());
  }],
  ['the first load is small', () => {
    const files = ['index.html', ...linked('stylesheet'), ...reach('js/first.js')];
    const size = files.reduce((sum, f) => sum + zlib.gzipSync(read(f)).length, 0) / 1024;
    assert.ok(files.length <= 40, `${files.length} files`);
    assert.ok(size <= 120, `${size.toFixed(1)} KB`);
  }],
  ['the old editor and generator are not needed for the first frame', () => {
    const early = reach('js/first.js');
    assert.deepEqual(['generator', 'edit', 'store', 'roles', '../core/rng'].map((f) => path.join('js/world', `${f}.js`)).filter((f) => early.has(f)), []);
  }],
  ['the pages wait until after the first frame', () => {
    const early = [...reach('js/first.js'), ...linked('modulepreload'), ...linked('stylesheet')], late = ['js/count.js', 'js/ui/desk.js', 'js/ui/kit.js', 'js/ui/lists.js', 'css/pages.css'];
    for (const file of late) assert.ok(fs.existsSync(path.join(ROOT, file)) && !early.includes(file), file);
    assert.match(read('js/first.js'), /import\('\.\/ui\/desk\.js'\)/);
    assert.deepEqual(early.filter((f) => f.startsWith('js/ui/')), Array(2).fill('js/ui/strip.js'));
  }],
  ['the styles and the code agree on where the strip hangs', () => {
    const [, query] = read('js/ui/strip.js').match(/WIDE = '([^']+)'/);
    assert.ok(read('css/strip.css').includes(`@media ${query} {`), query);
  }],
  ['the root is the new game, and search engines may know it', () => {
    const page = read('index.html');
    assert.match(page, /<script type="module" src="js\/first\.js"><\/script>/); assert.doesNotMatch(page, /noindex/);
    assert.match(page, /<link rel="canonical" href="https:\/\/postcardsfromkedi\.com\/">/);
  }],
  ['nothing is left over', () => {
    const found = new Set(['index.html', 'tests/codes.html']); for (const file of found) if (/\.(js|css|html)$/.test(file)) asksFor(file).forEach((f) => found.add(f));
    const files = execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => /\.(js|css|woff2|html)$/.test(f) && !f.startsWith('tests/') && fs.existsSync(path.join(ROOT, f)));
    assert.deepEqual(files.filter((f) => !found.has(f)), []);
    assert.deepEqual([...found].filter((f) => !fs.existsSync(path.join(ROOT, f))), [], 'and nothing is missing');
  }],
  ['every export is used', () => {   // by another module of the game; or by its own, and then a test looks at it from outside
    const known = execFileSync('git', ['ls-files', '*.js', '*.mjs', 'tests/codes.html'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => f && fs.existsSync(path.join(ROOT, f))), game = known.filter((f) => !f.startsWith('tests/'));
    const wantedBy = (files) => new Set(files.flatMap((file) => {
      const text = read(file), to = (at) => path.join(at.startsWith('/') ? '' : path.dirname(file), at.replace(/^\//, ''));
      const now = [...text.matchAll(/^\s*(?:import|export)\s+(?:\w+,?\s*)?(?:\{([^}]*)\}|\* as \w+)?\s*from\s+['"]([^'"]+)['"]/gm)].flatMap(([, names, from]) => (names ?? '*').split(',').map((n) => `${to(from)} ${n.trim().split(' as ')[0]}`));
      // what is loaded late is taken apart where it arrives: there its name is a word of the same file
      const words = new Set(text.match(/\w+/g)), late = [...text.matchAll(/'([./][^'\s]*\.js)'/g)].filter(([, at]) => !text.includes(`from '${at}'`)).flatMap(([, at]) => [...words].map((word) => `${to(at)} ${word}`));
      return [...now, ...late];
    }));
    const byGame = wantedBy(game), byChecks = wantedBy(known.filter((f) => f.startsWith('tests/')));
    const own = (text) => [...[...text.matchAll(/^export (?:async )?(?:function|class) (\w+)/gm)].map((m) => m[1]), ...[...text.matchAll(/^export const (.+)$/gm)].flatMap(([, rest]) => namesIn(rest)), ...[...text.matchAll(/^export \{([^}]*)\};/gm)].flatMap((m) => m[1].split(',').map((n) => n.trim()))];
    const idle = game.filter((f) => f.endsWith('.js')).flatMap((file) => {
      const text = read(file), code = text.replace(/^\s*(?:\/\/|\/?\*).*$/gm, '').replace(/\s\/\/ .*$/gm, ''), asks = (by, name) => by.has(`${file} ${name}`) || by.has(`${file} *`);
      return own(text).filter((name) => !asks(byGame, name) && !(asks(byChecks, name) && code.match(new RegExp(`\\b${name}\\b`, 'g')).length > 1)).map((name) => `${file} ${name}`);
    });
    assert.deepEqual(idle, ['js/travel/look.js FRAMES'], 'only the page with the test cats shows every picture of a cat');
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
