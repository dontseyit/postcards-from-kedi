# Step 6: Families and Clips. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The last moment of a meeting can be sent as a six-second clip with the cat's code in it. When two cats have grown close, a kitten comes that takes after both, and a page shows who takes after whom.

**Architecture:** The garden already hands out its state as plain data for every frame. The page keeps the last six seconds of it, and a clip is that data drawn again onto the postcard and encoded by the browser's own `VideoEncoder`, with a small MP4 writer of ours around it. A kitten is a pure function of two cats and the keeper's own, so nothing is stored until it is kept. The tree is worked out from the two parents every cat already carries. **The work stops after Task 3,** when the owner sends a clip from real phones. Part B, the families, starts on the owner's word.

**Tech Stack:** ES modules in the browser, no build, no dependencies. WebCodecs (`VideoEncoder`, H.264). Node 22+ for tests (`node tests/run.mjs`), headless Chrome and macOS Vision for the checks that need them.

**Spec:** `docs/superpowers/specs/2026-12-23-travelling-cats-design.md`. Sections 5, 7, 11 and 12 matter here.

## Global Constraints

- **Nothing is ever pushed or published** (owner, 23 December 2026). Work on the branch `next-step-6`; merging into local `main` needs the owner's word.
- No backend, no build step, no dependencies. ES modules only. Safari and iOS 17 or later, Chrome and Samsung Internet from the last two years, Firefox. Clips are an extra that disappears where a browser can't make them.
- Imports go down only: `first.js`, then `ui`, then `sim`, `render`, `keep`, `count.js`, then `mind`, `travel`, then `content`, `core`, `world`. Every export is used by the game, every file is reached.
- Before the cat: at most 40 files and 120 KB (now 39 and 107), cat on screen in 1.6 s on the slow 4G profile. A frame at most 5 ms and a step 0.5 ms, at CPU 4×. **No new file loads before the cat.**
- **Version 1 of the cat's record is frozen,** and so is `js/mind/meeting.js`: changing it would rewrite friendships.
- **It is an outdoor world: no furniture** (owner, 24 December 2026).
- **No cat sentence is written for this step.** The words on the pages are the ones in this plan.
- Everything read from a link, a file or storage is untrusted. Names reach the page through `textContent`, an input's `value` or `fillText` only.
- Colours, type and sizes from the spec's section 7. Red marks the main action, the prompt sign and the current choice. No violet. At least 130px of garden shows on a phone.
- Everything that can be tapped can also be done with a word or the keyboard. Under reduced motion nothing plays by itself.
- The browser suites (`loop`, `page`, `codes`, `load`) run one after another, never side by side.
- Commit messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. **The phone takes the encoder away in the middle of a clip** (another app, a locked screen), or the button is tapped twice. One sentence says so, the page stays usable, and the next try works. Test in Task 3.
2. **The page is reloaded, or open twice, while a kitten waits.** The same kitten is there again that day, and it is kept once. Test in Tasks 4 and 5.
3. **A cat with a made-up family** from a stranger's link: its own parent, two cats that are each other's parents, one that names my cat. The page shows one step at a time and never loops. Test in Tasks 4 and 6.
4. **No room:** 20 cats, storage that is full or switched off, a garden without three free tiles in a row. Nobody is lost, and nothing is promised that can't be kept. Test in Tasks 4 and 5.
5. **A garden left open for hours on a 120 Hz screen,** or paused, or built in while a kitten comes. The film never grows past six seconds, and the kitten's button is still there afterwards. Test in Tasks 2 and 5.

## Decisions this plan makes

The owner can change any of them when reviewing. The first two are matters of taste; the rest follow from measurements.

