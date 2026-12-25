# Step 5: Your Own World Pieces, and the Old Game Goes. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Everything a garden is made of can be placed, drawn, coloured and given a use from the strip, with a finger on a phone. After that nothing needs the old game any more, and it goes.

**Architecture:** A piece is a sprite of the world format, which does not change. A small model, `keep/pieces.js`, stands between the pages and the editing modules in `js/world/`, which stay. Every change goes the same way: change the open garden, let the sim look at it again, draw it, save it. The step back is the garden's own text as it was before, so one Undo covers placing, drawing, colours and uses alike. The new page is loaded with Build; nothing is added before the cat. **The work stops after Task 6,** when the owner draws a piece on a phone. Part B, which deletes the old game, starts only on the owner's word.

**Tech Stack:** ES modules in the browser, no build, no dependencies. Native `<select>` and `<input type="color">`. Node 22+ for tests (`node tests/run.mjs`), headless Chrome and macOS Vision for the checks that need them.

**Spec:** `docs/superpowers/specs/2026-12-23-travelling-cats-design.md`. Sections 7, 11 and 12 matter here.

## Global Constraints

- **Nothing is ever pushed or published** (owner, 23 December 2026). Work on the branch `next-step-5`; merging into local `main` needs the owner's word. Going live is the owner's alone.
- No backend, no build step, no dependencies. ES modules only. Safari and iOS 17 or later, Chrome and Samsung Internet from the last two years, Firefox.
- Imports go down only: `first.js`, then `ui`, then `sim`, `render`, `keep`, `count.js`, then `mind`, `travel`, then `/js/`. Every module that `first.js` reaches is in the preload list.
- Before the cat: at most 40 files and 120 KB (now 40 and 119), cat on screen in 1.6 s on the slow 4G profile. A frame with three cats at most 5 ms and a step 0.5 ms, at CPU 4×. **Nothing new loads before the cat.**
- **It is an outdoor world: no furniture** (owner, 24 December 2026). The game brings no new pieces in this step; what players draw is theirs.
- **No cat sentence is written for this step.** The words on the pages are the ones in this plan.
- **The world format does not change** (`garden-cat`, version 2), and the keys `garden-cat:*` and `kedi:*` keep their names and meaning. A garden that is only looked at stays byte for byte the same.
- Everything read from a link, a file or storage is untrusted. Names reach the page through `textContent`, an input's `value` or `fillText` only.
- Colours, type and sizes from the spec's section 7. Red marks the main action, the prompt sign and the current choice. No violet. At least 130px of garden shows on a phone.
- Everything that can be tapped can also be done with a word or the keyboard. Reduced motion is respected.
- Version 1 of the cat's record is frozen; nothing in this step touches `travel/`.
- The browser suites (`loop`, `page`, `codes`, `load`) run one after another, never side by side.
- Commit messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. **A piece gets another use while it stands all over the garden**: grass becomes water around the cat, a tree becomes something to chase. The cat is never inside something, things on such tiles settle elsewhere, and Undo brings it all back. Test in Task 4.
2. **Storage is full, or another tab saves the same garden, in the middle of drawing.** It is said at once, the stored garden stays whole, and nothing of the other tab is overwritten. Test in Task 3.
3. **A garden from somebody else's file** with 256 pieces, 64 colours, 64 pictures in one piece, names with HTML in them, ids such as `clear` or `__proto__`. Every page opens, and a name is only ever text. Test in Tasks 1 and 3.
4. **A small phone** (320 × 568) with the piece page open, with 64 colours, or with the keyboard on a name. The garden stays visible, and every control can be reached. Test in Tasks 3, 4 and 5; the phone's own colour chooser is on the owner's list in Task 10.
5. **An old player's gardens once the old game is gone**: their own pieces, a 40 × 40 garden, cat spots, a redrawn Kedi. They open, and changing one tile changes one tile. Test in Task 7.

## Decisions this plan makes

The owner can change any of them when reviewing. The first three depart from the approved design or from what the old game could do.

- **Cat spots don't come back.** The spec lists them for step 5. A spot was a painted area that said "nap here" or "hide here". Now a piece's use says that, and the cat finds favourite places of its own. Spots in existing gardens keep working; they can't be painted or removed any more.
- **Growing makes a new garden and never changes the open one.** The old builder grew new ground over what you had built. Here `Like this one` makes another garden beside it, with your pieces and colours and the amounts you choose. Nothing can be lost, so nothing has to be confirmed.
- **Some of the old editor stays behind:** filling, brush sizes, turning and shifting a drawing, copying a piece, naming, copying and deleting palettes, drawing the old Kedi.
- **Build shows every piece of the garden,** the hut, the bowl and the animals too. They can be placed, cleared and put back. The list scrolls by itself; Undo and Done stay in sight.
- **At most 30 animals in a garden,** as many as the old game grew.
- **A piece is changed everywhere at once.** Draw on one pine and every pine in this garden changes. The page says so when it opens. Other gardens keep theirs.
- **What lies in the garden can't be drawn:** fish, yarn, rock, stump and flowerpot are the game's own, and the cat's climbing depends on their shape.
- **One question decides what a piece is: what does the cat do with it?** Eleven answers replace the old table of roles, tags and the "solid" switch. The hut stays a home.
- **A change is refused while the cat is in the way** ("A cat is here"), as when building. It walks on in a few seconds.
- **The colours of all three gardens can be used in each.** A strip of colours you changed doesn't hide the original, which is always offered.
- **Drawn strokes are saved when the finger lifts,** not for each pixel.
- **The old game leaves without a trace in the addresses.** Neither `/old/` nor `/next/` was ever public: `origin/main` still has the old game at the root. If the owner goes live with step 4 before Task 7, `old/index.html` and `next/index.html` stay as pages of one line that lead to `/`.
- **`docs/product.md` and `docs/facts.md` go with the old game.** They describe nothing else, and git keeps them. The shape of a world, which is still true, moves into the head of `js/world/format.js`.

