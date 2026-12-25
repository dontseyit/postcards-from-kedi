# Step 7: A Newcomer's Start. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Somebody who opens the page for the first time learns what it is, makes their own cat starting from Kedi, and is then shown the garden and how to send the cat, in that order.

**Architecture:** The strip of paper gets a second place to lie, the middle of the window, for the welcome and the two steps of making a cat. Those three pages are one new file that only loads when it is needed. They reuse what the Draw and Cat pages are made of. The first steps are worked out from what is already stored, so nothing new is saved and the storage format stays as it is.

**Tech Stack:** ES modules in the browser, no build, no dependencies. Node 22+ for `node tests/run.mjs`, headless Chrome for the browser checks.

**Spec:** `docs/superpowers/specs/2026-12-23-travelling-cats-design.md`: section 5 (where a first cat comes from), section 7 ("A newcomer's start", Arrival), sections 10 to 12 and the calls for step 7 in section 14.

## Global Constraints

- **Nothing is ever pushed or published** (owner, 23 December 2026). Work on the branch `next-step-7`; merging into local `main` needs the owner's word.
- No backend, no build step, no dependencies. Safari and iOS 17 or later, Chrome and Samsung Internet from the last two years, Firefox.
- Imports go down only: `first.js`, then `ui`, then `sim`, `render`, `keep`, `count.js`, then `mind`, `travel`, then `world`, then `content`, `core`. Every file and every export is used by the game.
- Before the cat: at most 40 files and 120 KB (now 39 and 110), cat on screen in 1.6 s on the slow 4G profile (now 1.24). **No new file loads before the cat.** The welcome is on screen in 3 s on the same profile.
- **Nothing stands between a scan and the cats** (section 2). After a scan the welcome opens only when it is asked for.
- Version 1 of the cat's record and `js/mind/meeting.js` are frozen. No new storage key, no new stored field.
- Names reach the page through `textContent`, an input's `value` or `fillText` only.
- Colours, type and sizes from section 7. Red marks the main action, the prompt sign and the current choice. No violet. At least 130px of garden shows on a phone, and beside the paper on a computer.
- Everything that can be tapped can also be done with the keyboard. Under reduced motion nothing plays by itself.
- The words on the pages are the ones in this plan. No cat sentence is written for this step.
- The browser suites (`loop`, `page`, `codes`, `load`) run one after another, never side by side.
- A new file is served to the checks only after `git add -N`.
- Commit messages end with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. **The pages don't load,** or only after a long time (a train, a lost signal right after the first frame). The newcomer sees the garden, then a strip that says so and has its buttons. Never an empty paper, never a garden without any paper for good. Test in Task 3.
2. **The page is closed, reloaded or open twice in the middle of making the cat.** What was drawn is there, the cat exists once, and the garden greets its owner. Test in Task 3.
3. **A friend's code is scanned at an awkward moment:** while the welcome is open, before "Make your cat" was pressed, or half way through making it. Before: a kitten that takes after the visitor. After: an ordinary visit to the cat that is being made. Nobody's drawing is lost. Test in Tasks 1 and 3.
4. **Storage is switched off or full.** The strip says that this browser won't keep the cat, and every page has a way back. Test in Task 3.
5. **A small window, or a phone's keyboard over the name field,** with a name of twelve wide letters. The red button is in sight without scrolling at every size, the field above the keyboard, and no text is cut. Test in Tasks 2 and 3.

## Decisions this plan makes

The owner can change any of them when reviewing.