- **A kitten isn't born, it comes.** "A kitten has come. It takes after Duman and Luna." No mothers, no fathers, no breeding, and any two cats will do. The reason is the core loop: a friend's first cat takes after yours, so nearly all cats among friends are related. A rule against relatives would mean that the two people who play together most never see a kitten.
- **It comes when two cats cuddle or play,** because then the reason can be seen on the screen. Both must be grown (three days old). By their second meeting 19% of pairs have got there, by the fourth 51%, by the eighth 97%. The other rule I tried, "whenever they get along", gives 57% by the second meeting, and it is one line to change.
- **One kitten for each pair and each player.** Not kept, it comes again at the next cuddle; nothing is lost by waiting. Your friend gets another kitten of the same two, a littermate.
- **It takes after both by halves you can see:** coat and outline from one, markings and light colour from the other, the pattern of one, body parts mostly from one, each trait somewhere between the two. No mark and nothing to wear. When it would be the double of either, new markings come from the list of good coats.
- **Keeping it doesn't put your cat away.** The new one is asleep with your others. Its family page opens, with its name ready to be changed and "Let Kedi out" below.
- **With 20 cats no more kittens come,** and nothing is said about it.
- **The tree shows one cat with who it takes after and who takes after it.** Tap any of them to go on from there. No drawn tree: on 320px a second generation has no room, and two cats may take after each other's families.
- **When a visitor takes after a cat you know, the strip says so.** It is the only way to see how far your cat has got, and it needs no server.
- **A clip is made when asked for,** not with every visit to Send. It took 0.7 to 1.6 seconds here, real phones will tell, and you see it before you send it. On a phone that is also the only sure way: the share sheet opens only right after a tap.
- **MP4 with H.264 and nothing else.** `MediaRecorder` was the alternative: it needs the whole six seconds, gives WebM in some browsers, and there are reports of broken MP4 files from it in Safari 18.4 and 26. Firefox on Android can't encode and shows no button.
- **No sound,** as in the whole game.

## What was measured before writing

The drafts are in `/Users/zor/Developer/cat-in-a-garden/.claude/redesign/step6/` (git-ignored). Port from them where a task says so.

| Draft | Shows |
|---|---|
| `clip-draft.mjs`, `clip-big.mp4`, `play.swift`, `firefox.mjs` | the clip and its file, in Chrome and Firefox, opened by Apple's player |
| `kitten-draft.mjs`, `sheet.mjs`, `kittens.png` | 20 pairs with six kittens each |
| `often.mjs` | when a kitten comes, by two rules |
| `sim-draft.js`, `visit-draft.js`, `join.mjs`, `trio.png` | a kitten meets the two, in 300 gardens |
| `four.mjs` | what a fourth cat costs |
| `ui-draft.js`, `ui.mjs`, `all-390.png`, `all-320.png`, `all-1280.png` | the new pages in the running game |

- **Making a clip.** Six seconds at 1080 × 1350 and 30 pictures a second: 0.7 s here, 1.6 s with the processor slowed four times, 274 KB. In Firefox 0.9 s and 800 KB. ffmpeg and Apple's AVFoundation open both, and Vision reads the code from a single picture of the film.
- **The simplest H.264 profile** (`avc1.42E028`) costs nothing in size and can't put pictures out of order, so the writer needs no table for that: about 25 lines.
- **Keeping six seconds of the garden** takes 127 KB as text.
- **Kittens.** In 6,000 families none was the double of a parent. With strangers 5% needed markings from the list, with a cat and its own kitten 78%. Among six friends who only pair among themselves there are still five or six different looks after twelve generations.
- **A fourth cat:** a step 0.28 ms instead of 0.20, a frame the same, at CPU 4×.
- **The three together.** With a row of three free tiles to meet on, all 300 kittens sat between the two after 1.8 to 3.8 s. Without it the cats were up to five tiles apart, and one was on the rock.
- **Room.** At 390 × 844 no new page scrolls. At 320 × 568 the family page scrolls once a cat has more than two kittens. Four buttons on Send take the same two rows as three do today; on a sideways phone the code has to give up 44px for them.
- **Not tried by me:** a real phone, and Safari. That is what the stop after Task 3 is for.

## Files

| File | Holds |
|---|---|
| `js/core/mp4.js` (new) | encoded pictures in, an MP4 file out |
| `js/render/picture.js` | the postcard, now drawn once and shown with any state of the garden |
| `js/render/clip.js` (new) | the film: which states, the encoder |
| `js/ui/clippage.js` (new) | the clip, to look at and to send |
| `js/travel/kitten.js` (new) | a kitten that takes after two cats |
| `js/keep/family.js` (new) | everyone this device knows, who takes after whom, whether a kitten waits, keeping it |
| `js/ui/familypage.js` (new) | the page `family` |
| `js/sim/sim.js`, `js/mind/visit.js` | a cat that joins while the garden runs; the three together |
| `js/first.js`, `js/ui/desk.js`, `sendpage.js`, `catpage.js`, `lists.js`, `css/pages.css` | the words and buttons |
| `tests/clip.test.mjs`, `tests/family.test.mjs` (new), `tests/tools/loop.mjs`, `page.mjs`, `codes.mjs`, `load.mjs` | automatic checks |

