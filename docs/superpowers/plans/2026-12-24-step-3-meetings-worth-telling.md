# Step 3: Meetings Worth Telling. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** You can tell what kind of cat is visiting by watching it for 30 seconds, two cats have a meeting you would tell someone about, and you can send a picture of it.

**Architecture:** A visit is one story of five parts, each with a latest end, so nothing can stall it: enter, nature, contact, scene, habit. A pure function of the two cats and the number of their meeting picks one of eight outcomes; the garden only supplies the props. Things such as a crate, a shelf or a vase are a list beside the world, not tiles in it, so the world format does not change. **The plan stops after Task 3:** five people watch clips, and Tasks 4 to 9 start only when they can tell the cats apart.

**Tech Stack:** ES modules in the browser, no build, no dependencies. Node 22+ for tests (`node tests/run.mjs`). Headless Chrome, macOS Vision and `ffmpeg` for the checks and clips that need them.

**Spec:** `docs/superpowers/specs/2026-12-23-travelling-cats-design.md`. Sections 6 (visits), 8, 10, 11 and 12 matter here.

## Global Constraints

- **Nothing is ever pushed or published** (owner, 23 December 2026). Work on the branch `next-step-3`; merging into local `main` needs the owner's word.
- No backend, no build step, no dependencies. ES modules only.
- Browsers: Safari and iOS 17 or later, Chrome and Samsung Internet from the last two years, Firefox.
- Everything new lives in `next/`. Files in `/js/` are imported, never edited.
- Imports go down only: `first.js`, then `ui`, then `sim`, `render`, `keep`, then `mind`, `travel`, then `/js/`. Every module that `first.js` reaches is in the preload list of `next/index.html`.
- Before the cat: at most 40 files and 120 KB, cat on screen in 1.6 s on the slow 4G profile. A frame with three cats at most 5 ms and a step 0.5 ms, at CPU 4×. Today: 37 files, 104 KB, 1.2 s, 0.3 ms, 0.3 ms.
- **No cat sentence is written for this step.** An event without a line by the owner prints a short activity word.
- Storage keys start with `next:`. Everything read from a link or storage is untrusted. Names reach the page through `textContent`, an input's `value` or `fillText` only.
- Nobody is hurt: at most one swat in a visit, bond never falls, nothing is lost or broken for good.
- No nap in a visitor's first two minutes. At most three cats.
- Colours, type and sizes from the spec's section 7. Red marks the main action, the prompt sign and the current choice. No violet.
- Everything that can be tapped can also be done with a word. Reduced motion is respected.
- Commit messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. **A garden that gives a cat no way** (walled in, everything taken, a prop out of reach). The story still ends on time and the button still comes. Tests in Tasks 2 and 6.
2. **The page is reloaded in the middle of a meeting, or the same code is scanned twice in a day.** The outcome is the same and the meeting counts once. Test in Task 7.
3. **A cat gets stuck on a shelf, or disappears behind one.** It always comes down, and never stops where it can't be seen. Test in Task 5.
4. **A friend comes back changed, is forgotten while visiting, or storage is full or blocked.** The meeting plays anyway, and no other friend is lost. Test in Task 7.
5. **The picture goes through a chat app, or can't be shared at all.** The code is still read after the picture was made smaller and compressed, and there is always a way to get the picture out. Test in Task 8.

## Decisions this plan makes

The owner can change any of them when reviewing.

- **The test comes first.** Before Task 4 the owner shows five clips to five people. All five cats look the same and are in the same garden, so only what they do can give them away. **Passed: at least 18 of 25 answers right, and at least 3 of 5 for every clip.** Guessing gives 5 of 25.
- **The button comes when the two have met,** within 14 seconds. The rest of the story plays on behind it.
- **Nobody is ignored at a first meeting.** What would be "ignore" the first time is "hide and peek". Nobody should scan a friend's code and see nothing happen.
- **The leap is today's `pounce`.** It reads well as a jump onto a crate, so there are three new poses, not four: tail up, puffed, swat. Plain walking gets a low tail, because today's walk already has its tail up and would say "friendly" all the time.
- **Every starter garden gets a crate, two shelves, a vase and a ball of yarn.** They are the same for everyone until Build arrives in step 4.
- **Feed and Play come now,** because theft needs a fish and play needs yarn. Calling, stroking, the needs and the chart of the day come in step 4.
- **The live game's behaviours stay** for water, bowl, home, hiding places and creatures. The table of uses starts with the new things. The five needs of the live game become four in step 4, when they are shown for the first time.
- **Scanning the same cat again on the same day plays the meeting again, but it doesn't count.** Opening the page without a scan doesn't: a visitor that has met your cat today is simply there.
- **`tidy`** is a new word: it puts everything back, for people who don't use a pointer.
- **Activity words** for the new events are in the tables in Tasks 5 and 6. They are labels, not sentences. The owner can add lines under the same keys in `js/content/lines.js`, and they are used instead.
- **The words on the picture** are both names, the date, the address and the owner's own sentence from the design: "Scan my code, and my cat visits your world."

