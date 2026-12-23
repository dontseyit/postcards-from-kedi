// Which body part each pixel of the cat belongs to, for every frame in content/catlib.js. This is what lets a record
// colour a tail or draw a mark in every pose. If a frame is ever redrawn, its map must follow; a test compares the two.
//
// L R ears, f face, z muzzle, c chest or belly, b back, s flank, g legs, p paws, t tail, y eyes. A dot is empty or outline.

const map = (text) => text.trim().split(/\s+/);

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

/** A map with some rows replaced: an idle frame moves only a tail, an eyelid or a paw. */
const but = (base, rows) => base.map((r, y) => rows[y] || r);

/** Frame name → 16 rows. A number after a held pose is its idle drawing (KEDI.idle[pose].draw), after walk its step. */
export const MAPS = {
  sit: SIT,
  sit1: but(SIT, { 5: '.t.....ffyffyff.', 6: '.t.....ffzzzzff.', 7: '.t......fzzzzf..' }),
  sit2: but(SIT, { 5: '.......fyyffyyf.' }),
  walk0: map(`
................ ................ .......L......R. .tt....LL....RR.
.tt....ffffffff. ..t....ffffffff. ..t....ffyffyff. ..tt...ffzzzzff.
...bbbbbfzzzzf.. ...bbbbsssccc... ...ssssssscc.... ....ggsssggg....
...g.g..g.g..... ..g..g..g..g.... ..p..p..p..p.... ................`),
  walk1: WALK, walk2: WALK,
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
};
