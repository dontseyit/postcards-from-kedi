// What two cats make of each other. A pure function of the two cats and the number of
// their meeting, so both phones get the same answer without a server. Only + - * / and integer hashing: every browser
// computes those alike. Changing anything here rewrites friendships that already exist.

const hash = (...numbers) => {
  let h = 0x811c9dc5;
  for (const n of numbers) for (let k = 0; k < 32; k += 8) { h ^= (n >>> k) & 255; h = Math.imul(h, 0x01000193); }
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
  return (h >>> 0) / 2 ** 32;
};

/** Warmer than this, they like each other. */
export const FRIENDLY = 0.05;

/**
 * @param {{id:number, traits:Record<string, number>}} one @param {{id:number, traits:Record<string, number>}} two in either order
 * @param {number} n which meeting of theirs it is, from 1
 * @returns {{warmth:number, outcome:string, lead:number, shyer:number}} lead and shyer are the id of one of them
 */
export function meet(one, two, n = 1) {
  const [a, b] = one.id < two.id ? [one, two] : [two, one], A = a.traits, B = b.traits, luck = (...salt) => hash(a.id, b.id, ...salt);
  const like = (A.friendly + B.friendly) / 14 - 0.36 - Math.max(0, (A.bossy + B.bossy) / 7 - 1) * 0.5 - Math.abs(A.lively - B.lively) / 7 * 0.25;
  const warmth = Math.max(-1, Math.min(1, like * 1.1 + (luck(0) - 0.5) * 0.5 + (n - 1) * 0.16 + (luck(n) - 0.5) * 0.24));
  const lively = (A.lively + B.lively) / 14, shy = Math.min(A.bold, B.bold), brave = Math.max(A.bold, B.bold);
  const lead = A.bossy === B.bossy ? (luck(7, 7) < 0.5 ? a : b) : A.bossy > B.bossy ? a : b, shyer = A.bold === B.bold ? (lead === a ? b : a) : A.bold < B.bold ? a : b;
  const outcome = warmth > 0.42 ? (lively > 0.55 ? 'play' : 'cuddle') : warmth > FRIENDLY ? (lively > 0.6 ? 'chase' : 'sit apart')
    : shy <= 1 && brave >= 3 ? 'hide and peek' : Math.max(A.bossy, B.bossy) >= 4 ? (luck(n, 3) < 0.55 ? 'theft' : 'stand-off')
    : n === 1 ? 'hide and peek' : 'ignore';   // nobody is ignored at a first meeting
  return { warmth, outcome, lead: lead.id, shyer: shyer.id };
}