## What was measured before writing

The drafts are in `/Users/zor/Developer/cat-in-a-garden/.claude/redesign/step3/` (git-ignored). Port from them where a task says so.

| Draft | Shows |
|---|---|
| `poses.js`, `look.js`, `check.mjs`, `poses.png` | the new poses on seven cats, grown and kittens; the part maps fit all 24 frames |
| `things.js`, `scene.js`, `story.js`, `story.png` | crate, shelf, vase, yarn and fish, and all eight outcomes in the real gardens |
| `meeting.js`, `meet.mjs`, `pin.mjs` | the formula, measured on 40,000 pairs, and the table of 20 pairs |
| `picture.js`, `picture-1.png` to `picture-3.png` | the picture to send |
| `place.mjs` | where furniture can stand in each garden |

- **The formula** gives the same answer from both sides for 20,000 of 20,000 pairs. Friendly from meeting 2 (median), 5 (90%) and 10 (worst seen). The worst pair there can be is friendly from meeting 12.

| Strangers | cuddle | play | chase | sit apart | ignore | hide and peek | theft | stand-off |
|---|---|---|---|---|---|---|---|---|
| 1st meeting | 5% | 4% | 11% | 20% | 0% | 27% | 18% | 15% |
| 2nd meeting | 10% | 9% | 13% | 25% | 5% | 13% | 14% | 11% |
| 5th meeting | 38% | 30% | 7% | 17% | 0% | 2% | 2% | 2% |

- **The picture's code** is read by the Mac at 1080, 540 and 360 pixels wide, for three cats.
- **Furniture** at the places in Task 5 can be climbed in every garden and cuts nothing off. A cat walking behind a shelf is hidden, so tiles there cost more and are never a place to stop.
- An earlier trial had a bossy, lively cat push the vase off after 8 seconds (median). That is far too quick; Task 5 sets the limits.
- `js/sim/creatures.js` loads the whole world editor (`roles.js` and `edit.js`, 32 KB) for one small function. The copy in Task 4 doesn't, which makes room: **with every module below, exactly 40 files load before the cat. There is no room for another.**

## Files

| File | Holds |
|---|---|
| `next/js/travel/look.js`, `parts.js` | the new poses and their part maps |
| `next/js/mind/visit.js` | the small language of scenes, the parts of a visit, how a cat enters, what shows its nature and its habit |
| `next/js/mind/things.js` (new) | the table of things: height, drawing, what each offers; the furniture of the gardens |
| `next/js/mind/meeting.js` (new) | what two cats make of each other: a pure function |
| `next/js/mind/scenes.js` (new) | the eight outcomes as scenes for two cats |
| `next/js/sim/nav.js`, `creatures.js` (new) | ways through a garden with heights and costs; creatures that keep off the furniture |
| `next/js/sim/things.js` (new) | the things in a running garden, and the effects: fall, take, eaten |
| `next/js/sim/sim.js` | also things, heights and the story of a visit |
| `next/js/keep/store.js`, `mine.js` | also friends |
| `next/js/render/scene.js` | also things, heights and finding the tile under a finger |
| `next/js/render/picture.js` (new) | the picture to send, loaded with the pages |
| `next/js/ui/desk.js`, `sendpage.js`, `lists.js`, `next/js/first.js` | `feed`, `play`, `tidy`; Send picture; Forget; the wiring |
| `tests/next-visit.test.mjs`, `next-things.test.mjs`, `next-meeting.test.mjs`, `next-friends.test.mjs` (new) | automatic checks |
| `tests/tools/clips.mjs` (new) | the clips for the five people |

---

## Part A: can people tell?

### Task 1: The new poses

**Files:**
- Modify: `next/js/travel/look.js`, `next/js/travel/parts.js`, `tests/tools/cats.mjs`, the spec's section 5
- Test: `tests/next-look.test.mjs`

