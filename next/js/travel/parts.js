// Which body part each pixel of the cat belongs to, for every frame: those of content/catlib.js, and the poses drawn here
// that it lacks. This is what lets a record colour a tail or draw a mark in every pose. If a frame is ever redrawn, its
// map must follow; a test compares the two.
//
// L R ears, f face, z muzzle, c chest or belly, b back, s flank, g legs, p paws, t tail, y eyes. A dot is empty or outline.

import { KEDI } from '../../../js/content/catlib.js';

const map = (text) => text.trim().split(/\s+/);
/** A drawing or a map with some rows replaced: an idle frame moves only a tail, an eyelid or a paw. */
const but = (base, rows) => base.map((r, y) => rows[y] || r);

const SIT = map(`
................ .......L......R. .......LL....RR. .......ffffffff.
.......ffffffff. .......ffyffyff. ..tt...ffzzzzff. .tt.....fzzzzf..
.t......bbccc... .t.....bbbccc... .t....bbssccc... .tt..bbsssccc...
..t.bbssssccc... ..tbssgggg.gg... ...ppggggg.pp... ................`);
const GROOM = map(`
................ .......L......R. .......LL....RR. .......ffffffff.
.......ffffffff. .......fyyffyyf. ..tt...ffzzzzff. .tt.....fzzzzf..
.t......bbc.pp.. .t.....bbbc.g... .t....bbssc.g... .tt..bbsssccc...
..t.bbssssccc... ..tbssgggg...... ...ppggggg...... ................`);
const WALK = map(`
................ .......L......R. .tt....LL....RR. .tt....ffffffff.
..t....ffffffff. ..t....ffyffyff. ..tt...ffzzzzff. ...bbbbbfzzzzf..
...bbbbsssccc... ...ssssssscc.... ....ggsssggg.... ....gg...gg.....
....gg...gg..... ....gg...gg..... ....pp...pp..... ................`);
const SLEEP = map(`
................ ................ ................ ................
................ ................ ................ ..........L..R..
....bbbb..fffff. ..bbbbbbbfffffff .sbbbbbbsfffffff .ssssssssyyfyyf.
.ssssssssfzzzff. .tssssssgfzzzf.. ..tttttttpppp... ................`);
const LOAF = map(`
................ ................ ................ .......L......R.
.......LL....RR. .......ffffffff. ...bbb.ffffffff. ..bbbbbffyffyff.
.sbbbbbffzzzzff. .ssbbbbffzzzzff. .ssssssssccccss. .ssssssssccccss.
.ssssssssccccss. .tttttsssggggss. ..tttttgggpppp.. ................`);
const CROUCH = map(`
................ ................ ................ ................
................ ................ .......L......R. .......LL....RR.
.......ffffffff. ...bbbbffffffff. .tbbbbbffyffyff. ..sssbbffzzzzff.
..sssssfffzzzf.. ..gggsssccggg... ..pp.pp..pp.pp.. ................`);
const ROLL = map(`
................ ................ ................ ................
................ ...pp....pp..... ...gg....gg..... ...gg....gg.....
..gccccccccff... .ggccccccccffff. tggscccccffzzzf. t.sssssssffyfyf.
.t.bbbbbbffffff. ..........L..R.. ................ ................`);

const WALK0 = map(`
................ ................ .......L......R. .tt....LL....RR.
.tt....ffffffff. ..t....ffffffff. ..t....ffyffyff. ..tt...ffzzzzff.
...bbbbbfzzzzf.. ...bbbbsssccc... ...ssssssscc.... ....ggsssggg....
...g.g..g.g..... ..g..g..g..g.... ..p..p..p..p.... ................`);
const PUFF = map(`
................ .t.t...b.b.b.... ..tt..bbbbbbb... .ttt.bbbbbbbbb..
..ttbbbbbbbbbbb. .ttbbbb...LR.... ..ssss.ffffffff. ...sss.ffffffff.
...sss.ffyffyff. ...sss.ffyffyff. ...sss.ffzzzzff. ...gg.c.fzzzzf..
...gg..gg....... ...gg...gg...... ...pp...pp...... ................`);

