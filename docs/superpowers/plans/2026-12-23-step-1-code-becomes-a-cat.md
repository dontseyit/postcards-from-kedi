# Step 1: A Code Becomes a Living Cat. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scan one of five test codes and, in under three seconds, see that cat walk into a garden where a kitten notices it.

**Architecture:** A cat is a short list of choices (`travel/record.js`) that packs into decimal digits, travels in the part of a link after `#`, and is drawn on arrival from the existing cat art plus a map of body parts. A new page at `/next/` reads the link, stores the visit, and runs two cats on the existing brain, unchanged. The live game changes by one line.

**Tech Stack:** ES modules in the browser, no build, no dependencies. Node 22+ for tests (`node tests/run.mjs`). Headless Chrome and macOS Vision for the checks that need them.

**Spec:** `docs/superpowers/specs/2026-12-23-travelling-cats-design.md`. Sections 5, 6, 7 and 11 matter here.

## Global Constraints

- No backend, no build step, no dependencies. ES modules only.
- Browsers: Safari and iOS 17 or later, Chrome and Samsung Internet from the last two years, Firefox.
- Everything new lives in `next/`. Files in `/js/` are imported, never edited. The only live file that changes is the root `index.html`, by one line.
- Imports go down only: `first.js`, then `ui`, then `sim`, `render`, `keep`, then `mind`, `travel`, then `/js/`. Folders on one level do not import each other.
- Storage keys start with `next:`. Nothing writes a `garden-cat:` key.
- Everything read from a link or from storage is untrusted. Names reach the page through `textContent` only.
- Cat on screen in 1.6 s on the slow 4G profile (1.6 Mbps, 150 ms, CPU slowed 4×). At most 40 files and 120 KB before the cat. One frame with three cats 5 ms and one simulation step with three cats 0.5 ms, both at CPU 4×.
- Colours: paper `#fbfbf8`, ink `#1d1d1b`, soft ink `#5e5e58`, hairline `#d2d2ca`, red `#c23a2e` for the main action only. No violet anywhere.
- Doto 900 at 24px for the cat's name only. DM Mono 400 and 500 at 13px for everything else.
- No cat sentence is written for this step. The log prints lines from `js/content/lines.js` or a short activity word.
- Work on a branch. Its first commit adds the spec and this plan. Nothing is pushed before Task 10. Commit messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. **Storage is blocked or full** (private window, an app's own browser). The cat still arrives, the address is kept so a refresh works, and the strip says the cat won't be kept. Tests in Tasks 4 and 7.
2. **A link was cut or damaged on the way.** The new page opens and says the code could not be read. The player is not dropped into the old game with no explanation. Tests in Tasks 4 and 8.
3. **The same code is scanned twice, or a second friend's code before the first kitten is kept.** Nobody is doubled and the kitten stays the same kitten. Test in Task 4.
4. **A phone's clock is wrong.** A cat born "in the future" is not a kitten for years, and a clock that jumps back does not empty the garden. Tests in Tasks 2 and 4.
5. **The page opens in a background tab, or the phone is turned.** The meeting waits until it is looked at, and both cats stay in sight. Tests in Tasks 5 and 6.

## Decisions this plan makes

The spec left these open. The owner can change any of them when reviewing.

- A newcomer's garden is the starter garden that matches the look of the code they scanned. Old worlds are brought over in step 4.
- Eight of the 16 patterns and two accessories (collar, scarf) are drawn now. The rest come in step 2. Unknown numbers fall back to the first entry, so older pages can still show newer cats.
- "The next scale up" means 32px to 48px and no further, and only when the world is both narrower and shorter than the view. What is left over around it is plain ground.
- "Send yours back" and "Already have a cat? Bring it here." wait for step 2, because sending and the passport come with it.
- The brain, needs, feelings and `nav` are imported as they are. They are copied in step 3, when they change.

## What was measured before writing

Two cats ran for ten minutes in all three gardens, by day and night, eight seeds each, on the unchanged behaviours: no error, no nap in the first two minutes, both in one tile less than 1% of the time, 0.03 ms a step. The 22 live modules this needs are 70 KB compressed. The drafts are in `/Users/zor/Developer/cat-in-a-garden/.claude/redesign/step1/` (git-ignored): `coats.mjs` and `coats.png` (colours, coats, patterns), `two.mjs` (two cats), `pin.mjs` (links worked out from the spec's table), `qr2.mjs` (mixed segments), `load/` (measuring). Port from them where a task says so.

## Files

| File | Holds |
|---|---|
| `next/index.html`, `next/css/strip.css`, `next/css/fonts.css` | the page, the strip, the fonts |
| `next/js/first.js` | start-up and the frame loop |
| `next/js/travel/tables.js` | colours, coats, patterns, parts, accessories, habits |
| `next/js/travel/record.js` | a cat to digits and back, links, names, days |
| `next/js/travel/parts.js`, `look.js` | body-part maps; a cat to pixels |
| `next/js/travel/qr.js`, `qrlook.js` | the code and its garden look |
| `next/js/travel/newborn.js` | a new kitten |
| `next/js/travel/samples.js` | the five test cats |
| `next/js/keep/store.js`, `arrive.js` | storage; what this opening of the page is |
| `next/js/mind/visit.js` | arriving and noticing, plus the existing behaviours that fit |
| `next/js/sim/sim.js` | a list of cats, creatures, the clock |
| `next/js/render/scene.js` | terrain layer, camera, cats |
| `next/js/ui/strip.js` | the paper strip |
| `next/codes.html` | the five codes and a sheet of every frame, for judging and scanning |
| `tests/next-*.test.mjs` | automatic checks, found by `tests/run.mjs` |
| `tests/tools/` | `png.mjs`, `cats.mjs`, `codes.mjs`, `read.swift`, `browser.mjs`, `page.mjs`, `load.mjs`: run by hand |

---

### Task 1: The record, the link and the five test cats

**Files:**
- Create: `next/js/travel/tables.js`, `next/js/travel/record.js`, `next/js/travel/samples.js`
- Test: `tests/next-record.test.mjs`

**Interfaces:**
- Produces, `tables.js`: `COLOURS` (64 hex strings), `COATS` (24 of `{name, coat, markings, light, outline, patterns}`), `PATTERNS`, `PARTS`, `ACCESSORIES`, `HABITS`, `TRAITS`, `STYLES`.
- Produces, `record.js`:

```js
/** @typedef {{id:number, born:number, rev:number, name:string, coat:number, markings:number, light:number, outline:number,
 *   pattern:number, parts:number[], accessory:number, accessoryColour:number,
 *   traits:{curious:number, lively:number, bold:number, friendly:number, bossy:number}, habit:number, style:number,
 *   mark:{pixels:string, colour:number, place:number}|null, parents:[number, number]|null}} Cat */
export const QR = 0, PASSPORT = 1, LINK = 2, SITE = 'https://postcardsfromkedi.com/';
export function pack(cat, kind = QR, life = null)   // → digits; throws RangeError when a field does not fit
export function unpack(text)                        // → {cat, kind, life} | null; never throws. life = {bond, gifts:number[6]} for a passport, else null
export const linkFor = (cat) => …                   // SITE + '#' + pack(cat, LINK)
export const codeFor = (cat, kind = QR, life) => …  // [['alpha', 'HTTPS://POSTCARDSFROMKEDI.COM/'], ['byte', '#'], ['digits', pack(…)]]
export function cleanName(text)                     // → the name to store, or null
export const shownName = (cat, mine) => …           // 'the other Kedi' when cat is not mine and the names match, else cat.name
export const dayOf = (ms = Date.now()) => …         // whole local days since 1 January 2026
```

`mark.pixels` is 36 characters of `0` and `1`, row by row. `parts` has ten numbers in `PARTS` order.

- [ ] **Step 1: Write `tables.js`.** These lists can only be added to, never reordered.

```js
export const COLOURS = `1d1a1a 3d3333 5c5350 7d736f a09791 c2bab3 e0dad3 ffffff
17191b 2f3236 43464a 5f696f 8d979c b4bec1 c9cfc6 f1f6f0
2a1c17 3f2a22 5e4638 7a5a44 9a7556 b8946f d4b591 ecd9bd
5a2a16 8a3f1f b45a2c cf7434 e8954a f0b06f f6cf9f f6ead4
6b4f4e 9d807e c3a79c dbc9b4 fcecd1 fff6e2 f2c9bd e39f96
6e1f1c 9c362c c23a2e d9604c e9c94a f2dd86 b98a1e 7d5c14
1f3329 2f4f3b 4d7a5d 7ba77f b1cfa0 8aa04a 5d6e2e dfe5d6
16283a 243d5c 3f6488 5c8fb8 9cc3d9 d3e6ee 2f6f73 70b0ab`.split(/\s+/).map((h) => '#' + h);
export const PATTERNS = ['plain', 'solid', 'tuxedo', 'tabby', 'patches', 'points', 'saddle', 'spots'];
export const PARTS = ['leftEar', 'rightEar', 'face', 'muzzle', 'chest', 'back', 'flank', 'legs', 'paws', 'tail'];
export const ACCESSORIES = ['none', 'collar', 'scarf'];
export const TRAITS = ['curious', 'lively', 'bold', 'friendly', 'bossy'];
export const HABITS = ['Pushes things off', 'Takes the highest seat', 'Brings gifts', 'Follows people', 'Sleeps in odd places', 'Goes fishing', 'Dashes in the evening', 'Stares at one spot'];
export const STYLES = ['Garden', 'Bog', 'Shore'];
// name, coat, markings, light, outline, the patterns that suit it
export const COATS = [
  ['White', 15, 14, 7, 1, [0, 1]], ['Cream', 35, 34, 36, 33, [0, 3, 6]], ['Ginger', 28, 26, 31, 17, [0, 3]], ['Black', 10, 9, 13, 8, [1, 2]],
  ['Tuxedo', 9, 8, 15, 0, [2]], ['Grey', 12, 11, 14, 9, [0, 3, 6]], ['Blue grey', 11, 10, 13, 8, [1, 2]], ['Brown tabby', 21, 18, 23, 16, [3, 7]],
  ['Chocolate', 19, 18, 22, 16, [1, 2]], ['Seal point', 23, 18, 37, 17, [5]], ['Blue point', 15, 11, 7, 10, [5]], ['Flame point', 37, 28, 7, 26, [5]],
  ['Calico', 15, 28, 7, 17, [4]], ['Black and white', 15, 9, 7, 8, [4, 6]], ['Tortie', 18, 27, 28, 16, [4]], ['Cinnamon', 27, 25, 30, 24, [0, 3, 7]],
  ['Apricot', 30, 28, 37, 25, [0, 3, 4]], ['Sand', 22, 20, 36, 18, [0, 7]], ['Silver tabby', 14, 11, 7, 9, [3, 7]], ['Smoke', 3, 2, 5, 0, [0, 6]],
  ['Fawn', 34, 19, 37, 18, [0, 6]], ['Gold', 29, 46, 36, 24, [3, 7]], ['Mocha and cream', 23, 19, 37, 17, [4, 6]], ['Ash', 5, 3, 7, 1, [0, 3, 4]],
].map(([name, coat, markings, light, outline, patterns]) => ({ name, coat, markings, light, outline, patterns }));
```

- [ ] **Step 2: Write `samples.js`.** Export `SAMPLES`, five `Cat` objects. `parts` is ten zeros unless given.

| Field | Kedi | Boncuk | Duman | Zeytin | Şeker |
|---|---|---|---|---|---|
| id | 0x1a2b3c4d | 0x2b7e1516 | 0x5ca1ab1e | 0xc0ffee11 | 0xf00dcafe |
| born, rev | 300, 0 | 212, 3 | 154, 1 | 90, 7 | 355, 0 |
| coat, markings, light, outline | 15, 14, 7, 1 | 15, 28, 7, 17 | 12, 11, 14, 9 | 9, 8, 15, 0 | 37, 28, 7, 26 |
| pattern | 0 | 4 | 3 | 2 | 5 |
| parts | | tail = 2 | | | |
| accessory, colour | 0, 0 | 1, 58 | 0, 0 | 2, 42 | 0, 0 |
| curious, lively, bold, friendly, bossy | 6 5 4 4 2 | 3 2 7 5 7 | 5 1 0 2 1 | 2 7 6 3 4 | 4 6 1 7 0 |
| habit, style | 0, 0 | 1, 2 | 4, 1 | 6, 0 | 3, 2 |
| mark: colour, place | | | | 2, 0 (heart) | 1, 0 (star) |
| parents | | | | | 0x2b3c4d, 0x7e1516 |

Heart: `010010 111111 111111 011110 001100 000000`. Star: `001100 001100 111111 011110 011110 110011`.

- [ ] **Step 3: Write the failing tests.** Port `digits()` from `pin.mjs` into the test as `rawRecord(cat, kind, life, over = {})`, where `over` replaces a raw field before the CRC is added. It is a second encoder written straight from the spec's table, so the two can disagree.

```js
const PINNED = ['103000264918269229312352213361583999748112020243517603337368',
  '6861577300284653200877187283232985842555643618381447157573006225',
  '28036838539929062120015430993483121602273499938725481886515406',
  '8601009577390880131316342212495939412377212477685716536845815955267231182009',
  '2514573463741165637410346543045491429098450182936598090727736684653333437320760104824352702'];
```

| Test | Asserts |
|---|---|
| the five cats give the pinned links | `SAMPLES.map((c) => pack(c))` deep-equals `PINNED`; `linkFor(SAMPLES[0])` is `SITE + '#153217078801362675423038528747245331076930863799229879438499'` |
| 2,000 random cats survive the trip | for random cats of all three kinds, with and without mark and parents, names `Kedi`, `Çiğdem`, `猫`, `Mr. Fluff`: `unpack(pack(c, kind, life))` deep-equals `{cat: c, kind, life}` |
| a full passport still fits | name `'ğ'.repeat(12)`, mark, parents, bond 100, gifts `[1023, 0, 5, 1023, 1, 2]`: 154 digits, survives the trip |
| one wrong digit is caught | 20,000 random single-digit changes: at most 2 give a cat |
| nonsense gives null | `''`, `'#'`, `null`, `'#abc'`, 40 digits, 171 digits, a million digits, `'0' + PINNED[0]`, `'٣'.repeat(60)`, `PINNED[0] + '.'` |
| a valid sum does not make it valid | `rawRecord` with version 2, kind 3, padding 1, name length 0, name length 25, name bytes `[0xff, 0xfe]`, a name holding `\n`, one holding `\u202e`: all null |
| unknown choices fall back | pattern, accessory and habit 15 and style 3 read as 0; bond 127 reads as 100 |
| names | `cleanName('  Kedi ')` is `'Kedi'`; `'ğ'.repeat(12)` and `'😺'` are kept; `'a'.repeat(13)`, `'   '`, `'a\u202eb'` give null |
| days | `dayOf(+new Date(2026, 0, 1, 0, 30))` is 0; `dayOf(+new Date(2026, 11, 23, 23, 59))` is 356 |

- [ ] **Step 4: Run** `node tests/run.mjs`. Expected: `FAIL next-record.test.mjs: could not load`; the 36 old tests still pass.

- [ ] **Step 5: Implement `record.js`.** Collect bits in one `BigInt`, most significant first, in the order of the spec's table. The CRC is CRC-16 with polynomial `0x1021` and start `0xffff`. `unpack` strips one leading `#`, matches `^[1-9]\d{40,169}$` before touching `BigInt`, and rebuilds whole bytes with `Math.ceil(bits / 8)`, because version 1 begins with zero bits. Names are normalised to NFC, trimmed, limited to 12 code points and 24 bytes, and refused when they match `/[\p{Cc}\p{Cf}\p{Cs}\p{Co}\p{Zl}\p{Zp}]/u`. Do not use `\p{C}`: it also refuses emoji newer than the reader's phone.

- [ ] **Step 6: Run** `node tests/run.mjs`. Expected: all pass. If a pinned link differs, the encoder is wrong, not the pin.

- [ ] **Step 7: Commit** `next/js/travel` and the test: `Next: a cat as a record, and the link that carries it`.

---

### Task 2: Drawing a cat from its record

**Files:**
- Create: `next/js/travel/parts.js`, `next/js/travel/look.js`, `tests/tools/png.mjs`, `tests/tools/cats.mjs`
- Test: `tests/next-look.test.mjs`

**Interfaces:**
- Consumes: `COLOURS`, `PARTS`, `SAMPLES`, `COATS`; `KEDI` from `/js/content/catlib.js` (`poses`, `idle`).
- Produces, `parts.js`: `MAPS` (18 maps of 16 strings), `CUT`.
- Produces, `look.js`:

```js
export const FRAMES                                         // the 18 frame names
export function poseFrame(pose, step = 0, tick = 0)         // → frame name; an unknown pose gives 'sit'
export function catKeys(cat, frame, kitten = false)         // → 256 of 'w' 'm' 'h' 'e' 'i' 'a' or null
export function catHex(cat)                                 // → {w, m, h, e, i, a} hex, for bakePixels
export function catSmall(cat)                               // → 64 of [r, g, b] or null: the sitting cat without its outline, for the code
export const isKitten = (cat, day) => …                     // day - cat.born from -1 to 2
```

Keys: coat `w`, markings `m`, light `h`, outline `e`, eyes `i`, accessory `a`.

- [ ] **Step 1: Write `parts.js`.** The frames are `sit sit1 sit2 walk0 walk1 walk2 sleep sleep1 groom groom1 stretch loaf loaf1 crouch crouch1 pounce roll roll1`; a number after a held pose is `KEDI.idle[pose].draw[n - 1]`. Letters: `L R` ears, `f` face, `z` muzzle, `c` chest, `b` back, `s` flank, `g` legs, `p` paws, `t` tail, `y` eyes, `.` empty or outline. `sit` is the model:

```
................    .t......bbccc...
.......L......R.    .t.....bbbccc...
.......LL....RR.    .t....bbssccc...
.......ffffffff.    .tt..bbsssccc...
.......ffffffff.    ..t.bbssssccc...
.......ffyffyff.    ..tbssgggg.gg...
..tt...ffzzzzff.    ...ppggggg.pp...
.tt.....fzzzzf..    ................
```

(left: rows 0 to 7; right: rows 8 to 15.) In the others: the muzzle is the light patch with the nose; the chest is the front column under the head, or the belly in `roll`; the back is the upper edge from neck to tail, about two pixels deep; the flank is the rest of the body; paws are the last one or two rows of each leg; `roll` has no tail. Idle frames copy their pose's map and change only what moved.

Eyes, as `x,y`: sit, sit1, walk1, walk2, pounce `9,5 12,5`; walk0 `9,6 12,6`; sit2, groom, groom1 `8,5 9,5 12,5 13,5`; loaf `9,7 12,7`; loaf1 `8,7 9,7 12,7 13,7`; crouch, crouch1 `9,10 12,10`; stretch `9,11 12,11`; sleep, sleep1 `9,11 10,11 12,11 13,11`; roll, roll1 `11,11 13,11`.

```js
/** A kitten: rows and columns left out of the grown cat, art and map alike. The space goes to the top and the left. */
export const CUT = {
  sit: [[9, 10, 11], []], groom: [[8, 10, 11], []], walk: [[10, 11, 13], [4, 7]], sleep: [[10], [3, 4, 5]], loaf: [[10, 11, 12], [3, 4]],
  crouch: [[12], [3, 4]], pounce: [[8, 9], [4]], roll: [[9], [5, 6]], stretch: [[9, 10], [4, 5]],
};
```

- [ ] **Step 2: Write the failing tests.**

| Test | Asserts |
|---|---|
| every map fits its drawing | in all 18 frames: art `.` has map `.`; art `w m h` has a part letter and not `y`; art `e` has `.` or `y`; the `y` cells equal the list above |
| every frame shows the cat | each has at least one pixel of L, R, f, z and s, and of t except in `roll` and `roll1` |
| a kitten keeps its eyes | `i` count is the same with and without `kitten` in every frame; the kitten's top drawn row is lower |
| one part can be coloured alone | `parts[9] = 3` turns every tail pixel to `h` and changes nothing else |
| the nose never disappears | for all 8 patterns and muzzle choices 0 to 3, the nose pixels of `sit` differ from the muzzle pixel beside them |
| eyes show on dark and light cats | `catHex` gives `i` the outline colour for Kedi and the light colour for Zeytin |
| a mark shows in every frame | Zeytin's heart changes at least 4 pixels in each of the 18 frames |
| the clock can be wrong | `isKitten({born: 355}, d)` is true for d = 354, 355, 357 and false for 353, 358; `isKitten({born: 8191}, 356)` is false |
| five clearly different cats | every pair of samples differs by more than 60 in RGB distance on at least 25 pixels of `sit` |

- [ ] **Step 3: Run** `node tests/run.mjs`. Expected: `next-look.test.mjs` cannot load.

- [ ] **Step 4: Implement `look.js`.** `catKeys` works in this order: cut the art and the map for a kitten; colour by pattern; apply the part choices (1 coat, 2 markings, 3 light); draw the nose; the mark; the accessory; the eyes; the outline.

```js
const hash = (x, y) => { const h = Math.imul(x + 99, 2654435761) ^ Math.imul(y + 99, 40503); return (h ^ (h >>> 15)) >>> 0; };
const LIGHT = 'czp';   // chest, muzzle, paws
/** (part letter, drawn key, x, y) → coat w, markings m or light h. Same order as PATTERNS. */
const PAINT = [
  (p, a) => a,
  () => 'w',
  (p) => (LIGHT.includes(p) ? 'h' : 'w'),
  (p, a, x, y) => (a === 'w' && 'bsgtf'.includes(p) && (x + (y >> 1)) % 4 === 0 && !(p === 'f' && y > 4) ? 'm' : a),
  (p, a, x, y) => (a === 'w' && hash(x >> 2, (y + 1) >> 2) % 5 < 2 ? 'm' : a),
  (p) => ('LRzpt'.includes(p) ? 'm' : 'w'),
  (p) => ('LRbt'.includes(p) ? 'm' : LIGHT.includes(p) ? 'h' : 'w'),
  (p, a, x, y) => (a === 'w' && 'bsg'.includes(p) && x % 3 === 1 && y % 2 === 0 ? 'm' : a),
];
```

  - Nose: muzzle pixels drawn `m`. They are `m`, or `e` when the muzzle around them is `m`.
  - Mark: a 6×6 box centred on the bounding box of its place's part, rounded down, painted only on these letters: flank `sbg`, chest `cs`, forehead `f`, back `bs`. Colours 0 to 3 are `w m h e`.
  - Collar: the top chest pixel of each column. Scarf: the top two. Either may be hidden when the chest is.
  - Eyes: outline or light, whichever is further in brightness from the coat (`0.299 r + 0.587 g + 0.114 b`).
  - `catSmall`: drop outline pixels, then each 2×2 block is the eye colour if it holds an eye, else its most common colour, else null.

- [ ] **Step 5: Run** `node tests/run.mjs`. Expected: all pass.

- [ ] **Step 6: Look at it.** `tests/tools/png.mjs` exports `png(w, h, rgbAt) → Buffer` (port from `coats.mjs`). `node tests/tools/cats.mjs` writes `shots/cats.png` (the five cats in all 18 frames, grown and kitten) and `shots/coats.png` (24 coats in each of their patterns), 4 px per pixel on `#d1b187`. Open both. Fix any map where a stripe, part or mark lands somewhere a cat does not have it, and check that `shots/coats.png` matches the draft `coats.png`.

- [ ] **Step 7: Commit:** `Next: a cat drawn from its record, in every pose, grown or kitten`.

---

### Task 3: The code

**Files:**
- Create: `next/js/travel/qr.js` (from `js/share/qr.js`), `next/js/travel/qrlook.js` (from `js/share/qrlook.js`), `tests/tools/codes.mjs`, `tests/tools/read.swift`
- Test: `tests/next-qr.test.mjs`

**Interfaces:**
- Consumes: `codeFor`, `catSmall`, `SAMPLES`, `png`.
- Produces: `qrMatrix(segments, force)` with `segments` a list of `['alpha' | 'digits' | 'byte', text]`, returning the matrix with `own`, `blk`, `fix` as before; `QR_LOOKS`; `qrScale(w)`; `qrPixels(segments, look, cat64) → {w, data, cat}`.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| bytes alone match the live encoder | for `'https://postcardsfromkedi.com/'`, 100 and 250 bytes of text: `qrMatrix([['byte', t]])` has the same rows as the live `qrMatrix(qrBytes(t))` |
| the codes stay small | `SAMPLES` give 41, 41, 41, 41 and 45 modules |
| the cat stays big enough | `qrPixels(...).cat` is 11 for the 41s and 9 for the 45 |
| text that does not fit its mode throws | `['alpha', 'kedi']` and `['digits', '12a']` throw |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: `next-qr.test.mjs` cannot load.

- [ ] **Step 3: Change `qr.js`.** Keep level H, the start at version 5 and all matrix code. Replace the byte-only header with one per segment:

| Mode | Indicator | Length bits, version 5–9 / 10–26 / 27–40 | Data |
|---|---|---|---|
| digits | 1 | 10 / 12 / 14 | 3 digits in 10 bits, 2 in 7, 1 in 4 |
| alpha | 2 | 9 / 11 / 13 | pairs `45a + b` in 11 bits, a single one in 6; order `0-9 A-Z space $%*+-./:` |
| byte | 4 | 8 / 16 / 16 | UTF-8 |

  Drop `QR_MAX` and `qrBytes`.

- [ ] **Step 4: Change `qrlook.js`.** `qrPixels` takes the 64 cat cells directly. Drop `catOf8`, `closestLook`, `worldCat` and the import of `format.js`. Import the starters from `/js/content/starters.js`.

- [ ] **Step 5: Run** `node tests/run.mjs`. Expected: all pass.

- [ ] **Step 6: Read them back.** `node tests/tools/codes.mjs` writes each sample's code to `shots/` at full size and at 250 px wide, runs `swift tests/tools/read.swift <files>` (one `VNDetectBarcodesRequest` per file, printing the text it finds), and compares with `SITE.toUpperCase() + '#' + pack(cat)`. Expected last line: `read 10 of 10`.

- [ ] **Step 7: Pin what Vision read.** Add a test that the FNV hash (`fnv` in `tests/engine.test.mjs`) of each sample's picture equals the value just checked.

- [ ] **Step 8: Commit:** `Next: codes in mixed segments, small enough to stay a garden`.

---

### Task 4: First cats and arrivals

**Files:**
- Create: `next/js/travel/newborn.js`, `next/js/keep/store.js`, `next/js/keep/arrive.js`
- Test: `tests/next-arrive.test.mjs`

**Interfaces:**
- Consumes: `pack`, `unpack`, `dayOf`, `COATS`, `HABITS`.
- Produces:

```js
export function newborn(rnd, day, visitor = null)                  // newborn.js → Cat
export function openStorage()                                      // store.js → localStorage or null, never throws
export function createKeep(storage, { prefix = 'next:' } = {})     // → {me(), visits(), saveMe(me), saveVisits(v)}; saves return true or false
// me() → {cats: Cat[], out: id | null}      visits() → {day, guests: Cat[], kitten: Cat | null}
export function arrive({ hash, keep, rnd, now })                   // arrive.js → {mine, guests, owner, news, saved}
//   mine: Cat   guests: Cat[], newest last   owner: boolean   news: 'visit' | 'unread' | 'home' | null   saved: boolean
export function keepKitten(keep)                                   // moves the kitten to me() and lets it out → boolean
```

- [ ] **Step 1: Write the failing tests** with a `Map`-backed storage like `memoryStorage` in `tests/engine.test.mjs`.

| Test | Asserts |
|---|---|
| a kitten takes after its visitor | over 500 seeds for each sample: every trait within 2 of the visitor's and between 0 and 7; at least one of coat and markings equal; never the same look; `parents` is `[visitor.id % 2 ** 24, 0]`; name `Kedi`; same style; on average 40 to 60% of coat, markings, light, outline and pattern match |
| a kitten with no visitor | a coat from `COATS` with one of its own patterns, `parents` null, `mark` null, id not 0 |
| first scan | with sample 1's code: `news` `'visit'`, one guest, not an owner; a second `arrive` with an empty hash gives the same guest and the same kitten |
| the same code twice | still one guest; with a higher `rev` the stored guest is the new version; with a lower one it is unchanged |
| a second friend before the kitten is kept | two guests, newest last, same kitten; a third pushes out the first |
| my own cat comes home | after `keepKitten`, the kitten's own code gives `news` `'home'`, no guest, one owned cat |
| the next day | with `now` one day later the guests are gone and an unkept kitten is still there |
| the clock jumps back | with `now` one day earlier the guests stay |
| a cut link | `'#' + PINNED[0].slice(0, 50)` gives `'unread'` and still a cat to look at; `'#about'` gives null |
| storage is blocked | `createKeep(null)` and a storage whose `setItem` throws: a guest and a kitten, `saved` false, no error |
| storage is damaged | `next:kedi:me` holding `'{'`, `'[]'`, `'null'` or a cat with a wrong digit: no error, and an unreadable cat is still in the stored text after the next `saveMe` |
| the live game is untouched | every key written starts with `next:kedi:` |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: `next-arrive.test.mjs` cannot load.

- [ ] **Step 3: Implement `newborn`.** Take a random coat from `COATS`. With a visitor, a coin decides which of the two gives coat and outline; the other gives markings and light. Another coin picks the visitor's pattern or one that suits the random coat. Each body part copies the visitor's choice half the time, else 0. The habit is the visitor's half the time, else random. No accessory and no mark. If the result looks exactly like the visitor, take the next random coat.

- [ ] **Step 4: Implement `store.js`.** Keys `kedi:me` `{v: 1, out, cats: [{code}]}` and `kedi:visits` `{v: 1, day, guests: [code], kitten: code | null}`. Each `code` is `pack(cat)` and is read with `unpack`, so storage gets the same checks as a link. Entries that cannot be read are kept in the text and left out of the answer.

- [ ] **Step 5: Implement `arrive`.** A hash is a cat link when it matches `/^#\d{20}/`; anything else is ignored. Guests leave when `dayOf(now)` is later than the stored day.

- [ ] **Step 6: Run** `node tests/run.mjs`. Expected: all pass.

- [ ] **Step 7: Commit:** `Next: a scan becomes a visit, and a newcomer gets a kitten`.

---

### Task 5: Several cats in one garden

**Files:**
- Create: `next/js/mind/visit.js`, `next/js/sim/sim.js`
- Test: `tests/next-sim.test.mjs`

**Interfaces:**
- Consumes: `shownName`; from `/js/`: `BEHAVIOURS`, `createBrain`, `drift`, `createEmotion`, `push`, `settle`, `createBody`, `setRoute`, `stop`, `advance`, `stepOf`, `lookAt`, `route`, `nearest`, `bfs`, `createCreatures`, `habitatFields`, `stepCreatures`, `phaseAt`, `lightOf`, `line`, `createEmitter`, and `query.js`.
- Produces:

```js
export function behavioursFor(role, awakeFor = 0)   // visit.js → list for createBrain; role 'mine' | 'guest'; no nap before awakeFor seconds
export const oldTraits = (t) => …            // {curious: c/7, playful: l/7, lazy: 1 - l/7, affectionate: f/7}
export function createSim(world, residents, { now, random } = {})   // residents: [{cat, role}], mine first, newest guest last
// sim.update(dt)   sim.on('say', ({id, text}) => …)   sim.on('met', () => …)
// sim.state = {t, light, cats: [{cat, role, x, y, face, pose, step, marks}], creatures: [{sprite, x, y, face, frame}]}
```

Positions are tile centres, interpolated between steps, as in the live `sim.state`. `marks` holds `'zzz'` or `'fright'`.

- [ ] **Step 1: Write the failing tests.** Run every sample as guest with a kitten from `newborn`, in all three starters, by day (13:00) and night (23:00), two seeds each. The ten-minute runs use only Boncuk and Duman, so the file takes a few seconds.

| Test | Asserts |
|---|---|
| the visitor is in sight from the start | at `t = 0` it stands on an open tile 3 to 6 steps from the kitten, at most 3 columns and 3 rows away |
| the kitten notices | by 2 s it faces the visitor; `met` fires once, between 3 and 15 s |
| nobody sleeps through a visit | no `sleep` pose in the first 120 s |
| ten quiet minutes | no error, every position finite and on an open tile, both cats in one tile under 2% of the time over all runs |
| two cats named Kedi | lines about the guest begin `The other Kedi` |
| a background tab does not skip the meeting | after one `update(60)`, `sim.state.t` is at most 0.5 |
| one cat alone is fine | with only `mine`: ten minutes, no error, `met` never fires |
| two visitors | with an earlier and a new guest: only the new one walks in, ten minutes without an error |
| nowhere to stand | a world with one open tile: no error, the guest is placed on it |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: `next-sim.test.mjs` cannot load.

- [ ] **Step 3: Implement `visit.js`.** Reuse from `BEHAVIOURS`, by id: `drink eat nap groom loaf sit sitBy toy fish watch chase zoomies wander flee scared`. The nap scores 0 while `ctx.t < awakeFor`; the sim passes 120 for every cat when there is a guest, else 0. Add two behaviours, both scoring 0 and `interruptible: false`, started with `brain.force`:

| | Starts | Does |
|---|---|---|
| `arrive` (the newest guest; an earlier one is already in the garden) | at once | walks to a tile 2 steps from the other cat; `trot` when bold is 5 or more, `sneak` at 2 or less, else `walk`; then sits facing it for 3 s |
| `notice` (mine) | at 0.6 s | turns to the guest and crouches 1 s; waits until it sits, 4 s at most; when curious + friendly is 6 or more, sneaks beside it, crouches 1.2 s and sits 1.5 s, otherwise sits facing it 3 s; then `met` |

- [ ] **Step 4: Implement `sim.js`.** Port `two.mjs`: one object per cat holds its body, feelings, needs, brain and timers. It must offer what those behaviours read, and nothing else:

  `t w h world phase creatures needs em traits life flags novel items wish rnd body brain carry open cell cx cy dist reachable safe targets favCells around thingAt thingBy besideName creatureName pointerFresh level likeSpot bond heart mark emit maybeGift feel say sayAt walkTo walk`

  - Fixed values: `wish` null, `items` `{}`, `life` `{bowl: 100}`, `pointerFresh` null, `level` 0, `favCells` empty, `maybeGift` false; `likeSpot`, `bond`, `heart`, `emit` do nothing.
  - `open` leaves out a tile where another cat stands still, for choosing and planning. Whether a cat is blocked is decided by the world alone, so a cat is never moved by force.
  - Start energy is 85. Each creature is stepped with the nearest cat as its `host.cat`.
  - `say` fills `{name}` with `shownName` and makes the first letter a capital.
  - `update` advances 0.5 s at most and runs whole steps of `STEP`.

- [ ] **Step 5: Run** `node tests/run.mjs`. Expected: all pass.

- [ ] **Step 6: Commit:** `Next: a list of cats in one garden, and a kitten that notices`.

---

### Task 6: Drawing the garden

**Files:**
- Create: `next/js/render/scene.js`
- Test: `tests/next-scene.test.mjs`

**Interfaces:**
- Consumes: `catKeys`, `catHex`, `poseFrame`, `isKitten`; from `/js/`: `createBaker`, `bakePixels`, `bakeIcon`, `makeCanvas`, `activePalette`, `frameOf`, `isBig`, `bigBlocks`, `ICONS.fright`; `sim.state`.
- Produces:

```js
export function tileFor({ width, height, dpr, world, zoom })     // → device px per tile; zoom 'home' | 'arrival'
export function cornerFor(focus, view, tile, world)              // → {x, y}: device px of the view's top-left in the world
export function createScene(canvas, world, { day, reduced })     // → {resize(view), draw(state, dt), invalidate()}
// view = {width, height, dpr, zoom, inset: {top, right, bottom, left}} in CSS px
```

- [ ] **Step 1: Write the failing tests** (pure functions, no canvas).

| Test | Asserts |
|---|---|
| tiles are whole multiples of 16 device px | 390×844 at 3: home 96, arrival 144; 412×915 at 2.625: 80 and 128; 1440×900 at 1 with a 20×20 world: 48 and 48; with 64×64: 32 and 48 |
| the view stays inside the world | at the arrival scale, a focus in each corner of a 20×20 world on 390×844 never shows past the edge |
| a small world sits in the middle | 20×20 at 1440×900: the world has equal ground left and right within the area the strip leaves free |
| turning the phone keeps both cats in sight | for 390×844, 844×390 and 360×640 with a 180px strip, two cats 3 columns and 3 rows apart are both whole and clear of the strip |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: `next-scene.test.mjs` cannot load.

- [ ] **Step 3: Implement `scene.js`.**
  - Terrain: one canvas at 16 px per tile for the whole world, painted at the start and when an animated frame changes (every 0.4 s). A frame then costs one scaled `drawImage` for the ground. Ground outside the world is the world's background colour.
  - `ponytail:` repaint the whole terrain layer on a frame change; repaint only the moving tiles if the frame budget fails.
  - Cats: bake each `catKeys` frame once per cat, revision and age. Draw at one tile, mirrored when `face` is -1, snapped to a sixteenth of a tile, sorted by `y` with the creatures, with the live renderer's soft shadow.
  - Marks: `world.cat.zzz` above a sleeping cat, `ICONS.fright` above a frightened one. Day light as in the live renderer.
  - Focus: the middle of all cats while they fit in the free area, else mine. It glides there. Under reduced motion it moves only when a cat would leave the view, cats step from tile to tile, and idle frames do not play.

- [ ] **Step 4: Run** `node tests/run.mjs`. Expected: all pass. The picture is checked in Task 7.

- [ ] **Step 5: Commit:** `Next: the garden on its own layer, with a camera that follows the cats`.

---

### Task 7: The page and the arrival strip

**Files:**
- Create: `next/index.html`, `next/css/strip.css`, `next/css/fonts.css`, `next/js/ui/strip.js`, `next/js/first.js`, `fonts/doto-900-latin.woff2`, `fonts/doto-900-latin-ext.woff2`, `fonts/OFL-Doto.txt`, `tests/tools/browser.mjs`, `tests/tools/page.mjs`
- Test: `tests/next-page.test.mjs`

**Interfaces:**
- Consumes: everything above.
- Produces: `createStrip(root) → {name(text), print(text), action(label | null, fn), inset()}`; with `?debug`, `globalThis.kedi = {sim, scene, arrival}`.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| imports go down only | every `import` in `next/js/**` follows the order in Global Constraints |
| the preload list is right | the `modulepreload` links in `next/index.html` are exactly the modules `first.js` reaches |
| the first load is small | page, `strip.css` and those modules: at most 40 files and 120 KB gzipped |
| the preview stays out of search | `next/index.html` has `<meta name="robots" content="noindex">` |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: `next-page.test.mjs` fails, no such file.

- [ ] **Step 3: Get the font.** Doto 900, latin (3.9 KB) and latin-ext (3.0 KB, needed for names like Şeker), from `https://fonts.googleapis.com/css2?family=Doto:wght@900` with a Chrome user agent. The licence is `https://raw.githubusercontent.com/google/fonts/main/ofl/doto/OFL.txt`. `fonts.css` declares these and the DM Mono files already in `fonts/`, with their `unicode-range`.

- [ ] **Step 4: Write the page.** A full-window `<canvas data-world role="img" aria-label="The garden">` and:

```html
<aside class="strip" data-strip><div class="paper">
  <header><h1 data-name></h1><time data-clock></time></header>
  <ol class="log" data-log aria-live="polite"></ol>
  <div class="act" data-act hidden></div>
</div></aside>
```

  `strip.css` takes its values from the spec's table in section 7. The torn edge is a mask on `.paper`:

```css
--tear: conic-gradient(from 135deg at top, #0000, #000 1deg 89deg, #0000 90deg) 50%/8px 100%;       /* phone: torn at the top */
--tear: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50%/8px 100%;    /* from 900px: torn at the bottom */
```

  The button is 36px tall with a touch area of 44px, white on red. A long name is cut with an ellipsis and never widens the strip.

- [ ] **Step 5: Write `strip.js` and `first.js`.** Start-up order: storage, `arrive`, world (`fromJSON(STARTERS[mine.style])`), sim, scene, strip, first frame. After the first frame, load `fonts.css`. Clear the address with `history.replaceState` only when `saved` is true. On `hashchange`, reload. Resize the scene when the window or the strip changes size.

| Opening | Name | First line | Button |
|---|---|---|---|
| newcomer with a visitor | the visitor's | `Kedi is visiting` (its name) | `Keep this kitten`, after `met` |
| newcomer without one | the kitten's | the bank's `look` line | `Keep this kitten`, at once |
| owner with a visitor | the visitor's | `Kedi is visiting` | none in this step |
| owner alone, or its own cat scanned | mine | the bank's `look` line | none |

  An unreadable code adds `This code could not be read.` When `saved` is false: `This browser won't keep your cat after you leave.` After "Keep this kitten": the name becomes the kitten's, the button goes, the log prints `Kept`, and the garden goes to the home scale. If keeping fails, the button stays and the storage line is printed. After that the log takes one `say` line every 5 s at most and keeps the last 4 on a phone, 12 on a wide screen.

- [ ] **Step 6: Run** `node tests/run.mjs`. Expected: all pass.

- [ ] **Step 7: Check it in a browser.** Port `load/lib.mjs` to `tests/tools/browser.mjs`: take Chrome from `$CHROME` or the Playwright cache, and make the certificate with `openssl` in a temporary folder at run time. `node tests/tools/page.mjs` opens `/next/#` + each sample's digits at 390×844, 360×640 and 1440×900 and saves `shots/next-*.png`. It must print `ok` for each of these:
  - no page error; the visitor's name is in the strip; the address ends in `/next/` after the first frame;
  - after a reload, the same two ids;
  - "Keep this kitten" appears within 15 s, works by keyboard, and leaves an owned cat after a reload;
  - at least 130px of garden above the strip on phones, and no sideways scroll with the name `WWWWWWWWWWWW`;
  - with `localStorage` throwing: both cats, the storage line, and the digits still in the address;
  - with reduced motion: no running CSS animation.

- [ ] **Step 8: Look at the screenshots** beside the mockup `.claude/redesign/mockups/c.html` in its arrival state. The strip must be as fine and compact as there.

- [ ] **Step 9: Commit:** `Next: scan a code and the cat walks in`.

---

### Task 8: The five codes, and the way in from the root

**Files:**
- Create: `next/codes.html`
- Modify: `index.html` (one line, directly after `<meta charset="utf-8">`)
- Test: `tests/next-page.test.mjs`

**Interfaces:**
- Consumes: `SAMPLES`, `codeFor`, `linkFor`, `qrPixels`, `qrScale`, `QR_LOOKS`, `catKeys`, `catHex`, `COATS`.

- [ ] **Step 1: Write the failing test.** Take the `RegExp` out of the line in `index.html`. It matches `'#' + PINNED[0]` and `'#' + PINNED[0].slice(0, 30)`, and not `''`, `'#'`, `'#about'` or `'#2026'`. The script comes before the first `<link>`.

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL, no such line.

- [ ] **Step 3: Add the line.** Cut links are passed on too, because the new page can explain them.

```html
<script>/^#\d{20}/.test(location.hash) && location.replace('next/' + location.hash)</script>
```

- [ ] **Step 4: Write `next/codes.html`** (`noindex`, not linked from anywhere). For each test cat: its name, the sitting cat at 8× size, its code at 320px, and its link as a tappable link. Below that, every frame grown and as a kitten, and all 24 coats. When printed, each code is 5 cm wide and only the codes are shown.

- [ ] **Step 5: Run** `node tests/run.mjs`, then add to `page.mjs`: `/#` + digits ends at `/next/` with the visitor on screen, and `/` alone still opens the live game with no error. Expected: `ok` for both.

- [ ] **Step 6: Commit:** `Codes for five test cats; a cat link at the root opens the new page`.

---

### Task 9: Is it fast enough?

**Files:**
- Create: `tests/tools/load.mjs` (from `load/measure.mjs`)

- [ ] **Step 1: Port the script.** Five runs on the slow 4G profile; print the middle one for `/next/#<digits>` and for `/#<digits>`. Then, at CPU 4× with a third resident: the mean time of 400 `sim.update(0.1)` and of 400 `scene.draw`, reading one pixel back so that the drawing is really finished. Exit code 1 when a limit in Global Constraints is broken. The root address may take 3 s, because it opens two pages.

- [ ] **Step 2: Run** `node tests/tools/load.mjs`. Expected: every row within its limit. If the cat is late, look first at `fromJSON` and at files that are missing from the preload list. If the frame is slow, use the `ponytail:` note in `scene.js`.

- [ ] **Step 3: Write the numbers** into the spec's budget table as a new column, "Step 1".

- [ ] **Step 4: Commit:** `Next: load and frame budgets measured`.

---

### Task 10: On real phones

> **Changed on 23 December 2026:** the owner merged step 1 into local `main` and wants nothing pushed. Phones test a copy served from this computer: `/next/codes.html` now makes codes for the address it is opened at. Step 2 below no longer applies.

The codes hold the final address, so phones can only be tested once `next/` and the line in `index.html` are on `main`. **Ask the owner before merging or pushing.** The live game stays as it is for everyone without a cat link.

- [ ] **Step 1: Full check.** `node tests/run.mjs`, `node tests/tools/codes.mjs`, `node tests/tools/page.mjs` and `node tests/tools/load.mjs` all pass on the branch.

- [ ] **Step 2: Ask the owner,** then merge and push. Check that `https://postcardsfromkedi.com/` still opens the live game and that `/next/codes.html` opens.

- [ ] **Step 3: The owner scans** from `/next/codes.html` on a computer screen, with the phone's own camera. Write the answers into section 12 of the spec.

| Question | iPhone | Pixel | Samsung |
|---|---|---|---|
| Are all four 41×41 codes read, with the right cat? | | | |
| Is the 45×45 code (Şeker) read? | | | |
| Is the cat there in under three seconds? | | | |
| Is a link sent in WhatsApp or Messages opened whole? | | | |
| With the site on the home screen, where does a scan open? | | | |
| In Instagram's browser: is the kitten there after closing and opening again? | | | |

- [ ] **Step 4: Judge the step.** Five clearly different cats? Does the kitten seem to notice? If a code is not read on a phone, stop and fix the code before step 2, because the record is frozen when step 2 is accepted.