---

## Part A: clips

### Task 1: The file

**Files:**
- Create: `js/core/mp4.js`, `tests/clip.test.mjs`

**Interfaces:**
- Produces: `mp4({ width, height, fps, description, frames }) → Blob` of type `video/mp4`. `description`: the encoder's `avcC` as an `ArrayBuffer` or a view. `frames`: `{ data: Uint8Array, key: boolean }[]`, in order. Throws a `RangeError` without frames or without a description.

- [ ] **Step 1: Write the failing tests** in `clip.test.mjs`, with three made-up frames of 5, 9 and 2 bytes, the first and the third key frames. A small reader in the test walks the boxes.

| Test | Asserts |
|---|---|
| the parts in order | `ftyp`, `moov`, `mdat`, and their sizes add up to the whole file. `moov` first, so a chat can show it before all of it has arrived |
| the tables | `stsz` is 5, 9, 2; `stss` is 1, 3; `stts` is one entry of 3 × 3000 at 90,000 a second and 30 fps; `mvhd`, `tkhd` and `mdhd` all last 9000 |
| the address | `stco` points at the first byte of the first frame, and the frames lie there one after the other |
| the picture | `avc1` and `tkhd` say 1080 × 1350; `avcC` is the description byte for byte, also when it came as a view into a larger buffer |
| nothing to write | no frames, or no description: `RangeError` |

- [ ] **Step 2: Run** `node tests/run.mjs clip.test.mjs`. Expected: FAIL, the module is not there.
- [ ] **Step 3: Implement.** Port the part marked "the file" from `clip-draft.mjs`: a `box(name, ...parts)` helper and one nested expression. All frames are one chunk.
- [ ] **Step 4: Run** it again. Expected: PASS. Not `run.mjs` as a whole yet: nothing in the game uses the file before Task 2.
- [ ] **Step 5: Commit** together with Task 2.

---

### Task 2: The film

**Files:**
- Create: `js/render/clip.js`
- Modify: `js/render/picture.js`, `js/first.js`
- Test: `tests/clip.test.mjs`, `tests/tools/codes.mjs`

**Interfaces:**
- Consumes: `mp4()` from Task 1.
- Produces, `picture.js`: `postcard({ world, state, cat, others, day, date, code, site }) → Promise<{ canvas: HTMLCanvasElement, show(state, dt): void }>`: the paper is drawn once, `show` puts the garden above it. `state` is the height, and decides the view and who is in it. `others: Cat[]` replaces `other`. `picture(o) → Promise<Blob>` is `postcard`, `show(o.state, 0)`, `toBlob`.
- `clip.js`: `canClip() → boolean`: whether there is a `VideoEncoder`. `filmed(reel, fps = 30) → State[]`: for each picture of the film the last state that is not later. `clip({ reel, ...the same as picture }) → Promise<Blob>`; rejects when the browser can't, with nothing left open.
- `first.js`: `moment() → { state, others, date, reel }`. `reel: State[]`, oldest first, about 6 s: four before the height and two after it, or the last six of the garden when nobody has met.