/* ---------- drawings ---------- */

const PUFFED = map(`
.e.e..e.e.e..... ewewe.ewewewe... .ewweewwwwwwwe.. ewwwewwwwwwwwwe.
.ewwwwwwwwwwwwwe ewwwwwweeewweeee .ewwwwewmmmmmmwe ..ewwwewwwwwwwwe
..ewwwewwewwewwe ..ewwwewwewwewwe ..ewwwewwhmmhwwe ..ewmewewhhhhwe.
..ewmeewmeeeee.. ..ewme.ewme..... ..ehme.ehme..... ...ee...ee......`);
const [STEP0, STEP] = KEDI.poses.walk;                 // its other two steps are the same drawing
const LOW = but(STEP, {
  1: '......ewe....ewe', 2: '......ewmeeeemwe', 3: '......ewwwmmwwwe', 4: '......ewwwwwwwwe', 5: '......ewwewwewwe', 7: '..eewwwwwhhhhwe.',
  8: '.ewwwwwwwwhhwe..', 9: 'ewewwwwwwwwwe...', 10: 'eweewwwwwwwwe...', 11: 'eweewmeeemwe....', 12: 'eheewme.emwe....', 13: '.e.ewme.emwe....',
});
const HIGH = but(STEP, {
  0: '.eee...e......e.', 1: 'ehhe..ewe....ewe', 2: 'ehee..ewmeeeemwe', 3: 'ewe...ewwwmmwwwe', 4: 'ewe...ewwwwwwwwe', 5: 'ewe...ewwewwewwe', 6: 'ewweeeewwhmmhwwe',
});
/**
 * Pose → its frames, in the drawing keys of catlib.js. They go before those of the library. Its walk has the tail up,
 * which between cats means "I come as a friend"; so here an ordinary walk keeps the tail low.
 */
export const POSES = {
  walk: [but(STEP0, {
    2: '......ewe....ewe', 3: '......ewmeeeemwe', 4: '......ewwwmmwwwe', 5: '......ewwwwwwwwe', 6: '......ewwewwewwe', 8: '..eewwwwwhhhhwe.',
    9: '.ewwwwwwwwhhwe..', 10: 'ewewwwwwwwwwe...', 11: 'eweewwwwwwwwe...', 12: 'ewewemeemewe....', 13: 'eheeemeemeewe...',
  }), LOW, LOW],
  tailup: [but(STEP0, {
    1: '.eee...e......e.', 2: 'ehhe..ewe....ewe', 3: 'ehee..ewmeeeemwe', 4: 'ewe...ewwwmmwwwe', 5: 'ewe...ewwwwwwwwe', 6: 'ewe...ewwewwewwe', 7: 'ewweeeewwhmmhwwe',
  }), HIGH, HIGH],
  puff: [PUFFED, but(PUFFED, { 0: 'e.e..e.e.e.e....', 1: 'wewe.ewewewewe..' })],   // the hairs tremble
  swat: [map(`
    .......e......e. ......ewe....ewe ......ewmeeeemwe ......ewwwmmwwwe
    ......ewwwwwwwwe ..ee..ewwewwewwe .ehhe.ewwhmmhwwe ewhe...ewhhhhwee
    ewe....ewwhheehh ewe...ewwwhwwwhh ewe..ewwwwhheeee ewweewwwwwhhwe..
    .ewewwwwwwhhwe.. .ewwwwwwwmeee... ..ehhwwwwme..... ...eeeeeee......`)],
};

/* ---------- maps ---------- */

const LOW_MAP = but(WALK, {
  2: '.......LL....RR.', 3: '.......ffffffff.', 4: '.......ffffffff.', 5: '.......ffyffyff.', 7: '....bbbbfzzzzf..', 8: '..ttbbbsssccc...',
  9: '.t.tsssssscc....', 10: '.t..ggsssggg....', 11: '.t..gg...gg.....', 12: '.t..gg...gg.....',
});
const HIGH_MAP = but(WALK, {
  1: '.tt....L......R.', 2: '.t.....LL....RR.', 3: '.t.....ffffffff.', 4: '.t.....ffffffff.', 5: '.t.....ffyffyff.', 6: '.tt....ffzzzzff.',
});

