# Postcards from Kedi

Scan my code, and my cat visits your world.

A browser game about a pixel cat that lives on your device and travels by QR code. A friend scans your code, and your cat walks into their garden. It meets their cat, or leaves them a kitten of their own to name, draw and send back. How the two get on depends on who they are, and they remember each other.

Play it at https://postcardsfromkedi.com

<img width="600" alt="Two pixel cats meet in front of a small hut. Below them: Postcards from Kedi. Scan my code, and my cat visits your world." src="card.png">

There are no accounts and no server. A cat's look, name and nature fit into its link, about 60 digits long. Cats and gardens are kept in your browser; a passport, a picture with a code, brings a cat back.

The old game, with its drawing tools for worlds, is still at https://postcardsfromkedi.com/old/ and uses the same gardens.

## Run it locally

Plain HTML, CSS and JavaScript modules, with no build step and no dependencies. Browsers only load modules over http, so serve the folder:

```sh
node tests/tools/serve.mjs
```

It prints an address for this computer and for phones on the same Wi-Fi. Sharing and copying need https: add `--https`, and accept the warning once. Any other static server works too, for example `python3 -m http.server`.

## Tests

```sh
node tests/run.mjs              # the rules, without a browser
node tests/tools/page.mjs       # the page in a real Chrome
node tests/tools/loop.mjs       # keep, draw, send and visit, between two phones
node tests/tools/codes.mjs      # every code, read by the Mac's own reader
node tests/tools/load.mjs       # how soon the cat is there on a slow phone; run it alone
```

The first needs only Node. The others need a Chrome: Playwright's, or the one `$CHROME` points to. `codes.mjs` needs a Mac.

## Code map

- `index.html`: the page, with the list of modules it loads first.
- `next/js/first.js`: reads the link, puts the cats in the garden, draws the first frame, then loads the rest.
- `next/js/travel/`: a cat as digits, links and QR codes, and what a cat looks like. **Version 1 of these digits is frozen:** codes are printed and sent.
- `next/js/mind/`: how a cat spends its day, visits, meets others and uses things.
- `next/js/sim/`: the garden running. `next/js/render/`: drawing it. `next/js/keep/`: what the browser remembers.
- `next/js/ui/`: the strip of paper with its words and pages.
- `js/`, `css/`, `old/`: the old game. The new one uses its world format, starter gardens and some of the cat's behaviour.

Imports go down only, in this order: `first.js`, `ui`, then `sim`, `render` and `keep`, then `mind` and `travel`, then `js/`. A test checks it.

The design is in [docs/superpowers/specs/2026-12-23-travelling-cats-design.md](docs/superpowers/specs/2026-12-23-travelling-cats-design.md).

## Licence

GPL-3.0. See [LICENSE](LICENSE).

## Credits

- Palettes from [Lospec](https://lospec.com/palette-list): "Lost Century" by SurrealEmber, "EPHEMERA" by K C and "Japanese Woodblock" by Polyducks.
- Fonts: [DM Mono](https://github.com/googlefonts/dm-mono) and [Doto](https://fonts.google.com/specimen/Doto), and in the old game [Urbanist](https://github.com/coreyhu/Urbanist), all under the SIL Open Font License (`fonts/OFL-*.txt`).

<!-- Ko-fi badge -->
<a href="https://ko-fi.com/dontseyit">
  <img src="https://img.shields.io/badge/ko--fi%20-Buy%20me%20a%20pretzel-ff5e5b?logo=ko-fi&logoColor=white" alt="Ko-fi">
</a>