- [ ] **Step 1: Write the failing tests** in `clip.test.mjs` for `filmed`: 60 states a second give 30; 24 a second give 30, some twice; a gap of a second holds the picture before it; one state gives one; the first and the last state are always in it. And in `codes.mjs`, beside the picture: a clip of the same meeting in each of the three gardens, loaded into a `<video>`. Its length is 5.9 to 6.1 s, its size 1080 × 1350, and the code is read by Vision from pictures at 0, 3 and 5.9 s.
- [ ] **Step 2: Run** `node tests/run.mjs clip.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement `picture.js`.** Only a split; the picture stays the same pixel for pixel (`codes.mjs` and `postcard` in `loop.mjs` check it). With several others the view holds all of them, and the second line reads "with Luna and Mila".
- [ ] **Step 4: Implement `clip.js`** from the draft: `avc1.42E028`, 4 Mbit/s, 30 a second, a key frame every 60, `avc: { format: 'avc' }`. First `isConfigSupported`. Wait for `dequeue` while more than four pictures are queued, and give the page a turn (`setTimeout`) after every 8th picture, so that the garden keeps moving. An encoder's `error`, or pictures that come back out of order, reject. `finally`: close the encoder if it isn't closed.
- [ ] **Step 5: Implement the reel in `first.js`,** in `frame()`: note `sim.state` when 1/31 s or more of the garden's own time has passed since the last one, drop what is older than 6 s. Two seconds after a height keep a copy for it. A paused garden adds nothing, because its time stands still.
- [ ] **Step 6: Write the test for a long evening** in `loop.mjs`, part `postcard`: one hour of garden at 120 frames a second leaves at most 187 states in `moment().reel`, and they span at most 6.1 s; after a pause the same.
- [ ] **Step 7: Run** `node tests/run.mjs`, then `loop.mjs postcard`, then `codes.mjs`. Expected: all pass, except that `run.mjs` names `clip.js` as a file nothing reaches. Task 3 ends that.
- [ ] **Step 8: Commit** together with Task 3.

---

### Task 3: Make a clip

**Files:**
- Create: `js/ui/clippage.js`
- Modify: `js/ui/sendpage.js`, `js/ui/desk.js`, `js/ui/lists.js`, `css/pages.css`
- Test: `tests/tools/loop.mjs` (new part `film`), `tests/tools/page.mjs` (`words`, `codes`), `tests/desk.test.mjs`

**Interfaces:**
- Consumes: `clip()`, `canClip()`, `app.moment()`.
- Produces: the word `clip`. `sendpage.js` exports `fileOf(name, making) → Promise<File>`, with the file's ending from the blob's type, and `handOver(made, strip, { failed, held }) → Promise<'shared'|'cancelled'|'saved'|'unsure'>`, with the sentences for this kind of file. `clippage.js`: `clipPage(app, desk) → Promise<Node[]|undefined>`.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| four buttons | Send link, Send picture, Make a clip, Copy link, two by two; on a computer Copy link, Save picture, Make a clip. Without `VideoEncoder` it is as today, `help` doesn't list `clip`, and typing it answers "This browser can't make clips" |
| Send stays quick | opening Send doesn't load `clip.js` or start an encoder (`load.mjs` keeps its 200 ms) |
| the clip | after a meeting: "Making the clip", then the page with a `<video>` that plays, muted and in a loop, and one red button, "Send clip". It shares `clip-Kedi.mp4`, of type `video/mp4`, alone, without text. The film is of the height of the meeting, though the garden has moved on. It counts as `sent` once, when it was shared or saved |
| closed again | closing the share sheet is no error and downloads nothing; a refused share tries a download |
| a computer | "Save clip" downloads it and says "Look in your downloads" |
| the encoder is taken away | a stub that fails at the 50th picture, and one that says it doesn't support the size: "The clip could not be made", the page that was open stays, nothing is left running, and without the stub the next try works |
| tapped twice, or left | two taps make one clip; another page opened meanwhile stays open |
| reduced motion | the clip doesn't start by itself; its controls start it |
| sizes | at 390 × 844, 320 × 568, 844 × 390 and 1280 × 800: the clip, whole, and its button are in sight without scrolling, at least 130px of garden; on Send the code and all four buttons too |

- [ ] **Step 2: Run** `node tests/tools/loop.mjs film`. Expected: FAIL.
- [ ] **Step 3: Implement.** The page is a promise like the gardens' pages (`late` in `desk.js`), so another page opened meanwhile wins. "Make a clip" runs the word. The `<video>` has the browser's own controls, `playsInline`, and "A clip of Duman and Luna" as its label. Its address is given back (`revokeObjectURL`) when the page has gone. CSS: `.four` two by two; on a sideways phone and a computer `.big canvas` gives up 44px more.
- [ ] **Step 4: Run** `run.mjs`, `page.mjs`, `loop.mjs`, `codes.mjs`, `load.mjs`, one after the other. Expected: all pass, 39 files before the cat.
- [ ] **Step 5: Commit:** `A clip of the last moment`.

**Stop. The owner tries it on real phones,** served by `node tests/tools/serve.mjs --https`:

| | iPhone | Android |
|---|---|---|
| Open a friend's link, wait for the meeting, Send, Make a clip: how long does it take? | | |
| Send the clip in WhatsApp. Does it play there, on the other phone too? | | |
| Play it on one phone and scan the code from it with the other | | |

If a phone can't do it, that phone either gets `MediaRecorder` or no button; the owner decides. Part B waits for the owner's word.

---

## Part B: families

### Task 4: Who takes after whom

**Files:**
- Create: `js/travel/kitten.js`, `js/keep/family.js`, `tests/family.test.mjs`
- Modify: `js/travel/newborn.js` (exports `looks`), `js/keep/mine.js` (`befriend`), `tests/tools/cats.mjs` (one more sheet, `shots/kittens.png`: ten pairs with six kittens each, as in `sheet.mjs`)

**Interfaces:**
- Produces, `kitten.js`: `kittenOf(mine, other, day) → Cat`. `newborn.js` exports `looks(cat) → string`.
- `family.js`: `known(keep) → Cat[]`: my cats, today's guests, friends, each id once, in that order. `family(cat, cats) → { above: (Cat|null)[], below: Cat[] }`: `null` for one this device doesn't know. `kittenHere(keep, myId, day) → { kitten: Cat, other: Cat }|null`: whether one waits now. `keepToo(keep, kitten) → 'added'|'full'|'failed'`.

- [ ] **Step 1: Write the failing tests** in `family.test.mjs`.

| Test | Asserts |
|---|---|
| the same kitten every time | `kittenOf(a, b, day)` twice is equal; `kittenOf(b, a, day)`, the friend's phone, has another id and the same two parents |
| its id is frozen | three pinned ids. It is how the game knows that a pair has had its kitten, so a later change of the look must not touch it. Renaming or redrawing a parent changes nothing about it |
| takes after both | 2,000 pairs: coat and outline come from one of the two; markings and light from the other, or from one coat in the list; each trait at most one step outside the two; habit from one; style of `mine`; no mark, nothing worn, name Kedi, revision 0, born today. It survives `pack` and `unpack` |
| nobody's double | 2,000 pairs, half of them a cat and its own kitten: it never looks like either |
| one waits | the two met today and the outcome stored is `cuddle` or `play`, both are grown, and it isn't mine yet: it is there, also after reading storage anew. Another outcome, yesterday's meeting, a cat under three days, a guest sent home, 20 cats: `null`. With two guests the newest counts first |
| kept | `keepToo` adds it and leaves `out` as it was; a second time, or from another tab, it is there once and says `added`; with 20 cats `full`; with storage that refuses `failed`, and what was stored is whole. Afterwards none waits |
| the tree | above and below for a first kitten (one parent, the other number 0: one entry), a kitten of two, a cat without parents, an unknown parent (`null`) |
| made-up families | a cat that is its own parent isn't above or below itself; two that are each other's parents: each is above and below the other, and the call ends; names like `__proto__` and `<img src=x>` are only names |
| family stays | with 100 friends the oldest makes room, but never one that a cat of mine takes after |

- [ ] **Step 2: Run** `node tests/run.mjs family.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** `kittenOf` is `kitten-draft.mjs`: the two sorted by id, `mulberry32` seeded from both ids and `mine.id`, the id drawn first. `kittenHere` reads `met[myId]` of the friends; nothing new is stored.
- [ ] **Step 4: Run** `node tests/run.mjs family.test.mjs friends.test.mjs mine.test.mjs arrive.test.mjs`. Expected: PASS.
- [ ] **Step 5: Commit** together with Task 5.

