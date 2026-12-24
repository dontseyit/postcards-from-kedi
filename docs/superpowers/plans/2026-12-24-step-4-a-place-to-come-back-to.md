# Step 4: A Place to Come Back To, and Launch. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Opening the page on another day is worth it: your cat greets you, something has happened, the garden is yours to shape. Players of the old game find their Kedi and their gardens here. Then the new game is ready to take the place of the old one.

**Architecture:** A cat's day is one pure function of the cat, the date and the hour. The chart, the log of what happened while you were away and the small surprise all come from it, so they agree with each other and almost nothing is stored. A garden is a world of the old game, unchanged in format, plus a short list of things beside it. At launch only the page moves to the root; the code stays in its folders. **The work stops after Task 8,** when the owner opens the game on three different days, and Task 11, the launch, starts only on the owner's word.

**Tech Stack:** ES modules in the browser, no build, no dependencies. Node 22+ for tests (`node tests/run.mjs`). Headless Chrome and macOS Vision for the checks that need them. GoatCounter through one image request.

**Spec:** `docs/superpowers/specs/2026-12-23-travelling-cats-design.md`. Sections 7 to 12 matter here.

## Global Constraints

- **Nothing is ever pushed or published** (owner, 23 December 2026). Work on the branch `next-step-4`; merging into local `main` needs the owner's word. Going live is the owner's alone.
- No backend, no build step, no dependencies. ES modules only. Safari and iOS 17 or later, Chrome and Samsung Internet from the last two years, Firefox.
- Everything new lives in `next/`. Files in `/js/` are imported, not edited, except for the split in Task 1.
- Imports go down only: `first.js`, then `ui`, then `sim`, `render`, `keep`, then `mind`, `travel`, then `/js/`. Every module that `first.js` reaches is in the preload list.
- Before the cat: at most 40 files and 120 KB, cat on screen in 1.6 s on the slow 4G profile. A frame with three cats at most 5 ms and a step 0.5 ms, at CPU 4×.
- **It is an outdoor world: no furniture.** Everything placed comes from nature or a garden (owner, 24 December 2026).
- **No cat sentence is written for this step.** The bank in `js/content/lines.js` has lines for calling, petting, gifts and bond. Anything else prints an activity word.
- **No guilt.** Bond only rises. No streaks, no count of missed days, no wish that expires, no need below its floor.
- **The world format does not change.** The keys `garden-cat:*` keep their names and meaning, and a garden that is only looked at stays byte for byte the same.
- Everything read from a link, a file or storage is untrusted. Names reach the page through `textContent`, an input's `value` or `fillText` only.
- Colours, type and sizes from the spec's section 7. Red marks the main action, the prompt sign and the current choice. No violet. At least 130px of garden shows on a phone.
- Everything that can be tapped can also be done with a word. Reduced motion is respected.
- Commit messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. **The clock is wrong or changes** (another time zone, a date set back, a tab that slept for a week). Time away is never negative and never more than it was, and nothing is taken from the cat. Test in Task 2.
2. **An old player's storage is damaged, half readable or full.** What can be read comes over, nothing old is changed, and if it can't be saved the next opening tries again. Test in Task 8.
3. **The same garden is open in two tabs, one of them the old game's builder.** Neither silently undoes the other. Test in Task 6.
4. **The player builds a cat in, builds over the water, the bowl or the home, or clears everything.** The cat stays reachable, does what is left to do, and Undo brings it all back. Test in Task 7.
5. **A small phone** (320 × 568) with Today, Build or the keyboard open. The garden stays visible, and every button can be reached. Test in Tasks 5 and 7.

## Decisions this plan makes

The owner can change any of them when reviewing.

- **Bond grows by whole points, each kind once a day:** stroking, coming when called, feeding, playing, taking a gift. Five a day at most, so Friendly comes on the fourth day, Close on the ninth and Best friends on the fifteenth at the earliest. Tapping a hundred times gains nothing, and a day not played costs nothing.
- **Hunger and thirst are shown together as Food.** The live game's five values keep running inside, because its behaviours read them. The page shows four in seven steps: Food, Play, Rest, Company. Two steps are always full.
- **One surprise a day at most,** and only after four hours away: a gift (tap it to keep it), the flowerpot knocked over, or an old friend. Some days nothing waits, about one in six.
- **A friend who drops by is a real visit.** It has the next meeting of their story, and counts.
- **The cat's own gifts while you watch, the refusing swat and the irritation of the live game don't come over.** Too much stroking makes the cat walk off, no more.
- **Build has no brush sizes and no filling.** A tap places one thing, a drag moves the view, Undo goes back 50 steps. A flowerpot on bare ground brings its stump.
- **The word `family` waits for step 6.** Until then no cat has parents, and the page would be empty.
- **Worlds are not copied first.** The spec asked for copies during the preview. The preview was never published, so nobody but the owner has one; a test guards the old data instead.
- **Who counts as an old player:** someone whose Kedi has grown fonder, brought gifts or was redrawn, or who has made a world. Someone who only had a look gets a kitten, like everyone else.
- **At launch only the page moves.** `next/index.html` becomes `/index.html` and the old page becomes `/old/index.html`; `next/js` and `next/css` stay where they are until step 5 deletes the old game. The spec moves the whole folder; this moves two files instead of 34.
- **Forget everything** also forgets the gardens, as in the live game. Otherwise the old Kedi would be back at the next opening.

## What was measured before writing

The drafts are in `/Users/zor/Developer/cat-in-a-garden/.claude/redesign/step4/` (git-ignored). Port from them where a task says so.

