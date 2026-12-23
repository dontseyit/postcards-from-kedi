// What a cat can be made of. A record holds only positions in these lists, and printed codes last for years, so once
// version 1 is frozen (when step 2 is accepted) a list can only be added to: never reorder, change or remove an entry.

/** 64 colours, eight to a row: warm grey, cool grey, brown, ginger, cream, red and gold, green, blue. */
export const COLOURS = `1d1a1a 3d3333 5c5350 7d736f a09791 c2bab3 e0dad3 ffffff
17191b 2f3236 43464a 5f696f 8d979c b4bec1 c9cfc6 f1f6f0
2a1c17 3f2a22 5e4638 7a5a44 9a7556 b8946f d4b591 ecd9bd
5a2a16 8a3f1f b45a2c cf7434 e8954a f0b06f f6cf9f f6ead4
6b4f4e 9d807e c3a79c dbc9b4 fcecd1 fff6e2 f2c9bd e39f96
6e1f1c 9c362c c23a2e d9604c e9c94a f2dd86 b98a1e 7d5c14
1f3329 2f4f3b 4d7a5d 7ba77f b1cfa0 8aa04a 5d6e2e dfe5d6
16283a 243d5c 3f6488 5c8fb8 9cc3d9 d3e6ee 2f6f73 70b0ab`.split(/\s+/).map((h) => '#' + h);

export const PATTERNS = ['plain', 'solid', 'tuxedo', 'tabby', 'patches', 'points', 'saddle', 'spots',
  'socks', 'two-tone', 'van', 'mask', 'half', 'tortie', 'marble', 'snow'];
/** Body parts, in the order of cat.parts. Each is 0 (follows the pattern), 1 coat, 2 markings or 3 light. */
export const PARTS = ['leftEar', 'rightEar', 'face', 'muzzle', 'chest', 'back', 'flank', 'legs', 'paws', 'tail'];
export const ACCESSORIES = ['none', 'collar', 'scarf', 'bandana', 'cape', 'jumper', 'boots', 'backpack',
  'glasses', 'flower', 'beanie', 'crown', 'party hat', 'top hat', 'bow', 'sprout'];
export const TRAITS = ['curious', 'lively', 'bold', 'friendly', 'bossy'];
export const HABITS = ['Pushes things off', 'Takes the highest seat', 'Brings gifts', 'Follows people', 'Sleeps in odd places', 'Goes fishing', 'Dashes in the evening', 'Stares at one spot'];
/** Garden styles: a starter world each, and the look of the code. */
export const STYLES = ['Garden', 'Bog', 'Shore'];

/** Coats a new kitten can have, with the patterns that suit each. Not part of the record: these may change. */
export const COATS = [
  ['White', 15, 14, 7, 1, [0, 1]], ['Cream', 35, 34, 36, 33, [0, 3, 6]], ['Ginger', 28, 26, 31, 17, [0, 3]], ['Black', 10, 9, 13, 8, [1, 2]],
  ['Tuxedo', 9, 8, 15, 0, [2]], ['Grey', 12, 11, 14, 9, [0, 3, 6]], ['Blue grey', 11, 10, 13, 8, [1, 2]], ['Brown tabby', 21, 18, 23, 16, [3, 7]],
  ['Chocolate', 19, 18, 22, 16, [1, 2]], ['Seal point', 23, 18, 37, 17, [5]], ['Blue point', 15, 11, 7, 10, [5]], ['Flame point', 37, 28, 7, 26, [5]],
  ['Calico', 15, 28, 7, 17, [4]], ['Black and white', 15, 9, 7, 8, [4, 6]], ['Tortie', 18, 27, 28, 16, [4]], ['Cinnamon', 27, 25, 30, 24, [0, 3, 7]],
  ['Apricot', 30, 28, 37, 25, [0, 3, 4]], ['Sand', 22, 20, 36, 18, [0, 7]], ['Silver tabby', 14, 11, 7, 9, [3, 7]], ['Smoke', 3, 2, 5, 0, [0, 6]],
  ['Fawn', 34, 19, 37, 18, [0, 6]], ['Gold', 29, 46, 36, 24, [3, 7]], ['Mocha and cream', 23, 19, 37, 17, [4, 6]], ['Ash', 5, 3, 7, 1, [0, 3, 4]],
].map(([name, coat, markings, light, outline, patterns]) => ({ name, coat, markings, light, outline, patterns }));