---

### Task 5: A kitten comes

**Files:**
- Modify: `js/mind/visit.js`, `js/sim/sim.js`, `js/first.js`, `js/ui/desk.js` (`pause`)
- Test: `tests/meeting.test.mjs`, `tests/sim.test.mjs`, `tests/tools/loop.mjs` (new part `kittens`), `tests/tools/load.mjs`

**Interfaces:**
- Consumes: `kittenHere`, `keepToo`, `known`, `family` from Task 4; `moment()` and `others` from Task 2.
- Produces, `sim.js`: `join(cat, otherId) → boolean`: one more cat comes in and meets mine and the other; `false` when they have no place to meet. The event `family` with the state when the three sit together. The event `moment` stays as it is.
- `visit.js`: the behaviour `join`, with `data = { seat: number, kitten: boolean, others: object[] }`. It never starts by itself.
- `first.js`: `app.buttons()` shows again the buttons that are due under the log.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| the three together | in each garden, 40 seeds: after `over`, `join` is true and `family` comes within 6 s, once. The three are on one row, side by side, the kitten in the middle, none on top of a thing or inside something |
| no room for three | a garden where only single tiles are free: `join` is `false`, nobody is stuck, the garden runs on for a minute. No free tile at all: the kitten isn't drawn |
| a second guest | keeps its own place; it is no part of the row |
| disturbed | a fright, a call, a fish, or a pond built in the row while they walk: nobody stops for good, all three move within 30 s |
| nothing else changes | without a kitten the cats do exactly what they did: the script of step 5's Task 8 (90 runs with fixed seeds, in the scratch folder, not committed) gives the same hashes |