- **Everybody's Kedi looks the same and is somebody else inside.** The look is the original white one; traits and habit are by chance, as they are today. Otherwise every cat that nobody changes would behave alike.
- **The garden comes first, for about a second, then the paper.** The pages load after the first frame anyway (measured on the slow profile: cat at 1.3 s, pages at 2.2 s). Until then the paper isn't shown at all, instead of appearing in the corner and jumping to the middle.
- **On a computer the camera moves to the left half,** so the cat walks beside the paper while its colours change, not behind it.
- **"Make your cat" stores the cat at once** and the owner's words are there from then on, behind the paper. So Escape, a reload or a file that doesn't load always end in a garden that works.
- **First steps stand in the place of the needs, and each goes away once it is done:** played, fed, called or stroked; something built; Send opened. Read from what is stored already. With a visitor in the garden the third is "Send Kedi back", so the two people can finish the loop.
- **No passport is offered while a first step is left.** It would be a third new idea in the first minute. The next day it is offered as before.
- **The explanation after a scan doesn't say "by its QR code":** the cat may have come by a link, and after a reload nobody knows. It says "here on a visit".
- **Whoever opened the welcome themselves gets "Back to the garden"** as its second button; whoever was greeted with it gets "I already have a cat".
- **The owner's note "Kedi is the name of all cats"** goes into the welcome's first sentence and into About. No word about how it is said, and nothing that hints at Star Wars.
- **The owner's note "one level zoomed out on desktop"** means 32px tiles from 900px wide, on arrival too; otherwise a newcomer on a computer would still see the large one. The rule that enlarged a small garden goes. Phones never met it. A tablet did, and now shows the whole garden.
- **Not built:** a tour with arrows, a progress bar, a choice of garden, "Surprise me" on the Draw page.

## What was measured before writing

The drafts are in `/Users/zor/Developer/cat-in-a-garden/.claude/redesign/step7/` (git-ignored): `draft.js` puts the proposed screens onto the real page, `node .claude/redesign/step7/shoot.mjs [screen] [844x390]` photographs them. Port markup, words and CSS from `draft.js` where a task says so.

- At 320×568 and on a phone held sideways the welcome is taller than the paper, and its red button was below the edge. With `position: sticky` it stays in sight at every size tried (`.goal` in the draft).
- Held sideways the first steps leave no room for the log. Without their explanations they do.
- The line on Send takes three lines on a small phone: 62px, which the code has to give up. It keeps 172px or more.

## Files

| File | Change |
|---|---|
| `js/ui/startpages.js` | **new:** `welcomePage`, `lookPage`, `naturePage`; loaded when one of them is opened |
| `js/travel/newborn.js` | the original Kedi; a look by chance; born today |
| `js/keep/arrive.js` | which kitten a newcomer finds |
| `js/ui/strip.js`, `css/strip.css` | the paper in the middle, with a title of its own; a text above the buttons; not to be seen yet |
| `js/ui/desk.js` | the word `welcome`, the two steps, when a passport is offered |
| `js/ui/drawpage.js`, `js/ui/catpage.js` | room for a row above the easel; the nature as lines of its own |
| `js/ui/todaypage.js` | the first steps |
| `js/ui/sendpage.js`, `js/ui/lists.js`, `css/pages.css` | the line on Send; Back on `bring`; the styles |
| `js/first.js` | a newcomer's buttons, the welcome that opens by itself, `makeIt` |

---

### Task 1: The cat a newcomer starts with

**Files:**
- Modify: `js/travel/newborn.js`, `js/keep/arrive.js:36`
- Test: `tests/arrive.test.mjs`

**Interfaces:**
- Produces, in `js/travel/newborn.js`:
  - `firstKedi(rnd: () => number, day: number) => Cat`: `newborn(rnd, day)` with the look of `COATS[0]` (White) and pattern 0
  - `chanceLook(rnd: () => number, visitor: Cat|null, now: Cat) => {coat, outline, markings, light, pattern, parts}`: the look of a `newborn(rnd, 0, visitor)`, drawn again until `looks()` differs from `now`
  - `birthday(day: number) => number`: the day kept within 0 to 8191, as `newborn` does it now and then uses too
- `newborn(rnd, day, visitor)` itself stays as it is; other tests and tools use it.

- [x] **Step 1: Write the failing tests** in `tests/arrive.test.mjs`:

