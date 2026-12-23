// The three starter worlds as world files (format "garden-cat" version 2): Kedi's garden, Misty bog, Ukiyo-e shore.
// Data only. Each map is exactly what the generator grows from the world's recipe and seed.
// Palettes from Lospec: "Lost Century" by SurrealEmber, "EPHEMERA" by K C, "Japanese Woodblock" by Polyducks.

/** The homes as first drawn, 8×8: a world whose home is still exactly one of these gets that starter's 2×2 hut. */
export const HOMES_8 = [
  { world: 0, id: "house", rows: ["...rr...","..rrrr..",".rrrrrr.","rrrrrrrr",".yyyyyy.",".yy..yy.",".yy..yy.",".yy..yy."] },
  { world: 1, id: "hut", rows: ["...GG...","..GgGG..",".GgGGgG.","GGGGGGGG",".oooooo.",".oyonoo.",".n.nn.n.",".n....n."] },
  { world: 2, id: "hut", rows: ["...pp...","..pppp..",".pppppp.","GGGGGGGG",".nnnnnn.",".nrrrrn.",".nr.rrn.",".nnnnnn."] },
];

export default [
  {
    "format": "garden-cat",
    "version": 2,
    "meta": {"name":"Kedi's garden","note":"","seed":2009,"catName":"Kedi","life":{"traits":{"curious":0.7,"playful":0.65,"lazy":0.35,"affectionate":0.6},"bond":12,"bowl":100,"gifts":{},"favs":[]},"catId":"kedi"},
    "tileSize": 8,
    "width": 20,
    "height": 20,
    "background": "k",
    "palette": [
      {"key": "k", "name": "Parchment", "hex": "#d1b187"},
      {"key": "d", "name": "Speck", "hex": "#ba9158"},
      {"key": "g", "name": "Leaf", "hex": "#77743b"},
      {"key": "G", "name": "Moss", "hex": "#4d4539"},
      {"key": "o", "name": "Terracotta", "hex": "#c77b58"},
      {"key": "y", "name": "Olive gold", "hex": "#b3a555"},
      {"key": "r", "name": "Rust", "hex": "#ae5d40"},
      {"key": "n", "name": "Bark", "hex": "#79444a"},
      {"key": "b", "name": "Ripple", "hex": "#8caba1"},
      {"key": "B", "name": "Deep water", "hex": "#4b726e"},
      {"key": "p", "name": "Petal", "hex": "#ae5d40"},
      {"key": "l", "name": "Stone", "hex": "#ab9b8e"},
      {"key": "L", "name": "Stone shade", "hex": "#847875"},
      {"key": "w", "name": "Cat coat", "hex": "#f1f6f0"},
      {"key": "m", "name": "Cat markings", "hex": "#c9cfc6"},
      {"key": "e", "name": "Cat outline and eyes", "hex": "#3d3333"},
      {"key": "h", "name": "Cat light", "hex": "#ffffff"}
    ],
    "sprites": [
      {"id": "grass", "name": "Grass", "rows": [
        "........",
        "........",
        "g.g.....",
        ".g...g.g",
        ".g....g.",
        "......g.",
        "........",
        "........"
      ]},
      {"id": "dot", "name": "Speck", "rows": [
        "........",
        "........",
        "........",
        "........",
        "...d....",
        "........",
        "........",
        "........"
      ]},
      {"id": "flower", "name": "Flower", "tags": ["toy"], "rows": [
        "........",
        "..p.....",
        ".pyp....",
        "..p..p..",
        "..g.pyp.",
        "..g..p..",
        "..g..g..",
        "........"
      ]},
      {"id": "rock", "name": "Rock", "solid": true, "tags": ["hide"], "rows": [
        "........",
        "........",
        "...ll...",
        "..llll..",
        ".lllLl..",
        ".llLLll.",
        "........",
        "........"
      ]},
      {"id": "pine", "name": "Pine", "solid": true, "tags": ["hide"], "rows": [
        "...g....",
        "..ggg...",
        ".ggGgg..",
        "..ggg...",
        ".gGggGg.",
        "gggGgggg",
        "...n....",
        "...n...."
      ]},
      {"id": "roundO", "name": "Amber tree", "solid": true, "tags": ["hide"], "rows": [
        "..ooo...",
        ".ooyoo..",
        "oooooyo.",
        "ooyoooo.",
        ".ooooo..",
        "..ooo...",
        "...n....",
        "...n...."
      ]},
      {"id": "roundY", "name": "Gold tree", "solid": true, "tags": ["hide"], "rows": [
        "..yyy...",
        ".yyoyy..",
        "yyyyyoy.",
        "yyoyyyy.",
        ".yyyyy..",
        "..yyy...",
        "...n....",
        "...n...."
      ]},
      {"id": "roundR", "name": "Rust tree", "solid": true, "tags": ["hide"], "rows": [
        "..rrr...",
        ".rrorr..",
        "rrrrror.",
        "rrorrrr.",
        ".rrrrr..",
        "..rrr...",
        "...n....",
        "...n...."
      ]},
      {"id": "water", "name": "Pond", "solid": true, "frames": ["water","water_2"], "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BbbBBBBB",
        "bBBbBBBB",
        "BBBBBBBB",
        "BBBBbbBB",
        "BBBbBBbB",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "house", "name": "Cat hut", "solid": true, "tags": ["home","nap"], "rows": [
        "...........LL...",
        ".......r...ll...",
        "......rrr..ll...",
        ".....rrorr.ll...",
        "....rrrrrrrll...",
        "...rrorrrorrrr..",
        "..rrrrrrrrrrrrr.",
        ".rorrrorrrorrror",
        "nnnnnnnnnnnnnnnn",
        ".lllllllLLLLlll.",
        ".llnnlllLbbLlll.",
        ".lnnnnllLbbLlll.",
        ".lnnnnllLLLLlgl.",
        ".lnnnollooooggg.",
        ".lnnnnlllllgoggg",
        "LLnnnnLLLLLggogg"
      ]},
      {"id": "bowl", "name": "Food bowl", "tags": ["food"], "rows": [
        "........",
        "........",
        "........",
        "..onon..",
        ".bbbbbb.",
        ".bbbbbb.",
        "..bBBb..",
        "........"
      ]},
      {"id": "cat", "name": "Cat", "actor": "cat", "frames": ["cat","cat","cat","cat","cat_sit_2","cat_sit_2","cat","cat","cat","cat_sit_3"], "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..ewwewwewwe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhhwe..",
        "ewe..ewwwwhhwe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmewwe..",
        "..ehhwwwwmehhe..",
        "...eeeeeeeeee..."
      ]},
      {"id": "fly", "name": "Butterfly", "actor": "creature", "frames": ["fly","fly_2"], "tags": ["fly","flowers"], "rows": [
        "........",
        "........",
        "..y.y...",
        "..yny...",
        "..y.y...",
        "........",
        "........",
        "........"
      ]},
      {"id": "flyPink", "name": "Pink butterfly", "actor": "creature", "frames": ["flyPink","flyPink_2"], "tags": ["fly","flowers"], "rows": [
        "........",
        "........",
        "..p.p...",
        "..pnp...",
        "..p.p...",
        "........",
        "........",
        "........"
      ]},
      {"id": "water_2", "name": "Pond, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBbbBBBB",
        "BbBBbBBB",
        "BBBBBBBB",
        "BBBBBbbB",
        "BBBBbBBb",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "fly_2", "name": "Butterfly, frame 2", "hidden": true, "rows": [
        "........",
        "........",
        "...y....",
        "..yny...",
        "...y....",
        "........",
        "........",
        "........"
      ]},
      {"id": "flyPink_2", "name": "Pink butterfly, frame 2", "hidden": true, "rows": [
        "........",
        "........",
        "...p....",
        "..pnp...",
        "...p....",
        "........",
        "........",
        "........"
      ]},
      {"id": "cat_walk1", "name": "Cat walking 1", "hidden": true, "rows": [
        "................",
        ".......e......e.",
        ".ee...ewe....ewe",
        "ehhe..ewmeeeemwe",
        "ewhe..ewwwmmwwwe",
        ".ewe..ewwwwwwwwe",
        ".ewe..ewwewwewwe",
        ".ewweeewwhmmhwwe",
        "..ewwwwwwhhhhwe.",
        "..ewwwwwwwhhwe..",
        "..ewwwwwwwwwe...",
        "...ewwwwwwwwe...",
        "..ewemeemewe....",
        ".eweemeemeewe...",
        ".eheemeemeehe...",
        "..e..e..e..e...."
      ]},
      {"id": "cat_walk2", "name": "Cat walking 2", "hidden": true, "rows": [
        ".......e......e.",
        ".ee...ewe....ewe",
        "ehhe..ewmeeeemwe",
        "ewhe..ewwwmmwwwe",
        ".ewe..ewwwwwwwwe",
        ".ewe..ewwewwewwe",
        ".ewweeewwhmmhwwe",
        "..ewwwwwwhhhhwe.",
        "..ewwwwwwwhhwe..",
        "..ewwwwwwwwwe...",
        "...ewwwwwwwwe...",
        "...ewmeeemwe....",
        "...ewme.emwe....",
        "...ewme.emwe....",
        "...ehme.emhe....",
        "....ee...ee....."
      ]},
      {"id": "cat_sleep", "name": "Cat sleeping", "hidden": true, "frames": ["cat_sleep","cat_sleep","cat_sleep","cat_sleep_2","cat_sleep_2","cat_sleep_2"], "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "..........e..e..",
        "....eeee.eweewe.",
        "..eewwwweewwwwwe",
        ".ewwwwwwwwwwwwww",
        "ewwwwwwwwwwwwwww",
        "ewwwwwwwweeweewe",
        "ewwwwwwwwwhmhwwe",
        "ewwwwwwwwwhhhwe.",
        ".emmmmhhhhhhhe..",
        "..eeeeeeeeeee..."
      ]},
      {"id": "zzz", "name": "Sleep bubble", "hidden": true, "rows": [
        "........",
        ".....lll",
        "......l.",
        ".....lll",
        ".ll.....",
        "..l.....",
        ".ll.....",
        "........"
      ]},
      {"id": "cat_groom", "name": "Cat grooming", "hidden": true, "frames": ["cat_groom","cat_groom_2"], "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..eweewweewe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhehhe.",
        "ewe...ewwwhewe..",
        "ewe..ewwwwhewe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmeee...",
        "..ehhwwwwme.....",
        "...eeeeeee......"
      ]},
      {"id": "cat_stretch", "name": "Cat stretching", "hidden": true, "rows": [
        ".e..............",
        "ehe.............",
        "ewe.............",
        "ewe.............",
        "ewwee...........",
        ".ewwwe..........",
        ".ewwwwee......e.",
        ".ewwwwewe....ewe",
        ".ewwwwwwmeeeemwe",
        ".ewwwwwwwwmmwwwe",
        ".ewwwwwwwwwwwwwe",
        ".ewweewwwewwewwe",
        ".ewwe.ewwhmmhwwe",
        ".ewwe.ewwhhhhwe.",
        "ehhheewwwwwwwhhe",
        ".eee..eeeeeeeee."
      ]},
      {"id": "cat_loaf", "name": "Cat loafing", "hidden": true, "frames": ["cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf_2"], "rows": [
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "...eeeewwwmmwwwe",
        "..ewwwewwwwwwwwe",
        ".ewwwwwwwewwewwe",
        "ewwwwwwwwhmmhwwe",
        "ewwwwwwwwhhhhwwe",
        "ewwwwwwwwwhhwwwe",
        "ewwwwwwwwwwwwwwe",
        "ewwwwwwwwwwwwwwe",
        "ehmmmmwwwwwwwwwe",
        ".ehhmmmwwwhhhhe.",
        "..eeeeeeeeeeee.."
      ]},
      {"id": "cat_crouch", "name": "Cat crouching", "hidden": true, "frames": ["cat_crouch","cat_crouch","cat_crouch","cat_crouch_2"], "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "...eeeewwwmmwwwe",
        ".eewwwwwwwwwwwwe",
        "ehwwwwwwwewwewwe",
        ".ewwwwwwwhmmhwwe",
        ".ewwwwwwwwhhhwe.",
        ".ewwwwwwwwwwwe..",
        ".ehhemmeehhemme.",
        "..ee.ee..ee.ee.."
      ]},
      {"id": "cat_pounce", "name": "Cat pouncing", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        ".e....ewwwmmwwwe",
        "ehe...ewwwwwwwwe",
        "ewhe..ewwewwewwe",
        ".ewweewwwhmmhwwe",
        "..ewwwwwwwhhhwe.",
        ".ewwwwwwwwwwhhe.",
        "ewwwwwwwwwwehhe.",
        "ewweewwwwee.ee..",
        "ehhe.eeee.......",
        ".ee.............",
        "................",
        "................",
        "................"
      ]},
      {"id": "cat_roll", "name": "Cat rolling over", "hidden": true, "frames": ["cat_roll","cat_roll_2"], "rows": [
        "................",
        "................",
        "................",
        "................",
        "...ee....ee.....",
        "..ehme..ehme....",
        "..ewme..ewme....",
        "..ewmeeeewmee...",
        ".ewhhhhhhhhwwee.",
        "ewwhhhhhhhhwwwwe",
        "wwwwhhhhhwwhmhwe",
        "wewwwwwwwwwewewe",
        "ewemmmmmmwwwwwwe",
        ".e.eeeeeeeweewe.",
        "..........e..e..",
        "................"
      ]},
      {"id": "cat_sit_2", "name": "Cat sit 2", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        ".e....ewwwwwwwwe",
        "ehe...ewwewwewwe",
        "ehe...ewwhmmhwwe",
        "ewe....ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhhwe..",
        "ewe..ewwwwhhwe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmewwe..",
        "..ehhwwwwmehhe..",
        "...eeeeeeeeee..."
      ]},
      {"id": "cat_sit_3", "name": "Cat sit 3", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..eweewweewe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhhwe..",
        "ewe..ewwwwhhwe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmewwe..",
        "..ehhwwwwmehhe..",
        "...eeeeeeeeee..."
      ]},
      {"id": "cat_walk3", "name": "Cat walk 3", "hidden": true, "rows": [
        ".......e......e.",
        ".ee...ewe....ewe",
        "ehhe..ewmeeeemwe",
        "ewhe..ewwwmmwwwe",
        ".ewe..ewwwwwwwwe",
        ".ewe..ewwewwewwe",
        ".ewweeewwhmmhwwe",
        "..ewwwwwwhhhhwe.",
        "..ewwwwwwwhhwe..",
        "..ewwwwwwwwwe...",
        "...ewwwwwwwwe...",
        "...ewmeeemwe....",
        "...ewme.emwe....",
        "...ewme.emwe....",
        "...ehme.emhe....",
        "....ee...ee....."
      ]},
      {"id": "cat_sleep_2", "name": "Cat sleep 2", "hidden": true, "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "....eee...e..e..",
        "...ewwwe.eweewe.",
        "..ewwwwweewwwwwe",
        ".ewwwwwwwwwwwwww",
        "ewwwwwwwwwwwwwww",
        "ewwwwwwwweeweewe",
        "ewwwwwwwwwhmhwwe",
        "ewwwwwwwwwhhhwe.",
        ".emmmmhhhhhhhe..",
        "..eeeeeeeeeee..."
      ]},
      {"id": "cat_groom_2", "name": "Cat groom 2", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..eweewweewe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhehhe.",
        "ewe..ewwwwhewe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmeee...",
        "..ehhwwwwme.....",
        "...eeeeeee......"
      ]},
      {"id": "cat_loaf_2", "name": "Cat loaf 2", "hidden": true, "rows": [
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "...eeeewwwmmwwwe",
        "..ewwwewwwwwwwwe",
        ".ewwwwwweewweewe",
        "ewwwwwwwwhmmhwwe",
        "ewwwwwwwwhhhhwwe",
        "ewwwwwwwwwhhwwwe",
        "ewwwwwwwwwwwwwwe",
        "ewwwwwwwwwwwwwwe",
        "ehmmmmwwwwwwwwwe",
        ".ehhmmmwwwhhhhe.",
        "..eeeeeeeeeeee.."
      ]},
      {"id": "cat_crouch_2", "name": "Cat crouch 2", "hidden": true, "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "...eeeewmeeeemwe",
        ".eewwwewwwmmwwwe",
        "ehewwwwwwwwwwwwe",
        "ewwwwwwwwewwewwe",
        ".ewwwwwwwhmmhwwe",
        ".ewwwwwwwwhhhwe.",
        ".ewwwwwwwwwwwe..",
        ".ehhemmeehhemme.",
        "..ee.ee..ee.ee.."
      ]},
      {"id": "cat_roll_2", "name": "Cat roll 2", "hidden": true, "rows": [
        "................",
        "................",
        "................",
        "....e.....e.....",
        "...ehe...ehe....",
        "..ewme..ewme....",
        "..ewme..ewme....",
        "..ewmeeeewmee...",
        ".ewhhhhhhhhwwee.",
        "ewwhhhhhhhhwwwwe",
        "wwwwhhhhhwwhmhwe",
        "wewwwwwwwwwewewe",
        "ewemmmmmmwwwwwwe",
        ".e.eeeeeeeweewe.",
        "..........e..e..",
        "................"
      ]}
    ],
    "cat": {"sit":"cat","walk":["cat_walk1","cat_walk2","cat_walk3"],"sleep":"cat_sleep","groom":"cat_groom","stretch":"cat_stretch","loaf":"cat_loaf","crouch":"cat_crouch","pounce":"cat_pounce","roll":"cat_roll","zzz":"zzz"},
    "zones": [
      {"id":"sunny-patch","name":"Sunny patch","color":"#f0c040","tags":["nap"]}
    ],
    "zoneMap": [
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, "sunny-patch", "sunny-patch", "sunny-patch", null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, "sunny-patch", "sunny-patch", "sunny-patch", null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]
    ],
    "actors": [
      {"type":"cat","sprite":"cat","x":10,"y":10},
      {"type":"creature","sprite":"flyPink","x":6,"y":1},
      {"type":"creature","sprite":"fly","x":6,"y":19}
    ],
    "map": [
      ["water", "water", null, "water", "water", "water", "water", "water", "water", "water", "water", "water", "grass", "pine", "pine", "pine", "roundR", "roundR", "roundR", "pine"],
      ["water", "water", "water", "water", "water", "water", "water", "water", "water", "water", "water", "water", "grass", "pine", "pine", "roundR", "roundR", "roundR", "roundR", "roundR"],
      [null, "water", "water", "water", "water", "water", "water", "water", null, null, "water", "water", "grass", "roundO", "roundO", "roundR", "roundR", "roundR", "pine", "roundR"],
      [null, null, null, "water", "water", "flower", "dot", null, null, null, null, "water", null, "roundO", "roundO", "roundO", "roundR", "pine", "roundR", "roundR"],
      [null, null, null, null, "flower", "flower", "roundR", "roundR", "pine", null, null, null, null, null, "roundO", "roundR", "pine", "pine", "pine", "roundR"],
      [null, null, null, "flower", "flower", "flower", "roundR", "pine", "pine", "pine", null, null, null, "grass", "grass", null, null, "pine", "pine", "pine"],
      ["pine", "roundR", "roundR", null, "flower", "roundR", "roundR", "pine", "pine", "dot", "dot", null, "grass", "grass", "grass", null, null, null, null, null],
      ["roundR", "roundR", "roundO", "pine", "roundO", "roundO", "roundO", null, null, "dot", null, null, null, "grass", null, "dot", null, null, null, null],
      ["pine", "roundR", "pine", "pine", "pine", "pine", "pine", null, null, null, "house", "house", null, "dot", "dot", null, null, null, null, null],
      ["pine", "pine", "pine", "pine", "pine", "pine", null, null, null, "dot", "house", "house", null, "dot", "dot", null, null, null, null, null],
      ["pine", "pine", "pine", "pine", "roundR", null, null, null, null, null, "dot", "bowl", "dot", "dot", null, "dot", null, null, "grass", "grass"],
      [null, null, "pine", "pine", "pine", null, null, "dot", null, "dot", null, "dot", "dot", null, null, "dot", "dot", "dot", null, null],
      ["dot", "dot", null, "pine", "pine", "grass", null, null, "dot", "dot", null, "dot", "dot", null, "dot", "dot", "dot", null, null, null],
      [null, null, null, "pine", "pine", "pine", "dot", null, "dot", null, null, null, null, null, null, null, null, null, "dot", null],
      [null, null, null, "pine", "roundR", null, "dot", "water", "water", null, null, null, null, null, "dot", null, "grass", "grass", "grass", "rock"],
      [null, null, null, "pine", "roundR", "dot", "water", "water", "water", "water", "water", "water", null, null, null, null, "grass", "grass", null, "rock"],
      [null, null, null, "grass", "grass", null, "water", "water", "water", "water", "water", "water", "water", null, null, "dot", "grass", "grass", "rock", "rock"],
      [null, null, "grass", "grass", "grass", null, null, null, "flower", "flower", "water", "water", "water", "dot", null, "flower", "flower", null, null, "rock"],
      [null, null, null, "grass", null, null, null, null, "flower", "flower", null, "water", "water", "water", "flower", "flower", "flower", "flower", null, null],
      [null, null, null, null, null, null, "dot", null, null, "flower", null, "dot", null, null, null, null, "flower", "flower", null, null]
    ],
    "palettes": [
      {
        "name": "Lost Century",
        "colors": [
          {
            "key": "k",
            "name": "Parchment",
            "hex": "#d1b187"
          },
          {
            "key": "d",
            "name": "Speck",
            "hex": "#ba9158"
          },
          {
            "key": "g",
            "name": "Leaf",
            "hex": "#77743b"
          },
          {
            "key": "G",
            "name": "Moss",
            "hex": "#4d4539"
          },
          {
            "key": "o",
            "name": "Terracotta",
            "hex": "#c77b58"
          },
          {
            "key": "y",
            "name": "Olive gold",
            "hex": "#b3a555"
          },
          {
            "key": "r",
            "name": "Rust",
            "hex": "#ae5d40"
          },
          {
            "key": "n",
            "name": "Bark",
            "hex": "#79444a"
          },
          {
            "key": "b",
            "name": "Ripple",
            "hex": "#8caba1"
          },
          {
            "key": "B",
            "name": "Deep water",
            "hex": "#4b726e"
          },
          {
            "key": "p",
            "name": "Petal",
            "hex": "#ae5d40"
          },
          {
            "key": "l",
            "name": "Stone",
            "hex": "#ab9b8e"
          },
          {
            "key": "L",
            "name": "Stone shade",
            "hex": "#847875"
          },
          {
            "key": "w",
            "name": "Cat coat",
            "hex": "#f1f6f0"
          },
          {
            "key": "m",
            "name": "Cat markings",
            "hex": "#c9cfc6"
          },
          {
            "key": "e",
            "name": "Cat outline and eyes",
            "hex": "#3d3333"
          },
          {
            "key": "h",
            "name": "Cat light",
            "hex": "#ffffff"
          }
        ]
      }
    ],
    "activePalette": "Lost Century",
    "recipe": {
      "water": [
        "water"
      ],
      "edge": [
        "pine"
      ],
      "grove": [
        "roundO",
        "roundY",
        "roundR"
      ],
      "flower": [
        "flower"
      ],
      "grass": [
        "grass"
      ],
      "speck": [
        "dot"
      ],
      "rock": [
        "rock"
      ],
      "home": [
        "house"
      ],
      "food": [
        "bowl"
      ],
      "creatureCount": 2,
      "abundance": {
        "water": 14,
        "edge": 12,
        "grove": 10,
        "flower": 8,
        "grass": 10,
        "speck": 16,
        "rock": 2
      },
      "clustering": {
        "water": 75,
        "edge": 75,
        "grove": 55,
        "flower": 60,
        "grass": 45,
        "speck": 15,
        "rock": 45
      }
    }
  },
  {
    "format": "garden-cat",
    "version": 2,
    "meta": {"name":"Misty bog","note":"","seed":3008,"catName":"Kedi","life":{"traits":{"curious":0.7,"playful":0.65,"lazy":0.35,"affectionate":0.6},"bond":12,"bowl":100,"gifts":{},"favs":[]},"catId":"kedi"},
    "tileSize": 8,
    "width": 20,
    "height": 20,
    "background": "k",
    "palette": [
      {"key": "k", "name": "Bog soil", "hex": "#4a3c4a"},
      {"key": "d", "name": "Silt", "hex": "#392c31"},
      {"key": "g", "name": "Reed", "hex": "#83918b"},
      {"key": "G", "name": "Moss", "hex": "#62696a"},
      {"key": "o", "name": "Cattail", "hex": "#a49da4"},
      {"key": "y", "name": "Glow", "hex": "#e6eaee"},
      {"key": "r", "name": "Toadstool", "hex": "#d5becd"},
      {"key": "n", "name": "Bark", "hex": "#392c31"},
      {"key": "b", "name": "Ripple", "hex": "#a49da4"},
      {"key": "B", "name": "Bog water", "hex": "#73817b"},
      {"key": "p", "name": "Lily", "hex": "#c5b2bd"},
      {"key": "l", "name": "Mist", "hex": "#ded6de"},
      {"key": "L", "name": "Mist shade", "hex": "#83898b"},
      {"key": "w", "name": "Cat coat", "hex": "#f1f6f0"},
      {"key": "m", "name": "Cat markings", "hex": "#c9cfc6"},
      {"key": "e", "name": "Cat outline and eyes", "hex": "#3d3333"},
      {"key": "h", "name": "Cat light", "hex": "#ffffff"}
    ],
    "sprites": [
      {"id": "reeds", "name": "Reeds", "tags": ["hide"], "rows": [
        "..g.....",
        "..g..g..",
        ".gg..g.g",
        ".g.g.g.g",
        ".g.g.gg.",
        ".G.GgG..",
        "..GGG...",
        "........"
      ]},
      {"id": "silt", "name": "Silt", "rows": [
        "........",
        "........",
        "........",
        ".....d..",
        "..d.....",
        "........",
        "......d.",
        "........"
      ]},
      {"id": "mud", "name": "Mud", "rows": [
        "........",
        "........",
        "........",
        "..ddd...",
        ".ddnddd.",
        "..dddd..",
        "........",
        "........"
      ]},
      {"id": "lily", "name": "Swamp lily", "tags": ["toy"], "rows": [
        "........",
        "..p.p...",
        ".ppypp..",
        "..ppp...",
        "...G....",
        "..gG.g..",
        "...Gg...",
        "........"
      ]},
      {"id": "cattail", "name": "Cattails", "tags": ["toy"], "rows": [
        "..o.....",
        "..o...o.",
        "..o.o.o.",
        "..g.o.g.",
        "..g.g.g.",
        ".gg.g.g.",
        "..G.GGG.",
        "........"
      ]},
      {"id": "toadstool", "name": "Toadstools", "tags": ["toy"], "rows": [
        "........",
        ".rrrr...",
        "rrlrrr..",
        "...l....",
        "...l.rr.",
        "...l.ll.",
        "......l.",
        "........"
      ]},
      {"id": "stump", "name": "Stump", "solid": true, "tags": ["hide"], "rows": [
        "........",
        "........",
        "..nnnn..",
        ".noooon.",
        ".nnnnnn.",
        ".nGnnnn.",
        "nnnnnnnn",
        "........"
      ]},
      {"id": "willow", "name": "Willow", "solid": true, "tags": ["hide"], "rows": [
        "..GgGG..",
        ".GgGGgG.",
        "GgGGGgGG",
        "G.GnG.GG",
        "G.Gn.GG.",
        "g..n..G.",
        "G..n..g.",
        "..nnn..."
      ]},
      {"id": "cypress", "name": "Cypress", "solid": true, "tags": ["hide"], "rows": [
        "...G....",
        "..GgG...",
        "..GgG...",
        ".GgGgG..",
        ".GgGgG..",
        "..GnG...",
        "...n....",
        ".n.n.n.."
      ]},
      {"id": "snag", "name": "Old snag", "solid": true, "tags": ["hide"], "rows": [
        ".L....L.",
        ".L.L..L.",
        "..LL.L..",
        "...LL...",
        "...LG...",
        "...L....",
        "...L....",
        "..LLL..."
      ]},
      {"id": "bog", "name": "Bog water", "solid": true, "frames": ["bog","bog_2"], "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BBBBBBBB",
        "BbbBBBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBBbbB",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "murk", "name": "Misty water", "solid": true, "frames": ["murk","murk_2"], "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BLLLBBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBLLBB",
        "BBBBBBBB"
      ]},
      {"id": "lilypad", "name": "Lily pads", "solid": true, "frames": ["lilypad","lilypad_2"], "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BBGGGBBB",
        "BGgGBBBB",
        "BGGGpGBB",
        "BBGGGBBB",
        "BBBBBBbB",
        "BbbBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "hut", "name": "Stilt hut", "solid": true, "tags": ["home","nap"], "rows": [
        ".......GG.......",
        "......GggG......",
        ".....GgGGgG.....",
        "....GgGGGGgG....",
        "...GgGGgGGGgG...",
        "..GgGGgGGGgGGg..",
        ".GgGGGGgGGGGgGG.",
        "GGGGGGGGGGGGGGGG",
        ".oooooooooooooo.",
        ".onnnnooooyyyoo.",
        ".onnnnooooyyyoo.",
        ".onnnnooooooooo.",
        "nnnnnnnnnnnnnnnn",
        ".ngggg..n.....n.",
        ".ng..g..n.....n.",
        ".ngggg..n.....n."
      ]},
      {"id": "dish", "name": "Fish dish", "tags": ["food"], "rows": [
        "........",
        "........",
        "...ll.l.",
        "..lllll.",
        "...ll.l.",
        ".nnnnnn.",
        "..nnnn..",
        "........"
      ]},
      {"id": "cat", "name": "Cat", "actor": "cat", "frames": ["cat","cat","cat","cat","cat_sit_2","cat_sit_2","cat","cat","cat","cat_sit_3"], "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..ewwewwewwe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhhwe..",
        "ewe..ewwwwhhwe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmewwe..",
        "..ehhwwwwmehhe..",
        "...eeeeeeeeee..."
      ]},
      {"id": "firefly", "name": "Firefly", "actor": "creature", "frames": ["firefly","firefly_2"], "tags": ["fly","woods"], "rows": [
        "........",
        "........",
        "...l....",
        "..lyl...",
        "...l....",
        "........",
        "........",
        "........"
      ]},
      {"id": "frog", "name": "Frog", "actor": "creature", "frames": ["frog","frog_2"], "tags": ["hop","pond"], "rows": [
        "........",
        "........",
        "..gg.gg.",
        ".gng.gng",
        ".ggggggg",
        "gGgggggG",
        "G.gGGg.G",
        "........"
      ]},
      {"id": "dragonfly", "name": "Dragonfly", "actor": "creature", "frames": ["dragonfly","dragonfly_2"], "tags": ["fly","pond"], "rows": [
        "........",
        ".ll.ll..",
        "..lbl...",
        ".ll.ll..",
        "...b....",
        "...b....",
        "...b....",
        "........"
      ]},
      {"id": "skeleton", "name": "Skeleton", "actor": "creature", "frames": ["skeleton","skeleton_2"], "tags": ["walk","woods","scary"], "rows": [
        "..lll...",
        ".lklkl..",
        "..lLl...",
        "l..l..l.",
        ".lLlLl..",
        "..lLl...",
        "..l.l...",
        ".ll.ll.."
      ]},
      {"id": "bog_2", "name": "Bog water, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBBBBBBB",
        "BBbbBBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBbbBB",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "murk_2", "name": "Misty water, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BBLLLBBB",
        "BBBBBBBB",
        "BBBBBBBB",
        "BBBBBLLB",
        "BBBBBBBB"
      ]},
      {"id": "lilypad_2", "name": "Lily pads, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBGGGBBB",
        "BGgGBBBB",
        "BGGGpGBB",
        "BBGGGBBB",
        "BBBBBbBB",
        "BBbbBBBB",
        "BBBBBBBB"
      ]},
      {"id": "firefly_2", "name": "Firefly, frame 2", "hidden": true, "rows": [
        "........",
        "........",
        "........",
        "...y....",
        "........",
        "........",
        "........",
        "........"
      ]},
      {"id": "frog_2", "name": "Frog, frame 2", "hidden": true, "rows": [
        "........",
        "..gg.gg.",
        ".gng.gng",
        ".ggggggg",
        "..gGGgg.",
        ".g.....g",
        "g.......",
        "........"
      ]},
      {"id": "skeleton_2", "name": "Skeleton, frame 2", "hidden": true, "rows": [
        "..lll...",
        ".lklkl..",
        "..lLl...",
        "...l....",
        "llLlLll.",
        "..lLl...",
        "..l.l...",
        "..l..ll."
      ]},
      {"id": "dragonfly_2", "name": "Dragonfly, frame 2", "hidden": true, "rows": [
        "........",
        "..l.l...",
        ".llbll..",
        "..l.l...",
        "...b....",
        "...b....",
        "...b....",
        "........"
      ]},
      {"id": "cat_walk1", "name": "Cat walking 1", "hidden": true, "rows": [
        "................",
        ".......e......e.",
        ".ee...ewe....ewe",
        "ehhe..ewmeeeemwe",
        "ewhe..ewwwmmwwwe",
        ".ewe..ewwwwwwwwe",
        ".ewe..ewwewwewwe",
        ".ewweeewwhmmhwwe",
        "..ewwwwwwhhhhwe.",
        "..ewwwwwwwhhwe..",
        "..ewwwwwwwwwe...",
        "...ewwwwwwwwe...",
        "..ewemeemewe....",
        ".eweemeemeewe...",
        ".eheemeemeehe...",
        "..e..e..e..e...."
      ]},
      {"id": "cat_walk2", "name": "Cat walking 2", "hidden": true, "rows": [
        ".......e......e.",
        ".ee...ewe....ewe",
        "ehhe..ewmeeeemwe",
        "ewhe..ewwwmmwwwe",
        ".ewe..ewwwwwwwwe",
        ".ewe..ewwewwewwe",
        ".ewweeewwhmmhwwe",
        "..ewwwwwwhhhhwe.",
        "..ewwwwwwwhhwe..",
        "..ewwwwwwwwwe...",
        "...ewwwwwwwwe...",
        "...ewmeeemwe....",
        "...ewme.emwe....",
        "...ewme.emwe....",
        "...ehme.emhe....",
        "....ee...ee....."
      ]},
      {"id": "cat_sleep", "name": "Cat sleeping", "hidden": true, "frames": ["cat_sleep","cat_sleep","cat_sleep","cat_sleep_2","cat_sleep_2","cat_sleep_2"], "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "..........e..e..",
        "....eeee.eweewe.",
        "..eewwwweewwwwwe",
        ".ewwwwwwwwwwwwww",
        "ewwwwwwwwwwwwwww",
        "ewwwwwwwweeweewe",
        "ewwwwwwwwwhmhwwe",
        "ewwwwwwwwwhhhwe.",
        ".emmmmhhhhhhhe..",
        "..eeeeeeeeeee..."
      ]},
      {"id": "zzz", "name": "Sleep bubble", "hidden": true, "rows": [
        "........",
        ".....lll",
        "......l.",
        ".....lll",
        ".ll.....",
        "..l.....",
        ".ll.....",
        "........"
      ]},
      {"id": "cat_groom", "name": "Cat grooming", "hidden": true, "frames": ["cat_groom","cat_groom_2"], "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..eweewweewe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhehhe.",
        "ewe...ewwwhewe..",
        "ewe..ewwwwhewe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmeee...",
        "..ehhwwwwme.....",
        "...eeeeeee......"
      ]},
      {"id": "cat_stretch", "name": "Cat stretching", "hidden": true, "rows": [
        ".e..............",
        "ehe.............",
        "ewe.............",
        "ewe.............",
        "ewwee...........",
        ".ewwwe..........",
        ".ewwwwee......e.",
        ".ewwwwewe....ewe",
        ".ewwwwwwmeeeemwe",
        ".ewwwwwwwwmmwwwe",
        ".ewwwwwwwwwwwwwe",
        ".ewweewwwewwewwe",
        ".ewwe.ewwhmmhwwe",
        ".ewwe.ewwhhhhwe.",
        "ehhheewwwwwwwhhe",
        ".eee..eeeeeeeee."
      ]},
      {"id": "cat_loaf", "name": "Cat loafing", "hidden": true, "frames": ["cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf_2"], "rows": [
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "...eeeewwwmmwwwe",
        "..ewwwewwwwwwwwe",
        ".ewwwwwwwewwewwe",
        "ewwwwwwwwhmmhwwe",
        "ewwwwwwwwhhhhwwe",
        "ewwwwwwwwwhhwwwe",
        "ewwwwwwwwwwwwwwe",
        "ewwwwwwwwwwwwwwe",
        "ehmmmmwwwwwwwwwe",
        ".ehhmmmwwwhhhhe.",
        "..eeeeeeeeeeee.."
      ]},
      {"id": "cat_crouch", "name": "Cat crouching", "hidden": true, "frames": ["cat_crouch","cat_crouch","cat_crouch","cat_crouch_2"], "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "...eeeewwwmmwwwe",
        ".eewwwwwwwwwwwwe",
        "ehwwwwwwwewwewwe",
        ".ewwwwwwwhmmhwwe",
        ".ewwwwwwwwhhhwe.",
        ".ewwwwwwwwwwwe..",
        ".ehhemmeehhemme.",
        "..ee.ee..ee.ee.."
      ]},
      {"id": "cat_pounce", "name": "Cat pouncing", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        ".e....ewwwmmwwwe",
        "ehe...ewwwwwwwwe",
        "ewhe..ewwewwewwe",
        ".ewweewwwhmmhwwe",
        "..ewwwwwwwhhhwe.",
        ".ewwwwwwwwwwhhe.",
        "ewwwwwwwwwwehhe.",
        "ewweewwwwee.ee..",
        "ehhe.eeee.......",
        ".ee.............",
        "................",
        "................",
        "................"
      ]},
      {"id": "cat_roll", "name": "Cat rolling over", "hidden": true, "frames": ["cat_roll","cat_roll_2"], "rows": [
        "................",
        "................",
        "................",
        "................",
        "...ee....ee.....",
        "..ehme..ehme....",
        "..ewme..ewme....",
        "..ewmeeeewmee...",
        ".ewhhhhhhhhwwee.",
        "ewwhhhhhhhhwwwwe",
        "wwwwhhhhhwwhmhwe",
        "wewwwwwwwwwewewe",
        "ewemmmmmmwwwwwwe",
        ".e.eeeeeeeweewe.",
        "..........e..e..",
        "................"
      ]},
      {"id": "cat_sit_2", "name": "Cat sit 2", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        ".e....ewwwwwwwwe",
        "ehe...ewwewwewwe",
        "ehe...ewwhmmhwwe",
        "ewe....ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhhwe..",
        "ewe..ewwwwhhwe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmewwe..",
        "..ehhwwwwmehhe..",
        "...eeeeeeeeee..."
      ]},
      {"id": "cat_sit_3", "name": "Cat sit 3", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..eweewweewe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhhwe..",
        "ewe..ewwwwhhwe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmewwe..",
        "..ehhwwwwmehhe..",
        "...eeeeeeeeee..."
      ]},
      {"id": "cat_walk3", "name": "Cat walk 3", "hidden": true, "rows": [
        ".......e......e.",
        ".ee...ewe....ewe",
        "ehhe..ewmeeeemwe",
        "ewhe..ewwwmmwwwe",
        ".ewe..ewwwwwwwwe",
        ".ewe..ewwewwewwe",
        ".ewweeewwhmmhwwe",
        "..ewwwwwwhhhhwe.",
        "..ewwwwwwwhhwe..",
        "..ewwwwwwwwwe...",
        "...ewwwwwwwwe...",
        "...ewmeeemwe....",
        "...ewme.emwe....",
        "...ewme.emwe....",
        "...ehme.emhe....",
        "....ee...ee....."
      ]},
      {"id": "cat_sleep_2", "name": "Cat sleep 2", "hidden": true, "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "....eee...e..e..",
        "...ewwwe.eweewe.",
        "..ewwwwweewwwwwe",
        ".ewwwwwwwwwwwwww",
        "ewwwwwwwwwwwwwww",
        "ewwwwwwwweeweewe",
        "ewwwwwwwwwhmhwwe",
        "ewwwwwwwwwhhhwe.",
        ".emmmmhhhhhhhe..",
        "..eeeeeeeeeee..."
      ]},
      {"id": "cat_groom_2", "name": "Cat groom 2", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..eweewweewe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhehhe.",
        "ewe..ewwwwhewe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmeee...",
        "..ehhwwwwme.....",
        "...eeeeeee......"
      ]},
      {"id": "cat_loaf_2", "name": "Cat loaf 2", "hidden": true, "rows": [
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "...eeeewwwmmwwwe",
        "..ewwwewwwwwwwwe",
        ".ewwwwwweewweewe",
        "ewwwwwwwwhmmhwwe",
        "ewwwwwwwwhhhhwwe",
        "ewwwwwwwwwhhwwwe",
        "ewwwwwwwwwwwwwwe",
        "ewwwwwwwwwwwwwwe",
        "ehmmmmwwwwwwwwwe",
        ".ehhmmmwwwhhhhe.",
        "..eeeeeeeeeeee.."
      ]},
      {"id": "cat_crouch_2", "name": "Cat crouch 2", "hidden": true, "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "...eeeewmeeeemwe",
        ".eewwwewwwmmwwwe",
        "ehewwwwwwwwwwwwe",
        "ewwwwwwwwewwewwe",
        ".ewwwwwwwhmmhwwe",
        ".ewwwwwwwwhhhwe.",
        ".ewwwwwwwwwwwe..",
        ".ehhemmeehhemme.",
        "..ee.ee..ee.ee.."
      ]},
      {"id": "cat_roll_2", "name": "Cat roll 2", "hidden": true, "rows": [
        "................",
        "................",
        "................",
        "....e.....e.....",
        "...ehe...ehe....",
        "..ewme..ewme....",
        "..ewme..ewme....",
        "..ewmeeeewmee...",
        ".ewhhhhhhhhwwee.",
        "ewwhhhhhhhhwwwwe",
        "wwwwhhhhhwwhmhwe",
        "wewwwwwwwwwewewe",
        "ewemmmmmmwwwwwwe",
        ".e.eeeeeeeweewe.",
        "..........e..e..",
        "................"
      ]}
    ],
    "cat": {"sit":"cat","walk":["cat_walk1","cat_walk2","cat_walk3"],"sleep":"cat_sleep","groom":"cat_groom","stretch":"cat_stretch","loaf":"cat_loaf","crouch":"cat_crouch","pounce":"cat_pounce","roll":"cat_roll","zzz":"zzz"},
    "zones": [
      {"id":"dry-hummock","name":"Dry hummock","color":"#e27c28","tags":["nap"]}
    ],
    "zoneMap": [
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, "dry-hummock", "dry-hummock", "dry-hummock", null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, "dry-hummock", "dry-hummock", "dry-hummock", null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]
    ],
    "actors": [
      {"type":"cat","sprite":"cat","x":8,"y":8},
      {"type":"creature","sprite":"frog","x":2,"y":19},
      {"type":"creature","sprite":"firefly","x":18,"y":13},
      {"type":"creature","sprite":"dragonfly","x":10,"y":1},
      {"type":"creature","sprite":"skeleton","x":10,"y":19}
    ],
    "map": [
      ["reeds", "reeds", null, null, null, null, "mud", "mud", "mud", null, "murk", "murk", "murk", "murk", "murk", "bog", "bog", "bog", "bog", "bog"],
      ["reeds", "reeds", null, "bog", null, "cattail", null, "mud", null, null, "murk", "murk", "murk", "murk", "bog", "bog", "lilypad", "bog", "bog", "bog"],
      [null, null, "murk", "lilypad", "lilypad", "cattail", null, null, null, "bog", "murk", "murk", "murk", "murk", "murk", "murk", "murk", "murk", "bog", "bog"],
      ["mud", null, "mud", "lilypad", "lilypad", "cattail", "cattail", null, null, "bog", "lilypad", "lilypad", "lilypad", "lilypad", "murk", null, null, "murk", "murk", "murk"],
      [null, "mud", null, "lilypad", "lilypad", null, "silt", null, "silt", null, "lilypad", "lilypad", "lilypad", "lilypad", null, null, null, null, "murk", "bog"],
      ["murk", "murk", "lilypad", "lilypad", "lilypad", null, "silt", null, null, null, null, "lilypad", "lilypad", "lilypad", null, null, null, null, "murk", "murk"],
      ["murk", "murk", "lilypad", "murk", null, null, null, null, "hut", "hut", null, null, "lilypad", "lilypad", "murk", null, null, "stump", "stump", "reeds"],
      ["murk", "murk", "murk", null, null, null, null, null, "hut", "hut", null, "silt", "lilypad", "lilypad", "lilypad", null, null, null, "reeds", "reeds"],
      ["murk", "murk", "murk", null, null, null, null, null, "silt", "dish", null, null, "lilypad", "lilypad", "murk", null, null, null, null, null],
      ["murk", "murk", null, null, "mud", "mud", null, "silt", "silt", null, null, "reeds", "reeds", "reeds", null, null, null, null, null, "mud"],
      ["murk", "murk", "mud", "mud", "mud", null, "mud", "willow", "willow", null, null, "reeds", "reeds", "reeds", "reeds", null, null, null, "silt", null],
      [null, null, null, "mud", null, null, "cypress", "cypress", "willow", "willow", null, "reeds", "reeds", "reeds", "reeds", null, null, null, null, "silt"],
      [null, null, null, null, null, null, "snag", "cypress", "willow", "willow", "willow", "cypress", "willow", "reeds", null, null, null, null, null, "silt"],
      ["stump", null, "murk", "murk", null, null, "snag", "cypress", "willow", "willow", "willow", "willow", "cypress", null, null, null, null, null, "silt", "murk"],
      ["stump", null, "bog", "lilypad", null, "mud", "willow", "cypress", "willow", "willow", "cypress", "cypress", "willow", null, null, "cypress", "snag", null, null, "murk"],
      ["stump", "bog", "bog", "bog", null, null, "cypress", "willow", "willow", "willow", "cypress", "cypress", "cypress", null, "willow", "snag", "snag", "snag", null, "murk"],
      [null, "stump", "bog", "murk", "reeds", "reeds", "cypress", "cypress", "willow", "cypress", "cypress", "cypress", "cypress", null, "willow", "snag", "snag", "snag", "mud", "lilypad"],
      ["toadstool", "lily", "bog", "bog", "reeds", "reeds", "cypress", "cypress", "cypress", "snag", "willow", "cypress", "cypress", null, "mud", "willow", "willow", "willow", "silt", "lilypad"],
      ["cattail", "lily", "reeds", "reeds", "reeds", "reeds", "willow", "willow", "cypress", "willow", "willow", "willow", null, "mud", null, "snag", "willow", "snag", "silt", "lilypad"],
      ["cattail", "lily", "cattail", "reeds", "reeds", "reeds", null, "willow", "willow", "willow", "mud", "mud", null, "willow", "willow", "willow", "cypress", "willow", null, null]
    ],
    "palettes": [
      {
        "name": "EPHEMERA",
        "colors": [
          {
            "key": "k",
            "name": "Bog soil",
            "hex": "#4a3c4a"
          },
          {
            "key": "d",
            "name": "Silt",
            "hex": "#392c31"
          },
          {
            "key": "g",
            "name": "Reed",
            "hex": "#83918b"
          },
          {
            "key": "G",
            "name": "Moss",
            "hex": "#62696a"
          },
          {
            "key": "o",
            "name": "Cattail",
            "hex": "#a49da4"
          },
          {
            "key": "y",
            "name": "Glow",
            "hex": "#e6eaee"
          },
          {
            "key": "r",
            "name": "Toadstool",
            "hex": "#d5becd"
          },
          {
            "key": "n",
            "name": "Bark",
            "hex": "#392c31"
          },
          {
            "key": "b",
            "name": "Ripple",
            "hex": "#a49da4"
          },
          {
            "key": "B",
            "name": "Bog water",
            "hex": "#73817b"
          },
          {
            "key": "p",
            "name": "Lily",
            "hex": "#c5b2bd"
          },
          {
            "key": "l",
            "name": "Mist",
            "hex": "#ded6de"
          },
          {
            "key": "L",
            "name": "Mist shade",
            "hex": "#83898b"
          },
          {
            "key": "w",
            "name": "Cat coat",
            "hex": "#f1f6f0"
          },
          {
            "key": "m",
            "name": "Cat markings",
            "hex": "#c9cfc6"
          },
          {
            "key": "e",
            "name": "Cat outline and eyes",
            "hex": "#3d3333"
          },
          {
            "key": "h",
            "name": "Cat light",
            "hex": "#ffffff"
          }
        ]
      }
    ],
    "activePalette": "EPHEMERA",
    "recipe": {
      "water": [
        "bog",
        "murk",
        "lilypad"
      ],
      "edge": [
        "willow"
      ],
      "grove": [
        "cypress",
        "snag"
      ],
      "flower": [
        "lily",
        "cattail",
        "toadstool"
      ],
      "grass": [
        "reeds"
      ],
      "speck": [
        "silt",
        "mud"
      ],
      "rock": [
        "stump"
      ],
      "home": [
        "hut"
      ],
      "food": [
        "dish"
      ],
      "creatureCount": 3,
      "scaryCount": 1,
      "abundance": {
        "water": 26,
        "edge": 10,
        "grove": 10,
        "flower": 5,
        "grass": 14,
        "speck": 16,
        "rock": 3
      },
      "clustering": {
        "water": 60,
        "edge": 70,
        "grove": 50,
        "flower": 55,
        "grass": 70,
        "speck": 20,
        "rock": 35
      }
    }
  },
  {
    "format": "garden-cat",
    "version": 2,
    "meta": {"name":"Ukiyo-e shore","note":"","seed":4009,"catName":"Kedi","life":{"traits":{"curious":0.7,"playful":0.65,"lazy":0.35,"affectionate":0.6},"bond":12,"bowl":100,"gifts":{},"favs":[]},"catId":"kedi"},
    "tileSize": 8,
    "width": 20,
    "height": 20,
    "background": "k",
    "palette": [
      {"key": "k", "name": "Paper", "hex": "#e3cfb4"},
      {"key": "d", "name": "Sand", "hex": "#d9ac8b"},
      {"key": "g", "name": "Pine", "hex": "#3e6958"},
      {"key": "G", "name": "Ink", "hex": "#2b2821"},
      {"key": "o", "name": "Persimmon", "hex": "#d4804d"},
      {"key": "y", "name": "Ochre", "hex": "#e0c872"},
      {"key": "r", "name": "Vermilion", "hex": "#b03a48"},
      {"key": "n", "name": "Wood", "hex": "#624c3c"},
      {"key": "b", "name": "Spray", "hex": "#5c8b93"},
      {"key": "B", "name": "Indigo", "hex": "#243d5c"},
      {"key": "p", "name": "Straw", "hex": "#b1a58d"},
      {"key": "l", "name": "Foam", "hex": "#e3cfb4"},
      {"key": "L", "name": "Slate", "hex": "#5d7275"},
      {"key": "w", "name": "Cat coat", "hex": "#f1f6f0"},
      {"key": "m", "name": "Cat markings", "hex": "#c9cfc6"},
      {"key": "e", "name": "Cat outline and eyes", "hex": "#3d3333"},
      {"key": "h", "name": "Cat light", "hex": "#ffffff"}
    ],
    "sprites": [
      {"id": "sea", "name": "Sea", "frames": ["sea","sea_2"], "solid": true, "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BBBBbbBB",
        "BBBbBBbB",
        "BBBBBBBB",
        "BbbBBBBB",
        "bBBbBBBB",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "sea_2", "name": "Sea, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBBBBbbB",
        "BBBBbBBb",
        "BBBBBBBB",
        "BBbbBBBB",
        "BbBBbBBB",
        "BBBBBBBB",
        "BBBBBBBB"
      ]},
      {"id": "wave", "name": "Breaking wave", "frames": ["wave","wave_2"], "solid": true, "tags": ["water"], "rows": [
        "BBBBBBBB",
        "BBBllBBB",
        "BBlbblBB",
        "BlbBBbBB",
        "BlBBBBBB",
        "BBbBBBbB",
        "BBBBBbBB",
        "BBBBBBBB"
      ]},
      {"id": "wave_2", "name": "Breaking wave, frame 2", "hidden": true, "rows": [
        "BBBBBBBB",
        "BBBBllBB",
        "BBBlbblB",
        "BBlbBBbB",
        "BBlBBBBB",
        "BBBbBBBb",
        "bBBBBBbB",
        "BBBBBBBB"
      ]},
      {"id": "pine", "name": "Black pine", "solid": true, "tags": ["hide"], "rows": [
        ".gggg...",
        "gggGgg..",
        "...n.ggg",
        "..ggggGg",
        ".gGggggG",
        "...nG...",
        "...n....",
        "..nn...."
      ]},
      {"id": "maple", "name": "Maple", "solid": true, "tags": ["hide"], "rows": [
        "..rrr...",
        ".rorrr..",
        "rrrrorr.",
        "rorrrrrr",
        ".rrrorr.",
        "..rnrr..",
        "...n....",
        "..nn...."
      ]},
      {"id": "ginkgo", "name": "Ginkgo", "solid": true, "tags": ["hide"], "rows": [
        "...yy...",
        "..yyyy..",
        ".yyoyyy.",
        "yyyyyyoy",
        ".yoyyyy.",
        "..yyny..",
        "...n....",
        "..nn...."
      ]},
      {"id": "iris", "name": "Iris", "tags": ["toy"], "rows": [
        "........",
        "..B.B...",
        "...Bb...",
        "..bBy...",
        "...g..g.",
        ".g.g.g..",
        "..ggg...",
        "........"
      ]},
      {"id": "spiderlily", "name": "Spider lily", "tags": ["toy"], "rows": [
        "........",
        ".r.r.r..",
        "..rrr...",
        ".r.r.r..",
        "...g....",
        "...g....",
        "..g.g...",
        "........"
      ]},
      {"id": "dunegrass", "name": "Dune grass", "tags": ["hide"], "rows": [
        "........",
        "....p...",
        ".p..p.p.",
        ".p.pp.p.",
        "..ppgpp.",
        "..gpgp..",
        "........",
        "........"
      ]},
      {"id": "pebble", "name": "Pebbles", "rows": [
        "........",
        "........",
        "...d....",
        "........",
        "......L.",
        "........",
        ".d......",
        "........"
      ]},
      {"id": "shell", "name": "Shell", "rows": [
        "........",
        "........",
        "........",
        "....dd..",
        "...dood.",
        "....dd..",
        "........",
        "........"
      ]},
      {"id": "rock", "name": "Shore rock", "solid": true, "tags": ["hide"], "rows": [
        "........",
        "........",
        "...LL...",
        "..LLlL..",
        ".LLLLLL.",
        ".LLLLLLG",
        "GGGGGGG.",
        "........"
      ]},
      {"id": "lantern", "name": "Stone lantern", "solid": true, "tags": ["hide"], "rows": [
        "...LL...",
        "..LLLL..",
        ".GGGGGG.",
        "..LyyL..",
        "..GGGG..",
        "...LL...",
        "..LLLL..",
        ".GGGGGG."
      ]},
      {"id": "hut", "name": "Fishing hut", "solid": true, "tags": ["home","nap"], "rows": [
        ".......GG.......",
        "......pppp......",
        ".....pppppp.....",
        "....pppppppp....",
        "...pppppppppp...",
        "..pppppppppppp..",
        ".pppppppppppppp.",
        "GGGGGGGGGGGGGGGG",
        ".nnnnnnnnnnnnnn.",
        ".nrrrrnnnnnnnnn.",
        ".nrGGrnnnllllnn.",
        ".nrGGrnnnlnnlnn.",
        ".nrGGrnnnllllnn.",
        ".nrGGrnnnnnnnnn.",
        ".nrGGrnnnnnnnnn.",
        "LLrGGrLLLLLLLLLL"
      ]},
      {"id": "fishplate", "name": "Fish plate", "tags": ["food"], "rows": [
        "........",
        "........",
        "..o.oo..",
        ".ooooGo.",
        "..o.oo..",
        ".LLLLLL.",
        "..LLLL..",
        "........"
      ]},
      {"id": "crab", "name": "Crab", "frames": ["crab","crab_2"], "actor": "creature", "tags": ["walk","pond"], "rows": [
        "........",
        ".r....r.",
        "rr.GG.rr",
        ".rrrrrr.",
        "..rrrr..",
        ".r.rr.r.",
        "r......r",
        "........"
      ]},
      {"id": "crab_2", "name": "Crab, frame 2", "hidden": true, "rows": [
        "........",
        "........",
        ".r.GG.r.",
        "rrrrrrrr",
        "..rrrr..",
        ".r.rr.r.",
        ".r....r.",
        "........"
      ]},
      {"id": "heron", "name": "Heron", "frames": ["heron","heron_2"], "actor": "creature", "tags": ["walk","pond"], "rows": [
        "...GL...",
        "....LL..",
        "....L...",
        "...LLL..",
        "..LLLLL.",
        ".GLLLLG.",
        "...G.G..",
        "...G.G.."
      ]},
      {"id": "heron_2", "name": "Heron, frame 2", "hidden": true, "rows": [
        "........",
        "...GL...",
        "....LLo.",
        "...LL...",
        "..LLLLL.",
        ".GLLLLG.",
        "...G.G..",
        "...G..G."
      ]},
      {"id": "swallowtail", "name": "Swallowtail", "frames": ["swallowtail","swallowtail_2"], "actor": "creature", "tags": ["fly","flowers"], "rows": [
        "........",
        "........",
        ".oo.oo..",
        "oyoGoyo.",
        ".ooGoo..",
        "..G.G...",
        "........",
        "........"
      ]},
      {"id": "swallowtail_2", "name": "Swallowtail, frame 2", "hidden": true, "rows": [
        "........",
        "........",
        "...G....",
        ".ooGoo..",
        "..oGo...",
        "..G.G...",
        "........",
        "........"
      ]},
      {"id": "umibozu", "name": "Umibōzu", "frames": ["umibozu","umibozu_2"], "actor": "creature", "tags": ["fly","pond","scary"], "rows": [
        "..GGGG..",
        ".GGGGGG.",
        ".GlGGlG.",
        ".GGGGGG.",
        "GGGGGGGG",
        "GGGGGGGG",
        "GG.GG.GG",
        "G...G..G"
      ]},
      {"id": "umibozu_2", "name": "Umibōzu, frame 2", "hidden": true, "rows": [
        "........",
        "..GGGG..",
        ".GGGGGG.",
        ".GlGGlG.",
        ".GGGGGG.",
        "GGGGGGGG",
        "GGGGGGGG",
        ".G.GG.G."
      ]},
      {"id": "cat", "name": "Cat", "actor": "cat", "frames": ["cat","cat","cat","cat","cat_sit_2","cat_sit_2","cat","cat","cat","cat_sit_3"], "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..ewwewwewwe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhhwe..",
        "ewe..ewwwwhhwe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmewwe..",
        "..ehhwwwwmehhe..",
        "...eeeeeeeeee..."
      ]},
      {"id": "cat_walk1", "name": "Cat walking 1", "hidden": true, "rows": [
        "................",
        ".......e......e.",
        ".ee...ewe....ewe",
        "ehhe..ewmeeeemwe",
        "ewhe..ewwwmmwwwe",
        ".ewe..ewwwwwwwwe",
        ".ewe..ewwewwewwe",
        ".ewweeewwhmmhwwe",
        "..ewwwwwwhhhhwe.",
        "..ewwwwwwwhhwe..",
        "..ewwwwwwwwwe...",
        "...ewwwwwwwwe...",
        "..ewemeemewe....",
        ".eweemeemeewe...",
        ".eheemeemeehe...",
        "..e..e..e..e...."
      ]},
      {"id": "cat_walk2", "name": "Cat walking 2", "hidden": true, "rows": [
        ".......e......e.",
        ".ee...ewe....ewe",
        "ehhe..ewmeeeemwe",
        "ewhe..ewwwmmwwwe",
        ".ewe..ewwwwwwwwe",
        ".ewe..ewwewwewwe",
        ".ewweeewwhmmhwwe",
        "..ewwwwwwhhhhwe.",
        "..ewwwwwwwhhwe..",
        "..ewwwwwwwwwe...",
        "...ewwwwwwwwe...",
        "...ewmeeemwe....",
        "...ewme.emwe....",
        "...ewme.emwe....",
        "...ehme.emhe....",
        "....ee...ee....."
      ]},
      {"id": "cat_sleep", "name": "Cat sleeping", "hidden": true, "frames": ["cat_sleep","cat_sleep","cat_sleep","cat_sleep_2","cat_sleep_2","cat_sleep_2"], "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "..........e..e..",
        "....eeee.eweewe.",
        "..eewwwweewwwwwe",
        ".ewwwwwwwwwwwwww",
        "ewwwwwwwwwwwwwww",
        "ewwwwwwwweeweewe",
        "ewwwwwwwwwhmhwwe",
        "ewwwwwwwwwhhhwe.",
        ".emmmmhhhhhhhe..",
        "..eeeeeeeeeee..."
      ]},
      {"id": "zzz", "name": "Sleep bubble", "hidden": true, "rows": [
        "........",
        ".....GGG",
        "......G.",
        ".....GGG",
        ".GG.....",
        "..G.....",
        ".GG.....",
        "........"
      ]},
      {"id": "cat_groom", "name": "Cat grooming", "hidden": true, "frames": ["cat_groom","cat_groom_2"], "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..eweewweewe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhehhe.",
        "ewe...ewwwhewe..",
        "ewe..ewwwwhewe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmeee...",
        "..ehhwwwwme.....",
        "...eeeeeee......"
      ]},
      {"id": "cat_stretch", "name": "Cat stretching", "hidden": true, "rows": [
        ".e..............",
        "ehe.............",
        "ewe.............",
        "ewe.............",
        "ewwee...........",
        ".ewwwe..........",
        ".ewwwwee......e.",
        ".ewwwwewe....ewe",
        ".ewwwwwwmeeeemwe",
        ".ewwwwwwwwmmwwwe",
        ".ewwwwwwwwwwwwwe",
        ".ewweewwwewwewwe",
        ".ewwe.ewwhmmhwwe",
        ".ewwe.ewwhhhhwe.",
        "ehhheewwwwwwwhhe",
        ".eee..eeeeeeeee."
      ]},
      {"id": "cat_loaf", "name": "Cat loafing", "hidden": true, "frames": ["cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf","cat_loaf_2"], "rows": [
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "...eeeewwwmmwwwe",
        "..ewwwewwwwwwwwe",
        ".ewwwwwwwewwewwe",
        "ewwwwwwwwhmmhwwe",
        "ewwwwwwwwhhhhwwe",
        "ewwwwwwwwwhhwwwe",
        "ewwwwwwwwwwwwwwe",
        "ewwwwwwwwwwwwwwe",
        "ehmmmmwwwwwwwwwe",
        ".ehhmmmwwwhhhhe.",
        "..eeeeeeeeeeee.."
      ]},
      {"id": "cat_crouch", "name": "Cat crouching", "hidden": true, "frames": ["cat_crouch","cat_crouch","cat_crouch","cat_crouch_2"], "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "...eeeewwwmmwwwe",
        ".eewwwwwwwwwwwwe",
        "ehwwwwwwwewwewwe",
        ".ewwwwwwwhmmhwwe",
        ".ewwwwwwwwhhhwe.",
        ".ewwwwwwwwwwwe..",
        ".ehhemmeehhemme.",
        "..ee.ee..ee.ee.."
      ]},
      {"id": "cat_pounce", "name": "Cat pouncing", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        ".e....ewwwmmwwwe",
        "ehe...ewwwwwwwwe",
        "ewhe..ewwewwewwe",
        ".ewweewwwhmmhwwe",
        "..ewwwwwwwhhhwe.",
        ".ewwwwwwwwwwhhe.",
        "ewwwwwwwwwwehhe.",
        "ewweewwwwee.ee..",
        "ehhe.eeee.......",
        ".ee.............",
        "................",
        "................",
        "................"
      ]},
      {"id": "cat_roll", "name": "Cat rolling over", "hidden": true, "frames": ["cat_roll","cat_roll_2"], "rows": [
        "................",
        "................",
        "................",
        "................",
        "...ee....ee.....",
        "..ehme..ehme....",
        "..ewme..ewme....",
        "..ewmeeeewmee...",
        ".ewhhhhhhhhwwee.",
        "ewwhhhhhhhhwwwwe",
        "wwwwhhhhhwwhmhwe",
        "wewwwwwwwwwewewe",
        "ewemmmmmmwwwwwwe",
        ".e.eeeeeeeweewe.",
        "..........e..e..",
        "................"
      ]},
      {"id": "cat_sit_2", "name": "Cat sit 2", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        ".e....ewwwwwwwwe",
        "ehe...ewwewwewwe",
        "ehe...ewwhmmhwwe",
        "ewe....ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhhwe..",
        "ewe..ewwwwhhwe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmewwe..",
        "..ehhwwwwmehhe..",
        "...eeeeeeeeee..."
      ]},
      {"id": "cat_sit_3", "name": "Cat sit 3", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..eweewweewe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhhwe..",
        "ewe..ewwwwhhwe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmewwe..",
        "..ehhwwwwmehhe..",
        "...eeeeeeeeee..."
      ]},
      {"id": "cat_walk3", "name": "Cat walk 3", "hidden": true, "rows": [
        ".......e......e.",
        ".ee...ewe....ewe",
        "ehhe..ewmeeeemwe",
        "ewhe..ewwwmmwwwe",
        ".ewe..ewwwwwwwwe",
        ".ewe..ewwewwewwe",
        ".ewweeewwhmmhwwe",
        "..ewwwwwwhhhhwe.",
        "..ewwwwwwwhhwe..",
        "..ewwwwwwwwwe...",
        "...ewwwwwwwwe...",
        "...ewmeeemwe....",
        "...ewme.emwe....",
        "...ewme.emwe....",
        "...ehme.emhe....",
        "....ee...ee....."
      ]},
      {"id": "cat_sleep_2", "name": "Cat sleep 2", "hidden": true, "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        "................",
        "....eee...e..e..",
        "...ewwwe.eweewe.",
        "..ewwwwweewwwwwe",
        ".ewwwwwwwwwwwwww",
        "ewwwwwwwwwwwwwww",
        "ewwwwwwwweeweewe",
        "ewwwwwwwwwhmhwwe",
        "ewwwwwwwwwhhhwe.",
        ".emmmmhhhhhhhe..",
        "..eeeeeeeeeee..."
      ]},
      {"id": "cat_groom_2", "name": "Cat groom 2", "hidden": true, "rows": [
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "......ewwwmmwwwe",
        "......ewwwwwwwwe",
        "..ee..eweewweewe",
        ".ehhe.ewwhmmhwwe",
        "ewhe...ewhhhhwe.",
        "ewe....ewwhhwe..",
        "ewe...ewwwhehhe.",
        "ewe..ewwwwhewe..",
        "ewweewwwwwhhwe..",
        ".ewewwwwwwhhwe..",
        ".ewwwwwwwmeee...",
        "..ehhwwwwme.....",
        "...eeeeeee......"
      ]},
      {"id": "cat_loaf_2", "name": "Cat loaf 2", "hidden": true, "rows": [
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "......ewmeeeemwe",
        "...eeeewwwmmwwwe",
        "..ewwwewwwwwwwwe",
        ".ewwwwwweewweewe",
        "ewwwwwwwwhmmhwwe",
        "ewwwwwwwwhhhhwwe",
        "ewwwwwwwwwhhwwwe",
        "ewwwwwwwwwwwwwwe",
        "ewwwwwwwwwwwwwwe",
        "ehmmmmwwwwwwwwwe",
        ".ehhmmmwwwhhhhe.",
        "..eeeeeeeeeeee.."
      ]},
      {"id": "cat_crouch_2", "name": "Cat crouch 2", "hidden": true, "rows": [
        "................",
        "................",
        "................",
        "................",
        "................",
        ".......e......e.",
        "......ewe....ewe",
        "...eeeewmeeeemwe",
        ".eewwwewwwmmwwwe",
        "ehewwwwwwwwwwwwe",
        "ewwwwwwwwewwewwe",
        ".ewwwwwwwhmmhwwe",
        ".ewwwwwwwwhhhwe.",
        ".ewwwwwwwwwwwe..",
        ".ehhemmeehhemme.",
        "..ee.ee..ee.ee.."
      ]},
      {"id": "cat_roll_2", "name": "Cat roll 2", "hidden": true, "rows": [
        "................",
        "................",
        "................",
        "....e.....e.....",
        "...ehe...ehe....",
        "..ewme..ewme....",
        "..ewme..ewme....",
        "..ewmeeeewmee...",
        ".ewhhhhhhhhwwee.",
        "ewwhhhhhhhhwwwwe",
        "wwwwhhhhhwwhmhwe",
        "wewwwwwwwwwewewe",
        "ewemmmmmmwwwwwwe",
        ".e.eeeeeeeweewe.",
        "..........e..e..",
        "................"
      ]}
    ],
    "cat": {"sit":"cat","walk":["cat_walk1","cat_walk2","cat_walk3"],"sleep":"cat_sleep","groom":"cat_groom","stretch":"cat_stretch","loaf":"cat_loaf","crouch":"cat_crouch","pounce":"cat_pounce","roll":"cat_roll","zzz":"zzz"},
    "zones": [
      {"id":"warm-sand","name":"Warm sand","color":"#e27c28","tags":["nap"]}
    ],
    "zoneMap": [
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, "warm-sand", "warm-sand", null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, "warm-sand", "warm-sand", null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]
    ],
    "actors": [
      {"type":"cat","sprite":"cat","x":10,"y":11},
      {"type":"creature","sprite":"crab","x":5,"y":3},
      {"type":"creature","sprite":"heron","x":18,"y":16},
      {"type":"creature","sprite":"swallowtail","x":12,"y":17},
      {"type":"creature","sprite":"umibozu","x":11,"y":0}
    ],
    "map": [
      [null, null, null, null, null, null, null, "sea", "sea", "sea", "sea", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", "sea"],
      [null, null, null, null, null, "dunegrass", "sea", "sea", "sea", "sea", "sea", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", "sea"],
      [null, null, null, "dunegrass", "dunegrass", "sea", "sea", "sea", "sea", "sea", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", "sea", "sea"],
      ["lantern", "lantern", "lantern", "dunegrass", "dunegrass", "dunegrass", null, "wave", "wave", "wave", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", "dunegrass", "dunegrass"],
      ["lantern", "lantern", "lantern", "dunegrass", "dunegrass", "dunegrass", null, "wave", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", "sea", "dunegrass", "dunegrass", "dunegrass"],
      [null, "spiderlily", "spiderlily", null, "dunegrass", null, null, "wave", "wave", "wave", "wave", "wave", "sea", "sea", "sea", "sea", "sea", "dunegrass", "dunegrass", "dunegrass"],
      ["maple", "iris", "spiderlily", "spiderlily", "spiderlily", null, null, "wave", "wave", "wave", null, null, null, null, "sea", "sea", "sea", null, null, null],
      ["maple", "maple", "spiderlily", "spiderlily", null, null, null, null, null, null, null, null, null, null, "sea", "sea", "wave", "sea", null, null],
      ["maple", "maple", null, null, null, null, null, null, null, null, null, null, null, "sea", "sea", "wave", "wave", "wave", null, null],
      ["pine", "pine", "pine", null, null, null, null, null, null, null, "hut", "hut", null, null, "sea", "wave", "wave", "wave", null, null],
      ["pine", "pine", "maple", "ginkgo", "ginkgo", "pine", null, null, null, null, "hut", "hut", null, null, "sea", "wave", "sea", "wave", "sea", "pebble"],
      ["pine", "pine", "maple", "ginkgo", "ginkgo", "pine", "shell", null, null, "pebble", null, "fishplate", null, null, "sea", "sea", "sea", "sea", "wave", "pebble"],
      ["pine", "pine", "maple", "ginkgo", "ginkgo", "pine", null, null, null, null, null, null, null, "shell", "sea", "sea", "sea", "sea", "sea", null],
      ["pine", "pine", "pine", "pine", "pine", "shell", "shell", null, null, null, null, null, "shell", "shell", null, "sea", "sea", "sea", "wave", "pebble"],
      ["pine", "maple", "pine", "ginkgo", null, "pebble", null, null, null, null, "pebble", null, null, "pebble", "pebble", null, null, "sea", "sea", "wave"],
      ["pine", "pine", "pine", null, "dunegrass", "dunegrass", "pebble", null, null, null, "shell", null, null, null, "pebble", null, null, null, null, "wave"],
      [null, "pine", "ginkgo", null, null, null, "pebble", null, null, null, "pebble", null, null, null, null, null, null, "pebble", null, "sea"],
      [null, "pine", "maple", "ginkgo", "ginkgo", "ginkgo", "pine", "pine", "pine", null, null, null, null, "iris", null, "pebble", null, null, "pebble", null],
      [null, "pine", "ginkgo", "ginkgo", "pine", "pine", "pine", "pine", "ginkgo", "ginkgo", "pine", "pine", "pine", "iris", "dunegrass", "dunegrass", null, null, null, "pebble"],
      ["pine", "pine", "pine", "pine", "pine", "pine", "pine", "ginkgo", "ginkgo", "ginkgo", "pine", "pine", null, "dunegrass", "dunegrass", "dunegrass", null, null, "pebble", "pebble"]
    ],
    "palettes": [
      {
        "name": "Japanese Woodblock",
        "colors": [
          {
            "key": "k",
            "name": "Paper",
            "hex": "#e3cfb4"
          },
          {
            "key": "d",
            "name": "Sand",
            "hex": "#d9ac8b"
          },
          {
            "key": "g",
            "name": "Pine",
            "hex": "#3e6958"
          },
          {
            "key": "G",
            "name": "Ink",
            "hex": "#2b2821"
          },
          {
            "key": "o",
            "name": "Persimmon",
            "hex": "#d4804d"
          },
          {
            "key": "y",
            "name": "Ochre",
            "hex": "#e0c872"
          },
          {
            "key": "r",
            "name": "Vermilion",
            "hex": "#b03a48"
          },
          {
            "key": "n",
            "name": "Wood",
            "hex": "#624c3c"
          },
          {
            "key": "b",
            "name": "Spray",
            "hex": "#5c8b93"
          },
          {
            "key": "B",
            "name": "Indigo",
            "hex": "#243d5c"
          },
          {
            "key": "p",
            "name": "Straw",
            "hex": "#b1a58d"
          },
          {
            "key": "l",
            "name": "Foam",
            "hex": "#e3cfb4"
          },
          {
            "key": "L",
            "name": "Slate",
            "hex": "#5d7275"
          },
          {
            "key": "w",
            "name": "Cat coat",
            "hex": "#f1f6f0"
          },
          {
            "key": "m",
            "name": "Cat markings",
            "hex": "#c9cfc6"
          },
          {
            "key": "e",
            "name": "Cat outline and eyes",
            "hex": "#3d3333"
          },
          {
            "key": "h",
            "name": "Cat light",
            "hex": "#ffffff"
          }
        ]
      }
    ],
    "activePalette": "Japanese Woodblock",
    "recipe": {
      "water": [
        "sea",
        "wave"
      ],
      "edge": [
        "pine"
      ],
      "grove": [
        "maple",
        "ginkgo"
      ],
      "flower": [
        "iris",
        "spiderlily"
      ],
      "grass": [
        "dunegrass"
      ],
      "speck": [
        "pebble",
        "shell"
      ],
      "rock": [
        "rock",
        "lantern"
      ],
      "home": [
        "hut"
      ],
      "food": [
        "fishplate"
      ],
      "creatureCount": 3,
      "scaryCount": 1,
      "abundance": {
        "water": 30,
        "edge": 11,
        "grove": 7,
        "flower": 5,
        "grass": 12,
        "speck": 12,
        "rock": 3
      },
      "clustering": {
        "water": 85,
        "edge": 75,
        "grove": 55,
        "flower": 55,
        "grass": 60,
        "speck": 15,
        "rock": 50
      }
    }
  }
];