**Interfaces:**
- Produces, `look.js`: `poseFrame(pose, step, tick)` also knows `tailup` (three frames, by step), `puff` (two frames, by tick) and `swat` (one). `FRAMES` has 24 names.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| every frame has its map | 24 frames; each map has the same outline and eyes as its drawing, grown and kitten |
| the new poses | `poseFrame('tailup', 4, 0) === 'tailup1'`, `poseFrame('puff', 0, 1) === 'puff1'`, `poseFrame('swat', 3, 9) === 'swat'` |
| sitting cats look the same | the pinned `fnv` values of `sit` for the five samples have not changed |
| the tail tells | at least 8 pixels differ between `walk0` and `tailup0`; the highest tail pixel of `tailup` is at least 4 rows above that of `walk` |
| everything worn can be seen, nothing worn hides an eye | the existing tests, now over 24 frames |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: the new tests fail, all others pass.
- [ ] **Step 3: Implement.** Port `POSES`, `NEW_MAPS` and `NEW_CUT` from the draft `poses.js` into `parts.js`, and the changes to `ART` and `poseFrame` from the draft `look.js`. In the spec's section 5, name the three new poses and say that the leap is `pounce`.
- [ ] **Step 4: Run** `node tests/run.mjs` and `node tests/tools/cats.mjs`. Expected: all pass. Look at the sheet beside `poses.png`.
- [ ] **Step 5: Commit:** `Next: tail up, puffed, and a swat`.

---

### Task 2: The first 30 seconds

**Files:**
- Modify: `next/js/mind/visit.js`, `next/js/sim/sim.js`, `next/js/render/scene.js`
- Test: `tests/next-visit.test.mjs` (new), `tests/next-sim.test.mjs`, `tests/next-sim-awake.test.mjs`

**Interfaces:**
- Produces, `visit.js`:

```js
/** The parts of a visit, and when each is over at the latest, in seconds from the start. */
export const PARTS = { enter: 4, nature: 11, contact: 14, scene: 24, habit: 30 };
export const go = (far, gait, pose = 'walk') => …        // to `far` steps from the other cat
export const walk = (pick, gait, pose = 'walk') => …     // to the tile pick(ctx, other) gives; -1 skips the scene
export const hold = (pose, sec, { until, turn = 1 } = {}) => …   // turn: 1 faces the other cat, -1 turns its back, 0 stays as it is
export function natureOf(traits)   // → {trait, high}: the one furthest from 3.5; on a tie the first of friendly, bossy, bold, lively, curious
export function visitPlan(guest, mine)   // → {guest: Record<part, Scene[]>, mine: Record<part, Scene[]>}; both arguments are Cats
```

- Produces, `sim.js` events: `did` `{id, what: 'nature'|'habit', name}` when that act begins; `met` when `contact` is over; `over` when `habit` is over.

A part ends for both cats when both have played their scenes, or at its latest end; scenes that are left are dropped. In this task `scene` is empty, so `habit` follows `contact`.

- [ ] **Step 1: Write the failing tests,** with `everywhere()` (three gardens, day and night, two seeds) unless the row says otherwise.

| Test | Asserts |
|---|---|
| the furthest trait | `natureOf` of the five samples: bossy high, bold low, lively high, friendly high for Boncuk, Duman, Zeytin, Şeker; Kedi curious high; a cat of only 4s gives friendly high |
| its nature shows early | every guest with one trait at 0 or 7 and the others at 4 (ten cats): exactly one `did` of `nature`, before 11 s |
| its habit shows | habits 3 to 7: one `did` of `habit` before 30 s; without water, habit 5 gives none |
| two natures don't look alike | for each trait, 0 and 7 differ in the first 30 s: the most used pose, or the distance walked by a factor of 1.5 |
| the story is on time | `met` once, before 14.2 s; `over` once, before 30.2 s |
| nowhere to go | the walled-in garden of `next-sim.test.mjs`: the same, and nobody moves |
| awake | the existing test: nobody sleeps before 120 s |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL. The old test "a visitor comes closer and sits" now asks for this before 14 s.
- [ ] **Step 3: Implement.** One behaviour, `visit`, replaces `arrive` and `notice` and is given to both cats. Creatures leave the cats alone until `over`. How a cat enters: bold 5 or more trots straight in, 2 or less sneaks and stops once halfway, others walk; lively 6 or more dashes instead of trotting. `tailup` is used on the way in when friendly is 5 or more.