| Draft | Shows |
|---|---|
| `day.js`, `day.mjs` | a cat's day, printed for the five sample cats |
| `nearest.js`, `nearest.mjs`, `nearest.png` | old Kedis and the nearest new look, side by side |

- **Room before the cat.** The world format loads the whole landscape generator (8.8 KB) for a few small functions. Split in two, 37 modules and 100.8 KB load instead of 38 and 108.1 KB. In a copy of the repository every test passed after the split except the one that compares the preload list, as it should. With the page and its style sheet that is 39 files, so **one new module fits before the cat, `mind/day.js`; there is no room for another.**
- **A cat's day.** Over 400 days Duman (calm, timid) naps 35% of the hours and hides 9%, Zeytin (lively, bold) naps 22%, dashes 16% and climbs 9%.
- **The nearest look.** The three coats of the old game come over exactly in all three gardens. Of five redrawn cats four are easy to recognise. An 8 × 8 drawing without an outline is not, but it stays a pale cat. The search takes under 0.1 s.
- **Links already say how they came:** the record's `kind` is `QR` or `LINK`. The counter needs nothing new in them.
- **GoatCounter** documents `GET /count` with `p` (name), `e` (event) and `rnd` (ignored, against caching), and calls these parameters stable.

## Files

| File | Holds |
|---|---|
| `js/world/recipe.js` (new), `generator.js`, `format.js` | the recipe model on its own; the generator exports it again, so the old game sees no change |
| `next/js/mind/day.js` (new) | a cat's day, what happened while you were away, its state on return, the surprise |
| `next/js/mind/visit.js` | also greeting, coming when called, being stroked |
| `next/js/mind/things.js` | also the six gifts |
| `next/js/sim/sim.js` | also touch, needs that last, favourite spots, a garden that changes while it runs, pause |
| `next/js/keep/store.js`, `mine.js`, `arrive.js` | also needs, bond and gifts; the open garden and its things; the surprise |
| `next/js/keep/garden.js` (new) | placing things, and the list of gardens. Loaded with Build and Worlds, with the old editor |
| `next/js/keep/old.js` (new) | an old player's Kedi. Loaded for old players only, once |
| `next/js/render/scene.js` | also hearts, three scales, and looking somewhere else |
| `next/js/ui/strip.js`, `desk.js`, `todaypage.js`, `gardenpages.js` (new) | Today; Build, worlds, map; the new words |
| `next/js/count.js` (new) | one image request per event, off without a code |
| `tests/tools/card.mjs` (new), `card.png` | the picture for chat previews |
| `tests/next-day.test.mjs`, `next-touch.test.mjs`, `next-garden.test.mjs`, `next-old.test.mjs`, `next-count.test.mjs` (new) | automatic checks |

---

## Part A: worth opening again

### Task 1: Make room

**Files:**
- Create: `js/world/recipe.js`
- Modify: `js/world/generator.js`, `js/world/format.js`, `next/js/sim/creatures.js`, `next/index.html`
- Test: `tests/next-page.test.mjs`

**Interfaces:**
- Produces, `recipe.js`: `GEN_ROLES`, `AREA_ROLES`, `clamp`, `MAP_CAP`, `CREATURES_DEFAULT`, `CREATURES_MAX`, `SCARY_MAX`, `MAX_PICKS`, `MEADOW_ROLES`, `clusterWord`, `normRecipe`, `closestStarter`, `starterRecipe`, `roleIds`, `creatureIds`, `scaryIds`, `recipeEmpty`, moved without a change. `generator.js` has `export * from './recipe.js'`.

- [ ] **Step 1: Write the failing test** in `next-page.test.mjs`: nothing that `first.js` reaches is `js/world/generator.js`, `js/world/edit.js`, `js/world/store.js` or `js/core/rng.js`.
- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL, two names.
- [ ] **Step 3: Move the functions;** `format.js` and `creatures.js` import from `recipe.js`; bring the preload list up to date.
- [ ] **Step 4: Run** `node tests/run.mjs`. Expected: all pass, the old game's tests too.
- [ ] **Step 5: Commit:** `Split the recipe from the generator`.

---

### Task 2: The cat's day, and its state on return

**Files:**
- Create: `next/js/mind/day.js`
- Modify: `next/js/keep/store.js`, `next/js/keep/mine.js`, `next/js/sim/sim.js`, `next/js/first.js`, `next/index.html`
- Test: `tests/next-day.test.mjs`, `tests/next-mine.test.mjs`