```js
['without a scan everybody starts with the white Kedi, each with a nature of its own', () => {
  const [KEDI] = SAMPLES, natures = new Set();
  for (let seed = 0; seed < 50; seed++) {
    const { mine, owner, news } = browser(memoryStorage(), seed).open();
    assert.deepEqual([drawn(mine), mine.name, mine.mark, mine.accessory, mine.parents, mine.born, owner, news], [drawn(KEDI), 'Kedi', null, 0, null, 356, false, null]);
    natures.add(JSON.stringify([mine.traits, mine.habit]));
  }
  assert.ok(natures.size > 45, `${natures.size} natures`);
}],
['a friend\'s code before the cat is made: the kitten takes after the visitor', () => {
  const [, BONCUK, DUMAN] = SAMPLES, { keep, open } = browser(), white = open().mine;
  const { mine } = open(link(BONCUK));
  assert.notEqual(mine.id, white.id); assert.deepEqual(mine.parents, [BONCUK.id % 2 ** 24, 0]);
  assert.equal(open(link(DUMAN)).mine.id, mine.id, 'one that takes after somebody stays');
  assert.equal(open().mine.id, mine.id); assert.equal(keep.me().cats.length, 0);
}],
['once it is made, a scan is a visit to it', () => {
  const { keep, open } = browser(), { mine } = open(); keepKitten(keep, mine);
  const { mine: later, owner, guests } = open(link(SAMPLES[1]));
  assert.deepEqual([later.id, owner, ids(guests)], [mine.id, true, [SAMPLES[1].id]]);
}],
['until it is somebody\'s, a kitten was born today', () => {
  const { keep, open } = browser(), first = open(link(SAMPLES[1])).mine, later = open('', 5).mine;
  assert.deepEqual([later.id, first.born, later.born], [first.id, 356, 361]);
  keepKitten(keep, later); assert.equal(open('', 9).mine.born, 361);
  for (const days of [-400, 9000]) pack(browser().open('', days).mine);   // a clock that is years out
}],
['a look by chance is always another one, and after a scan it takes after the visitor', () => {
  const [KEDI, BONCUK] = SAMPLES;
  for (let seed = 0; seed < 300; seed++) for (const visitor of [null, BONCUK]) {
    const look = chanceLook(mulberry32(seed), visitor, KEDI), cat = { ...KEDI, ...look };
    assert.notEqual(drawn(cat), drawn(KEDI)); assert.deepEqual(Object.keys(look).sort(), ['coat', 'light', 'markings', 'outline', 'parts', 'pattern']);
    if (visitor) assert.ok(look.coat === BONCUK.coat || look.markings === BONCUK.markings); pack(cat);
  }
}],
```

- [x] **Step 2: Run** `node tests/run.mjs arrive.test.mjs`. Expected: FAIL, `chanceLook` is not exported and the first cat isn't white.
- [x] **Step 3: Implement.** In `arrive.js`: the stored kitten stays if it has parents or no visit is new (`news` would be `'visit'`), then with `born: birthday(day)`; otherwise `visit ? newborn(rnd, day, sent.cat) : firstKedi(rnd, day)`. `known` still compares with the stored kitten.
- [x] **Step 4: Run** `node tests/run.mjs`. Expected: all pass. An older test that opened the page without a scan and expected chance colours is changed to this design, and the change noted.
- [x] **Step 5: Commit:** `Everybody starts with the white Kedi`.

---

### Task 2: The paper in the middle, and the welcome

**Files:**
- Create: `js/ui/startpages.js`
- Modify: `js/ui/strip.js`, `js/ui/desk.js`, `css/strip.css`, `css/pages.css`
- Test: `tests/desk.test.mjs` (word list), `tests/tools/page.mjs` (new part `start`)

**Interfaces:**
- Produces, on the strip:
  - `strip.show(nodes, word, sheet: [title: string, step?: string]|null = null)`: with a sheet the paper has the class `sheet`, shows that title in place of the name and `step` in place of the time, hides the prompt and the words, and a screen reader hears the title. Any later `show` without one puts everything back. `strip.name()` and the clock go on underneath and are there afterwards.
  - `strip.answer(text)` still shows in the prompt's line while a sheet is open, and hides that line again.
  - `strip.away()`: the paper takes its place as a sheet but can't be seen (`visibility: hidden`) until `show` or `answer` is called.
  - `strip.actions(list, lead = '')`: `lead` is a paragraph above the buttons. It still returns the first button.