| Trait | 7: about six seconds | 0: about six seconds |
|---|---|---|
| Curious | walks to the nearest thing that has a name, sniffs it (`crouch`, 2 s), then the next one | `loaf` where it is, looking nowhere |
| Lively | dashes to a tile 6 to 9 steps away and back, then `pounce` | `stretch`, then `loaf` |
| Bold | trots to the most open tile within 5 steps and sits there, facing out | sneaks to a tile beside a hiding place, or else to the furthest within 6 steps, and stays low (`crouch`), watching |
| Friendly | `tailup` to 1 step, then `roll` | sits 3 steps away with its back turned |
| Bossy | walks right up; my cat moves 2 steps aside; it sits down where my cat was | stops 2 steps away, low, moves one step aside, sits |

| Habit | The act, about five seconds |
|---|---|
| 0 pushes things off, 1 highest seat, 2 brings gifts | from Task 5 on; until then the garden doesn't allow them |
| 3 follows people | comes to the tile nearest the middle of the lower edge of what is seen, sits facing out |
| 4 sleeps in odd places | `loaf` on the bowl, or on the nearest tile with a plant |
| 5 goes fishing | to the nearest shore, `crouch` and `pounce` in turn |
| 6 dashes in the evening | dashes to two tiles 6 to 9 steps away, one after the other |
| 7 stares at one spot | sits and faces the same way for 5 s |

  After the visit a behaviour named `habit`, scoring 0.35 (habit 6: only at dusk, dawn and night), plays the same act for every cat, mine too.
- [ ] **Step 4: Run** `node tests/run.mjs` and `node tests/tools/page.mjs`. Expected: all pass.
- [ ] **Step 5: Commit:** `Next: the first 30 seconds show who it is`.

---

### Task 3: Five clips for five people

**Files:**
- Create: `tests/tools/clips.mjs`

- [ ] **Step 1: Write `clips.mjs`.** It loads `sim.js` and `scene.js` in headless Chrome, moves the garden on by 1/30 s at a time, takes every frame from the canvas, and has `ffmpeg` enlarge them by whole pixels to 30-second H.264 videos, 720×960 (`yuv420p`, so every phone plays them). Without `ffmpeg` it says how to install it and stops.
  - Five visitors with one trait each at the end of its scale and the others at 4: curious 7, lively 7, bold 0, friendly 7, bossy 7. **All look like Duman, all are in Kedi's garden, all have habit 0, the kitten is the same, and the seed is 1.** The seed is not chosen by how good the clip looks.
  - Files: `shots/clips/a.mp4` to `e.mp4` in an order that says nothing, no names in the picture. The key is printed in the terminal only.
- [ ] **Step 2: Run** `node tests/tools/clips.mjs`. Expected: five files of 30.0 s (`ffprobe`), each under 3 MB. Watch all five. If a nature isn't clear to you, fix its act now and run Task 2's tests again.
- [ ] **Step 3: Commit:** `Next: clips to show people`.
- [ ] **Step 4: STOP. Hand the clips to the owner** with this text to send along:

> Watch each clip once. For each one:
> 1. In a word or two, what is this cat like?
> 2. Which fits best: curious, lively, shy, friendly or bossy? You can use an answer more than once.

  The people should not know the project's traits beforehand, and each gets the clips in a different order. The second answer counts, the first one explains.

| | Curious | Lively | Shy | Friendly | Bossy |
|---|---|---|---|---|---|
| Right answers out of 5 | | | | | |

- [ ] **Step 5: When the answers are in,** write the table into section 12 of the spec.
  - **18 or more right, and at least 3 in every column:** go on with Task 4.
  - **Otherwise:** change the pose or act of the columns that failed, using the words people wrote, and ask five other people about new clips. Nothing else is built until then.

---

## Part B: after the test is passed

### Task 4: Heights, and ways around water

**Files:**
- Create: `next/js/sim/nav.js`, `next/js/sim/creatures.js`
- Modify: `next/js/sim/sim.js`, `next/index.html`
- Test: `tests/next-things.test.mjs` (new)

**Interfaces:**
- Produces, `nav.js`:

```js
/** @typedef {{w:number, h:number, open:(i:number) => boolean, level:(i:number) => 0|1|2, cost:(i:number) => number}} Ground cost is 1 or more */
export function reach(ground, from)      // → {dist: Int32Array, order: number[]}, in steps, as bfs() gives them; -1 is out of reach
export function route(ground, x, y, to)  // → [x, y][] | null, as route() in /js/sim/nav.js
```