**Interfaces:**
- Produces, `day.js`: `hourOf(cat, day, hour) → {what, level}` with `level` 0 to 7; `DOINGS`, `what` → `[word, need, wants(traits)]`; `whileAway(cat, from, to) → {at: number, what: string}[]`; `needsNow(cat, rest, now, {hasWater, hasFood}) → Needs`; `shown(needs) → {food, play, rest, company}`, each 2 to 7. Times are milliseconds and hours are local. `Needs` is the live game's `{energy, hunger, thirst, fun, love}`.
- Produces, `store.js`: `Own` gains `rest: {at: number, needs: Needs}|null` and `today: {day: number, did: string[]}`.
- Produces, `mine.js`: `leave(keep, id, {at, needs}) → Own|null`.
- `createSim` gains the option `needs`; `sim.needs() → Needs` gives those of mine.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| the same day twice | `hourOf` is equal for the same cat, day and hour, and differs between days |
| cats sleep, and dawn and dusk are lively | over 400 days and the five samples: 20 to 40% napping; the mean level from 6 to 8 and from 18 to 20 is above that from 11 to 15 and from 0 to 4 |
| nature shows | Zeytin dashes at least 5 times as often as Duman; Duman hides at least 5 times as often as Zeytin |
| while away | under 30 min: none. 9 hours: 1 to 3 entries, in order, all between `from` and `to`, never the same `what` twice in a row. Three weeks: still at most 3, all from the last 24 hours |
| a clock that went back | `from` later than `to`: no entries, and `needsNow` gives what was saved |
| the state on return | after 1, 8 and 500 hours: `fun` and `love` at least 30, and `shown` at least 2 everywhere |
| a cat never seen before | `rest` null: the live game's `NEEDS_DEFAULT` |
| stored and read back | `leave` keeps life, marks and other cats; broken `rest` or `today` reads as null and `{day: 0, did: []}` |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `day.js` from the draft, with the words the behaviours already have (`Napping`, `Eating`, `Drinking`, `Grooming`, `Watching`, `Exploring`, `Zoomies`, `Climbing`, `Hiding`, `Loafing`). The draft's "Rubbing along the pine" goes: no word names a thing the garden may not have. `needsNow` is `catchUp` from `js/sim/cat/needs.js` over the last 8 hours of the absence, then the floor.
  - In the sim `fun` and `love` stop falling at 30. That is the comfortable floor; food, water and sleep the cat finds itself.
  - `first.js` calls `leave` every 20 s, and when the page is hidden.
  - With `?debug`, `ahead=<hours>` moves the page's clock forward. The checks use it to come back later.
- [ ] **Step 4: Run** `node tests/run.mjs`. Expected: all pass.
- [ ] **Step 5: Commit:** `Next: a cat has a day of its own`.

---

### Task 3: Calling and stroking

**Files:**
- Modify: `next/js/mind/visit.js`, `next/js/sim/sim.js`, `next/js/keep/mine.js`, `next/js/render/scene.js`, `next/js/ui/desk.js`, `next/js/ui/catpage.js`, `next/js/first.js`
- Test: `tests/next-touch.test.mjs`, `tests/next-mine.test.mjs`, `tests/tools/loop.mjs`

**Interfaces:**
- Produces, `sim.js`: `touch(x, y)` takes the place of `tap`: a fallen pot goes back up, a cat within 0.95 tiles is stroked, anything else calls mine there. `call(x, y)` and `stroke()` do the same for the words, → `'yes'|'no'|'busy'`. The option `bond: () => number`. Event `warm` with `{act: 'stroke'|'call'|'feed'|'play'|'gift'}` when mine enjoyed it.
- Produces, `mine.js`: `warm(keep, id, act, day) → {own: Own, up: number}|null`, where `up` is the new level or -1. Levels are `BOND` from `js/sim/cat/tuning.js`.
- Cats in `state` may have the mark `heart`.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| it comes | bond 80: in at least 90 of 100 gardens it arrives within 1.5 tiles of the tap, and sits |
| it may not come | bond 0, friendly 0: it stays put in at least half of 100 calls, and a line from `call.*` says so |
| asleep | called: it sleeps on. Stroked: it purrs and sleeps on |
| stroked | it sits or rolls, a heart shows, `love` rises |
| too much | after six strokes within 10 s it walks off, and there is no swat |
| during a visit's story | a stroke shows a heart, a call is `'busy'`, and the story ends at the same time as without them |
| a guest | can be stroked, and no `warm` is sent |
| nowhere to go | a tap on water, on a tree and outside the garden: it goes to the nearest free tile or says `call.blocked` |
| bond | each act counts 1 once a day; the same day again 0; never above 100; `up` is 1 when it passes 20 |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `come` and `stroked` in `visit.js` in the small language of scenes, not from the live behaviours, which need a pointer and a `ctx` this sim doesn't have. Odds of coming: `CALL_ODDS[level] × (0.7 + friendly / 14)`. A shy cat accepts a stroke with 0.35 + friendly / 14.
  - A line may start with a cat's own name. Only `the other …` is given a capital, so "ipek" stays as its owner wrote it.
  - The Cat page has a new row, `With you`, with the level's label. A new level prints the cat's name and that label. The line `bond.up` is not used: its text promises things the cat doesn't do here, such as following you around.
- [ ] **Step 4: Add to `loop.mjs`:** a tap beside the cat and a tap on it, by touch; the words `call` and `stroke`; a reload keeps the bond.
- [ ] **Step 5: Run** `node tests/run.mjs` and `node tests/tools/loop.mjs`. Expected: all pass.
- [ ] **Step 6: Commit:** `Next: your cat comes, and purrs`.

---

### Task 4: What waits for you

**Files:**
- Modify: `next/js/mind/day.js`, `next/js/mind/things.js`, `next/js/mind/visit.js`, `next/js/keep/arrive.js`, `next/js/keep/store.js`, `next/js/keep/mine.js`, `next/js/sim/sim.js`, `next/js/ui/strip.js`, `next/js/ui/lists.js`, `next/js/ui/catpage.js`, `next/js/first.js`
- Test: `tests/next-day.test.mjs`, `tests/next-arrive.test.mjs`, `tests/tools/loop.mjs`

