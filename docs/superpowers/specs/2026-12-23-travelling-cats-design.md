# Travelling cats: design for the new Postcards from Kedi

23 December 2026. Status: approved by the owner on 23 December 2026. Steps 1 to 6 are built, reviewed and merged into local `main` (25 December 2026). Step 7, the newcomer's start, was asked for by the owner after trying the game on a computer, and approved and built the same day. With step 5 the old game is gone, everything is in one folder, and what the old game left in a browser is still read. Nothing is pushed, and pushing is the owner's alone: until then the live site shows the old game.

## 1. What this is and why

**Scan my code, and my cat visits your world.**

Your cat lives on your device and travels by QR code. A friend scans it, and within three seconds your cat is walking around on their screen. It meets their cat, or they get a kitten of their own. They make it theirs and send it back.

The current game works, but nothing in it gives you a reason to show it to someone. The owner sees the QR code as the strongest thing the project has. This design puts it at the centre and makes the cat good enough to be worth sending.

**It works if**

- someone who scans a code sees a living cat before any menu, in under three seconds on a normal phone connection;
- two people with two phones can finish the loop (scan, make, send back) with nobody explaining it;
- people can tell a shy cat from a bold one by watching for 30 seconds;
- a player comes back on another day because something small might have happened.

## 2. Goals, non-goals, anti-goals

**Goals:** the travel loop; a cat whose nature shows in what it does; a garden the cat visibly reacts to; a small, quiet interface; clean code that stays small.

**Not in this version:** accounts, a server, live presence, sharing whole worlds, a scanner inside the app, offline mode, sound, other languages, achievements.

**Would make it a failure even if it runs**

- A code so dense it stops looking like a garden.
- Guilt: a cat that suffers, leaves, or loses its bond because you were away.
- Cat lines written by an AI. A person writes them (section 7).
- A menu, guide or cookie banner between the scan and the cat.
- A large framework for a small game.

## 3. Constraints

- No backend. Static files on GitHub Pages, which serves the `main` branch at postcardsfromkedi.com.
- ES modules, no build step, no dependencies.
- Links must survive chat apps and phone cameras.
- Existing players' worlds must open, with nothing lost.
- Browsers: Safari and iOS 17 or later, Chrome and Samsung Internet from the last two years, Firefox.

## 4. Approaches considered

| Question | Options | Picked by the owner |
|---|---|---|
| Interface | A handheld display; B black-and-white desktop with windows; **C paper strip** | **C.** Colour garden, with one strip of paper that holds everything else |
| Drawing the cat | **Ten body parts plus a small mark** (41×41 to 45×45 code); free pixels that stay at home; free pixels that travel by link only | **Parts plus a mark.** What you make is always what your friend sees |
| A newcomer's start | An explanation in the corner strip; a guided tour with arrows; **a welcome in the middle of the screen, then making the cat in two steps** | **The welcome.** Newcomers look at the middle and miss the corner; tours are clicked away, and the old game's was dropped |
| Building | **New app beside the live one**; refactor the live game in steps; rewrite everything | **New app beside the live one.** The QR, map, navigation and storage code is sound and stays. The cat's ownership, the simulation and the screens are what hold the game back |

Refactoring in steps would let players see progress sooner, but every step would have to keep the old screens and the one-cat rules working. Rewriting everything would throw away tested code for no visible gain.

## 5. The cats

**In this world every cat is a Kedi** (the owner, 25 December 2026): it is what all of them are called, not one cat. It can be said like "Jedi", but the game has nothing to do with Star Wars and never hints at it. The welcome and About say it in one sentence.

**Every cat is unique and belongs to its player.** Kedi is also the first name: every new cat is called Kedi until its owner renames it. There is no host cat and no special Kedi character. The brand stays Postcards from Kedi. This replaces the earlier decision that Kedi is the only cat and cannot be renamed.

**Where a first cat comes from**