- Produces, on the desk: `WORDS.welcome`; `desk.step(word: 'look'|'nature')` opens a page that isn't a word; a table `SHEETS = { welcome: ['Postcards from Kedi'], look: ['Make your cat', '1 of 2'], nature: ['Make your cat', '2 of 2'] }`. `bring` is a sheet `['Bring your cat']` as long as no cat is stored.
- Produces, in `startpages.js`: `welcomePage(app, desk) => Node[]`. It uses `app.alone: boolean` (the welcome came by itself) and `app.make: () => void`, which Task 3 provides; until then both are missing and an owner never needs them.

- [x] **Step 1: Write the failing checks.** Add `'welcome'` to the design's word list in `tests/desk.test.mjs`. In `page.mjs` a part `start` with an owner of `SAMPLES[0]`, at 320×568, 390×844, 852×340, 900×500, 1280×800:
  - typing `welcome` opens it: the title is `Postcards from Kedi`, no prompt, no words, no time; the three headings are `Make your cat`, `Give it a garden`, `Send it to a friend`; the only button is `Back to the garden`
  - from 900px the paper is in the middle: left and right space differ by at most 1px, 460px wide, at least 130px of garden on its left; the cat is left of the paper within 3 s
  - the red button lies inside the page's box without scrolling; nothing is wider than the paper; the page can be scrolled to its end
  - the button brings back the name, the time, the prompt and the words; so does Escape; the focus is on the strip afterwards
  - `strip` answers inside a sheet are in sight and gone after 3 s, and the prompt doesn't come with them
- [x] **Step 2: Run** `node tests/run.mjs` and `node tests/tools/page.mjs start`. Expected: FAIL, no word `welcome`.
- [x] **Step 3: Implement.** Words, from the draft: the sentences `In this world every cat is a Kedi. Yours lives in this browser, and visits your friends by QR code.`; the rows `Start with this Kedi. Change its colours, its name and its nature.` (its picture stands beside it), `Feed it, play with it, and build the world it lives in.`, `They scan its code, and your cat walks into their garden. Theirs can visit yours.`; for somebody without a cat the red `Make your cat`, then the quiet `I already have a cat` (or `Back to the garden` when `!app.alone`), then the note `Free, and no account.`. Pictures: my cat, the flowerpot (`thing('pot', { scale: 2 })`), two `newborn` cats side by side.
  CSS from the draft: where the sheet lies goes into `strip.css` (the camera needs it before the pages load), the rest into `pages.css`. `top` counts the keyboard: `calc(50% - var(--keyboard, 0px) / 2)`. The red button is `position: sticky` at the bottom of the page.
- [x] **Step 4: Run** `run.mjs`, then `page.mjs`. Expected: all pass. Look at the five pictures in `shots/`.
- [x] **Step 5: Commit:** `The welcome`.

---

### Task 3: Make your cat

**Files:**
- Modify: `js/ui/startpages.js`, `js/ui/drawpage.js`, `js/ui/catpage.js`, `js/ui/lists.js` (`bringPage`), `js/ui/desk.js`, `js/first.js`, `css/pages.css`
- Test: `tests/tools/page.mjs`, `tests/tools/loop.mjs` (new part `newcomer`), `tests/tools/load.mjs`

**Interfaces:**
- Consumes: `chanceLook` (Task 1); `strip.away`, `strip.actions(list, lead)`, `desk.step`, `SHEETS`, `welcomePage` (Task 2).
- Produces:
  - `drawPage(app, desk, head: (set: (patch: object) => void) => Node[] = () => [])`: the nodes of `head` stand above the easel, and `set` is a change that Undo takes back. `WORDS.draw` calls it with two arguments.
  - `natureLines(mine, desk, done: () => void) => Node[]` in `catpage.js`: habit and the five traits; the Cat page uses it too.
  - `lookPage(app, desk)`, `naturePage(app, desk)` in `startpages.js`.
  - `app.alone`, `app.make` from `first.js`.