**Interfaces:**
- Produces, `day.js`: `waiting({cat, day, hours, friends}) → {kind: 'gift', gift: string}|{kind: 'fallen'}|{kind: 'friend', id: number}|null`. `hours` is the time away; `friends` are those not met today.
- `keep.visits()` also gives `waits: {day, kind, gift?, id?, done: boolean}|null`. `arrive()` returns `waits`, and `news: 'friend'` when one dropped by.
- Produces, `mine.js`: `take(keep) → boolean`, which marks what waited as done; `keepGift(keep, id, kind) → Own|null`.
- `THINGS` gains `feather`, `flower`, `pebble`, `stick` and `shell` beside `leaf`. `createSim` gains the option `waits`. Event `gift` with `{kind}` when one is tapped.
- `strip.print(text, loud, at)`: `at` is the time a line is about, now if left out.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| at most one, and not at once | under 4 hours: null. Over 400 days: gift, fallen and friend all happen, null on 10 to 25% of days |
| no friends yet | never `friend` |
| the same all day | opened three times on one day: the same `waits`; once `done` it doesn't come back |
| an old friend | it is among today's guests, `news` is `'friend'`, the meeting is the next number of its story; the friend comes from the five not met for the longest time |
| a scan comes first | with a link or a guest already here nothing else waits |
| only for owners | someone without a cat gets no surprise |
| a gift | `keepGift` adds one of its kind and stops at 1023; the leaves of a gift-bringing habit can be kept too |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** The choice is drawn from the cat's id and the day, so it needs no stored dice: friend 30, gift 40, fallen 15, nothing 15; without a friend gift 55, fallen 25, nothing 20.
  - After ten minutes away the cat comes to the middle of the view with its tail up, sits, and a heart shows. Not when a visit is staged.
  - The log begins with what `whileAway` gives, each line with its own time, then the cat's present line.
  - Drawings of the gifts as boxes, like `leaf`. **Look at all six at 32px in each garden before going on.** The Cat page shows the kinds you have, with their number.
  - `visitors` also lists friends who aren't here today, below today's, each with `Forget`.
- [ ] **Step 4: Add to `loop.mjs`** with `ahead`: back after 9 hours: up to three lines with earlier times, a greeting, and what waits; a gift is tapped, counted and gone after a reload; a friend from yesterday drops by with nothing scanned.
- [ ] **Step 5: Run** `node tests/run.mjs` and `node tests/tools/loop.mjs`. Expected: all pass.
- [ ] **Step 6: Commit:** `Next: something waits when you come back`.

---

### Task 5: The page called Today

**Files:**
- Create: `next/js/ui/todaypage.js`
- Modify: `next/index.html`, `next/css/pages.css`, `next/js/ui/strip.js`, `next/js/ui/desk.js`, `next/js/sim/sim.js`
- Test: `tests/next-desk.test.mjs`, `tests/tools/page.mjs`

**Interfaces:**
- Produces, `sim.js`: `likely() → string[]`: at most three words for what mine may do next, without what it is doing.
- Produces, `todaypage.js`: `todayBlocks({sim, mine, day, wide}) → Node[]`. The strip has a place for them between its head and the log, `[data-today]`, filled once the pages have loaded, hidden while a page is open and until the words are there.

- [ ] **Step 1: Write the failing tests.** `likely()` gives words, no doubles, at most three. In `page.mjs`, at 320 × 568, 360 × 780, 390 × 844, 844 × 390 and 1280 × 800: at least 130px of garden on phones, the last four lines of the log and all words visible, nothing wider than the strip.
- [ ] **Step 2: Run** `node tests/run.mjs` and `node tests/tools/page.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** as in the mockup (`.claude/redesign/mockups/src/c.src.html`: `needList`, `wishList`, `dayBars`). Needs as seven cells with a dotted leader, in two columns on phones and one when wide. When wide also `Next` with three words, and `Today`: 24 bars, 28px high, ink for the hours that have passed and `#b9b9b0` for those to come. The blocks are brought up to date every 2 s while they are visible. For a screen reader a need is one text, "Food 5 of 7".
- [ ] **Step 4: Run** both again. Expected: all pass. Look at the five screenshots.
- [ ] **Step 5: Commit:** `Next: needs, what comes next, and the day`.

---

## Part B: the garden is yours

### Task 6: Gardens that are kept

**Files:**
- Create: `next/js/keep/garden.js`, `next/js/ui/gardenpages.js`
- Modify: `next/js/keep/store.js`, `next/js/keep/mine.js`, `next/js/first.js`, `next/js/sim/sim.js`, `next/js/mind/visit.js`, `next/js/mind/things.js`, `next/js/ui/desk.js`, `next/js/ui/lists.js`
- Test: `tests/next-garden.test.mjs`, `tests/tools/loop.mjs`