/** Frame name → 16 rows. A number after a held pose is its idle drawing, after walk and tailup its step. */
export const MAPS = {
  sit: SIT,
  sit1: but(SIT, { 5: '.t.....ffyffyff.', 6: '.t.....ffzzzzff.', 7: '.t......fzzzzf..' }),
  sit2: but(SIT, { 5: '.......fyyffyyf.' }),
  walk0: but(WALK0, {
    3: '.......LL....RR.', 4: '.......ffffffff.', 5: '.......ffffffff.', 6: '.......ffyffyff.', 8: '....bbbbfzzzzf..', 9: '..ttbbbsssccc...',
    10: '.t.tsssssscc....', 11: '.t..ggsssggg....', 12: '.t.g.g..g.g.....', 13: '.t...g..g..g....',
  }),
  walk1: LOW_MAP, walk2: LOW_MAP,
  tailup0: but(WALK0, {
    2: '.tt....L......R.', 3: '.t.....LL....RR.', 4: '.t.....ffffffff.', 5: '.t.....ffffffff.', 6: '.t.....ffyffyff.', 7: '.tt....ffzzzzff.',
  }),
  tailup1: HIGH_MAP, tailup2: HIGH_MAP,
  puff: PUFF, puff1: but(PUFF, { 1: 't.t...b.b.b.b...' }),
  swat: but(SIT, { 8: '.t......bbcc..pp', 9: '.t.....bbbcgggpp', 10: '.t....bbsscc....', 13: '..tbssgggg......', 14: '...ppggggg......' }),
  sleep: SLEEP,
  sleep1: but(SLEEP, { 7: '....bbb...L..R..', 8: '...bbbbb..fffff.' }),
  groom: GROOM,
  groom1: but(GROOM, { 8: '.t......bbccc...', 9: '.t.....bbbc.pp..' }),
  stretch: map(`
................ .t.............. .t.............. .t..............
.tt............. ..tbb........... ..bbbb.......... ..bbbb.L......R.
..sbbbbLL....RR. ..sssbbffffffff. ..ggsssffffffff. ..gg..sffyffyff.
..gg...ffzzzzff. ..gg...ffzzzzf.. .ppp..gggggggpp. ................`),
  loaf: LOAF,
  loaf1: but(LOAF, { 7: '..bbbbbfyyffyyf.' }),
  crouch: CROUCH,
  crouch1: but(CROUCH, { 8: '...bbb.ffffffff.', 9: '.t.bbbbffffffff.', 10: '.tbbbbbffyffyff.' }),
  pounce: map(`
................ .......L......R. .......LL....RR. .......ffffffff.
.t.....ffffffff. .tt....ffyffyff. ..tt..bffzzzzff. ...bbbbfffzzzf..
..bbsssscccgpp.. .ggsssssccg.pp.. .gg..ssgg....... .pp.............
................ ................ ................ ................`),
  roll: ROLL,
  roll1: but(ROLL, { 4: '....p.....p.....', 5: '...gg....gg.....' }),
};

/** A kitten: rows and columns left out of the grown cat, drawing and map alike, so the head keeps its size. By pose. */
export const CUT = {
  sit: [[9, 10, 11], []], groom: [[8, 10, 11], []], walk: [[10, 11, 13], [4, 7]], sleep: [[10], [3, 4, 5]], loaf: [[10, 11, 12], [3, 4]],
  crouch: [[12], [3, 4]], pounce: [[8, 9], [4]], roll: [[9], [5, 6]], stretch: [[9, 10], [4, 5]],
  tailup: [[10, 11, 13], [4, 7]], puff: [[3, 4, 13], [3, 4]], swat: [[10, 11, 12], []],
};