- [x] **Step 1: Write the failing checks.** `loop.mjs`, part `newcomer`:
  - **Without a scan:** the garden is drawn while the paper can't be seen; then the welcome opens by itself, with `I already have a cat`. `Make your cat` opens the title `Make your cat` with `1 of 2`, and one cat is stored, white, called Kedi. A name typed there, a colour, `Surprise me` and Undo change the stored cat and the one in the garden; Undo after `Surprise me` brings the look back exactly. `Next: its nature`, a trait, the habit; `Back to its looks` and forward again. `Let Simit into the garden` closes the sheet, prints `Simit is yours`, and the words are there.
  - **After a scan:** no sheet; once the two have met the paper says `Boncuk is a friend's cat, here on a visit. The kitten takes after it, and can be yours.` with `Make it your cat`, `What is this?`, `I already have a cat`. `What is this?` opens the welcome with `Back to the garden`, which gives the three buttons back. `Surprise me` still shares a colour with Boncuk. A second friend scanned before the cat is made: the text says `Duman is a friend's cat, here on a visit. The kitten can be yours.`
  - **With the keyboard alone:** from the first button to the garden with Tab, Enter and arrows.
  - **Reload after the first colour:** an owner, with that colour, in the garden, and no welcome. **Two tabs on the welcome,** the button pressed in both: one cat.
  - **A code scanned while step 1 is open** (`location.hash`): a visit, and the drawing is still there.
  - **`startpages.js` blocked** with `p.s('Network.setBlockedURLs', { urls: ['*startpages.js'] })`: the paper appears, the answer is `Could not load this. Try again later`, the buttons are there; pressed, the cat is stored and the words are there. The same with `desk.js` blocked: the paper appears with its answer.
  - **Storage switched off:** no sheet by itself; the strip says `This browser won't keep your cat after you leave.`; `What is this?`, then `Make your cat`: back on the strip, it says so again, the buttons stay. **A code that can't be read:** no sheet by itself, the strip says so, the buttons are there.
  - **`I already have a cat`** is a sheet, a pasted passport asks as before, `Back` leads to the welcome, or after a scan to the strip.

  In `page.mjs`, part `start`: `look` and `nature` at the same five sizes and with the name `WWWWWWWWWWWW`: the red button in sight, every control can be reached, nothing wider than the paper, no text cut; at 390×844 with a keyboard of 336px over it the name field is in sight in letters of 16px. In `load.mjs`: a row `the welcome on screen, slow 4G`, limit 3000 ms.
- [x] **Step 2: Run** `node tests/tools/loop.mjs newcomer`. Expected: FAIL.
- [x] **Step 3: Implement.** In `first.js`: `alone = !owner && !asked && !visitor && !news && saved`; then `strip.away()` before the first frame and `run('welcome')`. A newcomer's three buttons are set in every case, so they are there if the pages fail. `makeIt()` replaces `keepIt()`: stored, or `strip.show(null)` and `NOT_KEPT`; then `begin()` and `desk.step('look')`. The kitten takes after the visitor if `mine.parents` has `asParent(visitor)`. Words on step 2 of 2: `What is Kedi like? You will see it in the garden: a bold cat climbs higher, a curious one looks at everything.`
- [x] **Step 4: Bring the older checks in line.** `page.mjs`: `visit`, `blocked`, `fullLater`, `badFrame`, `others`, `today`; `loop.mjs`: `twoPhones`, `lostAndFound`. "Keep this kitten" stays only where an owner gets a second kitten. No check is dropped: what it protected is checked on the new way.
- [x] **Step 5: Run** `run.mjs`, `page.mjs`, `loop.mjs`, one after the other. Expected: all pass. Repeat `loop.mjs newcomer` ten times; a check that fails now and then is traced, not repeated until it passes.
- [x] **Step 6: Commit:** `Make your cat before anything else`.

---

### Task 4: First steps, and the line on Send

**Files:**
- Modify: `js/ui/todaypage.js`, `js/ui/desk.js`, `js/ui/sendpage.js`, `css/pages.css`
- Test: `tests/desk.test.mjs`, `tests/tools/loop.mjs` (`newcomer`, `sizes`), `tests/tools/page.mjs` (`today`)

**Interfaces:**
- Produces, in `todaypage.js`:
  - `firstSteps({ keep, mine, garden, day }) => ('play'|'build'|'send')[]`: what is left to do with a first cat on the day it was born; empty on any other day, or with a second cat
  - `todayBlocks(app) => { nodes: Node[], renew: () => void }`; the desk calls `renew` whenever the garden's side of the strip comes back