## What was measured before writing

The drafts are in `/Users/zor/Developer/cat-in-a-garden/.claude/redesign/step5/` (git-ignored). Port from them where a task says so.

| Draft | Shows |
|---|---|
| `ui-draft.js`, `ui.mjs`, `build-*.png`, `pixels-*.png`, `colours-*.png`, `use-*.png` | the four pages in the running game at three sizes |
| `grow.mjs` | gardens grown in seven-step amounts |
| `odd.mjs` | the same from pieces with any use |
| `undo.mjs` | the garden's text as the step back |
| `lines.mjs` | which lines the new game can ask for |

- **Room for the garden.** At 390 × 844 the garden keeps 307px with Build open (24 choices), 367 with Pixels, 363 with Colours, 320 with Use, and nothing has to scroll but the list. At 320 × 568 it keeps 130 to 153px.
- **Narrow phones have a fault today.** Below 352px the cat's own Draw page is wider than the paper: by 26px at 320, by 6px at 340. An easel of 177px instead of 225 fits both pages and leaves the piece page nothing to scroll but its Use tab (38px). Task 3 fixes both.
- **The step back costs nothing.** The text of a garden comes back exactly, in all three gardens. The fullest one (40 × 40, 256 pieces) is 61 KB, written in 0.9 ms and read in 2 ms; the usual one is 17 to 19 KB.
- **Growing works.** 900 gardens (three kinds, two sizes, six sets of amounts) all had a home and a bowl in reach, and the slowest took 0.2 s. With 40% of the pieces given random uses, 400 gardens needed a rule: the bowl is whatever the cat eats from, and a garden too full for a cat is grown again, three tries at most. Then 359 fitted at once, 19 after another try, and 22 were refused. All three tries took 0.65 s at most here.
- **An animal on the tile of the old game's cat is lost when the garden is read again,** because the file allows one of them per tile. Task 1 moves that entry aside.
- **What only the old game uses:** 33 modules in `js/` (213 KB), three style sheets, one font family. In the files that stay, about 4 KB of the 119 before the cat is for the old game: 46 of 120 groups of lines, all but two icons, 13 of 29 behaviours.

## Files

| File | Holds |
|---|---|
| `next/js/keep/pieces.js` (new) | the pieces of a garden: list and names, uses, how they grow, pictures, colours. No page and no storage |
| `next/js/keep/garden.js` | also: placing any piece, animals and the hut; steps back of the whole garden; growing one like this |
| `next/js/sim/sim.js`, `creatures.js` | animals come and go while the garden runs |
| `next/js/ui/gardenpages.js` | Build with every piece; the page for growing |
| `next/js/ui/piecepage.js` (new) | drawing a piece: Pixels, Colours, Use. Loaded when it is opened |
| `next/js/ui/desk.js`, `next/css/pages.css` | the new words; narrow phones |
| `tests/next-pieces.test.mjs` (new), `next-garden.test.mjs`, `tests/tools/loop.mjs`, `page.mjs` | automatic checks |
| `tests/old-player.json` (new) | what the old game leaves in a browser, taken from it before it goes |

---

## Part A: the garden's own pieces

### Task 1: Every piece in Build

**Files:**
- Create: `next/js/keep/pieces.js`, `tests/next-pieces.test.mjs`
- Modify: `next/js/keep/garden.js`, `next/js/sim/creatures.js`, `next/js/sim/sim.js`, `next/js/ui/gardenpages.js`, `next/css/pages.css`
- Test: `tests/next-pieces.test.mjs`, `tests/next-garden.test.mjs`, `tests/tools/page.mjs`, `tests/tools/loop.mjs`

**Interfaces:**
- Produces, `pieces.js`: `piecesOf(world) → Sprite[]`: all that can be seen and isn't the old cat, first one each for water, pine, tree and flower as today, then the rest in the file's order, animals last. `nameOf(world, piece) → string`: the last word of its name with a capital, or the whole name when another piece has the same last word.
- `garden.js`: `goods(world) → Good[]` with `Good = {word: string, tile: string|null}`: the four, the five that lie, `clear`, then all other pieces, whose `word` is their name in small letters. `place(garden, good, x, y, taken)` takes the good itself instead of its word, since a piece may be called "rock" too.
- `sim.js`: `creatureAt(i) → {sprite: string, x: number, y: number}|null`: the entry in `world.actors` of the animal that is on tile `i` now. `survey(list)` also adds animals that are new in `world.actors`, drops those that are gone, and reads again how each one moves. Each creature remembers its entry as `from`.
- `garden.js`: `takeAway(garden, entry) → true|string`.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| every piece once | in each garden `goods` has every visible piece exactly once, starts with the ten of step 4 in their order, and has no old cat |
| the hut goes and comes back | clear it, put it down elsewhere: four tiles, the cat naps at the new place, the file reads back the same |
| the hut needs room | over the edge: `'Not here'`. On a cat's tile, any of the four: `'A cat is here'`. On a rock, a bowl or another home: `'Clear this first'` |
| an animal comes | placed on open ground it is in `sim.state.creatures` after `survey`, walks, and the cat hunts it within ten minutes in most of 20 gardens |
| an animal goes | `creatureAt` finds it where it is now, not where it was put; after `takeAway` it is gone from the sim and from the file, and what stands on its first tile stays |
| the 31st | `'No more than 30 animals'` |
| nobody is lost | an animal put on the tile of the old game's cat is still there after `toJSON` and `fromJSON`, and so is that cat |
| two of one name | two pieces ending in "stump": both names are whole; ids and names such as `clear`, `rock`, `__proto__`, `<img src=x>` build like any other |
| a big file | 256 pieces: `goods` in under 5 ms |