- *After a scan:* a kitten that takes after the visiting cat. About half of its look comes from the visitor and the rest is random. Its traits land within two steps of the visitor's. The visitor is recorded as its parent.
- *Without a scan:* the original white Kedi, the same look for everybody, with traits and a habit by chance, and no parent. It is there to be changed: a newcomer makes it their own before anything else (section 7). If they scan a friend's code before that, a kitten that takes after the visitor takes its place.
- *From two cats, once there is one:* when my cat and a visitor, both grown, have cuddled or played, a kitten comes along after their story and sits down between them. It takes after both: coat and outline from one, markings and light colour from the other, each body part, the pattern and the habit from one of the two, the traits in between. The two are recorded as its parents. It isn't born, it comes; relatives are no exception. "Keep this kitten" adds it to my cats, asleep, and the one that is out stays out. One that isn't kept is gone the next day. The same two cats always bring the same kitten, so each pair has one on each device, and the friend's is a littermate.
- Random colours come from a curated list of about 24 good coats, so no kitten is ugly.

A cat is drawn as a kitten until three days after it was born, then full size. The kitten needs no art of its own: it is the adult drawing with a few body rows and columns left out, so the head stays the same size, and the part map is cut the same way. The mockup already does this.

**One cat is out at a time.** A player can own several cats, up to 20. One lives in the garden and the others sleep in the house until `cats` swaps them. Bringing in a cat by passport or keeping a second kitten adds to the list and never replaces anyone.

**The player decides who the cat is.** Name, look, traits and habit can all be changed at any time on the strip. A changed cat gets a higher revision the next time it is sent. Until a friend scans it again, their phone knows the older version and may see a different meeting. That is accepted.

### What a cat is made of

| Part | Choices |
|---|---|
| Name | 1 to 12 characters and at most 24 bytes, "Kedi" to begin with. The two joining characters are allowed, because emoji such as 🐈‍⬛ and ordinary Persian spelling need them |
| Colours | coat, markings, light, outline; each from one fixed palette of 64 |
| Pattern | one of 16 |
| Body parts | left ear, right ear, face, muzzle, chest, back, flank, legs, paws, tail; each follows the pattern, or is coat, markings or light |
| Mark | an optional 6×6 one-colour drawing on the flank, chest, forehead or back |
| Accessory | one of 16 (including none), in one of the 64 colours |
| Traits | curious, lively, bold, friendly, bossy; 0 to 7 each |
| Habit | one of 16, of which 8 are used at first |
| Parents | up to two |

Parts, patterns and marks show in every pose. That needs a part map for each frame of cat art: today's 18 frames plus three new poses (tail up, puffed, swat). An ordinary walk is drawn with the tail low, so that a tail held up means something. A leap onto something is today's `pounce`.

**The eight habits at launch, in the order they are numbered:** pushes things off, takes the highest seat, brings gifts, follows people, sleeps in odd places, goes fishing, dashes in the evening, stares at one spot. A habit raises one action's score strongly.

## 6. How a cat travels

### The record

A shared cat is a list of choices, not a picture. Bits are written most significant first.

| Field | Bits |
|---|---|
| Version (starts at 1) | 4 |
| Kind: 0 visit by QR, 1 passport, 2 visit by link | 2 |
| Id, random at birth | 32 |
| Born, days since 1 January 2026 | 13 |
| Revision, goes up when a changed cat is shared, stops at 255 | 8 |
| Four colours | 4 × 6 |
| Pattern | 4 |
| Body parts | 10 × 2 |
| Accessory and its colour | 4 + 6 |
| Traits and habit | 5 × 3 + 4 |
| Garden style, which also picks the look of the code | 2 |
| Name length in bytes, then UTF-8 | 5 + 8 per byte |
| Mark: a flag, then 36 pixels, colour (2), place (2) | 1 or 41 |
| Parents: a flag, then the low 24 bits of two ids; an unknown one is 0 | 1 or 49 |
| Passport only: bond (7) and six gift counts (10 each, stopping at 1,023) | 67 |
| Zero padding to a whole byte | 0 to 7 |
| CRC-16 of everything before it | 16 |

A cat with a six-letter name is about 27 bytes. A kitten with a mark and both parents is about 38. **Budget: 39 bytes for an ordinary cat.** A long name with letters such as ğ may go over and take a slightly larger code.

Encryption is not used. It would not make the link shorter, and a key inside public JavaScript hides nothing.

### The link

`https://postcardsfromkedi.com/#` followed by the record as decimal digits. One encoder and one decoder serve the QR code, the copied link and the passport. The kind field tells them apart, and a passport carries its extra fields.

