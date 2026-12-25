// The hand-written line bank: every sentence about a cat, by the situation it belongs to. Nothing here is generated;
// line() only picks a variant and fills its slots.
//
// Slots: {name} the cat's name · {creature} a creature's name, lower case · {thing} a tile's name, lower case ·
// {spot} a cat spot's name · {home} the home tile's name, lower case · {gift} a gift phrase (see GIFT_NAMES) ·
// {total} a number. A line for a meeting is meet.<outcome>, one for a thing in the garden use.<name>: none are written
// yet, and until then the strip says the plain word for it.

/** Gift kind → the phrase the lines use. */
export const GIFT_NAMES = { leaf: 'a leaf', feather: 'a feather', flower: 'a flower', pebble: 'a shiny pebble', stick: 'a little stick', shell: 'a snail shell' };

/** @type {Record<string, string[]>} */
export const LINES = {
  look: ['{name} is looking around.'],

  'go.wander': ['{name} is exploring.', "{name} wanders off to see what's around.", '{name} goes for a stroll.', '{name} trots off, tail up.'],
  'go.nap': ['{name} is sleepy and looks for a nap spot.'],
  'go.drink': ['{name} is thirsty and heads for the water.'],
  'go.eat': ['{name} is hungry and heads for the {thing}.'],
  'go.play': ['{name} spotted something to play with.'],
  'go.sit': ['{name} wanders over to the {thing}.'],
  'go.fav': ['{name} heads to a favorite spot.'],
  'go.favBy': ['{name} heads to a favorite spot by the {thing}.'],
  'go.fish': ["{name} creeps up to the water's edge."],
  'go.rub': ['{name} goes to rub its cheek on the {thing}.'],
  'go.come': ['{name} trots over to you.'],

  calm: ['{name} calms down.'],
  sit: ['{name} sits and watches the garden.', '{name} sits and listens.', '{name} blinks slowly.', '{name} gazes at nothing in particular.'],
  'sit.by': ['{name} sits by the {thing} and watches the garden.'],
  'sit.arrive': ['{name} settles down by the {thing}.'],
  loaf: ['{name} tucks its paws in and loafs.', '{name} settles into a cozy loaf.', '{name} sits like a little bread loaf.'],
  groom: ['{name} is washing a paw.', '{name} grooms its fur.', '{name} licks its chest, very thorough.'],
  zoomies: ['{name} has the zoomies!', '{name} suddenly races across the garden!'],
  'zoomies.end': ['{name} skids to a stop and pretends nothing happened.'],
  sniff: ['{name} sniffs around.', '{name} investigates a smell.', '{name} pokes its nose into the grass.'],
  watch: ['{name} watches the {creature}, tail twitching.', '{name} chatters at the {creature}.'],

  knead: ['{name} kneads the ground, purring.'],
  'nap.start': ['{name} curls up for a nap.'],
  'nap.startIn': ['{name} curls up for a nap in {spot}.'],
  'nap.startBy': ['{name} curls up for a nap by the {thing}.'],
  wake: ['{name} wakes up and stretches.'],

  drink: ['{name} is drinking.'],
  eat: ['{name} is eating.'],
  'eat.from': ['{name} is eating from the {thing}.'],

  play: ['{name} is batting at the {thing}.'],
  fish: ['{name} paws at the ripples in the water.'],
  'fish.miss': ['{name} misses the ripple and shakes a wet paw.', '{name} gives up on the water for now.'],
  rub: ['{name} rubs its cheek on the {thing}, marking it as its own.'],
  'fav.arrive': ['{name} settles into its favorite spot.'],
  'fav.arriveBy': ['{name} settles into its favorite spot by the {thing}.'],
  'come.arrive': ['{name} comes over and sits by you.'],
  'visit.arrive': ['{name} sits next to you and purrs.', '{name} winds around your hand.'],

  'chase.start': ['{name} is stalking the {creature}.'],
  pounce: ['{name} pounces at the {creature}. It gets away.', '{name} leaps at the {creature} and misses.', '{name} almost catches the {creature}.'],
  'chase.bored': ['{name} loses interest in the {creature}.'],
  'chase.unreachable': ['The {creature} is out of reach.'],

  pet: ['{name} purrs.', '{name} leans into your hand and purrs.', '{name} headbutts your hand.', "{name} blinks slowly at you. That's a cat kiss."],
  'pet.shy': ['{name} sniffs your hand, then steps back. Still a little shy.'],
  'pet.enough': ['{name} has had enough petting and walks off, tail swishing.'],
  'pet.asleep': ['{name} opens one eye and purrs.'],
  'pet.roll': ['{name} rolls over for a belly rub.'],

  'call.asleep': ["{name}'s ear twitches, but it keeps sleeping."],
  'call.ignore': ['{name} looks at you and stays put.', '{name} pretends not to hear you.'],
  'call.blocked': ["{name} can't get there."],

  'scary.spots': ['The {creature} spots {name} and creeps closer.'],
  'scary.gotAway': ['{name} got away. The {creature} goes back to its spot.'],
  'scary.freeze': ['The {creature} gives {name} a fright! {name} freezes.'],
  'scary.runHome': ['The {creature} gives {name} a fright! {name} runs home to the {home}.'],
  'scary.runHide': ['The {creature} gives {name} a fright! {name} runs off to hide.'],
  'scary.runAway': ['The {creature} gives {name} a fright! {name} runs away.'],
  'flee.hide': ['{name} hides, ears flat.'],
  'flee.hideIn': ['{name} hides in {spot}, ears flat.'],
  'flee.hideBy': ['{name} hides by the {thing}, ears flat.'],

  'gift.leave': ['{name} leaves {gift} here for you.'],
  'gift.kept': ["You keep {gift} from {name}. That's {total} gifts so far."],
  'gift.keptFirst': ["You keep {gift} from {name}. That's 1 gift so far."],
};

/* the words for a slot that has nothing to say */
const DEFAULTS = { 'go.eat': { thing: 'food' }, 'go.sit': { thing: 'shade' }, 'go.rub': { thing: 'tree' }, play: { thing: 'grass' }, rub: { thing: 'tree' } };

/**
 * One line for a situation, with its slots filled. Unknown keys give ''. Empty slots take the key's default
 * (see DEFAULTS above), else ''.
 * @param {string} key e.g. 'go.wander'
 * @param {Record<string, string|number>} [vars] e.g. {name: 'Kedi', creature: 'butterfly'}
 * @param {() => number} [rnd=Math.random] picks among variants
 * @returns {string}
 */
export function line(key, vars = {}, rnd = Math.random) {
  const list = LINES[key];
  if (!list) return '';
  const text = list[Math.floor(rnd() * list.length) % list.length];
  const fill = (k) => (vars[k] != null && vars[k] !== '' ? vars[k] : DEFAULTS[key]?.[k] ?? '');
  return text.replace(/\{(\w+)\}/g, (_, k) => String(fill(k)));
}