- [ ] **Step 2: Run** `node tests/run.mjs next-pieces.test.mjs next-garden.test.mjs`. Expected: FAIL, `piecesOf` is not there.
- [ ] **Step 3: Implement.** Animals walk only on open ground, so one that doesn't fly needs an open tile. The entry of the old game's cat moves to the nearest tile without an animal. Placing one kind of animal where another was put replaces it. Clear takes the animal on the tile first, then what lies there, then the ground.
  - The page: the grid gets `max-height: max(140px, 100dvh - 344px)` and scrolls by itself; the chosen piece is scrolled into view. Below it, one row: `Undo`, `Draw it`, `New`, `Done`. `Draw it` and `New` come with Task 3; until then they are not there. A name that is too long ends in "…" and is read out whole.
  - `build <word>` finds a piece by the last word of its name or the whole name.
- [ ] **Step 4: Bring the checks up to date.** `page.mjs` part `build`, at its five sizes: the first ten are in sight without scrolling from 360px wide, all can be scrolled to, Undo and Done are always in sight, at least 130px of garden. `loop.mjs` part `building`: a finger places the hut, an animal, and clears the animal; a reload keeps it.
- [ ] **Step 5: Measure one step with 30 animals,** ten of them frightening, at CPU 4×, with `load.mjs`. If it takes more than 0.5 ms, the most allowed comes down until it fits.
- [ ] **Step 6: Run** `node tests/run.mjs`, then `node tests/tools/page.mjs build`, then `node tests/tools/loop.mjs building`. Expected: all pass.
- [ ] **Step 7: Commit:** `Next: everything in the garden can be built`.

---

### Task 2: One Undo for the whole garden, and what a piece can become

**Files:**
- Modify: `next/js/keep/pieces.js`, `next/js/keep/garden.js`, `next/js/ui/gardenpages.js`
- Test: `tests/next-pieces.test.mjs`, `tests/next-garden.test.mjs`

**Interfaces:**
- `garden.js`: `copyOf(garden) → {text: string, things: Thing[]}`, where `text` is `JSON.stringify(toJSON(world))`. `putBack(garden, copy, taken) → true|string` reads the text back into the same `world` object, which the sim and the scene hold.
- Produces, `gardenpages.js`: `keepChange(app, desk, before) → boolean`: survey, draw again, save, and the sentences for a full storage and for another tab, as Build has them now. With `before` it adds a step back. Build and the piece page both use it.
- Produces, `pieces.js`, each `true` or a sentence why not, unless said otherwise:
  - `newPiece(world) → string|null`: an empty piece called "New piece", the cat walks over it; null when there are 256.
  - `paintLine(piece, from, to, key) → boolean`: a line of pixels between two `[x, y]`; `key` null for nothing.
  - `pictures(world, id) → string[]`, `addPicture(world, id, after) → string|null`, `removePicture(world, id) → boolean`.
  - `PIECE_USES: {id: string, label: string}[]` and `useOf(world, id) → string`, `setUse(garden, id, use, taken)`.
  - `PIECE_GROWS: {id: string|null, label: string}[]` and `growsAs(world, id) → string|null`, `setGrows(world, id, as)`.
  - `rename(world, id, name) → string`, the name given. `removePiece(garden, id)`.

| `PIECE_USES` id | Label after "The cat" | Role in the file |
|---|---|---|
| `over` | walks over it | `plant` if it grows as flowers, grass or rocks, else `ground` |
| `play` | plays with it | `toy` |
| `hide` | hides beside it | `cover` |
| `around` | goes around it | `obstacle` |
| `drink` | drinks from it | `water` |
| `eat` | eats from it | `food` |
| `nap` | naps on it | `bed` |
| `fly`, `hop`, `walk` | chases it: it flies, it hops, it walks | `creature`, moving so |
| `away` | runs away from it | `creature`, frightening, moving as before or walking |

`PIECE_GROWS`: nothing, water, forest, groves, flowers, grass, specks, rocks, for the recipe's `water`, `edge`, `grove`, `flower`, `grass`, `speck` and `rock`. Animals and the hut have none. (`USES` alone is taken: in `mind/things.js` it is what cats do with the things that lie about.)

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| a step back is whole | place, draw, recolour, rename, change a use, add and remove a piece, in random order 50 times, then 50 times back: the text of the garden and its things are those of the start |
| never onto a cat | a step back that would put something else on a cat's tile, or make its tile solid: `'A cat is here'`, and nothing has changed |
| each use there and back | for each piece of each garden and each use: `useOf` gives what `setUse` set, also after saving and reading; the hut refuses and stays a home |
| a use changes the ground | grass that becomes something to go around, with a yarn on it: the yarn lies on the nearest free tile |
| what becomes an animal | leaves the ground, and is no longer in the recipe; what was an animal and is none any more has no entry left in `actors` |
| grows as one thing | `setGrows` takes it out of every other part of the recipe |
| pictures | at most 4 can be added; one of a file with 64 opens and can lose one; the first can't be removed |
| away with it | `removePiece` takes it from map, recipe and animals; the hut: `'The cat lives here'` |
| full | the 257th piece: null, and nothing has changed |