**Interfaces:**
- Produces, `store.js`: `keep.garden() → {id: string|null, text: string|null, world: object, things: Thing[], spots: number[]}`: the active world of `garden-cat:worlds` through `fromJSON`, or else a starter by the cat's `style`. Things and favourite spots are in `kedi:gardens`, `{v: 1, byId: {[worldId]: {things: [kind, x, y][], spots: number[]}}}`; a world without an entry gets `thingsOf(style)`. `keep.saveBeside(id, {things, spots}) → boolean`.
- Produces, `things.js`: `settle(things, world) → Thing[]`: each thing on the nearest tile that suits it, the pot on a stump; what finds no place is left out.
- Produces, `garden.js`: `openGardens(storage, keep, style)` with `list() → {id, name, open: boolean}[]`, `go(id)`, `grow(style) → id`, `rename(id, name)`, `remove(id)`, `saveOpen(garden) → 'saved'|'changed'|'full'`, `exportText(id?) → string`, `importText(text, name) → {added: string[], message: string}`. It is the old `createStore` with the things beside it.
- New words: `worlds`, `export`, `import`.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| looking changes nothing | open each starter world, a world with a redrawn Kedi and a 40 × 40 one, run the garden for a minute: every `garden-cat:*` value is byte for byte the same |
| nobody's garden yet | with empty storage nothing with `garden-cat:` is written until the first change; then the three starters are there and the one of the cat's style is open |
| a damaged world | unreadable text, or an active id that isn't there: the next readable world opens, and the damaged text stays |
| two tabs | the stored text isn't the one this page opened: `saveOpen` gives `'changed'` and writes nothing |
| things have a place | on a world full of water and trees `settle` puts nothing on solid ground, on water, on the home or on another thing |
| bad things | unknown kinds, places outside, 10,000 entries: at most 40 things, no exception |
| export and import | one garden and all of them come back with their things and spots; the old game's `importFile` reads the same file; an old export without things gets `thingsOf` |
| growing | a new garden has its own seed, name and settled things, and becomes the open one |
| forget everything | no key of the game is left |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** An exported world gets one more key, `things`; `fromJSON` ignores what it doesn't know. `garden.js` and the old editor load with the page that needs them: `desk.run` accepts a page that is a promise.
  - `worlds`: a row for each garden, tap to go there; `Rename` and `Remove` on the open one, the second asking first; below them `New garden` with the three kinds. Going to another garden starts the page again. The last garden can't be removed.
  - Favourite spots: where mine was stroked, fed or took a gift. Three are kept for each garden, near ones become one. The live behaviour `fav` uses them.
- [ ] **Step 4: Add to `loop.mjs`:** grow a garden, reload, go back, export, forget everything, import.
- [ ] **Step 5: Run** `node tests/run.mjs` and `node tests/tools/loop.mjs`. Expected: all pass.
- [ ] **Step 6: Commit:** `Next: gardens are kept, grown and carried along`.

---

### Task 7: Build, map, zoom and pause

**Files:**
- Modify: `next/js/keep/garden.js`, `next/js/ui/gardenpages.js`, `next/js/ui/desk.js`, `next/js/sim/sim.js`, `next/js/render/scene.js`, `next/js/first.js`, `next/css/pages.css`
- Test: `tests/next-garden.test.mjs`, `tests/next-scene.test.mjs`, `tests/tools/page.mjs`, `tests/tools/loop.mjs`

**Interfaces:**
- Produces, `garden.js`: `goods(world) → {word, tile: string|null}[]` in this order: water, pine, tree, flower, fish, yarn, rock, stump, flowerpot, clear. `tile` is the first pick of the world's recipe for water, edge, grove and flower; a kind the world doesn't have is left out. `place(garden, word, x, y, taken: number[]) → true|string`, where the text says why not.
- Produces, `sim.js`: `survey()` after the world or its things changed; `taken() → number[]`, the tiles of cats and where they are going; `pause(on: boolean)`.
- Produces, `scene.js`: `look(at: {x, y}|null)` holds the view there, null follows the cats again; `resize` takes `zoom: 'far'|'home'|'near'|'arrival'` for 16, 32, 48 and 48px.
- New words: `build`, `map`, `zoom in`, `zoom out`, `pause`. `build pine` opens the page with pine chosen. The strip has its six words: Feed, Play, Build, Cat, Draw, Send.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| each good in each garden | placed on free ground: it is there, and gone after `clear` |
| a stump comes with the pot | a flowerpot on bare ground adds both; on a stump only the pot; clearing the stump takes both |
| never on a cat | `place` on a tile in `taken` gives a text and changes nothing |
| the one yarn | placing it again moves it |
| enough | the 41st thing gives a text |
| walled in | trees all around mine, then `survey()`: 60 s without an exception, it sits, and it comes when one is cleared |
| nothing left | everything cleared, home, bowl and water too: 5 minutes without an exception, no need below its floor |
| undo | 50 changes and 50 undos: the text of the garden is the same as before |
| creatures | their tile gets a tree: they move to the nearest place that suits them, or leave |
| the view | `look` stays inside the garden at every scale; null comes back to the cats |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** Terrain through the old `paintCell`, `eraseCell` and `blockProblem`. The page is two rows of buttons with the garden's own drawings, `Undo` and `Done`. While it is open a tap in the garden places, and a drag moves the view; the camera doesn't follow. Each change is saved at once. On `'changed'` the strip says so and offers to open the garden again.
  - `map`: the garden in ink colours (`land #fbfbf8, wet #4b8aa2, tall #4d7a5d, line #1d1d1b`), cats as dots, a tap looks there.
  - `pause` stops the garden and puts `Go on` under the log.
- [ ] **Step 4: Extend the page checks:** `page.mjs` with Build open at the five sizes: 130px of garden, all ten goods reachable with 44px to touch. `loop.mjs`: place a rock by touch, reload, it is there and the cat climbs it.
- [ ] **Step 5: Run** `run.mjs`, `page.mjs` and `loop.mjs` side by side. Expected: all pass. Look at Build in all three gardens.
- [ ] **Step 6: Commit:** `Next: build your garden`.

---

### Task 8: Old players find their Kedi

**Files:**
- Create: `next/js/keep/old.js`
- Modify: `next/js/first.js`, `next/js/keep/arrive.js`
- Test: `tests/next-old.test.mjs`, `tests/tools/loop.mjs`

