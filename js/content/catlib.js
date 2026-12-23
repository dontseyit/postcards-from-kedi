// Kedi, the one cat of Postcards from Kedi: name, personality, default coat and every pose (16×16, facing right,
// drawn into one 8-pixel tile at half the pixel size of the world: the same size, twice the detail).
// Data only. The name and the personality are fixed (they are the brand); the look is the player's to change:
// a coat fills the reserved colour slots CAT_KEYS in every palette, and the poses can be redrawn in the builder.

/** Reserved colour slots for the cat: coat, markings, eyes, light. */
export const CAT_KEYS = ["w","m","e","h"];
export const CAT_SLOT_NAMES = {"w":"Cat coat","m":"Cat markings","e":"Cat eyes","h":"Cat light"};
/** Pose names. walk holds a list of steps; the others one set of rows each. */
export const CAT_POSES = ["sit","walk","sleep","groom","stretch","loaf","crouch","pounce","roll"];

export const KEDI = {
  "name": "Kedi",
  "about": "A white cat who has to see everything.",
  "traits": {"curious":0.7,"playful":0.65,"lazy":0.35,"affectionate":0.6},
  "poses": {
    "sit": [
      "................",
      "........w....w..",
      "........wm..mw..",
      "........wwwwwww.",
      "........wwwwwww.",
      "........wewwwew.",
      "........wwhmhww.",
      ".........whhhw..",
      ".w.......whhhw..",
      "w.......wwhhhw..",
      "w......wwwwhhw..",
      "w.....wwwwwhww..",
      ".w...wwwwwwmww..",
      ".ww.wwwwwwwmww..",
      "..wwwwwwwwwmww..",
      "...mmmwwwwmwwww."
    ],
    "walk": [
      [
        "................",
        "................",
        ".........w.....w",
        "w........wm...mw",
        "w........wwwwwww",
        ".w.......wwwwwww",
        ".w.......wewwwew",
        "..w......wwhmhww",
        "..wwwwwwwwwhhhw.",
        "..wwwwwwwwwwhww.",
        "..wwwwwwwwwwww..",
        "...wwwwwwwwwww..",
        "...wwmwwwwmwww..",
        "..ww..m...m..ww.",
        ".ww...m...m...ww",
        ".w....mm..mm...w"
      ],
      [
        "................",
        "................",
        "................",
        ".........w.....w",
        "w........wm...mw",
        "w........wwwwwww",
        ".w.......wwwwwww",
        ".w.......wewwwew",
        "..w......wwhmhww",
        "..wwwwwwwwwhhhw.",
        "..wwwwwwwwwwhww.",
        "..wwwwwwwwwwww..",
        "...wwwwwwwwwww..",
        "...ww.m..m.ww...",
        "...ww.m..m.ww...",
        "...ww.mm.mmww..."
      ]
    ],
    "sleep": [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "..........w...w.",
      "..........wm.mw.",
      "....wwwwwwwwwww.",
      "..wwwwwwwwwwwwww",
      ".wwwwwwwwwmmwmmw",
      ".wwwwwwwwwwwwmww",
      ".wwwwwwwwwwwwww.",
      ".wmwwwwwwwwwwww.",
      "..mmmmmmmmmmmm.."
    ],
    "groom": [
      "................",
      "................",
      "........w....w..",
      "........wm..mw..",
      "........wwwwwww.",
      "........wwwwwww.",
      "........wmmwmmw.",
      "w.......wwhmhw..",
      "w........whhh.ww",
      ".w......wwhhh.ww",
      ".w.....wwwwhhwww",
      ".w....wwwwwhhww.",
      ".w...wwwwwwmww..",
      ".ww.wwwwwwwmww..",
      "..wwwwwwwwwmww..",
      "...mmmwwwwmwwww."
    ],
    "stretch": [
      "................",
      "................",
      ".w..............",
      ".w..............",
      "..w.............",
      "..ww............",
      "..wwww..........",
      "..wwwwww...w...w",
      "..wwwwwwww.wm.mw",
      "..wwwwwwwwwwwwww",
      "..ww.wwwwwwwwwww",
      "..ww..wwwwwewwew",
      "..ww....wwwwhmhw",
      "..ww.....wwwwww.",
      "..ww......mmmmmm",
      ".www.....wwwwwww"
    ],
    "loaf": [
      "................",
      "................",
      "................",
      "................",
      "................",
      "........w....w..",
      "........wm..mw..",
      "........wwwwwww.",
      "........wwwwwww.",
      "...wwwwwwewwwew.",
      ".wwwwwwwwwhmhww.",
      "wwwwwwwwwwhhhww.",
      "wwwwwwwwwwwhwww.",
      "wwwwwwwwwwwwwww.",
      ".wwwwwwwwwwwwww.",
      "..mmmmmmmmmmmm.."
    ],
    "crouch": [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "...........w...w",
      "...........wm.mw",
      "...........wwwww",
      "....wwwwwwwwwwww",
      "w..wwwwwwwwwewwe",
      ".wwwwwwwwwwwwhmh",
      "..wwwwwwwwwwwww.",
      "..wwwwwwwwwwwww.",
      "..mwwwwwwwwwwmw.",
      ".mmmm...mmmmmmmm"
    ],
    "pounce": [
      "................",
      "...........w...w",
      "w..........wm.mw",
      "w..........wwwww",
      ".w.........wwwww",
      ".ww........wewwe",
      "..wwwwwwwwwwhmhw",
      "..wwwwwwwwwwwhw.",
      "..wwwwwwwwwwwwww",
      ".www.wwwwwwww.ww",
      "ww.....wwww...ww",
      "w...............",
      "................",
      "................",
      "................",
      "................"
    ],
    "roll": [
      "................",
      "................",
      "................",
      "................",
      "................",
      "................",
      "..mm.ww...mm.ww.",
      "..m..w....m..w..",
      "..m..w....m..w..",
      ".wwwwwwwwwwwwww.",
      "wwhhhhhhhhhhwwww",
      "wwwhhhhhhhhwwmww",
      "w.wwwwwwwwwewwew",
      ".w.mmmmmmmmwwwww",
      "..........ww..ww",
      "................"
    ]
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