- Inside the QR code the address is upper case and the digits are a numeric segment. An ordinary cat then makes a 41×41 code and a kitten with a mark 45×45, both at error correction level H. Today's encoder only does byte mode and needs mixed segments.
- The part after `#` never reaches a server.
- A link is never longer than 170 digits. Apple's link detector cut links somewhere between 300 and 320.
- Palette, pattern list, part order and habit list can only be added to once shipped, because printed codes last for years. A test pins one stored link for each version.

### Reading a link

A link comes from a stranger. In this order: match `^[1-9]\d{40,169}$`; check the CRC, version, kind and padding; clamp every choice to its table; decode the name strictly, with no control or direction characters, and show it as text only.

If anything fails, the page behaves as if there were no scan, and the strip says the code could not be read. After reading, the visit is stored and then the address is cleared, so a refresh continues the visit and does not start a second one.

### Who is this cat?

- Same id, same or higher revision: update the stored copy. Lower: change nothing. (Same, because revisions stop at 255.)
- One of my own cats: it has come home. Say "Boncuk is already yours", because it may be asleep and not in sight; never add a copy. If the link is newer, offer "Use this version of Boncuk".
- A passport asks "Is this your cat?" before anything is added.
- Anyone can forge a cat. There is nothing to steal, so this is accepted.

### How long a visit lasts

- An arrival is stored as soon as the link is read, with the kitten it brought. If the page reloads before the kitten is somebody's, the same two cats are there again. Until then it counts as born today.
- A visitor stays until the end of the local day, or until the player sends it home. There is room for two. A third takes the place of the one that came first.
- The visitor joins the friends list when its first meeting ends.
- `visitors` lists them, each with "Send home" and "Forget". Forget also removes the cat from the friends list, which matters if someone gives a cat a rude name.

### Not losing a cat

Safari deletes a site's storage after seven days of use without a visit. A home-screen app on iPhone starts with empty storage, and a scanned code opens in the browser, not in that app.

- **The passport.** A picture of the cat's code to keep, offered once the cat has been changed and its first steps are over (section 7), again three days later if it was ignored, and always available as `save`. A change after saving makes the picture an old one, so a new one is offered. Scanning it restores the cat, its bond and its gifts. It is a black card, so it can't be taken for a visit code, and says "Keep this one to yourself".
- **Every arrival works with no stored cat.** An owner who lands in the wrong browser sees one quiet button: "I already have a cat".
- **We don't promote the iPhone home screen** unless the device tests in section 12 change the picture.

## 7. The interface: one strip of paper

The garden fills a phone's screen. On a computer it lies in the middle of a calm page in a thin frame, as in the old game: a ruler along the top and the left with a mark for each place, the garden's size above, and below the place the pointer is on. A single strip of paper holds everything else: what happened today, the commands, the cat's details and its code. Nothing else floats over the garden.

The working mockup is `.claude/redesign/mockups/c.html` on the owner's machine. It is git-ignored, so the values that matter are here.

```
 garden                                      Simit                 20:49
                                             ---------------------------
      house                                  Food ..........  ▮▮▮▮▯▯▯
                                             Play ..........  ▮▮▮▯▯▯▯
            cat   yarn                       ---------------------------
                                             20:28  Washed
                                             20:49  Chasing the yarn
                                             ---------------------------
                                             > type a word, or help
                                             Feed Play Build Cat Draw Send
                                             /\/\/\/\/\/\/\/\/\/\/\/\/\/
```