- [ ] **Step 2: Run** `node tests/run.mjs next-pieces.test.mjs next-garden.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** on top of `js/world/edit.js`, `roles.js` and `recipe.js`. Nothing in `js/world/` is edited. `setUse` checks `taken` against every tile the piece stands on when the new use is solid.
- [ ] **Step 4: Run** `node tests/run.mjs`. Expected: all pass.
- [ ] **Step 5: Commit:** `Next: a piece can be changed, and changed back`.

---

### Task 3: Drawing a piece

**Files:**
- Create: `next/js/ui/piecepage.js`
- Modify: `next/js/ui/desk.js`, `next/js/ui/gardenpages.js`, `next/js/ui/drawpage.js`, `next/css/pages.css`
- Test: `tests/next-desk.test.mjs`, `tests/tools/page.mjs`, `tests/tools/loop.mjs`

**Interfaces:**
- Produces, `piecepage.js`: `piecePage(app, desk, rest) → Node[]`. `rest` is a piece's name; without one, `desk.piece`.
- `desk.piece: string|null`: the id of the piece on the page. `desk.good` holds the good itself.
- Words: `draw` alone stays the cat's page; `draw <name>` opens the piece. An unknown name answers `No piece called “…”`, cut like an unknown word.

- [ ] **Step 1: Write the failing tests.** `next-desk.test.mjs`: `draw` and `draw pine` lead to different pages, and the second loads late. `page.mjs`, new part `piece`, at 320 × 568, 340 × 640, 390 × 844, 844 × 390 and 1280 × 800, with a piece of 8 and one of 16 pixels: at least 130px of garden, nothing wider than the paper, every control reachable by scrolling the page, 22px or more for each colour. The same width check for the cat's Draw page. `loop.mjs`, new part `pieces`:

| Check | Asserts |
|---|---|
| a finger draws | a drag across the easel leaves a line without gaps, in the garden at once, on every such tile |
| one step | Undo takes the whole line away |
| nothing | the first colour, crossed out, rubs pixels out |
| it stays | after a reload the drawing is there |
| new | `New` makes an empty piece, draws on it, `Build` has it chosen, a tap puts it down |
| undone while open | Undo right after `New`: the page goes back to Build |
| storage is full | drawing says `This change was not saved`, and what is stored stays the last good garden |
| another tab | it saved the garden meanwhile: `This garden was changed in another tab` with `Open it again`, and its garden is still stored |
| the keyboard | the easel takes the focus, arrows move a frame, space paints, and row, column and colour are read out |
| somebody else's file | 64 colours, a piece with 64 pictures, a name with `<img onerror>`: the page opens, no error, no element from the name |

- [ ] **Step 2: Run** `node tests/run.mjs next-desk.test.mjs` and `node tests/tools/loop.mjs pieces`. Expected: FAIL.
- [ ] **Step 3: Implement** after the draft `ui-draft.js`. The easel shows the piece on the garden's ground colour, with lines like graph paper. Beside it the tabs `Pixels`, `Colours`, `Use` (the last two come with Tasks 4 and 5 and are not shown before), and under them `Undo` and `Build`, one above the other. Below: the colours, nine in a row, "Nothing" first and crossed out; then `Picture 1 2`, `One more`, and with a later picture open `Remove it`.
  - The easel takes the finger (`touch-action: none`); lines between two points of a quick finger come from `paintLine`. While the finger is down only the garden's drawing is renewed; `keepChange` runs once, when it lifts.
  - When the page opens the prompt says `Every <name> here changes with it`.
  - Below 352px: `.draw` has a first column of 177px and the easel is 177px square, on both pages.
- [ ] **Step 4: Run** `node tests/run.mjs`, `node tests/tools/loop.mjs pieces`, `node tests/tools/page.mjs piece`, one after the other. Expected: all pass. Look at the ten pictures.
- [ ] **Step 5: Commit:** `Next: draw a piece of the garden`.

---

### Task 4: What the cat does with it

**Files:**
- Modify: `next/js/ui/piecepage.js`, `next/css/pages.css`
- Test: `tests/next-pieces.test.mjs`, `tests/tools/loop.mjs`, `tests/tools/page.mjs`

**Interfaces:**
- Consumes: `PIECE_USES`, `useOf`, `setUse`, `PIECE_GROWS`, `growsAs`, `setGrows`, `rename`, `removePiece`, `keepChange`.

- [ ] **Step 1: Write the failing tests.** In `next-pieces.test.mjs`, with the real sim, 20 gardens each:

| Test | Asserts |
|---|---|
| the cat takes it at its word | a new piece beside the cat, ten minutes: it sits on one to nap on, stands beside one to hide beside, drinks at one to drink from when no other water is there, hunts one that hops |
| everywhere at once | in each garden each piece on the map gets each use while the cat walks about: after every accepted change no cat is inside something solid, no thing lies on solid ground, and a minute later neither |
| walled in | grass around the cat becomes a tree, on all eight sides: the cat stays, does what is left to do, and Undo opens the way |

  In `loop.mjs` part `pieces`: `hides beside it` becomes `chases it, it hops`: the trees are gone and Undo brings them back; a new name is on Build; Remove asks once more. In `page.mjs` part `piece`: the Use tab with the phone's keyboard open on the name.
- [ ] **Step 2: Run** `node tests/run.mjs next-pieces.test.mjs`. Expected: the tests of the sim pass if Task 2 is right, those of the page FAIL. A test of the sim that fails is a fault of Task 2 and is repaired there.
- [ ] **Step 3: Implement.** Four rows as on the Cat page: `Name` (24 letters at most, saved when the field is left), `The cat` with a `<select>` of `PIECE_USES`, `Grows as` with a `<select>` of `PIECE_GROWS`, and `Remove this piece`, which becomes `Remove every <name>?` on the first tap. For the hut the second row says `lives in it`, and Remove is not there. `Grows as` is not there for the hut and for animals. A refused change puts the old choice back, and the prompt says why. On touch screens the name's letters are 16px, or iOS zooms in.
- [ ] **Step 4: Run** `node tests/run.mjs`, `node tests/tools/loop.mjs pieces`, `node tests/tools/page.mjs piece`, one after the other. Expected: all pass.
- [ ] **Step 5: Commit:** `Next: a piece has a use`.

---

### Task 5: Colours

**Files:**
- Modify: `next/js/keep/pieces.js`, `next/js/ui/piecepage.js`, `next/js/ui/desk.js`, `next/css/pages.css`
- Test: `tests/next-pieces.test.mjs`, `tests/tools/loop.mjs`, `tests/tools/page.mjs`

**Interfaces:**
- Produces, `pieces.js`: `sets(world) → {name: string, colours: string[], on: boolean}[]`: the garden's palettes, then those of the game's three gardens that aren't among them **with the same colours**. `useSet(world, i) → boolean`. `setColour(world, key, hex) → boolean`. `addColour(world, from) → string|null`: a new colour that begins as `from`; null at 64.
- The word `colours` opens the piece page on that tab, with the piece last drawn or the first one.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| three gardens, three strips | each garden offers its own and the two others; choosing one adds it once, and choosing it again adds nothing |
| the original stays | after a colour is changed the original strip is offered beside it, under the same name |
| colours the strip doesn't know | a colour added with `+` keeps its value under another strip; magenta never shows |
| a strip that doesn't fit | a garden from a file with other colour keys gets only its own strips |
| odd values | `setColour` takes `#rrggbb` only, and changes nothing else; a key that isn't there: false |
| full | 64 colours: null; 64 strips: false |

  In `loop.mjs` part `pieces`: another strip recolours the whole garden, Undo brings it back, a reload keeps it; a colour changed through the input is in the garden while the chooser is open, and is one step of Undo however often it moved. In `page.mjs` part `piece`: the tab with 18 and with 64 colours.