**Interfaces:**
- Produces, `old.js`: `bringOver(keep, storage, now) → {redrawn: boolean}|null`, null when there is nobody to bring or it could not be saved; `nearestLook(world) → {look, exact: boolean}`.
- `first.js` loads it before `arrive()` only when no cat is stored and `garden-cat:worlds` exists.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| each starter world | its Kedi comes over with the exact coat, `exact: true`, traits curious 5, lively 5, bold 4, friendly 4, bossy 3, grown up, named Kedi |
| a customised world | redrawn: the nearest look, `exact: false`; the old drawing is still in the world and in the export |
| several worlds | the look of the active one, the highest bond, the sum of the gifts; one cat, not three |
| who only had a look | untouched starters, bond 12, no gifts: null, and a kitten comes |
| damaged | one unreadable world among three, an unreadable index, odd `life` values: what can be read comes over |
| no room | saving fails: null, nothing old changed, and the next opening tries again |
| nothing is touched | every `garden-cat:*` value is the same before and after |
| once | a second opening doesn't run it, nor after the cat was changed |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** `nearestLook` from the draft `nearest.js`. The strip prints once `Your Kedi moved here with you`, and for a redrawn one also `It looks a little different now. Your drawing is still in its garden`. A code that brought the player here still plays its visit, with their own Kedi.
- [ ] **Step 4: Add to `loop.mjs`:** storage filled by the old page itself, then the new page: their Kedi, their garden, no kitten.
- [ ] **Step 5: Run** `node tests/run.mjs`, `node tests/tools/loop.mjs` and `node tests/tools/load.mjs` one after the other. Expected: all pass, every row within its limit.
- [ ] **Step 6: Commit:** `Next: old players find their Kedi`.

**Stop. The owner opens it on three different days,** served by `node tests/tools/serve.mjs --https`. Tasks 9 and 10 can be built meanwhile. Task 11 waits for the owner's word.

| Question | Day 1 | Day 2 | Day 3 |
|---|---|---|---|
| What waited for you? Did you want to see more of it, or less? | | | |
| Did the log tell you something about your cat? | | | |
| Did you do something in the garden without being asked to? | | | |
| Would you have opened it again if this weren't your game? | | | |

---

## Part C: launch

### Task 9: Page counts

**Files:**
- Create: `next/js/count.js`
- Modify: `next/js/first.js`, `next/js/keep/arrive.js`, `next/js/ui/sendpage.js`
- Test: `tests/next-count.test.mjs`

**Interfaces:**
- Produces, `count.js`: `CODE = ''`, the owner's GoatCounter code; `createCount({code, host, load}) → (event) => void`. Events: `arrive-qr`, `arrive-link`, `arrive-new`, `made`, `sent`. `arrive()` also returns `kind`, that of the record it read.

- [ ] **Step 1: Write the failing tests.** Without a code: no request. On another host than `postcardsfromkedi.com`: none. With both: one image per event and page, to `https://<code>.goatcounter.com/count?p=/<event>&e=true&rnd=<number>`. No request ever contains a digit from the address, a name or the address itself. `navigator.globalPrivacyControl`: none. A request that fails or throws changes nothing.
- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** with `new Image()` and `referrerPolicy = 'no-referrer'`, loaded after the first frame. `arrive-new` is an opening without a link by someone without a cat. `sent` counts when a link or a picture was shared, copied or downloaded.
- [ ] **Step 4: Run** `node tests/run.mjs`. Expected: all pass.
- [ ] **Step 5: Commit:** `Next: five counts, off until there is an account`.

---

### Task 10: About, and the picture in a chat

**Files:**
- Create: `tests/tools/card.mjs`, `card.png`
- Modify: `next/js/ui/lists.js`, `next/js/ui/desk.js`, `next/index.html`
- Test: `tests/next-page.test.mjs`, `tests/next-desk.test.mjs`

- [ ] **Step 1: Write the failing tests.** The page has `og:title`, `og:description`, `og:image` and `twitter:card` with whole addresses; the file is a PNG of 1200 × 630, under 300 KB. `about` is a word and names the counter, the palettes and the typefaces. `help` lists every word of the spec's section 7 except `family`.
- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** `card.mjs` draws two sample cats meeting in the garden at 48px per tile, with the name of the game and the owner's sentence "Scan my code, and my cat visits your world." below on paper. About, in this order: what this is; where your cat lives (on this device, a passport brings it back); what is counted (five things, no cookies, never who you are); credits as in the old game: Lospec palettes "Lost Century" by SurrealEmber, "EPHEMERA" by K C and "Japanese Woodblock" by Polyducks, and DM Mono and Doto under the Open Font License.
- [ ] **Step 4: Run** `node tests/run.mjs`. Expected: all pass. Look at the picture at full size and 300px wide.
- [ ] **Step 5: Commit:** `Next: about, and a picture for chats`.

---

### Task 11: The new game takes the place of the old one

Starts only on the owner's word, and only when the phone tables of steps 2 and 3 are filled in: from here on version 1 of the record is frozen.

**Files:**
- Move: `index.html` → `old/index.html`; `next/index.html` → `index.html`
- Create: `next/index.html` (sends everyone on to `../`, with what follows the `#`)
- Modify: `next/js/first.js`, `next/js/keep/store.js`, `next/js/keep/mine.js`, `tests/next-page.test.mjs`, `tests/next-serve.test.mjs`, `tests/tools/*.mjs`, `README.md`, `docs/product.md`