| | Value |
|---|---|
| Colours | paper `#fbfbf8`, ink `#1d1d1b`, soft ink `#5e5e58`, hairline `#d2d2ca`, red `#c23a2e` |
| Red is used for | the main action, the prompt sign and the current choice; nothing else |
| Type | Doto 900 at 24px for the cat's name and headings only; DM Mono 400 and 500 at 13px for everything else |
| Phone | strip at the bottom, 12px from each side, torn at the top; at least 130px of garden always shows above it |
| From 900px wide, and on a phone held sideways (from 640px wide, up to 500px high) | strip 284px wide, hanging from the top, 28px from the right edge, torn at the bottom |
| Lines | 1px dashed rules, 1px dotted leaders |
| Controls | 32 to 36px tall on phones, 24 to 26px with a mouse; the touch area grows to 44px where it doesn't overlap another |
| Motion | new lines feed in over 240ms in five steps; press 90ms; underline 150ms; none under reduced motion |
| Garden scale | whole multiples only: 32px tiles at home (about 12 across a phone), 48px on arrival and when zoomed. In the frame arrival is 32px too: larger looked bulky (the owner, 25 December 2026) |
| Frame, from 900px wide and 501px high | the whole garden if there is room, with tiles down to 24px where the screen can draw them; else a part of it, and the ruler moves along. In the middle of the page, or as near to it as the strip allows: 32px free at the left, 40px above and below, 24px before the strip. Page `#efebe2`, line 1px, 7px outside the garden |

### Words

Every command is a word. The common ones are always on the strip as buttons. All of them can be typed, and `help` prints the full list as words you can tap, so nothing requires a keyboard. Buttons and typed words run the same table.

| On the strip | |
|---|---|
| Feed, Play | puts a fish or a ball of yarn near the cat |
| Build | every piece of the garden, to place or to draw; `build pine` picks one directly |
| Cat | name, traits, habit, how close you are, gifts and the code; its family |
| Draw | colours, pattern, body parts, mark and accessory |
| Send | the code large, then Send link, Send picture, Make a clip, Copy link; on a computer the picture is saved |

| Typed, or tapped from `help` | |
|---|---|
| today, visitors, map | print that block; a visitor can be sent home, or forgotten for good |
| family, family luna | whom my cat takes after, and who takes after it; or a cat I know by its name |
| clip | the last moment as a short film |
| cats | the cats you own; tap one to let it out |
| call, stroke | the same as tapping the ground or the cat |
| zoom in, zoom out | |
| draw willow, colours | draws a piece of the garden; its colours |
| tidy | everything in the garden back in its place |
| save | the passport |
| bring | paste a cat link |
| worlds, grow, export, import | your gardens, growing another one like this, and files |
| pause, forget everything | the second asks first |
| about | what this is, where a cat lives, credits; also what is counted, once something is |
| welcome | the first screen, to read again |

An unknown word prints one line suggesting `help`.

### Pages of the strip

- **Arrival.** Who came, what the two cats do, then one button. For an owner: "Send yours back". For a newcomer, once the two have met, two sentences say who came and that the kitten can be theirs, and the button is "Make it your cat"; below it "What is this?", which opens the welcome, and "I already have a cat". No prompt and no words until then. An owner who opens the page again on the same day has the words at once.
- **Today.** Needs, what the cat may do next (desktop only), a chart of the day, the log.
- **Cat.** The code at 172px, then name, traits as seven-step bars and habit, all editable, then how close you are, its family, the gifts and Send. Pressing the code shows it at full size for a friend's camera.
- **Family.** One cat in the middle, with its name and the day it was born. Above it the two it takes after, below it all I know that take after it. Tap one and it stands in the middle. One of mine can be renamed and let out here. A parent I never met is "A cat you don't know". Nothing about families is stored: each cat carries the short ids of its parents.
- **Clip.** The film, playing by itself unless the system asks for less motion, then "Send clip", or "Save clip" on a computer.
- **Draw.** The cat at 14px per pixel, always grown. Beside it five tabs, one open at a time: Parts (tap a part of the cat, then choose what colours it), Colours, Pattern, Mark (6×6) and Wear. The cat in the garden changes as you draw. Undo goes back 50 steps.
- **Build.** Every piece of the garden, also the hut, the bowl and the animals, and the things that can lie in it, called what the garden calls them: a willow is no pine. A tap places one, a drag moves the view, Undo goes back 50 steps. The strip stays open while you do it. The list scrolls by itself. Pointing at a tile needs a finger or a mouse. At most 30 animals live in a garden.
- **Piece.** Opened from Build with "Draw it" or "New". Three tabs: Pixels (with up to 64 pictures that follow each other), Colours, and Use, where one question decides what a piece is: what does the cat do with it? A piece changes everywhere in this garden at once, and the page says so. A use is refused while a cat is in the way. What lies in the garden (fish, yarn, rock, stump, flowerpot) is the game's own and can't be drawn.
- **Grow.** Another garden like this one, with its pieces and colours and the amounts you choose. The open one never changes.