- [ ] **Step 2: Run** `node tests/run.mjs next-pieces.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** after the draft. The strips are radio buttons, four in a row, each with its first eight colours and its name. Below, every colour is an `<input type="color">` with the colour's name as its label, and `+` adds one that begins as the colour last drawn with. While the chooser moves (`input`) only the drawing is renewed; `change` keeps it.
- [ ] **Step 4: Run** `node tests/run.mjs`, `node tests/tools/loop.mjs pieces`, `node tests/tools/page.mjs piece`, one after the other. Expected: all pass. Look at the three gardens in each other's colours.
- [ ] **Step 5: Commit:** `Next: other colours for the garden`.

---

### Task 6: Another garden like this one

**Files:**
- Modify: `next/js/keep/pieces.js`, `next/js/keep/garden.js`, `next/js/ui/gardenpages.js`, `next/js/ui/desk.js`
- Test: `tests/next-garden.test.mjs`, `tests/tools/loop.mjs`, `tests/tools/page.mjs`

**Interfaces:**
- Produces, `pieces.js`: `amounts(world) → {key: string, label: string, value: number}[]`, each `value` 0 to 7: one row for each of Water, Forest, Groves, Flowers, Grass, Specks and Rocks that has a piece, then `creatures`, Animals.
- Produces, `garden.js`: `gardens.growLike(garden, {amounts: Record<string, number>, size: 20|40, seed?: number}) → string|null`: the id of the new garden, which is open then; null when three tries were too full for a cat. Throws a plain sentence when there is no room, like the others.
- The word `grow`. On the page of the gardens, after `Garden Bog Shore`: `Like this one`.

Steps 0 to 7 are `[0, 2, 4, 7, 12, 20, 33, 55]` percent, and `[0, 1, 2, 3, 5, 8, 12, 20]` animals. A row nobody moved keeps the garden's exact value.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| nothing is overwritten | the open garden's text is the same before and after; the new one is right after it in the list, open, with another name |
| the same pieces | same pieces, uses and colours; the things that lie there are the usual ones for its kind |
| more and less | more of one thing gives more of it, in 20 seeds of 20; 0 gives none |
| not moved, not changed | without a moved row the recipe is the same as the garden's |
| a cat can live there | 100 gardens from the draft `odd.mjs`: each one that is made has the hut, a bowl in reach if a piece is eaten from, and at least 60 tiles the cat can reach |
| too full | trees on everything: null, and nothing was added |
| no room | storage is full: the sentence of the store, and nothing half made stays |

  In `loop.mjs` part `gardens`: `grow`, more water, 40, the new garden opens after the page starts again, and the old one is still in the list as it was. In `page.mjs`: the page at its five sizes.
- [ ] **Step 2: Run** `node tests/run.mjs next-garden.test.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement** with `resize` and `regrow` of `js/world/edit.js` on a copy read from the garden's text. The bowl in the recipe is every piece the cat eats from. The rows are the seven bars of the Cat page, then `Size` with `20` and `40`, then the red button `Grow it`. The prompt says `Growing` first, since a slow phone may need three seconds, and `Too full for a cat. Take less of something` when it didn't work.
- [ ] **Step 4: Run** `node tests/run.mjs`, `node tests/tools/loop.mjs gardens`, `node tests/tools/page.mjs`, one after the other. Expected: all pass.
- [ ] **Step 5: Check the start.** `node tests/tools/load.mjs` alone: files and KB before the cat are what they were. Expected: at most 40 and 119 KB, every row within its limit.
- [ ] **Step 6: Commit:** `Next: another garden like this one`.

**Stop. The owner tries it on a phone,** served by `node tests/tools/serve.mjs --https`. Part B waits for the owner's word: it deletes the old editor, so what is missed has to be known before.