**Interfaces:**
- `createKeep(storage)` uses the final keys `kedi:me`, `kedi:visits`, `kedi:friends`, `kedi:gardens`. Produces, `store.js`: `moveKeys(storage)`: a `next:kedi:…` value moves to its final key when that one is empty.

- [ ] **Step 1: Write the failing tests.** The root page is the new game, without `noindex`, with `rel="canonical"`; `/old/` has `noindex`, and every file it links to exists. `/next/#<digits>` and `/#<digits>` both show the visit. `moveKeys` moves, never overwrites, and runs twice without harm. The pinned link of version 1 still reads, and its test says that it may never change.
- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Move the pages.** Addresses in the pages are rewritten; `first.js` finds its style sheets from `import.meta.url`, not from the page. The redirect in the old page's first line goes. `forgetAll` clears `kedi:*`, `next:*` and `garden-cat:*`. The old game stays as it is otherwise, and About links to it: "The old game, with its drawing tools".
- [ ] **Step 4: Run** `run.mjs`, `page.mjs`, `loop.mjs` and `codes.mjs` side by side, then `load.mjs` alone. Expected: all pass, every row within its limit at the new address. Open `/old/` in the browser check and paint one tile.
- [ ] **Step 5: Bring the documents up to date.** `README.md` describes the new game. `docs/product.md` says at its top that it describes the old game at `/old/`.
- [ ] **Step 6: Commit:** `The new game moves to the root`.

---

### Task 12: Measured, and in the owner's hands

- [ ] **Step 1: Run** `node tests/tools/load.mjs` alone. Write the numbers into the spec's budget table as a new column, "Step 4".
- [ ] **Step 2: Full check:** `run.mjs`, `page.mjs`, `loop.mjs` and `codes.mjs` side by side.
- [ ] **Step 3: Bring the spec up to date:** status; section 7 (`family` in step 6, `about`); section 8 (bond, the floor); section 9; section 11 (only the page moved, no copies, `kedi:gardens`).
- [ ] **Step 4: The owner's list before pushing.** None of it can be done for them:

| | Done |
|---|---|
| Open an account at GoatCounter and put its code into `next/js/count.js`, or leave counting off | |
| Old game in a browser that has played it, then the new page: Kedi and the gardens are there | |
| A code from another phone's camera, on an iPhone and an Android phone | |
| The link in WhatsApp or iMessage shows the picture (only once it is live) | |

- [ ] **Step 5: Commit:** `Next: step 4 measured`. Ask the owner before merging into local `main`. Never push.

## Decisions made while building

Each with its reason and what it costs if it was wrong.

**Task 2**

- A page that wasn't drawn for 30 minutes starts again by itself — phones keep tabs alive for days, and without it the next day would show yesterday's garden — cost if wrong: one unexpected reload after a long pause.
- The time away is counted from the last frame drawn, not from pagehide — a hidden tab can be closed hours later — cost if wrong: none seen. *(The review found a fault with two tabs; fixed.)*

**Task 3**

- A stroke during a visit's story shows a heart and counts, but the cat's act goes on — a newcomer taps the cat first, and nothing may delay the story — cost if wrong: none seen.
- `call` without a place brings the cat three tiles to the front — the sim doesn't know the screen — cost if wrong: it stops a little off the middle.

**Task 4**

- A day on which nothing waits is stored as `nothing`, so waiting() has that kind too and null means "too early to say" — otherwise the same day could be asked again and change its mind — cost if wrong: none.
- `tidy` also takes the gifts into your hand — everything that can be tapped needs a word — cost if wrong: a gift is kept without being looked at.

**Task 5**

- TodayBlocks takes {sim, mine, clock} and the style sheet decides what there is room for — a window that changes its size needs no code that way, and the day comes from the clock, so midnight passes — cost if wrong: none seen.
- "Next" and "Today" also need a window 640px high, and "Next" leaves out what a cat did lately and the acts called nature and habit, which have no word of their own — cost if wrong: sometimes only one or two words.

**Task 6**

- While no garden is stored, spots lie under the name starter-0 to starter-2 and move along with the first change — otherwise a new player's favourite spots would be lost — cost if wrong: none.
- Every change opens the old game's store anew instead of keeping one open — reading and writing a garden takes half a millisecond, and two tabs can't work with old lists that way — cost if wrong: a slower Build on very old phones.
- The old game's own page, open in another tab, still writes its garden over ours when it saves; we notice at our next change and say so. It can't be told otherwise without editing it, and after the launch nothing links to it — cost if wrong: a change lost by someone who has both open. *(Fixed after the review: the old page now starts anew.)*
- "Next" stays without a garden's picture in the list of worlds; names only — cost if wrong: a list of ten gardens is harder to tell apart.
- The whole export is written as plain JSON, not in the old game's layout with lines, because that layout drops the things — cost if wrong: the file is harder to read by eye.

**Task 7**

- The buttons carry the garden's own words (Willow, Cypress, Lily, Sea, Maple, Iris) and the flowerpot is "Pot" — a willow labelled "Pine" would be wrong, and "Flowerpot" doesn't fit a small phone; `build pine`, `build willow` and `build flowerpot` all work — cost if wrong: a label.
- The hut and the bowl can't be built over, only cleared on purpose, and Build has no hut or bowl to put back; Undo does, 50 steps, until the page is left — cost if wrong: someone clears their hut and has to grow a new garden.
- Ground may take the place of other ground at once (water over a pine); a rock, stump, pot or fish needs free ground; the yarn makes room by itself — cost if wrong: one tap more or less.
- Undo waits while a cat stands where something would come back — cost if wrong: a second tap.
- Survey takes the list of things; clear(tile), feed(tile), drag and seen are new beside the plan's names — the running things may lie elsewhere than where they belong — cost if wrong: none.
- Choosing what to build works by keyboard, pointing at a tile needs a finger or a mouse — the plan has no keyboard way — cost if wrong: people who use only a keyboard can't build.
- The browser checks now run with motion on unless they test reduced motion; until now this Mac's own setting decided, and all of them ran without motion. That found a fault: after a new line the log could be scrolled 10px too far and took the first Tab (fixed) — cost if wrong: none.

