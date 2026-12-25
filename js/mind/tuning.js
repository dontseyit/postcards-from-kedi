// Every number the cat simulation uses, in seconds and per-minute rates.

/** Fixed simulation step, seconds. */
export const STEP = 0.1;
/** Longest stretch of time one update() may simulate (tab-switch spikes are dropped beyond it). */
export const MAX_FRAME = 0.5;
/** Creatures and changing poses advance on this beat. */
export const BEAT = 0.4;

export const NEED_KEYS = ['energy', 'hunger', 'thirst', 'fun', 'love'];

/** Need drift, per minute: hunger 0→75 in ~20 min, thirst 0→75 in ~12 min, awake 6–10 min, nap 2–4 min, fun 70→25 in
 *  ~5 min of drain (~10 idle min with its own pastimes), love 65→25 in ~10 min. */
export const RATE = {
  hunger: 3.75,          // per min, while the world has food
  thirst: 6.25,          // per min, while the world has water
  energyIdle: 5,         // per min awake and still, × (0.85 + lazy × 0.3)
  energyWalk: 9,         // per min while walking a route
  energyPlay: 14,        // per min while playing (chase, toy, fish, zoomies)
  energyNap: 15,         // per min gained while asleep (a nap from ~55 lasts ~3 min)
  napNight: 0.55,        // nap gain multiplier at night: night sleep is long
  energyLoaf: 6.5,       // per min gained while loafing (net +1.5 over idle drain)
  nightDrain: 1.5,       // energy drain multiplier at night
  fun: 8,                // per min awake, × (0.7 + playful × 0.6)
  funAsleep: 1.3,        // per min asleep
  love: 3.7,             // per min awake, × (0.6 + affectionate × 0.8)
  loveAsleep: 1.6,       // per min asleep
};

/** Need gains from activities, per second or per event. */
export const GAIN = {
  wanderTile: 0.02,      // fun per tile walked while wandering (pastimes only slow boredom; play with you cures it)
  zoomies: 0.2,          // fun per second dashing
  toy: 0.1,              // fun per second batting a toy plant
  fish: 0.06,            // fun per second fishing
  watch: 0.04,           // fun per second watching a creature
  creaturePounce: 0.4,   // fun for pouncing at a creature
  drink: 25,             // thirst drop per second drinking
  eat: 12,               // hunger drop per second eating
};

/** Lines at which a need interrupts whatever the cat is doing. */
export const URGENT = { thirst: 82, hunger: 82, energyBase: 20, energyLazy: 16 };

/** Bond levels: start of each level and its label. */
export const BOND = [{ at: 0, label: 'Shy' }, { at: 20, label: 'Friendly' }, { at: 45, label: 'Close' }, { at: 75, label: 'Best friends' }];
/** Call success per bond level, × (0.7 + affectionate × 0.5). */
export const CALL_ODDS = [0.3, 0.6, 0.85, 0.95];

/** Catching up with the time away. */
export const AWAY = {
  cap: 8 * 3600,         // seconds of needs catch-up at most
  chunk: 60,             // coarse step, seconds
  slow: 0.25,            // fun and love fall at this share of the awake rate
  greetAfter: 600,       // seconds away before a greeting
  eatAbove: 75,          // hunger at which it eats while away
  drinkAbove: 75,        // thirst at which it drinks while away
  sleepBelow: 35,        // energy at which it sleeps while away (night: nightSleepBelow)
  nightSleepBelow: 80,
};

/** How the brain chooses. */
export const BRAIN = {
  inertia: 1.25,         // the current behaviour's score is multiplied by this
  margin: 0.2,           // a rival must beat the current (held) score by this much to take over
  minCommit: 3,          // seconds before a non-urgent rival may take over
  urgent: 10,            // scores at or above this interrupt at once
  temperature: 0.15,     // softmax among the top three
  memory: 6,             // behaviours remembered
  variety: 60,           // seconds during which a repeat scores lower
  repeat: 0.5,           // score multiplier for a recent repeat
  retry: 5,              // seconds a behaviour that failed or could not start is left alone
};

/** Gaits, tiles per second. */
export const GAIT = { sneak: 1.2, walk: 2.2, trot: 3.4, dash: 6 };
export const EASE = 0.25;                // seconds to reach full speed, and to stop
export const STRIDE = 0.25;              // tiles per walk step
export const BODY_R = 0.3;               // half-width of the cat's body for line-of-sight checks
export const PAUSE = { min: 0.5, max: 1.5, perSec: 0.15 };  // curious pauses while wandering: chance per second × curious

/** Your hand. */
export const TOUCH = {
  near: 0.95,            // a tap within this many tiles of the cat's centre lands on it
  shyPat: 0.35,          // shy cats accept a pat with this + affectionate × 0.5
};

/** Feelings: how fast they fade, where arousal rests, and what pushes them. */
export const EMOTION = {
  arousalHalfLife: 20,   // seconds
  fearHalfLife: 8,
  arousalBase: { night: 0.1, dawn: 0.35, day: 0.2, dusk: 0.35 },
  push: { fright: { arousal: 0.6, fear: 1 }, play: { arousal: 0.15 } },
};

/** How long the marks above a cat stay, seconds. */
export const MARK = { heart: 2.2, fright: 2.6 };

/** Creatures: the scary ones (tiles and seconds), and how the others move. */
export const SCARY = { sees: 5, loses: 7, wary: 90, watch: 14, homeBeats: 8, stuck: 8 };
export const CREATURE = {
  flyOdds: 0.55, hopEvery: 3, hopOdds: 0.5, walkEvery: 2, walkOdds: 0.45,
  habitat: 2,            // tiles from its habitat it roams freely
  speed: { fly: 3, hop: 6, walk: 2.5 },  // tiles per second between cells (drawing only)
};

/** Behaviour timings, seconds; a pair is the shortest and the longest. */
export const TIME = {
  drinkMax: 6, eatMax: 10, knead: 1.6, stretch: 1.2, groom: [2.4, 4], loaf: [8, 20], sit: [2, 6],
  sitBy: [3.2, 7], rub: 1.6, toy: 2.8, fish: [3.2, 5.2], watch: [2.4, 4.4], sniffShort: 1.2,
  scared: 10, calm: 1.2, chaseGiveUp: 5.6, chaseRepath: 0.4, pounce: 1.2, zoomiesStop: 1.6, wanderEnd: [0.4, 1.6], napMax: 600,
};

/** Distances, tiles (steps on foot unless noted). */
export const RANGE = {
  wanderMin: 3, wanderMax: 8, wanderCurious: 8, creature: 6, toy: 12, shore: 10, hide: 10, fav: 25, zoomies: [8, 16], crouchAt: 3,
};

/** What the time of day does to scores. */
export const DAY = {
  napNight: 1.5,         // nap score × at night
  playDawnDusk: 1.6,     // play and zoomies score × at dawn and dusk
};