| Question | Answer |
|---|---|
| Draw a piece of your own with a finger and put it in the garden. What got in the way? | |
| Is a drawing of 16 × 16, the hut, still possible with a finger? | |
| Did the cat do with your piece what you chose? | |
| Did you find the colours and the new garden without looking for them? | |
| Open the old game's builder beside it. What do you miss? | |

---

## Part B: the old game goes

### Task 7: Without the old game

Starts only on the owner's word.

**Files:**
- Delete: `old/`, `next/index.html`, `css/`, `fonts/fonts.css`, `fonts/urbanist-*.woff2`, `fonts/OFL-Urbanist.txt`, `docs/product.md`, `docs/facts.md`, `tests/sim.test.mjs`, `tests/qr-expected.mjs`, and in `js/`: `app.js`, `main.js`, `render/closeup.js`, `render/renderer.js`, `share/`, `ui/`, `sim/creatures.js`, `sim/sim.js`, `sim/cat/life.js`, `world/cats.js`, `world/history.js`
- Rename: `tests/engine.test.mjs` → `tests/world.test.mjs`
- Create: `tests/old-player.json`
- Modify: `next/js/keep/store.js`, `next/js/first.js`, `next/js/ui/lists.js`, `js/world/format.js`, `README.md`, `tests/next-qr.test.mjs`, `next-things.test.mjs`, `next-old.test.mjs`, `next-page.test.mjs`, `next-serve.test.mjs`, `tests/tools/loop.mjs`, `page.mjs`, `load.mjs` (its row for `/next/` goes)

- [ ] **Step 1: Take from the old game what the checks need, while it still runs.**
  - `tests/old-player.json`: everything under `garden-cat:` that `/old/` leaves in an empty browser, after painting one tile, adding one piece, one cat spot and a garden of 40 × 40, and redrawing one pose of Kedi in it.
  - `next-qr.test.mjs` compares with the old encoder: its matrices for the five sample cats become pinned hashes in the test. `next-things.test.mjs` compares with the old paths and creatures: 200 paths and one minute of creatures in each garden become pinned hashes. `next-old.test.mjs` uses `applyCoat`: the three coats come from `old-player.json` and two copies of it in the test.
  - Run `node tests/run.mjs`. Expected: all pass, with the old game still there. Commit: `Tests: stand on their own feet`.
- [ ] **Step 2: Write the failing test** in `next-page.test.mjs`, `nothing is left over`: every `.js`, `.css`, `.woff2` and `.html` file git knows, outside `tests/`, is reached from `index.html` or `next/codes.html`, following `import`, `import()`, `href`, `src`, `url()` and the style sheets `first.js` loads by name. Expected: FAIL, with the list above.
- [ ] **Step 3: Delete.** Look through each folder first; what isn't in the list above stays and is reported. `moveKeys` goes: the keys `next:kedi:*` were only ever on the owner's devices, and step 4 has moved them. `forget everything` still clears `next:*`. The button on the About page goes. `tests/world.test.mjs` keeps the tests of format, generator, spots, homes, roles, edit, palette, store and lines, and loses those of history, coats, QR and the renderer. The shape of a world in memory, `product.md` section 10, moves into the head of `js/world/format.js`.
- [ ] **Step 4: An old player's test**, in `next-old.test.mjs` from `old-player.json`: their Kedi comes over once; each garden opens with its own piece and its spot, where the cat still naps; all of it is byte for byte the same after a minute; one tile changed and saved: the file differs in that tile and in nothing else. `loop.mjs`: `oldPlayers` fills storage from the file; `twoTabs` keeps its part with two new tabs. `page.mjs`: `oldGame` goes, except for the page brought back by the browser, which moves to `addresses`.
- [ ] **Step 5: README:** no old game, no Urbanist, the code map without `old/` and `css/`.
- [ ] **Step 6: Run** `run.mjs`, `page.mjs`, `loop.mjs`, `codes.mjs`, one after the other. Expected: all pass.
- [ ] **Step 7: Commit:** `The old game goes`.

---

### Task 8: Only what is used

**Files:**
- Modify: `js/content/icons.js`, `js/content/lines.js`, `js/sim/cat/*.js`, `js/sim/nav.js`, `js/world/*.js`, `js/core/*.js`, `next/js/mind/visit.js`
- Test: `tests/next-page.test.mjs`, `tests/next-visit.test.mjs`, `tests/world.test.mjs`

The cats must behave exactly as before.

- [ ] **Step 1: Write down how they behave now.** A script in the scratch folder runs the five sample cats, alone and with a guest, in the three gardens for five minutes each with fixed seeds, and writes a hash of every position, frame, line and need. It is not committed.
- [ ] **Step 2: Write the failing tests.**

| Test | Asserts |
|---|---|
| every export is used | each name a module exports is imported by another module of the game. Expected: FAIL, with a list |
| every line can be said | the draft `lines.mjs` as a test: each group in the bank can be asked for by a behaviour, a scene or a page. Expected: FAIL, 46 groups |
| no line is missing | each key the code can ask for has a group; those that never had one are named in the test. Expected: PASS, before and after |

- [ ] **Step 3: Cut** until they pass:
  - `icons.js`: all but `heart` and `fright`.
  - `lines.js`: the 46 groups. The sentences the owner wrote stay in git.
  - `behaviours.js`: `askFood`, `sniffNew`, `visit`, `lonely`, `come`, `greet`, `stalk`, `ball`, `treat`, `carry`, `petted`, `brushed`, `refuse`, and with them the list `USED` in `visit.js`, and in `tuning.js` what only they read.
  - `nav.js`: `astar`, `pull`, `route`. `emotion.js`: `createMood`, `updateMood` and what serves only them.
  - `edit.js`: painting of spots, walk steps and poses, fill, flips, shifts, `duplicateSprite`, `clearMap`. `palette.js`: copy, rename and delete. `roles.js`: `groupOf`, `checkWorld`.
  - Comments that point to `product.md` or `facts.md` say the thing itself, or go.
  - What reads an old or damaged file stays, even if no test of the new game reached it.