- [x] **Step 1: Write the failing test** in `tests/desk.test.mjs`:

```js
['first steps go away one by one, and with the day', () => {
  const keep = createKeep(memoryStorage()), [KEDI, BONCUK] = SAMPLES, mine = { ...KEDI, born: 358 }, garden = { id: null }, left = (day = 358) => firstSteps({ keep, mine, garden, day });
  assert.deepEqual(left(), ['play', 'build', 'send'], 'also before it is stored');
  keep.saveMe({ cats: [newOwn(mine)], out: mine.id }); assert.deepEqual([left(), left(359)], [['play', 'build', 'send'], []]);
  warm(keep, mine.id, 'stroke', 358); assert.deepEqual(left(), ['build', 'send']);
  garden.id = 'w1'; assert.deepEqual(left(), ['send']);
  markSent(keep, mine.id); assert.deepEqual(left(), []);
  keep.saveMe({ cats: [newOwn(mine), newOwn(BONCUK)], out: mine.id }); assert.deepEqual(left(), [], 'not with a second cat');
}],
```

  And in the browser, part `newcomer`: after `Let Simit into the garden` the three steps stand where the needs would, with the new name at once; `Play with Simit` answers in the prompt's line, and goes away once they have played; `Build its garden` opens Build and is gone after the first piece; the third opens Send and is gone afterwards; then the needs are there, and only then a passport is offered. With Boncuk in the garden the third says `Send Simit back`. At 320×568, 390×844, 852×340 and 1280×800: all three steps, all words and one line of the log are in sight, with 130px of garden. In `sizes`: Send as today (the whole code, 170px or more, every button in sight), now with its line, also at 320×568, where the last row of buttons may need scrolling.
- [x] **Step 2: Run** `node tests/run.mjs` and `node tests/tools/loop.mjs newcomer`. Expected: FAIL.
- [x] **Step 3: Implement.** Words: `First steps`; `Play with Kedi` / `Give it a fish or the yarn, or tap it.`; `Build its garden` / `Plant trees, lay water, draw your own.`; `Send Kedi to a friend` or `Send Kedi back` / `It visits them, and theirs can visit you.` A step is one button and runs its word. Up to 500px high the explanations are hidden. `offer()` waits while a step is left.
  Send: `Ask a friend to scan this. Kedi walks into their garden, and stays in yours too.` above the code; on a phone held sideways below the buttons. The code is `max(172px, min(100%, 100dvh - 426px))` on a phone, `min(100%, 100dvh - 228px)` beside the garden, and stays as it is held sideways.
- [x] **Step 4: Run** `run.mjs`, `page.mjs`, `loop.mjs`, `codes.mjs`, one after the other. Expected: all pass.
- [x] **Step 5: Commit:** `First steps in the garden`.

---

### Task 5: The garden on a computer

**Files:**
- Modify: `js/render/scene.js` (`tileFor`)
- Test: `tests/scene.test.mjs`

- [x] **Step 1: Write the failing test:** for a garden of 20 × 20, `tileFor` gives 32 CSS pixels a tile at 1280×800, 1440×900 and 2560×1440, both for `home` and `arrival`, and 48 for `near`; at 390×844, 320×568 and 844×390 it gives 32 at home and 48 on arrival, as today.
- [x] **Step 2: Run** `node tests/run.mjs scene.test.mjs`. Expected: FAIL, 48 at 1280×800.
- [x] **Step 3: Implement:** no larger scale for a small garden; `arrival` counts as `home` from 900px wide.
- [x] **Step 4: Run** `run.mjs`, `page.mjs`, `loop.mjs`, one after the other. Expected: all pass. Look at the garden at 1280×800 and 1920×1080, with and without the welcome.
- [x] **Step 5: Commit:** `A smaller garden on a computer`.

---

### Task 6: Measured, reviewed, and in the owner's hands

