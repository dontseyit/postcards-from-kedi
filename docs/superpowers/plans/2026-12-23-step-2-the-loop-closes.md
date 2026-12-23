# Step 2: The Loop Closes. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Keep the kitten, name it, draw it, send it, and see it on a second phone. A passport brings back a cat that was lost.

**Architecture:** Every page is printed on the strip that already exists. `first.js` still does only what the first frame needs; after it, `ui/desk.js` loads and brings the words, the prompt and the pages. My cats are changed in one place, `keep/mine.js`, which always reads storage again before it writes, so two tabs can't undo each other. Swapping cats, answering a passport and forgetting everything save first and then reload the page; nothing swaps a cat inside a running garden.

**Tech Stack:** ES modules in the browser, no build, no dependencies. Node 22+ for tests (`node tests/run.mjs`). Headless Chrome and macOS Vision for the checks that need them.

**Spec:** `docs/superpowers/specs/2026-12-23-travelling-cats-design.md`. Sections 5, 6, 7, 10 and 12 matter here.

## Global Constraints

- **Nothing is ever pushed or published** (owner, 23 December 2026). Work on the branch `next-step-2`; merging into local `main` needs the owner's word. Phones test a copy served from this computer.
- No backend, no build step, no dependencies. ES modules only.
- Browsers: Safari and iOS 17 or later, Chrome and Samsung Internet from the last two years, Firefox.
- Everything new lives in `next/`. Files in `/js/` are imported, never edited.
- Imports go down only: `first.js`, then `ui`, then `sim`, `render`, `keep`, then `mind`, `travel`, then `/js/`. `first.js` reaches `ui/desk.js` only through `import()`, after the first frame.
- Storage keys start with `next:`. Everything read from a link, a paste or storage is untrusted. Names reach the page through `textContent` or an input's `value` only.
- Before the cat: at most 40 files and 120 KB, cat on screen in 1.6 s on the slow 4G profile. Today it is 36 files, 97 KB, 1.1 s.
- Colours, type and sizes from the spec's table in section 7. Red marks the main action, the prompt sign and the current choice, nothing else. No violet.
- Text fields are 16px on touch screens (`pointer: coarse`), because iOS zooms into anything smaller. Everything else stays at 13px.
- No cat sentence is written for this step. Buttons, labels and answers are plain interface text.
- Every control works by touch, mouse and keyboard, and has a name a screen reader can say.
- Commit messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. **Two tabs, or an edit while another tab is open.** A name changed in one tab and a colour in the other: both survive, and no cat disappears. Test in Task 2.
2. **Storage fills up or is blocked in the middle of editing.** The person is told at once that the change was not saved, and the stored cat stays as it was. Tests in Tasks 2 and 6.
3. **A stranger's passport, or an old passport of a cat I still have.** Nothing is added before I say yes, "No" makes it an ordinary visit, and an old passport never replaces a newer cat or lowers its bond. Test in Task 3.
4. **Sharing is missing, refused or cancelled** (plain http, an app's own browser, the person closes the sheet). There is always a way to get the link and the picture out, and cancelling is not an error. Test in Task 5.
5. **The keyboard opens on a phone, or the name is being typed with an input method or an emoji.** The field stays in sight, half-typed names are never saved, and an impossible name leaves the old one. Tests in Tasks 4 and 5, and on real phones in Task 9.

## Decisions this plan makes

The owner can change any of them when reviewing.

- **Draw** has five tabs beside the cat: Parts, Colours, Pattern, Mark, Wear. One is open at a time, so the strip never covers more than two thirds of a phone.
- **Eight new patterns:** socks, two-tone, van, mask, half, tortie, marble, snow. **Thirteen new things to wear:** bandana, cape, jumper, boots, backpack, glasses, flower, beanie, crown, party hat, top hat, bow, sprout. Bells, bow ties and tail ribbons were tried and can't be made out at 16 pixels.
- **Names may hold the two joining characters** (U+200C and U+200D). Without them 🐈‍⬛ and ordinary Persian spelling are refused, and a page already shipped would refuse such a cat for good.
- **The passport is a black card.** Everything else is white paper, so the two can't be confused.
- **A passport is offered** once the cat has been changed, and again three days later if it was ignored. `save` always works.
- **Answers appear in the prompt line** ("Copied", "No word …"), so nothing on the page jumps.
- **A screen reader hears what matters,** not every line about what the cats do: who came, answers, and that a button appeared. This settles the point left open after step 1.
- **The arrival ends when the two have met.** From then on an owner sees their own cat's name again, with the words and "Send yours back".
- **`forget everything` comes now,** not at launch, because without it nobody can try "the passport brings back a deleted cat" on a phone.
- **Send picture waits for step 3,** where the picture of the meeting is made. The family waits for step 6. Feed, Play and Build come in steps 3 and 4; so do zoom, map, pause and about.
- The easel shows the grown cat, also while it is a kitten, because every part can be touched there.

## What was measured before writing

The drafts are in `/Users/zor/Developer/cat-in-a-garden/.claude/redesign/step2/` (git-ignored). Port from them where a task says so.

| Draft | Shows |
|---|---|
| `look.js`, `tables.js`, `sheet.mjs` | the 16 patterns and 16 things to wear; `patterns.png`, `wear.png` |
| `pages.html`, `pages.css`, `shots.mjs` | every page of this step on the real strip, garden and codes; `phone-1.png` to `phone-3.png`, `wide-1.png`, `wide-2.png` |
| `check.mjs`, `pass.mjs`, `cost.mjs` | the checks below |

- A code takes 59 ms to draw with the processor slowed 4×. It is drawn when a page needs it, not on every key.
- Visit codes stay at 41×41 and 45×45. Passports are 41×41 to 49×49; the longest possible one is 53×53 and 154 digits.
- The Mac's reader read all three from screenshots of a phone-sized page: the 172px code on Cat, the large one on Send, and the passport on black.
- Collar, scarf and bandana are hidden in poses that hide the chest. In the draft a hat or the backpack covers an eye in some poses; Task 1 fixes that.

## Files

| File | Holds |
|---|---|
| `next/js/travel/tables.js`, `look.js`, `record.js` | the full lists; patterns and wear; names with joiners |
| `next/js/keep/store.js` | storage, now with a life, `sent`, `changed`, `saved` and `offered` for each cat |
| `next/js/keep/mine.js` (new) | everything that changes my cats or today's visitors |
| `next/js/keep/arrive.js` | also passports and newer versions of my own cat |
| `next/js/ui/strip.js` | also pages, the prompt, answers and the keyboard |
| `next/js/ui/desk.js` (new) | the table of words, and which page is open |
| `next/js/ui/kit.js` (new) | small builders the pages share: elements, radios, a drawn cat, a code |
| `next/js/ui/catpage.js`, `drawpage.js`, `sendpage.js`, `lists.js` (new) | Cat; Draw; Send and the passport; cats, visitors, bring, help, forget |
| `next/css/pages.css` (new) | the pages, loaded with `desk.js` |
| `tests/next-mine.test.mjs`, `tests/next-desk.test.mjs` (new) | automatic checks |
| `tests/tools/loop.mjs`, `tests/tools/serve.mjs` (new) | the whole loop in a browser; a copy of the game for phones |

---

### Task 1: The lists are complete

**Files:**
- Modify: `next/js/travel/tables.js`, `next/js/travel/look.js`, `next/js/travel/record.js`, `tests/tools/cats.mjs`
- Test: `tests/next-look.test.mjs`, `tests/next-record.test.mjs`

**Interfaces:**
- Produces, `tables.js`: `PATTERNS` and `ACCESSORIES` with 16 entries each, the old ones first and unchanged.
- Produces, `look.js`: `partAt(x, y)` → position in `PARTS` for a pixel of the grown sitting cat, or -1. An outline pixel gives the part it touches (left, right, up, down, in that order); an eye gives `face`.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| the lists are full | 16 patterns, 16 accessories; the first eight and the first three as in step 1 |
| old cats look the same | `fnv` of `catKeys(cat, 'sit')` for the five samples equals the values printed by the code before this task (print and pin them first) |
| no two patterns are the same | in the coat Ginger, every pair of patterns differs on at least 4 pixels of `sit` |
| everything worn can be seen | each accessory after the bandana changes at least 2 pixels in all 18 frames, grown and kitten |
| nothing worn hides an eye | the number of `i` pixels is the same with every accessory, in all 18 frames, grown and kitten |
| a touch finds its part | `partAt` gives tail at 2,9, face at 9,3, chest at 11,11, face at 9,5 (an eye), -1 at 0,0 |
| joined names | `cleanName('🐈‍⬛')` and `cleanName('می‌شی')` come back unchanged; `'a\u202eb'`, `'a\u200fb'` and `'\u200d'` alone still give null; a cat with each good name survives the trip |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: the new tests fail, all others pass.
- [ ] **Step 3: Implement.** Port `PAINT`, `box`, `wearer`, `neck`, `onHead` and `WEAR` from the draft `look.js`. Eyes are painted after the accessory. `cleanName` allows U+200C and U+200D, but a name needs at least one character that can be seen.
- [ ] **Step 4: Run** `node tests/run.mjs`, then `node tests/tools/cats.mjs` with two more sheets, `shots/patterns.png` and `shots/wear.png`. Expected: all pass. Look at both sheets beside the drafts.
- [ ] **Step 5: Commit:** `Next: sixteen patterns, sixteen things to wear, and names with joiners`.

---

### Task 2: My cats, changed in one place

**Files:**
- Create: `next/js/keep/mine.js`
- Modify: `next/js/keep/store.js`, `next/js/keep/arrive.js` (only to read the new shape)
- Test: `tests/next-mine.test.mjs`, `tests/next-arrive.test.mjs`

**Interfaces:**
- Produces, `store.js`:

```js
/** @typedef {{cat: Cat, life: {bond:number, gifts:number[]}, sent:boolean, changed:boolean, saved:boolean, offered:number|null}} Own */
keep.me()      // → {cats: Own[], out: number|null}
keep.saveMe({cats, out})   // → boolean; each cat is stored as {code: pack(cat, PASSPORT, life), sent, changed, saved, offered}
```

- Produces, `mine.js`. Each reads storage again first and returns what is now stored, or null when it could not be saved:

```js
export const ROOM = 20;
export function change(keep, id, patch)      // → Own|null; patch holds fields of a Cat, never id, born, rev or parents
export function markSent(keep, id)           // → Own|null
export function markSaved(keep, id)          // → Own|null
export function markOffered(keep, id, day)   // → Own|null; the day the passport was last offered
export function adopt(keep, {cat, life})     // → 'added' | 'updated' | 'full' | 'failed'; the cat goes out
export function letOut(keep, id)             // → boolean
export function sendHome(keep, id)           // → boolean; takes a visitor out of today's visits
export function forgetAll(storage)           // → boolean; removes keys that start with 'next:' and nothing else
export function offerPassport(own, day)      // → boolean
```

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| step 1's storage still opens | `{v:1, out, cats:[{code: pack(cat)}]}` reads as an `Own` with bond 0, six gifts of 0, `sent`, `changed` and `saved` false, `offered` null |
| a life survives | bond 40 and gifts `[3,0,1,0,2,0]` come back after `saveMe` |
| two tabs | tab A calls `change(id, {name: 'Simit'})`, tab B `change(id, {coat: 28})`: the stored cat has both |
| revisions | two changes before the first `markSent` leave `rev` at 0; the first change after it gives 1 and `sent` false, the next leaves 1; at 255 it stays 255 |
| who it is never changes | `change(id, {id: 5, born: 1, rev: 9, parents: null, name: 'A'})` changes the name only |
| impossible changes | `change(id, {name: ''})`, `{coat: 64}` and `{parts: [4,0,0,0,0,0,0,0,0,0]}` return null and leave the stored text as it was |
| storage is full | with `setItem` throwing, every function returns null, false or 'failed', and the stored text is unchanged |
| adopting | an unknown cat is added and goes out; with 20 cats: 'full'; a cat I have with a lower or the same revision keeps my version, with a higher one takes the new version; in both cases bond and each gift become the higher of the two |
| sending home | the visitor is gone from `visits()`, the other one and the kitten stay |
| forgetting | `garden-cat:*` keys stay, `next:*` keys are gone |
| when a passport is offered | never for a saved cat or one that was never changed; yes when `offered` is null, today, or three or more days ago; no one or two days after |
| cats that can't be read | an unreadable entry is still in the text after `change`, `adopt` and `letOut` |

`change` sets `changed`; a kept kitten starts without it.

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: `next-mine.test.mjs` cannot load.
- [ ] **Step 3: Implement.** Validate a patch by packing the changed cat: `pack` throws when something does not fit.
- [ ] **Step 4: Run** `node tests/run.mjs`. Expected: all pass, step 1's included.
- [ ] **Step 5: Commit:** `Next: my cats, their lives and revisions, changed in one place`.

---

### Task 3: Passports and newer versions arrive

**Files:**
- Modify: `next/js/keep/arrive.js`
- Test: `tests/next-arrive.test.mjs`

**Interfaces:**
- Produces: `arrive()` also returns `asked: {cat, life}|null` and `newer: {cat, life}|null`; `news` may be `'passport'`.

| Link | My cats | Result |
|---|---|---|
| passport | not mine, I have cats | `news 'passport'`, `asked` set, `guests` includes it for now, nothing stored |
| passport | I have none | the same, and `mine` is the passport's cat; no kitten is made |
| any kind | mine, same or lower revision | `news 'home'`, `newer` null |
| any kind | mine, higher revision | `news 'home'`, `newer` set |
| visit | not mine | as in step 1 |

- [ ] **Step 1: Write the failing tests:** one for each row; the stored text is byte for byte the same after a passport; opening the same passport twice asks twice; after `adopt(keep, asked)` the next opening has it as `mine` with its bond and gifts; answering "No" is opening `#` + `pack(cat)`, which gives an ordinary visit.
- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: the new tests fail. Step 1's test that a passport is a visit is replaced.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `node tests/run.mjs`. Expected: all pass.
- [ ] **Step 5: Commit:** `Next: a passport asks before it moves in`.

---

### Task 4: The strip gets words

**Files:**
- Create: `next/js/ui/desk.js`, `next/js/ui/kit.js`, `next/js/ui/lists.js` (help only for now), `next/css/pages.css`
- Modify: `next/index.html`, `next/css/strip.css`, `next/js/ui/strip.js`, `next/js/first.js`, `next/js/sim/sim.js`, `next/js/render/scene.js`
- Test: `tests/next-desk.test.mjs`, `tests/next-page.test.mjs`, `tests/tools/page.mjs`

**Interfaces:**
- Produces, `strip.js`: as before, plus

```js
show(nodes)          // a page in place of the log and the button; null brings those back. Moves the focus to the page's first heading or field only when a key opened it
actions(list)        // [{label, fn, quiet?}] in place of action(); the first is red unless quiet
answer(text)         // in the prompt line for 3 s, and said by a screen reader
begin(words, run)    // shows the prompt and the words; run(text) is called with what was typed or tapped
```

- Produces, `desk.js`: `createDesk(app) → {run(text), open(page|null)}` and `parse(text) → {word, rest}`, where `app = {keep, storage, sim, scene, strip, mine, visitor, day, changed()}`.
- Produces, `sim.js`: `recast()` reads the cats' traits again. `scene.js`: `invalidate()` also forgets the baked cats.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| words | `parse('  Forget   Everything ')` is `{word: 'forget everything', rest: ''}`; `parse('CAT')` is `cat`; `parse('constructor')` and `parse('__proto__')` give no word |
| every word has a page or an act | each key of `WORDS` runs, and `help` lists exactly those keys |
| the first load did not grow | `desk.js`, the pages and `pages.css` are not in the preload list or the static graph; the limits of step 1 still hold |
| traits change at once | after `cat.traits.bold = 7; sim.recast()` the sim's behaviours read the new value |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: the new tests fail.
- [ ] **Step 3: Implement the strip.** Port the markup and styles of `.roll`, `.prompt` and `.words` from the draft.
  - The log loses `aria-live`. A visually hidden `<p role="status">` gets who came, warnings, answers, and the label of a button that appears.
  - Keyboard: on `visualViewport` `resize` and `scroll`, with `scale` 1, set `--keyboard` on the strip to `innerHeight - height - offsetTop`. It lifts the bottom strip and lowers its largest height. After that, scroll the focused field into view.
  - An unknown word answers `No word “buidl”. Try help`, cut at 12 characters.
- [ ] **Step 4: Implement the states in `first.js`.**

| Opening | Until then | After |
|---|---|---|
| newcomer | as in step 1; under the button, quiet: `Already have a cat? Bring it here` | "Keep this kitten" opens Cat |
| owner with a visitor | no words | at `met`: my cat's name, the words, `Send yours back` |
| owner alone | | the words at once |
| passport | `Is this your cat?` with `Yes, this is my cat` and, quiet, `No, just visiting` | yes: adopt, clean the address, reload; no: `location.replace('#' + pack(cat))` |
| my cat, newer | the words, and `Use this version` | adopt, reload |

  The address is not cleared while a passport waits for its answer. If adopting fails: 'full' prints `There is room for 20 cats.`, 'failed' prints the storage line, and the buttons stay.
- [ ] **Step 5: Run** `node tests/run.mjs` and `node tests/tools/page.mjs`. Add to `page.mjs`: `help` typed and tapped; an unknown word; the words don't show before `met`; `Tab` reaches every control in order; the status text after the button appears. Expected: all pass.
- [ ] **Step 6: Commit:** `Next: words on the strip`.

---

### Task 5: Cat and Send

**Files:**
- Create: `next/js/ui/catpage.js`, `next/js/ui/sendpage.js`
- Modify: `next/js/ui/kit.js`, `next/js/ui/desk.js`, `next/css/pages.css`
- Test: `tests/tools/loop.mjs`, `tests/next-desk.test.mjs`

**Interfaces:**
- Produces, `kit.js`: `codeCanvas(own, {kind, site}) → HTMLCanvasElement` (2 pixels for each pixel of the drawing), `drawn(cat, frame, scale)`, `el`, `radios`.
- Produces, `sendpage.js`: `share(data, nav = navigator) → 'shared' | 'cancelled' | 'missing'`.

- [ ] **Step 1: Write the failing tests** for `share`: no `nav.share` gives 'missing'; a rejection named `AbortError` gives 'cancelled', any other 'missing'; `canShare` false gives 'missing'.
- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Build Cat** from the draft: the code at 172px, a button that opens Send; name; born, as `21 December`; habit; five traits; `Send <name>`.
  - A trait is `<input type="range" min="0" max="7">` with the seven bars drawn from its value, and `aria-valuetext` such as `5 of 7`.
  - The name is saved on `input` when `cleanName` accepts it and no input method is composing. Otherwise the field is marked `aria-invalid`, and leaving it brings the stored name back with the answer `A name has 1 to 12 letters`.
  - A saved change updates `mine` in place, the heading, the garden (`recast`, `invalidate`), and on `change` the code. When `change()` returns null, the control goes back and the answer is `This change was not saved`.
- [ ] **Step 4: Build Send.** The code at the full width of the paper, then `Send link` and `Copy link`. Opening it calls `markSent`, so the next change raises the revision. The small code on Cat doesn't: a friend who scanned it takes the next version anyway, because the same revision replaces. The address in codes and links is `location.origin + '/'`.
  - Where `navigator.share` is missing, `Copy link` is the only button, and red.
  - `Copy link` answers `Copied`. If copying is refused or missing (it is, on plain http), a read-only field with the link appears, selected, and the answer is `Copy it from here`.
- [ ] **Step 5: Start `loop.mjs`:** two browser contexts are two phones. Phone 1 opens Boncuk's link, keeps the kitten, names it `Simit`, sets Bold to 7 by keyboard, opens Send. Phone 2 opens the link that phone 1 copied and sees `Simit is visiting`. Vision reads the codes from screenshots of Cat and Send at 390×844, dpr 3, and both open Simit. Then phone 1 renames it `Poğaça`: phone 2 opens the new link and has one visitor, not two, with the new name.
- [ ] **Step 6: Run** `node tests/run.mjs`, `node tests/tools/loop.mjs`. Expected: all pass. Look at the screenshots beside the drafts, also at 360×640, 852×340 and 1440×900.
- [ ] **Step 7: Commit:** `Next: name a cat, and send it`.

---

### Task 6: Draw

**Files:**
- Create: `next/js/ui/drawpage.js`
- Modify: `next/css/pages.css`, `next/js/ui/desk.js`
- Test: `tests/next-desk.test.mjs`, `tests/tools/loop.mjs`

**Interfaces:**
- Produces: `createUndo(limit = 50) → {push(look), pop() → look|null, size}` and `lookOf(cat)` → the fields that Draw can change: the four colours, pattern, parts, accessory and its colour, mark.

- [ ] **Step 1: Write the failing tests:** 60 pushes keep 50; `pop` gives the newest; an entry does not change when the cat is changed later (arrays and the mark are copied); `lookOf` holds no name, trait or id.
- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Build the page** from the draft. The five tabs, the patterns, things to wear, colours and places are native radio buttons, so arrow keys work and nothing has to be managed by hand.

| Tab | Holds |
|---|---|
| Parts | a list of the ten parts and four choices: pattern, coat, markings, light. A tap on the cat picks the part, outlined in red |
| Colours | coat, markings, light, outline; then the 64 colours, eight to a row |
| Pattern | 16 small cats in this cat's own colours |
| Mark | 6×6 checkboxes of 22px, named `Row 1, column 2`; dragging paints with what the first one became; its colour, its place, Clear |
| Wear | 16 small cats, then the 64 colours |

  Every change is saved at once and shows in the garden. One press or one drag is one step of Undo. An empty mark is stored as no mark. On the wide strip the small cats are six to a row and only the chosen colour shows its name.
- [ ] **Step 4: Add to `loop.mjs`:** tap the tail, make it markings; pick a coat colour by keyboard; draw a mark by dragging; put on a crown; undo twice; the stored cat, the easel and the garden agree; reload and it is still there; with storage full, a tap answers `This change was not saved` and the easel goes back. Phone 2 opens the link and has the same look (`catKeys` of both are equal).
- [ ] **Step 5: Run** `node tests/run.mjs`, `node tests/tools/loop.mjs`. Expected: all pass. At 360×640 at least 130px of garden shows, and the page scrolls inside the strip.
- [ ] **Step 6: Commit:** `Next: draw a cat`.

---

### Task 7: The passport, and the other words

**Files:**
- Modify: `next/js/ui/sendpage.js`, `next/js/ui/lists.js`, `next/js/ui/desk.js`, `next/js/first.js`
- Test: `tests/tools/loop.mjs`, `tests/next-desk.test.mjs`

**Interfaces:**
- Produces, `lists.js`: `findCode(text) → digits|null`: the first run of 41 to 170 digits in a pasted text that `unpack` accepts.

- [ ] **Step 1: Write the failing test** for `findCode`: a bare link, digits alone, a whole chat message around a link, a link broken by a line break (null), a phone number (null), 1 MB of digits (null, in under 50 ms).
- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Build `save`.** The card of the draft as an `<img>`, so that holding a finger on it also saves it: ink ground, name in Doto at 96px, `Passport`, the code at exactly 2 pixels for each of its own, `Keep this one to yourself.`, the site's address. `Save picture` shares the file on touch screens that can, and downloads it everywhere else through `/js/core/download.js`. A cancelled share does not count as saved. When `offerPassport` says so, Today shows a quiet button, `Save a passport for <name>`, and `markOffered` notes the day.
- [ ] **Step 4: Build the lists.**

| Word | Page |
|---|---|
| `cats` | a small cat and a name for each; tapping one lets it out and reloads |
| `visitors` | today's visitors, each with `Send home`; or `Nobody is visiting today` |
| `bring` | one field, `Paste a cat's link`, and `Bring`; below, `Or scan its passport with your camera.` It opens what was pasted as if it had been scanned; if that is the address already open, it reloads. A newcomer also gets `Back` |
| `forget everything` | `This forgets your cats on this device. Only a saved passport can bring them back.` with `Forget everything` and, quiet, `Keep them` |
| `today` | closes the page |

- [ ] **Step 5: Add to `loop.mjs`:** save Simit's passport and read its code with Vision; forget everything; the page is a newcomer's again; the live game's keys are still there; open the passport's link: `Is this your cat?`; yes: Simit is back with name, look, traits and bond. On phone 2, which has a cat of its own, the same link and "No" give an ordinary visitor. `cats` swaps the cat that is out. `bring` takes a pasted chat message.
- [ ] **Step 6: Run** all four: `node tests/run.mjs`, `node tests/tools/page.mjs`, `node tests/tools/loop.mjs`, `node tests/tools/codes.mjs`. Expected: all pass.
- [ ] **Step 7: Commit:** `Next: a passport brings a cat back`.

---

### Task 8: Still fast, still readable

- [ ] **Step 1: Run** `node tests/tools/load.mjs` alone. Expected: every row within its limit. Add one row: from a tap on Send to the code on screen, at CPU 4×, at most 200 ms.
- [ ] **Step 2: Codes for the worst cats.** Extend `codes.mjs`: ten cats with random looks and long names (fixed seed), as a visit and as a passport on its card, at full size and 250px wide. Expected: all are read. If a look can't be read, the cat in the middle is the first suspect.
- [ ] **Step 3: Write the numbers** into the spec's budget table as a new column, "Step 2".
- [ ] **Step 4: Commit:** `Next: step 2 measured`.

---

### Task 9: On real phones, from this computer

**Files:**
- Create: `tests/tools/serve.mjs`

- [ ] **Step 1: Write `serve.mjs`** from the server in `browser.mjs` (one server, used by both). It serves only files that git knows, prints the addresses to open on a phone, and stops with Ctrl+C. `--https` uses a certificate made on the spot; the phone warns about it once, and only then can sharing and copying be tried, because browsers keep both for https.
- [ ] **Step 2: Full check:** `run.mjs`, `page.mjs`, `loop.mjs` and `codes.mjs` side by side, then `load.mjs` alone.
- [ ] **Step 3: The owner tries it** with two phones on the same Wi-Fi. Answers go into section 12 of the spec.

| Question | iPhone | Android |
|---|---|---|
| Step 1's codes: are all five read, with the right cat, in under three seconds? | | |
| Keep, name, draw, send, see it on the other phone: does it work without explanation? | | |
| Does the keyboard leave the name and the prompt in sight, without zooming in? | | |
| Cat page: does a tap on a trait bar set it, and does sliding a finger along it work? | | |
| Does Send link open the phone's share sheet, and does the link arrive whole? | | |
| Does Save picture put the passport into the photos, and does scanning it bring the cat back? | | |

- [ ] **Step 4: Freeze the record.** When the owner accepts this step, version 1 can no longer change: say so in `tables.js`, `record.js` and the spec, and pin one link that uses the last entry of every list. If a phone can't read a code, stop and fix that first.
- [ ] **Step 5: Ask the owner** before merging into local `main`. Never push.