- [ ] **Step 4: Run** `node tests/run.mjs` and the script of Step 1. Expected: all pass, and the hashes are the same. A different hash means that something used was cut: put it back.
- [ ] **Step 5: Run** `node tests/tools/loop.mjs`, then `node tests/tools/load.mjs`. Expected: all pass; about 4 KB less before the cat.
- [ ] **Step 6: Commit:** `Only what the game uses`.

---

### Task 9: One folder

Nothing but moving. No line changes that isn't an address.

| From | To |
|---|---|
| `next/js/**`, `next/css/**` | `js/**`, `css/**` |
| `next/codes.html` | `tests/codes.html` |
| `js/sim/cat/*.js` | `js/mind/` |
| `js/sim/clock.js` | `js/core/clock.js` |
| `js/render/bake.js` | `js/world/bake.js` |
| `js/sim/nav.js`: `clearLine`, `nearest` | the new `js/sim/nav.js`; `js/core/grid.js` |
| `tests/next-*.test.mjs` | the same without `next-` |

- [ ] **Step 1: Write the failing test** in `page.test.mjs`: no file outside `docs/superpowers/` has `next/` in it, and the levels are folders now: `js/content`, `js/core`, `js/world`; then `js/mind`, `js/travel`; then `js/sim`, `js/render`, `js/keep`, `js/count.js`; then `js/ui`; then `js/first.js`. Every module is in one of them.
- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Move** with `git mv`, and rewrite the addresses in modules, pages, tests, tools and `README.md`.
- [ ] **Step 4: Run** `run.mjs`, `page.mjs`, `loop.mjs`, `codes.mjs`, `load.mjs`, one after the other. Expected: all pass. `git diff --stat -M` shows moves, and changes only in lines with addresses.
- [ ] **Step 5: Commit:** `One folder for the game`.

---

### Task 10: Measured, and in the owner's hands

- [ ] **Step 1: Run** `node tests/tools/load.mjs` alone. Write the numbers into the spec's budget table as a new column, "Step 5".
- [ ] **Step 2: Bring the spec up to date:** status; section 7 (Build shows every piece; the pages Piece and Grow; the words `draw <piece>`, `colours`, `grow`; no old game under `about`); section 11 (folders, keys, the table of features: cat spots go); section 12.
- [ ] **Step 3: Full check:** `run.mjs`, `page.mjs`, `loop.mjs`, `codes.mjs`, one after the other. Expected: all pass.
- [ ] **Step 4: Commit:** `Step 5 measured`.
- [ ] **Step 5: One review of the whole branch** by a reviewer who hasn't seen the work, with this plan's Review Focus. Real bugs are fixed, each with a test that failed first.
- [ ] **Step 6: The owner's list before going live:**

| | Done |
|---|---|
| Old game in a browser that has played it (the live site), then the new page: Kedi, the gardens and their own pieces are there | |
| A piece drawn on an iPhone and on an Android phone | |
| The colour chooser on both | |

  Ask the owner before merging into local `main`. Never push.

---

## Decisions made while building

Each with what it costs if it is wrong. Paths are those of the day it was written; since Task 9 there is no `next/`.

**Task 1**

- `from` is a copy of the entry, compared by tile and piece; an undo makes new entry objects — cost if wrong: an animal jumps back to its first tile after Undo.
- An animal that begins in something solid (a tree was built on its first tile) moves to the nearest free tile when the garden opens, unless it stands in water — not in the plan; built by ordinary building, seen as a crab in a tree after a reload — cost if wrong: an animal somebody put into a wall on purpose stands beside it.
- Names clash with what lies about too, so Shore shows "Shore rock" beside the game's Rock, and Kedi's garden "Amber/Gold/Rust tree" — cost if wrong: some names end in "…" on a phone.
- `nameOf` for one piece, `namesOf` for all (one pass; 250 pieces took 22 ms piece by piece) — cost if wrong: none.

**Task 3**

- The prompt says "Every pond here changes", without "with it" — on the paper beside the garden (a computer, a phone held sideways) the plan's sentence was cut off — cost if wrong: one sentence.
- It says so only when one stands in the garden — for a piece just made, "Every piece here changes" would be untrue — cost if wrong: one condition.
- On the paper beside the garden the easel of a piece is 177px too, with Undo and Build beside it — this easel takes every finger, and at 225px it filled the page of a phone held sideways, so nobody could scroll to the colours — cost if wrong: one block of CSS.
- The piece page keeps the view where Build left it, and a drag still moves it — otherwise the garden jumps back to the cat between Build and drawing — cost if wrong: one call.
- "No piece called" and "No word" cut what was typed with the same function, now in kit.js — cost if wrong: none.
- The tabs are not there yet, only their place — one tab alone is no choice; Tasks 4 and 5 bring them — cost if wrong: none.

**Task 4**

- A hiding place made by the player is checked against the garden's own trees, not against "in most gardens" — a cat sits by either in 6 of 20 gardens within ten minutes, exactly alike — cost if wrong: none for the player.
- Several spaces in a name become one — or "draw old willow" would not find "Old  willow" — cost if wrong: none.
- Leaving the name field changes the garden but does not draw the rows anew — the next finger is already on one of them — cost if wrong: none.
- After Remove the page goes to Build, as after an Undo that takes the piece away — the plan does not say where to — cost if wrong: one line.

**Task 5**

