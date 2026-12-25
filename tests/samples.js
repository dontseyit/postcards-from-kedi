// The five test cats: used by the tests, the page with the codes, and the checks on real phones. Their links are pinned.

const PLAIN = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const HEART = '010010' + '111111' + '111111' + '011110' + '001100' + '000000';
const STAR = '001100' + '001100' + '111111' + '011110' + '011110' + '110011';

/** @type {import('../js/travel/record.js').Cat[]} */
export const SAMPLES = [
  { id: 0x1a2b3c4d, born: 300, rev: 0, name: 'Kedi', coat: 15, markings: 14, light: 7, outline: 1, pattern: 0, parts: PLAIN, accessory: 0, accessoryColour: 0,
    traits: { curious: 6, lively: 5, bold: 4, friendly: 4, bossy: 2 }, habit: 0, style: 0, mark: null, parents: null },
  { id: 0x2b7e1516, born: 212, rev: 3, name: 'Boncuk', coat: 15, markings: 28, light: 7, outline: 17, pattern: 4, parts: [0, 0, 0, 0, 0, 0, 0, 0, 0, 2], accessory: 1, accessoryColour: 58,
    traits: { curious: 3, lively: 2, bold: 7, friendly: 5, bossy: 7 }, habit: 1, style: 2, mark: null, parents: null },
  { id: 0x5ca1ab1e, born: 154, rev: 1, name: 'Duman', coat: 12, markings: 11, light: 14, outline: 9, pattern: 3, parts: PLAIN, accessory: 0, accessoryColour: 0,
    traits: { curious: 5, lively: 1, bold: 0, friendly: 2, bossy: 1 }, habit: 4, style: 1, mark: null, parents: null },
  { id: 0xc0ffee11, born: 90, rev: 7, name: 'Zeytin', coat: 9, markings: 8, light: 15, outline: 0, pattern: 2, parts: PLAIN, accessory: 2, accessoryColour: 42,
    traits: { curious: 2, lively: 7, bold: 6, friendly: 3, bossy: 4 }, habit: 6, style: 0, mark: { pixels: HEART, colour: 2, place: 0 }, parents: null },
  { id: 0xf00dcafe, born: 355, rev: 0, name: 'Şeker', coat: 37, markings: 28, light: 7, outline: 26, pattern: 5, parts: PLAIN, accessory: 0, accessoryColour: 0,
    traits: { curious: 4, lively: 6, bold: 1, friendly: 7, bossy: 0 }, habit: 3, style: 2, mark: { pixels: STAR, colour: 1, place: 0 }, parents: [0x2b3c4d, 0x7e1516] },
];
