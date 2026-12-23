// Kedi, the one cat of Postcards from Kedi: name, personality, default coat and every pose (16×16, facing right,
// drawn into one 8-pixel tile at half the pixel size of the world: the same size, twice the detail).
// Data only. The name and the personality are fixed (they are the brand); the look is the player's to change:
// a coat fills the reserved colour slots CAT_KEYS in every palette, and the poses can be redrawn in the builder.

/** Reserved colour slots for the cat: coat, markings, outline and eyes, light (muzzle, chest, paws, tail tip). */
export const CAT_KEYS = ["w","m","e","h"];
export const CAT_SLOT_NAMES = {"w":"Cat coat","m":"Cat markings","e":"Cat outline and eyes","h":"Cat light"};
/** Pose names. walk holds a list of steps; the others one set of rows each. */
export const CAT_POSES = ["sit","walk","sleep","groom","stretch","loaf","crouch","pounce","roll"];

export const KEDI = {
  "name": "Kedi",
  "about": "A white cat who has to see everything.",
  "traits": {"curious":0.7,"playful":0.65,"lazy":0.35,"affectionate":0.6},
  "poses": {
    "sit": [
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
    ],
    "walk": [
      [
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
      ],
      [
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
      ],
      [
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
        "..emeweeweme....",
        ".emeeweeweeme...",
        ".emeeheeheeme...",
        "..e..e..e..e...."
      ],
      [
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
      ]
    ],
    "sleep": [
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
    ],
    "groom": [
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
    ],
    "stretch": [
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
    ],
    "loaf": [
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
    ],
    "crouch": [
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
    ],
    "pounce": [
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
    ],
    "roll": [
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
    ]
  },
  /* Held poses come alive: a pose plays "play" at one step each 0.4 s (the world's frame), 0 being the pose
     above and n its n-th drawing here. Walk steps follow the distance walked instead. */
  "idle": {
    "sit": {
      "play": [0,0,0,0,1,1,0,0,0,2],
      "draw": [
        [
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
        ],
        [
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
        ]
      ]
    },
    "sleep": {
      "play": [0,0,0,1,1,1],
      "draw": [
        [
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
        ]
      ]
    },
    "groom": {
      "play": [0,1],
      "draw": [
        [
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
        ]
      ]
    },
    "loaf": {
      "play": [0,0,0,0,0,0,0,1],
      "draw": [
        [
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
        ]
      ]
    },
    "crouch": {
      "play": [0,0,0,1],
      "draw": [
        [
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
        ]
      ]
    },
    "roll": {
      "play": [0,1],
      "draw": [
        [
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
        ]
      ]
    }
  }
};

/** Kedi as first drawn, 8×8. A world whose poses are still exactly this drawing is given the poses above when it loads. */
export const KEDI_8 = {
  "sit": ["........",".....w.w",".....wew",".....www","w...www.","w..wwww.",".wwwwww.","..w.w.w."],
  "walk": [["........","........",".....w.w","w....wew","w....www",".wwwwww.",".wwwwww.",".w...w.."],["........","........",".....w.w",".w...wew",".w...www",".wwwwww.",".wwwwww.","..w...w."]],
  "sleep": ["........","........","........","........","....w.w.",".wwwwww.","wwwwwwww",".wwwwww."],
  "groom": ["........",".....w.w","w....wew","w....www",".w..wwww",".wwwww.w",".wwwww..","..w.w..."],
  "stretch": ["........","........","w.......",".w...w.w",".www.wew",".wwwwww.",".w...www","w......w"],
  "loaf": ["........","........",".....w.w",".....wew","w.wwwwww","wwwwwwww",".wwwwww.","........"],
  "crouch": ["........","........","........","w....w.w",".w...wew",".wwwwwww","wwwwwwww",".w.w..ww"],
  "pounce": ["........","w.....w.",".w....ww","..wwwwew",".wwwwwww","w.....w.","........","........"],
  "roll": ["........","........",".w.w.w..",".w.w.w..",".wwwwww.","wwwwwwww",".wwwwemw","......w."]
};

/** Ready-made coats for Kedi, first is the default. Only colours: Kedi keeps the same shape in every coat. */
export const COATS = [
  { "id": "white", "name": "White", "coat": {"w":"#f1f6f0","m":"#c9cfc6","e":"#3d3333","h":"#ffffff"} },
  { "id": "cream", "name": "Cream", "coat": {"w":"#dbc9b4","m":"#c3a79c","e":"#9d807e","h":"#fcecd1"} },
  { "id": "ginger", "name": "Ginger", "coat": {"w":"#e8954a","m":"#b45a2c","e":"#3f2a22","h":"#f6ead4"} }
];