- A strip fits when the garden has every colour the strip knows; more colours are fine — otherwise "+" would take the other two strips away — cost if wrong: one comparison.
- A colour that moves is one step of Undo even where the browser says "change" at every step, and the choosers stay where they are meanwhile — I expect that of Safari, but have not seen it; the other way round the chooser would close under the finger — cost if wrong: a few lines that do nothing.
- "colours" says nothing in the prompt — there every piece changes, not one — cost if wrong: one sentence.

**Task 6**

- "Too full for a cat. Take less of something" stands on the page above the button, not in the prompt — it is too long for the prompt's line on a phone — cost if wrong: one line.
- In a garden of 40 the rock, the stump, the pot and the yarn lie in the middle — at their usual places they would be a dozen tiles from the cat — cost if wrong: one line.
- The row Animals counts all of them, also those the cat runs away from, and shares a moved number between the two kinds — the recipe has two numbers for one row — cost if wrong: one line.
- Storage that fails at the very last write leaves the new garden complete in the list, but not open, and says it is out of room — taking it out again needs one more write, which would fail too — cost if wrong: one more garden to remove.
- The seven bars of the Cat page are now one function in kit.js, used by both pages — cost if wrong: none.
- After a garden that did not grow the prompt says "Nothing has grown", and after one that did the button stays off until the page starts again — "Growing" stood there three seconds longer than it was true, and a second tap could have grown a second garden — cost if wrong: one line.
- The check of two tabs called `place` the way it was before Task 1 and built nothing; it now builds a pond, and says so when it doesn't — cost if wrong: none for the player.

**Task 7**

- The coats in the tests are put on by the test itself, on the first garden of old-player.json — `applyCoat` is gone and three stored copies would say the same — cost if wrong: none for the player.
- The server for phones no longer sends "/folder" on to "/folder/" — no folder has a page of its own any more — cost if wrong: one line.
- The check that the old game doesn't start anew for another cat's day is gone with it — it was about the old page — cost if wrong: none.
- The usual things lie in the middle of a garden of any size, now where they are laid out and not only in a newly grown one — an old player's 40 × 40 garden had rock, stump, pot and yarn a dozen tiles from the cat — replaces the ruling of Task 6 — cost if wrong: one line.

**Task 8**

- More was cut than the plan lists (stubs in sim.js, valence and irritation, strokes and messages of the edits, messages of the old store's boot, copy/export/forget of the store) — nobody reads them, and the 90 recorded runs are the same — cost if wrong: git has them.
- `importFile` and `fileKind` stay in the store — the gardens page brings files in through them — none.
- The sentences for a full browser speak of gardens and of saving one as a file, no longer of "Export everything", which is gone — cost if wrong: two sentences.
- An export only its own module and a test use may stay — a test has to look from outside — none.

**Task 9**

- The order of the folders is stricter than the plan: content and core lie below world, travel beside mind — the code already kept to it — cost if wrong: one line of a test.
- The five test cats moved out of the game into tests/samples.js, and the page with their codes to tests/codes.html — only checks use them; FRAMES in look.js is the one export only that page needs — cost if wrong: none for the player.
- `nearest` went to core/grid.js and `clearLine` into sim/nav.js instead of keeping two files named nav — one file fewer before the cat — cost if wrong: none.
- Comments no longer speak of "the live game" — there is only one now — cost if wrong: none.

**The review**

- The files without a cat and the names were minor for the reviewer; graded up — everybody who makes two pieces meets the one, and Review Focus 3 names the other — cost if wrong: a few lines.
- A name that is taken gets a number instead of three random characters; the old tags stay readable — cost if wrong: one function.
- The old game at the live address and the new page are tried one after the other at the same address before going live (Task 10's ruling withdrawn) — cost if wrong: none.
- An old garden's first saved change also stores the bigger hut, which may cover up to three small pieces of ground beside it — decided before this step, and only where there is room — cost if wrong: up to three small pieces in an old garden.
- Gardens played before 23 December at the github.io address don't come along — a browser keeps them for one address only, no code here can read them — cost if wrong: none that can be mended here.
- A tab of the old game still open while the new one goes live can save its garden over a newer one — only the old game could prevent it — cost if wrong: one evening's building, in the days of going live.

**Fixed after the review**, each with a test that failed first

- A painted-over Kedi of the live game came over with its colours inverted — old.test 'someone who played the game that is live', 'the Kedi that is live, painted over' RED→GREEN, suite 305/305.
- After Undo on Build the list, the names and the chosen piece were those from before — loop.mjs pieces, 'Undo on Build …' (4 checks) RED→GREEN.
- A new use could move a rock, or the stump with its pot, onto the cat — pieces.test 'and nothing moves onto the cat' RED→GREEN.
- Another garden like one without the old cat in its file threw — garden.test "a file without the old game's cat" RED→GREEN.
- A second piece of one name was called by its random tag ("X7c", and "7en" for a tree of an old player) — pieces.test 'a second one of that name' RED→GREEN.

**Left open**

- A held arrow key on the easel reads out every pixel it passed, at the end.
- A browser with nothing but the very first version's unsaved garden (some hours on 9 December, at the old address) can lose it when storage runs full at the very moment it is moved.
- Removing a picture that is itself an animal leaves the animal until the next reading; only in files made by hand.
- On Windows and Linux an arrow key on a closed choice says "change" at every step, so choosing a use by keyboard saves each one in between (suspected).
- A colour chosen while the page closes may be in the garden but not yet stored; the next change stores it (suspected).
- For about ten minutes after going live a browser that has just played the old game may mix old and new files and show an empty page (suspected; GitHub keeps files that long).
- A cat walled into one tile keeps an Undo that would fill it waiting; clearing a tile beside it frees the cat.