- Produces, `creatures.js`: the exports of `/js/sim/creatures.js` that `sim.js` uses, with `open(i)` in `host`. Its own `habitatSources` needs only `roleIds` and `hasTag`.
- Produces, in the state of a cat: `level`, 0 to 2, with fractions during a leap; the pose is then `pounce`.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| nothing changes on flat ground | with level 0 and cost 1 everywhere, `route` and `reach` equal the live game's for 500 random pairs of tiles in each starter garden |
| a lone shelf is out of reach | a level 2 tile on flat ground: `dist` is -1 and `route` is null |
| a crate makes it reachable | a level 1 tile beside it: both can be reached; with the crate diagonal to the shelf, not |
| no shortcut through a height | along 200 random routes in a garden with crate and shelves, sampled every 0.05 tiles: the level never changes by more than 1, and never across a corner |
| around the pond | a pond with open ground on all sides: the route of a cat with curious 0 passes no tile beside water when a way without one is at most 3 steps longer; with curious 7 it is the straight one |
| creatures are the same | without things, the live game's creatures and the copy are in the same places after 5 minutes with the same seed, in every starter garden |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** Neighbours whose levels differ are joined only in the four straight directions, and only when they differ by 1. Straightening keeps every point where the level changes, and doesn't cross a tile that costs more than those the path already uses. Each cat has its own ground: beside water costs `1 + 1.5 × (1 − curious / 7)`. `sim.js` uses `reach` and `route` wherever it used `bfs` and the old `route` for cats.
- [ ] **Step 4: Run** `node tests/run.mjs`. Expected: all pass, also the test of the preload list. `roles.js` and `edit.js` are no longer in it.
- [ ] **Step 5: Commit:** `Next: cats climb, and go around ponds`.

---

### Task 5: Things to climb, push off and carry away

**Files:**
- Create: `next/js/mind/things.js`, `next/js/sim/things.js`
- Modify: `next/js/mind/visit.js`, `next/js/sim/sim.js`, `next/js/render/scene.js`, `next/js/ui/desk.js`, `next/js/first.js`, `next/index.html`
- Test: `tests/next-things.test.mjs`, `tests/next-desk.test.mjs`, `tests/tools/loop.mjs`

**Interfaces:**
- Produces, `mind/things.js`:

```js
/** @typedef {{kind: string, x: number, y: number}} Thing the vase shares its tile with the shelf it stands on */
export const THINGS   // kind → {level: 0|1|2, boxes: [colour, x, y, w, h][], offers: string[]}
export const USES     // use → {word, pose, sec, base, traits: Record<trait, weight>, habit?, effect?: 'fall'|'take'|'eaten'}
export const furniture = (style) => …   // → Thing[] of a starter garden
```

- Produces, `sim/things.js`: `createThings(list, open) → {list, level(i), at(i), fall(thing), take(thing), drop(thing, i), eaten(thing), add(kind, i), putBack(thing), tidy()}`. `list` is what is drawn: `{kind, x, y, level}`; a vase that fell has the kind `fallen`.
- Produces, `sim.js`: `createSim(world, residents, {now, random, things = []})`; `sim.tap(x, y) → boolean` (true when something was put back), `sim.tidy() → boolean`, `sim.feed() → 'here'|'already'|'nowhere'`, `sim.play()` with the same answers. The state gains `things`, and each cat `holds: string|null`.
- Produces, `scene.js`: `scene.tileAt(clientX, clientY) → {x, y}`, in tiles.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| the furniture fits | in every starter garden each piece is on an open tile, the vase's shelf can be reached beside it, and every tile that could be reached before still can |
| it falls and comes back | a vase that is pushed lands on the nearest free tile of level 0, as `fallen`; `tap` within one tile of it puts it back; so do `tidy` and the next dawn |
| who pushes | 40 seeds, 10 minutes, Kedi's garden: bossy 7 and lively 6 pushes it off in at least 30, with a median later than 45 s; bossy 0 and lively 1 in none; habit 0 in at least 35 |
| an hour with three cats | every garden: no cat stops behind a shelf or on the vase's tile; every cat that climbs comes down again; `sound()` holds throughout |
| fish and yarn | `feed()` puts a fish within 3 steps of my cat, and it is eaten within 60 s; a second `feed()` before that says `already`; in the walled-in garden `nowhere` |
| the new acts | habits 0, 1 and 2 now give a `did` before 30 s, in at least 9 of 10 visits in every starter garden |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement the table.** Drawings and the drawing code come from the drafts `things.js` and `scene.js`; add a leaf for gifts. A level is half a tile. Places, as `[x, y]`:

| Garden | Crate | Shelf | Shelf with the vase | Yarn |
|---|---|---|---|---|
| Kedi's garden | 9, 7 | 8, 7 | 7, 7 | 8, 11 |
| Misty bog | 6, 7 | 5, 7 | 4, 7 | 10, 9 |
| Ukiyo-e shore | 8, 9 | 7, 9 | 6, 9 | 12, 12 |

| Use | Of | Pose, seconds | More likely when | Effect | Word |
|---|---|---|---|---|---|
| perch | crate, shelf | `loaf`, 14 | bold, curious; habit 1 | | climbing |
| knock | vase | `swat`, 1, from the shelf beside it | bossy, lively; habit 0 | fall | pushing the vase off |
| bat | yarn | `crouch` and `pounce`, 4 | lively | none; the yarn rolls 1 to 3 tiles | playing |
| eat | fish | `crouch`, 4 | hungry | eaten | eating |
| steal | fish, when another cat is nearer to it | `pounce`, then away | bossy, bold | take | stealing |

  The numbers in `base` and `traits` are yours, as long as the tests hold. A score is `base × (1 + sum of weight × trait / 7) ÷ (1 + distance / 8)`, and 0 while the vase is down. The tile behind a shelf costs 3 and is never a goal. The vase closes its tile while it stands; things on the ground don't block the way. Only the state in memory knows what fell: a reload is a new morning.
  When a use begins, the strip prints the owner's line for the key `use.<use>` if there is one, and otherwise the name and the word: `Boncuk: climbing`.
- [ ] **Step 4: Let the first 30 seconds use them.** Bold 5 or more climbs to the highest seat, bossy 5 or more pushes the vase off, habit 0 pushes, 1 climbs, 2 carries a leaf to my cat and lays it down. If the way there takes longer than 4 s, its nature shows as in Task 2, and a habit is left out.
- [ ] **Step 5: Add the words.** `Feed` and `Play` become the first two of the five buttons; `tidy` is in `help`. `Play` brings the garden's one ball of yarn within 3 steps of my cat. Answers: `There is a fish already`, `The yarn is there already`, `There is no room for it`, `Everything is in its place`. A tap on the garden calls `tap`.
- [ ] **Step 6: Run** `node tests/run.mjs`, `node tests/tools/loop.mjs` and `node tests/tools/page.mjs` side by side. Expected: all pass. In `loop.mjs`: `feed` by button, `tidy` by keyboard, a tap on the fallen vase. The five buttons fit in one row at 360 px.
- [ ] **Step 7: Commit:** `Next: a crate, a shelf and a vase`.

---

### Task 6: Eight ways to meet

**Files:**
- Create: `next/js/mind/meeting.js`, `next/js/mind/scenes.js`
- Modify: `next/js/mind/visit.js`, `next/js/sim/sim.js`, `next/index.html`
- Test: `tests/next-meeting.test.mjs` (new)

**Interfaces:**
- Produces, `meeting.js`: `meet(a, b, n = 1) → {warmth: number, outcome: string, lead: id, shyer: id}` and `FRIENDLY = 0.05`. Outcomes: `cuddle`, `play`, `chase`, `sit apart`, `ignore`, `hide and peek`, `theft`, `stand-off`.
- Produces, `scenes.js`: `SCENES[outcome](leads: boolean) → {contact: Scene[], scene: Scene[]}` and `WORDS: Record<string, string>`.
- `createSim` also takes `meeting: number|null`; null means that the two have met today and nothing is staged. `over` now carries `{outcome}`. New event `moment` with the state at the height of the scene.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| the table of 20 pairs | every two of the five samples in order (Kedi with Boncuk, Kedi with Duman, …), then ten pairs from `mulberry32(20)` as in the draft `pin.mjs`; meetings 1, 2, 3, 4, 5 and 8, one letter each (c cuddle, p play, r chase, a sit apart, i ignore, h hide and peek, t theft, s stand-off): `staacc aacccc rrpppp pppppp aaaccc tsrrpp appppp haappp hiaacc pppppp hiiaac aaaccc hiiirp aaaccc aaaccc staaac haaccc hiaccc stsaac hiiiac` |
| the same from both sides | `meet(a, b, n)` deep-equals `meet(b, a, n)` for 2,000 random pairs |
| everyone comes round | 2,000 random pairs, and the worst (friendly 0, bossy 7, lively 0 against 7), are above `FRIENDLY` at meeting 12 and later |
| every outcome plays | a pair for each, in every garden with two seeds: `met` before 14.2 s, `moment` once between them, `over` with that outcome before 30.2 s |
| it ends as it should | mean distance over the last 3 s of the part `scene`: cuddle at most 1.2 tiles, sit apart 2 to 4, stand-off at least 1.5, hide and peek at least 2 |
| one swat at most | in every visit above |
| without props | no things at all, and the walled-in garden: still on time |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** Port the draft `meeting.js` as it is, with its comment: whoever changes it rewrites friendships that exist. Contact: with a warmth above `FRIENDLY` both come `tailup` to 1 step and touch noses; otherwise they stop 2 steps apart, the shyer one low. Then ten seconds:

| Outcome | The leader | The other | The moment | Word |
|---|---|---|---|---|
| cuddle | `loaf` | comes beside it, washes it (`groom`), then `loaf` | both lie together | cuddling |
| play | `pounce` at the yarn, or else towards the other | `roll`, then they swap | the first leap | playing |
| chase | dashes 5 to 8 tiles, `tailup` | trots after it; after 4 s they swap | halfway through the first run | chasing each other |
| sit apart | sits 3 steps away, looks over once | the same, washes | both look at each other | sitting apart |
| ignore | takes the highest seat it can reach | washes with its back turned | the seat is taken | ignoring each other |
| hide and peek | sits with its back turned | sneaks behind the crate or beside a hiding place, comes out one step, goes back, comes out again | the first peek | hiding |
| theft | takes the fish, or else the yarn, or else the other's place, and trots 5 tiles away with it | follows for 3 tiles, stops, washes | running with it | stealing |
| stand-off | `puff`, 3 s, then one `swat` | `puff`, then backs away 3 steps and sits | both puffed up | staring |

  In every row the other cat is `shyer` when the outcome is hide and peek, and the one that isn't `lead` otherwise. `over` and habit follow as in Task 2; my cat rests meanwhile, near when they are friendly and 3 steps away when not.
  When the scene begins, the strip prints the owner's line for the key `meet.<outcome>` if there is one, and otherwise the names and the word: `Boncuk and Kedi: cuddling`.
- [ ] **Step 4: Run** `node tests/run.mjs` and `node tests/tools/page.mjs`. Expected: all pass. Take a screenshot at each `moment` and compare them with `story.png`.
- [ ] **Step 5: Commit:** `Next: eight ways to meet`.

---

### Task 7: Friends

**Files:**
- Modify: `next/js/keep/store.js`, `next/js/keep/mine.js`, `next/js/ui/lists.js`, `next/js/first.js`
- Test: `tests/next-friends.test.mjs` (new), `tests/tools/loop.mjs`

**Interfaces:**
- Produces, `store.js`:

```js
/** @typedef {{cat: Cat, first: number, met: Record<string, {times: number, last: number, outcome: string}>}} Friend  met: by the id of my cat; first and last are days */
keep.friends()           // → Friend[]
keep.saveFriends(list)   // → boolean; the key is next:kedi:friends; entries this page can't read are kept
```

- Produces, `mine.js`: `story(keep, myId, friendId, day) → {n: number, today: boolean}`, where `n` is the number for `meet()`; `befriend(keep, myId, cat, outcome, day) → boolean`; `forget(keep, id) → boolean`, which also takes the cat out of today's visits. `FRIENDS = 100`.

- [ ] **Step 1: Write the failing tests.**

| Test | Asserts |
|---|---|
| a story goes on | days 1, 2, 5: `n` is 1, 2, 3; `first` stays day 1 |
| once a day | `befriend` twice on one day counts once, and `story` that day gives the same `n` with `today: true` |
| each of my cats has its own story | two of mine and one friend: separate counts |
| a changed friend | a higher revision replaces the record and keeps the story; a lower one changes nothing |
| room for a hundred | the 101st takes the place of the friend not met for the longest time |
| forget | the friend is gone from friends and from today's visits, and the others are untouched |
| bad storage | broken text, wrong types, `times: -1`, a full or missing storage: no exception, `n` is at least 1 |