- [x] **Step 1: Run** `node tests/tools/load.mjs` alone. Write the numbers into the budget table as a new column, "Step 7", with the welcome.
- [x] **Step 2: Bring the documents up to date:** the design's status and section 12; `README.md`'s first paragraph, if its words no longer fit.
- [x] **Step 3: Full check:** `run.mjs`, `page.mjs`, `loop.mjs`, `codes.mjs`, one after the other. Expected: all pass. The recorded runs of the garden are unchanged: this step touches nothing in `js/sim`, `js/mind` or `js/render`.
- [x] **Step 4: Commit:** `Step 7 measured`.
- [x] **Step 5: One review of the whole branch** by a reviewer who hasn't seen the work, with this plan's Review Focus. Real bugs are fixed, each with a test that failed first.
- [ ] **Step 6: The owner's test, on a computer:** a private window without a link, from the welcome to Send; then a friend's code in another private window.

  Ask the owner before merging into local `main`. Never push.

## Decisions made while building

- `chanceLook` came with its first user, the look page (Task 3), and not in Task 1: a check of this repository wants every export used by the game. Cost if wrong: none.
- The size checks wait up to two seconds for the camera instead of looking after a fixed moment. Its glide of half a second is as old as step 2. Cost if wrong: none.
- `todayBlocks(app, run)`: a step runs its word, and only the desk can do that. Cost if wrong: none.
- "Send" counts as done also when the cat has a revision. A change after sending clears the mark, and the step would have come back. Cost if wrong: none.
- Held sideways, Send's sentence stands below the code and needs a little scrolling; at 320×568 the last row of buttons does. The code is always whole and in sight. Cost if wrong: somebody holding the phone sideways may not see the sentence.
- A window up to 500px high counts as a phone, also from 900px wide: the largest phones held sideways are 956px wide, and phones stay as they were. Cost if wrong: in a very low window on a computer a cat arrives closer.
- Found on the way: a tapped step that went away took the focus with it, and Escape did nothing. The strip's name has it then, as after every other button that goes.

**The frame, asked for after the review** ("Make the world framed as in the old design, centered to the page")

- It is for computers. Phones stay as they were, as the owner's note about the scale says, though the old game framed the garden there too. Cost if wrong: one query in two files.
- Kept from the old frame: the line, the gap, the ruler, the size and the place under the pointer. Left out: its "Paused", which the strip says already.
- In a window narrower than 1312px the strip needs a little of the middle, and the garden moves left by as much: 16px at 1280px. Cost if wrong: the strip would have to come closer to the edge.
- A sheet lies beside the garden and not on it: a newcomer sees the cat while making it. Cost if wrong: none for phones; on a computer the garden moves when the sheet closes.
- In a low window the whole garden shows with smaller tiles, but not below 24px, and only on screens that can draw that size sharply. Else a part of it shows and the view follows the cat.
- The check for a cat in sight looks once and not twice: the cat had walked on in between, once in a full run.

**The review of the whole branch**

One reviewer who hadn't seen the work. No critical finding; three important ones and three of the four small ones are fixed, each with a check that failed first:

- **A stalled connection:** files that neither came nor failed left a newcomer with a garden and no paper. After four seconds the paper is there with its three buttons and says "Still loading"; the welcome opens once it has come.
- **Two tabs could make two cats:** the welcome in one, a friend's code in the other, and a different kitten in each. A newcomer's tab that hears of a cat made elsewhere starts again as its owner's, and "Make your cat" looks once more before it stores one. This also mends "I already have a cat", which had no way back in such a tab.
- **On a phone held sideways the red button lay on the name while it was typed.** It scrolls with the rest there until the keyboard is gone. And what the Tab key reaches comes out from under the button at every size.
- **When the pages failed to load, the buttons moved by one row after three seconds,** and a tap at that moment could make a cat. Before the words are there the answer stays.

Left as it is:

- After a name is ended with Enter, Escape does nothing until something on the paper is touched. The red button is there. Cost: one key.
- On the smallest phone a cat that runs upwards is half over the edge for about half a second, while the camera follows. Cost: none.
- Not tried: Safari, an iPhone and an Android phone, and a real screen reader. The keyboard over the name, held sideways, is worth a look on a real phone.