### A newcomer's start

Somebody who has never seen the game must understand three things before they decide anything: this is a cat of their own, it lives in a garden they can build, and it travels to friends. Nobody is asked to keep or send a cat they haven't made yet. (The owner's words, 25 December 2026: it wasn't clear what the application is, what "keep" means, or why "Send" came before they had worked on their cat.)

1. **Welcome.** Without a scan the garden comes first, with Kedi in it, and a moment later the paper, in the middle of the screen: "Postcards from Kedi", what a Kedi is and where yours lives, and three rows with a picture each: make your cat, give it a garden, send it to a friend. "Make your cat" is red, "I already have a cat" is quiet. After a scan nothing stands between the scan and the cats: the welcome waits behind "What is this?".
2. **Make your cat, 1 of 2.** Its name, "Surprise me" for a look by chance (after a scan it still takes after the visitor), and everything the Draw page has. The cat in the garden changes as they draw.
3. **Make your cat, 2 of 2.** Its habit and its five traits, with one sentence on what they do. "Let Kedi into the garden" ends it.
4. **First steps.** On the cat's first day, in the place of the needs: play with it, build its garden, send it to a friend, each with a line that explains it. With a visitor in the garden the third is "Send Kedi back". One that is done goes away; after the third, or the next day, the needs are there.

The cat is stored when "Make your cat" is pressed, so nothing is lost if the page closes; whoever comes back finds it in the garden, and Draw and Cat go on from there. The word "Keep" is only used for a second kitten.

The welcome and the two steps are the same strip of paper, moved: from 900px wide it is 460px wide and torn at both ends, and the framed garden lies beside it, the two together in the middle of the page. On a phone held sideways it lies in the middle over the garden, with the cat to its left, and else it stays at the bottom. The red button is always in sight, also where the rest has to scroll. While it lies there the prompt and the words are away, and Escape puts it back once the cat is somebody's.

### What gets printed

The log uses lines from the existing hand-written bank (`js/content/lines.js`). A behaviour with no line yet prints a short activity word such as "Washing". No sentence is ever invented to fill a gap. The owner writes lines for the new events (meetings, knocking, stealing, climbing, coming home) when they like; the game works without them.

When two cats share a name, the visitor is printed as "the other Kedi".

## 8. The cat's mind

The current decision model is kept: each possible action gets a score, the cat commits to one of the best three, and recent repeats score lower. It tested well. What surrounds it changes.