`loop.mjs kittens`, in the running page, with two cats that are grown and will cuddle:

| Check | Asserts |
|---|---|
| it comes | after the meeting the strip prints "A kitten has come. It takes after Duman and Luna", and shows "Keep this kitten" (red), then "Send yours back" (quiet) |
| reloaded before keeping | the same kitten walks in again, and the button is there |
| Keep | "Kept"; 21 cats are never possible; Duman is still out; the kitten is in `cats`; its button goes and "Send yours back" stays. In a second tab the same button says "Kept" too and there is still one |
| Pause, Build, Send | the kitten's button is there again after "Go on", after closing Build, and after Send, which takes only "Send yours back" away |
| storage fills up before Keep | the sentence for a cat that can't be kept, as with the first kitten, and the button stays. With storage switched off no kitten comes, because the meeting can't be remembered either |
| the picture and the clip | after `family` they show all three, and the picture says "with Luna and the other Kedi" when names are the same |
| who the visitor is | a visitor that takes after a cat known here: "Kedi takes after Duman", after "is visiting". One that doesn't, or a newcomer's page: nothing |

- [ ] **Step 2: Run** `node tests/run.mjs meeting.test.mjs sim.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement `sim.js` and `visit.js`** from `sim-draft.js` and `visit-draft.js`: among all three free tiles in a row, those that mine and the other reach with the fewest steps together. The kitten starts 5 to 12 steps away, as far to the side as it can, and runs. It sits, the three are together (`family`), it rolls over.
- [ ] **Step 4: Implement `first.js`.** After the first frame and once the words are there, load `family.js`. Then, and at `over`, ask `kittenHere`; if one waits, `join`, print, `buttons()`. `counted('made')` when it is kept. The kitten stays in the garden until the page starts again.
- [ ] **Step 5: `load.mjs`** measures with four cats from now on. Expected: a step at most 0.5 ms.
- [ ] **Step 6: Run** `run.mjs`, then `loop.mjs`. Expected: all pass.
- [ ] **Step 7: Commit:** `A kitten that takes after both`.

---

### Task 6: The family page

**Files:**
- Create: `js/ui/familypage.js`
- Modify: `js/ui/desk.js`, `js/ui/catpage.js`, `js/first.js`, `css/pages.css`
- Test: `tests/tools/loop.mjs` (`kittens`), `tests/tools/page.mjs` (`words`), `tests/desk.test.mjs`

**Interfaces:**
- Consumes: `known`, `family`; `change`, `letOut`; `again` from `lists.js`.
- Produces: the word `family`: my cat; `family luna`: the first cat known by that name. `desk.family(cat)` opens the page for a cat. `catpage.js` exports `nameField(cat, rename, strip) → HTMLInputElement`, where `rename(name) → boolean`; both pages use it.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| after Keep | the kitten's page opens: "Takes after" with its two cats, the kitten at 64px with its name to change and the day it was born, "Let Kedi out" |
| naming one that is asleep | typing a name stores it for that cat and changes nothing about the one that is out; an empty name comes back |
| Let out | the page starts again with that cat; for the cat that is out there is no such button |
| walking the tree | tap a parent: it is in the middle, with "Take after Luna" and its kittens below; tap on, back to the first. A cat of somebody else has its name as text |
| a cat you don't know | stands there as "A cat you don't know", and can't be tapped |
| nobody yet | a cat that nobody takes after: "When two cats cuddle or play, a kitten may come that takes after both." |
| by word | `family`, `family luna`, `family xyz` ("No cat called “xyz”"); in `help`; Enter on a cat with the keyboard moves the focus to the new page |
| from Cat | a line "Family" with the button "Show" |
| made-up families, long names | the cats of Task 4's test, twelve W's, a name from right to left: nothing sideways, no loop |
| sizes | as in Task 3; with more than two kittens the page scrolls at 320 × 568, and the garden keeps its 130px |

- [ ] **Step 2: Run** `node tests/tools/loop.mjs kittens`. Expected: FAIL.
- [ ] **Step 3: Implement** the page and its CSS (`.kin`, `.self`) from `ui-draft.js`. Two columns on a phone, one on the paper beside the garden.
- [ ] **Step 4: Run** `run.mjs`, `page.mjs`, `loop.mjs`, one after the other. Expected: all pass.
- [ ] **Step 5: Commit:** `The family page`.

---

### Task 7: Measured, and in the owner's hands

- [ ] **Step 1: Run** `node tests/tools/load.mjs` alone. Write the numbers into the spec's budget table as a new column, "Step 6".
- [ ] **Step 2: Bring the spec up to date:** status (step 5 is merged into local `main`, step 6 is built); section 5 (where a second kitten comes from); section 7 (Send with "Make a clip"; the words `clip` and `family`; the pages Clip and Family; the Cat page's line); section 11 (files); section 12. `README.md`: nothing but the two new parts of `loop.mjs`, if they are named there.
- [ ] **Step 3: Full check:** `run.mjs`, `page.mjs`, `loop.mjs`, `codes.mjs`, one after the other. Expected: all pass.
- [ ] **Step 4: Commit:** `Step 6 measured`.
- [ ] **Step 5: One review of the whole branch** by a reviewer who hasn't seen the work, with this plan's Review Focus. Real bugs are fixed, each with a test that failed first.
- [ ] **Step 6: The owner's list:** a clip from an iPhone and an Android phone with a kitten in it, sent and played on another phone; the look of the kittens, on the sheet `shots/kittens.png`.

  Ask the owner before merging into local `main`. Never push.

---

## Decisions made while building

What was decided, why, and what it costs if it is wrong.

**Tasks 1 to 3: clips**

- The picture differs from before by at most 1 of 255, and only on the slanted edge of the torn paper: the paper is a layer of its own now, so that edge is rounded once more. Cost if wrong: none, nobody can see it.
- Waiting for the encoder looks at its queue instead of listening for `dequeue`, so nothing hangs when a browser forgets the event. Cost if wrong: a few milliseconds per clip.
- The check of a long evening runs two minutes at 120 frames a second, not an hour: the reel is full after six seconds. Cost if wrong: none.
- A clip's address is given back when the next clip is made, not when its page goes: the share sheet or a download may still be reading it. Cost if wrong: one clip, up to 1 MB, stays in memory.
- `canClip` lives in `sendpage.js`: Send asks it every time, and the encoder's file must not load for that. Cost if wrong: none.
- On a sideways phone the buttons stand beside the code or the clip. Giving up 44px, as planned, would have left the code under the 170px a camera needs. This also ends an open point of step 2, Send's buttons below the fold there. Cost if wrong: seven lines of CSS.
- "Making the clip" stays until the page or another answer comes: a slow phone may take longer than an answer is shown. Cost if wrong: one argument.
- A clip marks the cat as sent once it is made, not once it is shared: it may leave by the player's own menu. Cost if wrong: one more version of the cat after a change.
- The check "nothing lies on anything else" compares both directions, not only heights: it called buttons beside the code an overlap. Cost if wrong: none.

**Tasks 4 to 6: families**

- The ids in the test are those of a kitten whose id is drawn first, as this plan says; the draft drew it second. Cost if wrong: none, nothing was kept with the draft's.
- `asParent(cat)` in `record.js` names the 24 bits a cat carries of each parent; four files need it. Cost if wrong: one line.
- The tests of the three together have a file of their own, `joining.test.mjs`: they take four seconds, and files run side by side. Cost if wrong: none.
- A row of three tiles counts only if the kitten can still reach its middle once the other two sit. Cost if wrong: a few lines.
- The picture and the clip change to the three only when all three really sit there. If one was called away or frightened, they stay with the meeting. Cost if wrong: one condition.
- A kitten that waits comes after a new visitor's story, not into the middle of it. Cost if wrong: one line.
- The buttons under the log come from one list (a newer version, the kitten, the answer), the first in red. Pause no longer takes "Send yours back" away. Cost if wrong: one line.
- The three walk to the exact middle of their tiles, also when they stand on them already: a cat caught in mid-walk sat off-centre. Cost if wrong: one small step before sitting.
- `load.mjs` lets a kitten join by itself, so a step is measured with four cats. It was 0.53 ms of 0.5 at first; the places of the other cats are now looked up once for each search instead of once for each tile. Cost if wrong: none, the 90 recorded runs are the same.
- A kitten that joins is "Visiting" on the strip, a word that was there already. Cost if wrong: one label.
- The line about how a kitten comes stands only with a cat without any family, not with every cat that nobody takes after: two parents show it already, and the page fits the small phones. Cost if wrong: somebody on a kitten's page isn't told how the next one comes.
- `family luna` compares whole names, capitals aside. Of two cats with one name it takes the first; the other is a tap away. Cost if wrong: one line.
- A new name also goes to the cat in the garden, so a kitten that is named right after "Keep" has that name on the picture and the clip. Cost if wrong: none.
- Found on the way, from step 5: an animal in flight is drawn a little behind where it is. A tap on it could miss, and "Clear" then took the flower below. It is now looked for where it is drawn.
- Two older checks in `loop.mjs` depended on luck: Undo while the cat stood on the piece, and a butterfly that had flown out of sight. The first now waits for the cat, the second holds the garden still.

**The review of the whole branch**

One reviewer who hadn't seen the work. No critical finding; two important ones and three of the four small ones are fixed, each with a check that failed first where it is about the game:

- **Pause, then Send:** "Go on" was gone and the garden stood still until a reload. While the garden is paused, only "Go on" stands there now.
- **An encoder that goes silent** without an error blocked "Make a clip" until a reload. After five seconds without a picture the clip is given up, it says so, and the next try works. A page that slept meanwhile doesn't count as silent. Tried with a stand-in only: whether a real phone does this is on the owner's list.
- **After a piece with an animal was removed,** neither the picture nor the clip of the last meeting could be made. The animal is left out now.
- **A kitten whose other parent is only in another tab's garden** caused an error. A tab now counts only the guests in its own garden.
- **Found while repeating the checks:** the kitten and its two did not always sit down together, in 2 of 40 visits in the browser with an older guest there. A cat planned its way while the other still stood on its seat, and nobody waited longer than six seconds. Now a cat that joins counts as being at its seat from the start, and the others wait up to twelve. 0 of 40, and 0 of 1200 in Node.

Left as it is:

- A kitten kept and named in one tab still shows its old name when "Keep" is tapped in a second tab. Only the name on that page is old; what is stored is right.
- When a third cat stands in the only lane between the two, there is no row, and the kitten comes without the three sitting together: 7 of 1200. Nobody walks through a cat. The picture stays with the meeting.
- A stranger's link can claim to take after my cat, and the strip says so. Without a server nobody can check it. Cost: one untrue line.
- An unwanted kitten can't be sent away; it is gone the next day. Until then no passport is offered. Cost: one button to add.
- With two close guests, the second kitten comes when the page is opened again. Cost if wrong: one more call.
- With storage switched off or full, "Keep" answers "This browser won't keep your cat after you leave." Cost if wrong: one sentence.
- A clip asked for right after opening is shorter than six seconds. Cost: none.
- Send also takes the place of "Open it again" after another tab changed the garden, as before. The next change says it again, and nothing is overwritten.