- [ ] **Step 2: Run** `node tests/run.mjs`. Expected: FAIL.
- [ ] **Step 3: Implement.** `first.js` gives `createSim` the number from `story`, or null when they have met today and nothing was scanned; then the button or the words are there at once. On `over` it calls `befriend`. On `visitors`, `Forget` stands beside `Send home`, with the name in its `aria-label`; the first press changes it to `Forget for good?`, the second does it.
- [ ] **Step 4: Add to `loop.mjs`:** a visit is reloaded after 5 s: the same outcome, and no friend yet. It plays to the end: one friend with `times: 1`. Scanned again on the same day: the meeting plays, still 1. Opened without a link: no meeting, the button at once. `Forget`: gone.
- [ ] **Step 5: Run** `node tests/run.mjs` and `node tests/tools/loop.mjs`. Expected: all pass.
- [ ] **Step 6: Commit:** `Next: cats remember who they met`.

---

### Task 8: Send picture

**Files:**
- Create: `next/js/render/picture.js`
- Modify: `next/js/ui/sendpage.js`, `next/js/ui/desk.js`, `next/js/first.js`, `next/css/pages.css`
- Test: `tests/tools/loop.mjs`, `tests/tools/codes.mjs`

**Interfaces:**
- Produces, `picture.js`: `picture({world, state, cat, other, day, date, site}) → Promise<Blob>`, a PNG of 1080×1350. `state` is one from the sim; `other` may be null.
- `app` in `desk.js` gains `moment() → {state, other, date}`: the last `moment` of the sim since the page opened, or else what is in the garden now, with `other` only when a visitor is there.

- [ ] **Step 1: Extend the checks first.** `codes.mjs`: the picture for ten cats with random looks and the longest names (fixed seed), each read by Vision at 1080 px, at 540 px as a JPEG of quality 40, and at 360 px. `loop.mjs`: `Send picture` with a share sheet that accepts, refuses, is cancelled, and is missing.
- [ ] **Step 2: Run** both. Expected: FAIL.
- [ ] **Step 3: Implement** from the draft `picture.js`. The garden is above, at 48 px per tile × 3, through `createScene`; below it paper with a torn edge; on the right the code at exactly one pixel for each of its own (456 to 552 px, over the 318 px of the spec). On the left the name in Doto at 96 px, `with <other>`, the date, `Scan my code,` / `and my cat visits` / `your world.`, and the address. A long name is made narrower, never cut.
  - The picture is made once Send is open and its code is drawn, so a tap can open the share sheet at once: Safari allows that only right after the tap. Buttons: `Send link` in red across the paper, below it `Send picture` and `Copy link`.
  - Sharing, downloading and their answers are the ones of the passport: take them out of `savePage` into one function that both use. If nothing was shared on a phone, the picture itself appears on the page, so that a finger can hold it.
  - Opening Send by any way takes the button `Send yours back` away. (Left over from step 2: it stayed, and hid the offer of a passport.)
- [ ] **Step 4: Run** `node tests/run.mjs`, `node tests/tools/loop.mjs` and `node tests/tools/codes.mjs` side by side. Expected: all pass, 30 of 30 pictures read. Look at three pictures beside the drafts.
- [ ] **Step 5: Commit:** `Next: send a picture of the meeting`.

---

### Task 9: Measured, and in the owner's hands

- [ ] **Step 1: Run** `node tests/tools/load.mjs` alone. Expected: every row within its limit, 40 files. Write the numbers into the spec's budget table as a new column, "Step 3".
- [ ] **Step 2: Full check:** `run.mjs`, `page.mjs`, `loop.mjs` and `codes.mjs` side by side.
- [ ] **Step 3: New clips:** `clips.mjs --samples` films the five sample cats as they are, with the furniture and a first meeting each. Expected: five clips, no two with the same nature.
- [ ] **Step 4: Bring the spec up to date:** status, section 8 (nobody is ignored at a first meeting; a second scan on the same day), section 7 (`tidy`).
- [ ] **Step 5: The owner tries it** on two phones, served by `node tests/tools/serve.mjs --https`.

| Question | iPhone | Android |
|---|---|---|
| Is it clear within 30 seconds what the two think of each other? | | |
| Would you tell someone about it? Which of the eight falls flat? | | |
| Does `Send picture` open the share sheet with the picture, and can another phone scan the code from the chat? | | |
| Do Feed, Play and a tap on the fallen vase do what you expect? | | |

- [ ] **Step 6: Commit:** `Next: step 3 measured`. Ask the owner before merging into local `main`. Never push.