- **A list of cats.** Each cat owns its needs, feelings and timers. At most three share a garden: yours and two visitors.
- **Four needs:** food, play, rest, company. They set the cat's rhythm and never fall below a comfortable floor: two of the seven steps shown are always full. Hunger and thirst are shown together as Food. The world can meet all of them without the player.
- **Things advertise their uses.** One table says what each object offers, what need it fills, which traits raise or lower it, and its effect. A new object is one row. The effects are a closed list: fall, take, eaten.
- **It is an outdoor world.** No furniture: nothing that belongs in a house stands in a garden (the owner's rule, 24 December 2026).
- **Height.** A rock or a stump is one step up from the ground, and a cat steps up or down only straight ahead. A knocked-off thing lands on the nearest free tile, a tap puts it back, and everything is back the next morning.
- **Places attract or repel.** Beside water costs more to walk through, less for a curious cat. Cats visibly go around ponds.

**Things a cat uses at launch:** water, bowl, fish, home, hiding place, yarn, rock, and a flowerpot on a stump. **Build places:** water, pine, tree, flower, fish, yarn, rock, stump, flowerpot, and clear.

**Creatures stay.** Butterflies, crabs and the rest keep their rules, and cats still watch, chase or fear them. They react to the nearest cat.

### The first 30 seconds of a visit

A friend may never see more than this, so it is staged. The visitor is awake. How it walks in shows whether it is bold and lively. The trait furthest from the middle gets one clear act within 15 seconds, and the habit gets one within 30 if the garden allows it. After that the cat is free.

| Trait | A high number | A low number |
|---|---|---|
| Curious | inspects the newest thing | picks a spot and stays |
| Lively | dashes, pounces | stretches, rests |
| Bold | sits in the open, climbs | watches from beside a hiding place |
| Friendly | walks up tail up, rubs | sits with its back turned |
| Bossy | takes the best seat, pushes something off | waits its turn, steps aside |

### When two cats meet

How they feel about each other is worked out from their ids, their traits and how many times they have met. For the same meeting number, both phones get the same answer without a server. If two cats have met more often on one phone, that phone is further along in the same story. That is fine, and the count does not travel. The garden only supplies the props, so each player still sees a different scene.

There are eight outcomes: cuddle, play, chase, sit apart, ignore, hide and peek, theft, stand-off. A meeting lasts about 25 seconds: notice, approach, contact, scene, settle. Each meeting warms a pair, so every pair becomes friendly in the end, usually after two meetings and within twelve at most (ten was the most seen in simulation). One meeting counts per pair per day: scanned again on the same day, the same meeting plays once more and the count stays. A visit that is closed before its end doesn't count, and starts again when the page is opened. With two visitors one meets your cat at a time: the newest after a scan, the other when the page is opened again. Nobody is ignored at a first meeting; hide and peek takes its place. The roughest act is a single swat.

### No guilt

Bond only rises, by whole points, and each kind counts once a day: stroking, coming when called, feeding, playing, taking a gift. Five a day at most, so Friendly comes on the fourth day, Close on the ninth and Best friends on the fifteenth at the earliest. Being away costs nothing. When you return, the cat's state is worked out from the hour and how long you were gone. Missed wishes, fading bond and the moods Lonely and Bored are removed.

## 9. Coming back

On opening, the cat greets you, the log shows what happened while you were away, and at most one small surprise waits: a gift, something knocked over, or a visit from a cat you have met. Friends are stored as records, so an old friend can drop by with no network. There are no streaks and no counts of missed days.

A cat's day is worked out from the cat, the date and the hour alone, so the chart, the log of what happened while you were away and the surprise agree with each other, and nothing needs to be stored. The surprise needs four hours away; on about one day in six nothing waits. A friend who drops by is a real visit: the next meeting of the two is played, and it counts. A page that nobody looked at for 30 minutes starts anew when it is opened again.

## 10. Sending

**Send link** shares only the address, **Send picture** shares only the image, and **Copy link** sits beside them. They are separate because iPhone share sheets have been reported to drop the image when text goes with it. One line says what the code does: "Ask a friend to scan this. Kedi walks into their garden, and stays in yours too." Where file sharing is missing, the picture is downloaded.

The picture shows the latest good moment with the code, the name and the site's address printed below it. The code is at least 318px wide in a 1080px picture; measure with Vision before changing that.

**Make a clip** films the same moment: six seconds, four of them before its height, as an MP4 of 1080 × 1350 with the code below, up to about 1 MB and without sound. The garden keeps its last six seconds at 30 pictures a second, and nothing is encoded before somebody asks. The button is missing where a browser has no video encoder.

Chat previews always show one general image, because the cat never reaches the server: `card.png`, drawn by `tests/tools/card.mjs`.

## 11. Code and storage

```
index.html      the page
js/first.js     storage, link, garden, first frame; then loads the rest
js/ui/          strip, words, pages
js/sim/         the running garden: list of cats, things, animals, touch
js/render/      terrain layer, cats, camera, picture, clip
js/keep/        my cats, friends, families, gardens and their pieces, an old player's Kedi
js/mind/        a cat's needs, feelings and choices, its day, visits, uses table, meetings
js/travel/      record, link, look to pixels, mixed-segment QR
js/world/       the garden as a file and a map, its generator, every change to it
js/content/     starter gardens, Kedi, the lines
js/core/        small helpers, also the MP4 file
css/            the strip, its pages, the fonts
tests/          checks; tests/codes.html prints the codes of five test cats
```

- **The world format does not change.** The game ignores the cat fields inside a world and leaves them there.
- **Version 1 of the record is frozen** since 24 December 2026. Anything new in a record needs a new version, and version 1 must still be read.
- **There is no `/old/` and no `/next/`.** Neither address was ever public.
- Imports only go downwards: ui, then sim, render and keep, then mind and travel, then world, then content and core. Tests check this, the hand-written preload list, and that every file, every export and every line is used.

| Key | Holds |
|---|---|
| `kedi:me` | the cats I own and which one is out; for each, its record and its life on this device: needs, bond, gifts, last visit |
| `kedi:visits` | cats visiting today, and a newcomer's kitten not yet kept |
| `kedi:friends` | up to 100 cats I have met: record, first met, times met, last outcome. The oldest makes room, but never one that a cat of mine takes after |
| `kedi:gardens` | what the old world format doesn't know, by garden: the things lying in it and the cat's favourite spots |
| `garden-cat:*` | the gardens, as the old game wrote them. A garden is one of its worlds |

A garden that is only looked at stays byte for byte as it was; it is written when something is built. During the preview the new keys began with `next:`. What lies there moves to the final keys, unless something is there already.

One garden can be open in several tabs. A tab that hears that another one changed the garden says so, and saves nothing over it.

**Existing players.** On first opening, the Kedi of the active world becomes the player's own cat. It gets the highest bond and the sum of the gifts from all their worlds. It keeps the nature that player already knows: today's curious, playful and affectionate values become curious, lively and friendly, with bold and bossy in the middle. The player can change them. Someone who only had a look at the old game, with no gift, no fonder Kedi, no other look and no world of their own, gets a kitten like everyone else. Kedis in other worlds do not become separate cats. A redrawn Kedi gets the nearest look the new choices allow, and the strip says so once. The old drawing stays in the world file, and the export still contains it. Nothing old is deleted or renamed.

### What happened to the old game's features

| Stayed at launch | Came back in step 5 | Went |
|---|---|---|
| worlds, growing a new one, starter gardens, export and import | drawing world sprites, palettes and recipes | the QR maker for any text |
| day and night, creatures, gifts, favourite spots | | brush and feather (stroking and yarn do their work) |
| the postcard, as the picture you send | | the five-step guide |
| pause, forget everything | | drawing Kedi pixel by pixel |
| | | painting cat spots: a piece's use says where a cat naps or hides, and it finds favourite places of its own. Spots in old gardens keep working |

### Budgets

| | Limit | Old game | Step 1 | Step 2 | Step 3 | Step 4 | Step 5 | Step 6 | Step 7 |
|---|---|---|---|---|---|---|---|---|---|
| Cat on screen, slow 4G profile (1.6 Mbps, 150 ms, CPU slowed 4×) | 1.6 s | 1.93 s | 1.1 s | 1.2 s | 1.2 s | 1.3 s | 1.2 s | 1.2 s | 1.3 s |
| Files before the cat | 40 requests, 120 KB | 64, 205 KB | 36, 97 KB | 37, 104 KB | 40, 113 KB | 40, 119 KB | 39, 107 KB | 39, 110 KB | 39, 113 KB |
| One frame with three cats, CPU slowed 4× | 5 ms | 6.2 ms with one | 0.3 ms | 0.3 ms | 0.4 ms | 0.6 ms | 0.7 ms | 0.7 ms, with four | 0.6 ms, with four |
| One simulation step with three cats, CPU slowed 4× | 0.5 ms | 0.09 ms with one | 0.2 ms | 0.3 ms | 0.4 ms | 0.4 ms | 0.4 ms | 0.4 ms, with four | 0.5 ms, with four |
| The welcome on screen, slow 4G profile (from step 7) | 3 s | | | | | | | 2.3 s |
| From a tap on Send to its code, CPU slowed 4× | 200 ms | | | 80 ms | 75 ms | 75 ms | 80 ms | 80 ms | 80 ms |

Measured with `node tests/tools/load.mjs`. Terrain is drawn once to its own layer and redrawn only when it changes. The garden is drawn at one canvas pixel per drawn pixel and enlarged by the browser. Fonts load after the first frame.

### Page counts

GoatCounter through one image request, with no script and no cookies. Five events: arrived by QR, arrived by link, arrived without a cat, made a cat, sent a cat. The digits after `#` are never included. Counting is switched off (owner, 24 December 2026), and while it is, the game doesn't mention it. It starts when the owner puts an account's code into `js/count.js`; from then on the About page says what is counted.

## 12. Build order

Each step ends with something to open on a phone and judge. All seven steps are built (25 December 2026).

1. **A code becomes a living cat.** Five codes, five clearly different cats. Scan one: it is on screen in under three seconds and a kitten notices it. Contains the record, link, QR, body-part art, list of cats, first frame and the arrival strip.
2. **The loop closes.** Keep the kitten, name it, draw it, send it, see it on a second phone. The passport brings back a deleted cat.
3. **Meetings worth telling.** The eight outcomes, height, things to knock off and steal, the staged first 30 seconds, the picture.
4. **A place to come back to.** Greeting, surprises, friends dropping by, Build, old worlds brought over, page counts. **This is launch.**
5. **Your own world pieces.** Drawing world sprites and editing palettes in the new interface, on phones too. The old game is removed.
6. **Families and clips.** Kittens from two cats, the family page, a clip of the last moment.
7. **A newcomer's start.** The welcome, making the cat in two steps, the first steps in the garden, one line on Send, and a smaller garden on a computer.

**Tests on real phones, before the step that depends on them**

- Step 1: do an iPhone, a Pixel and a Samsung read the 41×41 and 45×45 codes, with the whole link intact?
- Step 1: where does a scan open when the site is on the iPhone home screen? Is a cat still there after reopening Instagram's browser?
- Step 3: five people watch 30-second clips and say what kind of cat it was. If they can't, the poses are fixed before anything else is built.
  Passed on 24 December 2026, on the owner's word; the answers per clip were not written down.
- Before going live, by the owner: draw a piece on an iPhone and on an Android phone, and use the colour chooser on both.
- Before going live, on a computer: the old game as it is live, then the new page at the same address in the same browser. Kedi, the gardens and their own pieces are there. A cat is brought over once, so it must be right the first time. Tried in Chrome on 25 December 2026 with a Kedi as it was and with two painted over: all as it should be. `tests/live-player.json` holds what the live game leaves in a browser, and the checks start from it.
- Step 6, by the owner: a clip from an iPhone and one from an Android phone, played on another phone. Passed on 25 December 2026, on the owner's word, before kittens were in it.
- Before going live, by the owner: the same with a kitten in the clip, the screen locked once while a clip is being made (it may say that it could not be made, and the next try must work), and a look at the kittens themselves (`shots/kittens.png`, from `node tests/tools/cats.mjs`).
- Right after going live, by the owner: the same in a browser that has really played the old game.
- Before printing anything: three phones, on paper at 3 cm and 5 cm.

**Automatic checks:** record round trip on random cats; at least 99.99% of single wrong digits rejected; one pinned link per version; meetings equal from both sides and matching a stored table of 20 pairs; every pair friendly within 12 meetings; no nap in a visitor's first two minutes; one migration test per starter world and one for a customised world; the budgets above; codes decoded with Vision.

## 13. Risks

1. **The player's cat isn't where the scan opens** (home-screen app, Instagram, cleared storage). It is easy to miss in testing and breaks the promise. The passport and "Bring it here" soften it; step 1 tests it.
2. **The cat may not read at this size.** Every measurement so far is a program telling cats apart, not a person. That is why step 3 starts with five people.
3. **The visit charms once and is flat the second time.** Step 3 exists to find out before more is built.
4. **Typed words may puzzle people.** Everything also works by tapping. If nobody types, the prompt can be removed without losing a feature.

## 14. Left to the builder

The 64 colours, the 24 coats, the 16 patterns and the accessories (shown to the owner before step 2 ends); the exact scores in the uses table; how the kitten's look is mixed; file names inside the folders; how the migration finds the nearest look.

Calls made by the designer, which the owner can change when approving this document:

- a first kitten takes after the visitor, and grows up after three days;
- a player can own several cats, with one out at a time;
- a visitor stays until the end of the day;
- the QR maker for any text, the brush and the feather are dropped;
- an existing player's Kedi keeps its nature;
- the old game stayed at `/old/` until step 5;
- the prompt understands English only.

And for step 7:

- everybody starts with the same white Kedi, but its nature is by chance, so no two are alike from the first minute;
- the passport is not offered before the first steps are over: one new idea at a time;
- the kind of garden is not part of the start, it stays under `worlds`.