**Task 8**

- "someone has played" means: a bond above the 12 every world starts with, or any gift, or a Kedi that looks different from its garden's own, or more than the three starter gardens — the plan names only the untouched case — cost if wrong: someone who only built in a starter garden, never touched the cat, meets a kitten; their garden is there either way.
- The bond is the highest and the gifts are the sum over all worlds that can be read, also those the old list no longer names — cost if wrong: a gift count too high.
- Hunger, tiredness and favourite things of the old game don't come along — the new cat's day starts fresh, and its favourite spots are found anew — cost if wrong: a favourite spot has to be made again.
- Kedi arrives as a changed cat, so a passport is offered at once — it is worth saving, and lives only in this browser — cost if wrong: one offer too early.
- If old.js can't be loaded or there is no room, a kitten is there for that visit and the next opening tries again; once the person keeps a kitten, it is not tried any more — cost if wrong: an old Kedi stays in the old worlds only, nothing is lost.
- The tests were not seen failing before the code was there (both were written in one go); made up for by breaking the code in twelve ways: ten were noticed, one showed a missing test (the pattern and parts of a redrawn Kedi, added), one a needless line (removed) — cost if wrong: none seen.
- Unlike the draft, every way to give three colours the parts of coat, markings and light is tried, and only the six best looks have their parts searched — the draft took the most common colour for the coat and got cats with large markings wrong (214 of 256 pixels, now at least 239) — cost if wrong: none, it is also faster (20 ms).

**Task 9**

- A passport counts as nothing, and a reload after a scan isn't a newcomer (guests are there) — the plan counts "an opening without a link by someone without a cat" — cost if wrong: a few arrivals fewer.
- `made` is a kitten kept; a cat brought back by its passport and an old player's Kedi are not made — cost if wrong: a count too low.
- A picture downloaded on a phone without a share sheet for files isn't counted as sent, because no page hears whether it arrived; the link copied by hand neither — cost if wrong: `sent` a little too low.
- Count() ignores every word but the five, so a name or a link can't leave by mistake later — cost if wrong: none.

**Task 10**

- The picture for chats is drawn at 96px a tile instead of 48, and the view is moved up a tile so that the hut is in it — at 48 the cats are specks at 300px wide, which the plan asks to look at — cost if wrong: one number in card.mjs.
- Kedi and Duman as they meet, not at the height of a game: on its back Kedi looks like a rabbit — cost if wrong: two numbers.
- About says "Nothing is counted." until there is a code, and with one also that GoatCounter notes browser, system, language and country, which its privacy page says — the plan's text left that out, and "never who you are" alone would be half the truth — cost if wrong: a longer page. *(Changed by the owner: without a code About says nothing about counting.)*

**Task 11**

- Started on the owner's "test passed, build task 11"; read as: the three days and the phone tables of steps 2 and 3 are done. No answers per question were given — cost if wrong: version 1 of the record is frozen in the code's comments, but nothing is out in the world before the owner pushes.
- The way from About to the old game is a button that first stores the open garden — a plain link let the old game open its own first garden, and the player came back to another garden than theirs (seen in the browser) — cost if wrong: it can't be opened in a new tab.
- A page the browser brings back as it was (after the old game) starts anew, or the garden would be shown without what was drawn there — cost if wrong: one reload after "Back".
- A value of the preview whose final key is taken stays where it is until "forget everything" — the plan says never overwrite — cost if wrong: a few unused KB, only on the owner's own devices: the preview was never public.
- The README's picture is card.png instead of the old postcard — cost if wrong: one line.

**Task 12**

- Every wait of the browser checks is four times as long as written (tests/tools/browser.mjs), and the suites run one after another — under load four checks failed for being slow; the causes were shown (fish eaten, picture later than 5 s) — cost if wrong: a truly broken page takes longer to be reported.

**After the review**

- A tab with the old game that was opened before the launch still writes over a garden; the new page can only say so — its code can't be changed any more — cost if wrong: somebody with such a tab open on launch day loses what they built in the meantime.
- The new game also saves nothing when the old game, open beside it, has only noted its own cat's day — our copy would set that cat's day back — cost if wrong: "Open it again" is needed once more than necessary.
- The reviewer's "24px of garden with the keyboard open" stays — after a word and Enter the focus leaves the field, so the keyboard closes by itself; the review had set its height by hand — cost if wrong: on a phone that behaves differently, one tap on the garden closes it.
- A cat in a link to /old/ is ignored — nothing in the new game makes such links — cost if wrong: that cat doesn't arrive.
- The time for one step is measured in a garden of the game's own size; in the largest garden (64 × 64) a slow phone may need more than 0.5 ms, ten times a second — cost if wrong: none to see.

**Left open**

- With a damaged list of worlds the player's gardens are not offered; their texts stay in storage (the old game does the same).
- A garden from version 1.2 or earlier stays, but its Kedi isn't brought over; the site's address is newer than that version.
