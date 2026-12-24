// World data. Every room is 10x8 tiles. Rooms on the same map connect edge to edge.
//
// Outdoors: . grass  , tuft  * flower  " tall grass (cut it)  : path  s snow
//           T tree  ^ rock  ~ water  b bramble (burn it)  O pit  g grave  n sign
//           C cactus  Y palm  m mud (slow)  = bridge  % cracked rock (blast it)
//           r roof  h house wall  d house door  t tower wall  Z sealed tower door  D doorway
// Indoors:  _ floor  # wall  l unlit torch  i lit torch  S statue  p pot (smash it)
//           L locked door  X shutter  U stairs out  M doormat  c counter  k bookshelf
// Made at runtime: I ice

const SAND = { base: ':', music: 'desert' }, BOG = { music: 'marsh' };
const R = (tiles, o = {}) => ({ tiles: tiles.trim().split('\n').map(r => r.trim()), ents: [], items: [], ...o });

export const MAPS = {
  world: { base: '.', music: 'world', rooms: {
    '0,0': R(`
      ^^^^^^^^^^
      ^^^^D^^^^^
      ^..::...,^
      ^..:...".^
      ^.,:..T..^
      ^...:....^
      ^".,::..^^
      ^^^^..^^^^`, { name: 'Whistling Bluff', warps: { '4,1': ['gale', 1, 1, 5, 5] }, ents: [['bat', 7, 3], ['skeleton', 6, 5]] }),
    '1,0': R(`
      TTTTTTTTTT
      T.*.~~.*.T
      T..~~~~..T
      T*.~~~~.*T
      T...~~...T
      T.*....*.T
      T........T
      TTTT..TTTT`, { name: 'Spirit Spring', ents: [['spirit', 5, 5]], items: [['mana', 2, 6]] }),
    '2,0': R(`
      ^^^ttt^^^^
      ^..ttt...^
      ^..tZt...^
      ^...:.....
      ^...:.....
      ^OOOOOOOO^
      ^...::...^
      ^^^^..^^^^`, { name: 'Hollow Tower', warps: { '4,2': ['tower', 0, 3, 5, 5] }, ents: [['bat', 7, 2], ['stone', 7, 6]] }),
    '3,0': R(`
      ^^^^^^^^^^
      ^....^...^
      ^.,..O...^
      .....O...^
      .....O...^
      ^..,.O...^
      ^....^...^
      ^^^^^^^^^^`, { name: 'Windy Peak', ents: [['skeleton', 3, 2], ['skeleton', 3, 5]], items: [['heart+', 7, 3]] }),
    '0,1': R(`
      TTTT..TTTT
      T~..::..~T
      T~~~~~~~~T
      T~~~~~::::
      T.~~:::::.
      T..::.,..T
      T.,...n..T
      TTTTTTTTTT`, { name: 'Mirror Lake', ents: [['slime', 3, 5], ['slime', 7, 5]],
        signs: { '6,6': 'MIRROR LAKE\nNo bridge. No boat. Try again in winter.' } }),
    '1,1': R(`
      TTTT..TTTT
      T...bb...T
      T.,....*.T
      .....:....
      ::::::::::
      T...::.".T
      T"..::..,T
      TTTT..TTTT`, { name: 'Crossroads', ents: [['slime', 2, 2], ['slime', 7, 5]] }),
    '2,1': R(`
      ^^^^..^^^^
      ^D^.:...^^
      ^%..:.,..^
      ....:..".^
      ::::::...^
      ^..,.:.T.^
      ^"...:...^
      ^^^^..^^^^`, { name: 'Stony Hills', warps: { '1,1': ['grotto', 4, 0, 5, 5] }, ents: [['bat', 2, 2], ['skeleton', 7, 2]] }),
    '3,1': R(`
      ^^^^^^^^^^
      ^ss^^^sss^
      ^ss^D^sss^
      ^sss:ssss^
      ^sTs:ssTs^
      ^sss:ssss^
      ^sss::sss^
      ^^^^::^^^^`, { name: 'Snowdrift Pass', base: 's', warps: { '4,2': ['frost', 0, 1, 5, 5] }, ents: [['slime', 7, 3], ['slime', 2, 5]] }),
    '0,2': R(`
      TTTTTTTTTT
      T.."".,..T
      T.T."".T.T
      T..T......
      T.,..T....
      T"".T..".T
      TT"....TTT
      TTTT..TTTT`, { name: 'Whisper Wood', ents: [['slime', 5, 5], ['slime', 2, 3]] }),
    '1,2': R(`
      TTTT..TTTT
      T.rrr.rrrT
      T.hdh.hdhT
      ...:...:..
      ..,:::::..
      T..*..n..T
      T,......*T
      TTTT..TTTT`, { name: 'Runewood', safe: true, warps: { '3,2': ['home', 0, 0, 5, 5], '7,2': ['shop', 0, 0, 5, 5] },
        ents: [['girl', 2, 5], ['stone', 8, 5]],
        signs: { '6,5': 'RUNEWOOD\nLeft: the Elder. Right: Pip\'s Oddments. Please do not burn the hedges.' } }),
    '2,2': R(`
      TTTT..TTTT
      T.,....*.T
      T..""..".T
      ..."".....
      ....,.....
      T*.....,.T
      T..T""T..T
      TTTTTTTTTT`, { name: 'Bee Meadow', ents: [['slime', 6, 2], ['bat', 7, 5]] }),
    '3,2': R(`
      ^^^^..^^^^
      T...bb...^
      T.,....n.^
      ..........
      ....,.....
      T........^
      TT..""..TT
      TTTTTTTTTT`, { name: 'Bramble Gate', ents: [['skeleton', 6, 5], ['slime', 3, 5]],
        signs: { '7,2': 'SNOWDRIFT PASS\nClosed: brambles. Only fire will shift them.' } }),
    '0,3': R(`
      TTTT..TTTT
      T........T
      T.g.g.g..T
      T...,....T
      T.g.^^^.,T
      T...^D^..T
      Tg...:..gT
      TTTTTTTTTT`, { name: 'Old Graves', warps: { '5,5': ['crypt', 0, 1, 5, 5] }, ents: [['bat', 7, 3], ['skeleton', 2, 5]], items: [['firefly', 8, 1]] }),
    '1,3': R(`
      TTTT..TTTT
      T..,.....T
      T........T
      T::::.....
      T:::::::::
      T:~~==:::~
      ~~~~==~~~~
      ~~~~==~~~~`, { name: 'Quiet Shore', ents: [['fisher', 2, 4], ['slime', 7, 2]] }),
    '2,3': R(`
      TTTTTTTTTT
      T..n..~~TT
      T.....~~TT
      ..::::~~::
      ::::::~~::
      ~:::::~~~T
      ~~~~~~~~~~
      ~~~~~~~~~~`, { name: 'Shell Cove', ents: [['slime', 4, 3], ['slime', 3, 5]],
        signs: { '3,1': 'Someone scratched: "I left my heart on the island."' } }),
    '3,3': R(`
      ~~~~~~~~~~
      ~~.....~~~
      ~..T.,..~~
      :::.....~~
      :::.....~~
      ~..,.T..~~
      ~~:::::~~~
      ~~~~~~~~~~`, { name: 'Lost Island', items: [['heart+', 6, 4]] }),

    // ---- the east: Amber Sands
    '4,0': R(`
      ^^^^^^^^^^
      ^:::^:::^^
      ^:C:^::::^
      ^::::::C::
      ^:C:::::::
      ^::::C:::^
      ^^:::::::^
      ^^^^::^^^^`, { name: 'Sunstroke Ridge', ...SAND, ents: [['scorpion', 6, 2], ['bat', 2, 1], ['scorpion', 3, 5]] }),
    '5,0': R(`
      ^^^^^^^^^^
      ^::::::::^
      ^:Y~~~~:C^
      ::~~::~~::
      ::~~~~~~::
      ^:Y~~~~Y:^
      ^::::::::^
      ^^^^^^^^^^`, { name: 'Oasis', ...SAND, ents: [['crab', 4, 1], ['crab', 5, 6]], items: [['firefly', 4, 3]] }),
    '6,0': R(`
      ^^^^^^^^^^
      ^::^^^^::^
      ^::^^D^::^
      ::::::::C^
      :::::::::^
      ^:C::::::^
      ^::::C:::^
      ^^^^^^^^^^`, { name: 'Storm Vault', ...SAND, warps: { '5,2': ['vault', 1, 2, 5, 5] }, ents: [['scorpion', 3, 5], ['skeleton', 7, 4]], items: [['firefly', 8, 1]] }),
    '4,1': R(`
      ^^^^::^^^^
      ^:::::C::^
      ^:C::::::^
      ^:::^^::::
      ^::^^^::::
      ^::::::C:^
      ^:C::::::^
      ^^^^::^^^^`, { name: 'Amber Sands', ...SAND, ents: [['scorpion', 7, 2], ['scorpion', 2, 4]] }),
    '5,1': R(`
      ^^^^^^^^^^
      ^:rrr:rrr^
      ^:hdh:hdh^
      ::::::::::
      ::::~~::::
      ^Y::~~::Y^
      ^::::::n:^
      ^^^^::^^^^`, { name: 'Dusthaven', ...SAND, safe: true, warps: { '3,2': ['tent', 0, 0, 5, 5], '7,2': ['bazaar', 0, 0, 5, 5] }, ents: [['stone', 2, 6]],
        signs: { '7,6': 'DUSTHAVEN\nLeft: Nomad Isra. Right: Zaza\'s Bazaar. Shake out your boots.' } }),
    '6,1': R(`
      ^^^^^^^^^^
      ^::^^D^^:^
      ^::^^%^^:^
      ::::::::C^
      :::C:::::^
      ^::::::::^
      ^:C::::::^
      ^^^^::^^^^`, { name: 'Cracked Cliffs', ...SAND, warps: { '5,1': ['grotto', 0, 0, 5, 5] }, ents: [['skeleton', 7, 5], ['scorpion', 2, 5]] }),
    '4,2': R(`
      ^^^^::^^^^
      ^:O::::::^
      ^:O::::C:^
      ::O:::::::
      ::O:::::::
      ^:O::C:::^
      ^:O::::::^
      ^^^^^^^^^^`, { name: 'The Long Drop', ...SAND, ents: [['bat', 6, 2], ['scorpion', 7, 5]] }),
    '5,2': R(`
      ^^^^::^^^^
      ^::::::C:^
      ^:C::::::^
      :::::^^:::
      ::::^^^:::
      ^::::::::^
      ^C::::C::^
      ^^^^::^^^^`, { name: 'Amber Sands', ...SAND, ents: [['scorpion', 3, 5], ['bat', 7, 2]] }),
    '6,2': R(`
      ^^^^::^^^^
      ^:C::::::^
      ^:::::YY:^
      :::::::~~^
      ::::::~~~^
      ^:C:::Y~:^
      ^::::::::^
      ^^^^::^^^^`, { name: 'Palm Hollow', ...SAND, ents: [['crab', 4, 2], ['crab', 4, 5]] }),
    '4,3': R(`
      ^^^^^^^^^^
      ^::::::::^
      ^:C:::C::^
      ^:::::::::
      ^:::::::::
      ^:C:::C::^
      ^::::::::^
      ^^^^^^^^^^`, { name: 'Scorpion Nest', ...SAND, clear: true, ents: [['scorpion', 3, 2], ['scorpion', 3, 5], ['scorpion', 6, 3]], items: [['firefly', 1, 3, 'clear'], ['purse', 2, 4, 'clear']] }),
    '5,3': R(`
      ^^^^::^^^^
      ^::::::::^
      ^::C:::::^
      ::::::::::
      ::::::C:::
      ^::::::::^
      ^OOOOOOOO^
      ^^^^::^^^^`, { name: 'Southern Drop', ...SAND, ents: [['bat', 2, 2], ['skeleton', 7, 2]] }),
    '6,3': R(`
      ^^^^::^^^^
      ^::g::g::^
      ^:::::::C^
      ::::g:::g^
      :::::::::^
      ^:g::g:::^
      ^C:::::::^
      ^^^^^^^^^^`, { name: 'Buried Kings', ...SAND, ents: [['skeleton', 2, 2], ['skeleton', 6, 4], ['wisp', 7, 6]] }),

    // ---- the south-west: Murkwater
    '0,4': R(`
      TTTTTTTTTT
      T.mm.,".TT
      T.mmm.."~T
      T..mm.....
      T"........
      T~~.mm.."T
      T~~..mm..T
      TTTT..TTTT`, { name: 'Murkwater', ...BOG, ents: [['toad', 5, 3], ['slime', 7, 5]], items: [['firefly', 1, 1]] }),
    '1,4': R(`
      ~~~~==~~~~
      ~~~~==~~~~
      T....:..,T
      ....:::...
      ..m..:....
      T.mm...".T
      T..m.".".T
      TTTT..TTTT`, { name: 'Marsh Landing', ...BOG, ents: [['stone', 7, 2], ['slime', 2, 5]] }),
    '2,4': R(`
      TTTTTTTTTT
      T~~~~~~~~T
      T~..mm.~~T
      ....mm====
      ....mm====
      T~..mm.~~T
      T~~~~~~~~T
      TTTTTTTTTT`, { name: 'Sinking Path', ...BOG, ents: [['toad', 5, 3], ['bat', 8, 4]] }),
    '3,4': R(`
      TTTTTTTTTT
      T.*..~..*T
      T..~~~~..T
      ==.~~~~...
      ==.~~~~...
      T..~~~~..T
      T.*....*.T
      TTTT..TTTT`, { name: 'Lily Pool', ...BOG, ents: [['toad', 2, 5], ['toad', 7, 2]] }),
    '0,5': R(`
      TTTT..TTTT
      T.rrr...~T
      T.hdh..~~T
      T..:......
      T.,:......
      T..m.."~~T
      T~~~mm~~~T
      TTTTTTTTTT`, { name: "Moggin's Hut", ...BOG, safe: true, warps: { '3,2': ['hut', 0, 0, 5, 5] } }),
    '1,5': R(`
      TTTT..TTTT
      T.m....."T
      T.mm..T..T
      ....m.....
      ..........
      T"..mm.g.T
      T.T..m...T
      TTTTTTTTTT`, { name: 'Murkwater', ...BOG, ents: [['toad', 6, 5], ['wisp', 2, 1]] }),
    '2,5': R(`
      TTTTTTTTTT
      T..~~~~..T
      T.~~..~~.T
      ..~~..~~..
      ..~~~~~~..
      T.~~~~~~.T
      T........T
      TTTTTTTTTT`, { name: 'Moonpool', ...BOG, ents: [['toad', 1, 6], ['bat', 8, 1]], items: [['firefly', 4, 2]] }),
    '3,5': R(`
      TTTT..TTTT
      T.".....,T
      T..T..T..T
      ..........
      ....,.....
      T..T..T..T
      T.,..."".T
      TTTTTTTTTT`, { name: 'Tanglewood', ents: [['skeleton', 5, 3], ['slime', 2, 1], ['slime', 7, 5]] }),

    // ---- the south-east: Far Coast
    '4,4': R(`
      TTTTTTTTTT
      T..T..""TT
      T.,..T...T
      ...T....T.
      .....T....
      T.T.....,T
      T..".T.*.T
      TTTTTTTTTT`, { name: 'Russet Wood', ents: [['skeleton', 7, 2], ['slime', 3, 5], ['slime', 1, 2]] }),
    '5,4': R(`
      ^^^^::^^^^
      T...::...T
      T.,.::.n.T
      ....::....
      ::::::::::
      T...::.,.T
      T.*.::...T
      TTTT::TTTT`, { name: 'Southmeet', ents: [['slime', 2, 5], ['bat', 7, 5]],
        signs: { '7,2': 'North: Amber Sands\nSouth: Gullhaven\nWest: Murkwater. Why, though?' } }),
    '6,4': R(`
      ^^^^^^^^^^
      T.^^D^^..T
      T.^^%^^..T
      .........T
      :::::....T
      T...::"".T
      T.,.::""*T
      TTTT::TTTT`, { name: 'Hollow Knoll', warps: { '4,1': ['grotto', 2, 0, 5, 5] }, ents: [['skeleton', 7, 3], ['slime', 2, 5]] }),
    '4,5': R(`
      TTTTTTTTTT
      T..,....,T
      T........T
      ::::::::::
      ::::::::::
      ~~:::::~~~
      ~~~~~~~~~~
      ~~~~~~~~~~`, { name: 'Pebble Beach', ents: [['crab', 3, 3], ['crab', 6, 5]] }),
    '5,5': R(`
      TTTT::TTTT
      T.rrr::..T
      T.hdh::.nT
      ::::::::::
      ::::::::::
      ~~~==~~~~~
      ~~~==~~~~~
      ~~~~~~~~~~`, { name: 'Gullhaven', safe: true, warps: { '3,2': ['cabin', 0, 0, 5, 5] }, ents: [['stone', 7, 1]],
        signs: { '8,2': 'GULLHAVEN\nThe ferry is cancelled until someone relights the sky.' } }),
    '6,5': R(`
      TTTT::TTTT
      T...::tt.T
      T..:::tt.T
      ::::::tt:~
      :::::::::~
      ~:::::::~~
      ~~:Y::~~~~
      ~~~~~~~~~~`, { name: 'Old Lighthouse', ents: [['crab', 3, 3], ['crab', 4, 5]], items: [['firefly', 8, 1]] }),
  } },

  home: { base: '_', music: 'world', rooms: { '0,0': R(`
      ##########
      #kk____ki#
      #________#
      #________#
      #_p____p_#
      #________#
      #____M___#
      ##########`, { name: "Elder's house", safe: true, warps: { '5,6': ['world', 1, 2, 3, 3, 'down'] }, ents: [['elder', 5, 2]] }) } },

  shop: { base: '_', music: 'world', rooms: { '0,0': R(`
      ##########
      #kkk__kkk#
      #________#
      #_cccccc_#
      #________#
      #________#
      #____M___#
      ##########`, { name: "Pip's Oddments", safe: true, warps: { '5,6': ['world', 1, 2, 7, 3, 'down'] }, ents: [['pip', 5, 2]],
        shop: { '2,3': ['elixir', 15], '4,3': ['mana', 30], '7,3': ['heart+', 40] } }) } },

  tent: { base: '_', music: 'desert', rooms: { '0,0': R(`
      ##########
      #kk____ki#
      #________#
      #________#
      #_p____p_#
      #________#
      #____M___#
      ##########`, { name: "Isra's Tent", safe: true, warps: { '5,6': ['world', 5, 1, 3, 3, 'down'] }, ents: [['nomad', 5, 2]] }) } },

  bazaar: { base: '_', music: 'desert', rooms: { '0,0': R(`
      ##########
      #kk____ki#
      #________#
      #_cccccc_#
      #________#
      #________#
      #____M___#
      ##########`, { name: "Zaza's Bazaar", safe: true, warps: { '5,6': ['world', 5, 1, 7, 3, 'down'] }, ents: [['zaza', 5, 2]], shop: { '3,3': ['elixir', 20], '7,3': ['mana', 50] } }) } },

  hut: { base: '_', music: 'marsh', rooms: { '0,0': R(`
      ##########
      #kk____ki#
      #________#
      #________#
      #_p____p_#
      #________#
      #____M___#
      ##########`, { name: "Moggin's Hut", safe: true, warps: { '5,6': ['world', 0, 5, 3, 3, 'down'] }, ents: [['witch', 5, 2]] }) } },

  cabin: { base: '_', music: 'world', rooms: { '0,0': R(`
      ##########
      #kk____ki#
      #________#
      #________#
      #_p____p_#
      #________#
      #____M___#
      ##########`, { name: "Sailor's Cabin", safe: true, warps: { '5,6': ['world', 5, 5, 3, 3, 'down'] }, ents: [['sailor', 5, 2]] }) } },

  grotto: { base: '_', music: 'cave', rooms: {
    '0,0': R(`
      ##########
      #i_p__p_i#
      #_p____p_#
      #________#
      #_p____p_#
      #________#
      #____U___#
      ##########`, { name: 'Secret Grotto', warps: { '5,6': ['world', 6, 1, 5, 3, 'down'] }, items: [['heart+', 5, 2]] }),
    '2,0': R(`
      ##########
      #i_p__p_i#
      #_p____p_#
      #________#
      #_p____p_#
      #________#
      #____U___#
      ##########`, { name: 'Secret Grotto', warps: { '5,6': ['world', 6, 4, 4, 3, 'down'] }, items: [['firefly', 4, 2], ['purse', 5, 2]] }),
    '4,0': R(`
      ##########
      #i_p__p_i#
      #_p____p_#
      #________#
      #_p____p_#
      #________#
      #____U___#
      ##########`, { name: 'Secret Grotto', warps: { '5,6': ['world', 2, 1, 1, 3, 'down'] }, items: [['mana', 5, 2]] }),
  } },

  vault: { base: '_', music: 'cave', rooms: {
    '1,2': R(`
      ####LL####
      #i______i#
      #__p__p__#
      __________
      __________
      #__p__p__#
      #____U___#
      ##########`, { name: 'Storm Vault', warps: { '5,6': ['world', 6, 0, 5, 3, 'down'] }, ents: [['scorpion', 2, 1], ['bat', 7, 1]] }),
    '2,2': R(`
      ##########
      #__O__O__#
      #__O__O__#
      ___O__O__#
      ___O__O__#
      #__O__O__#
      #__O__O__#
      ##########`, { name: 'Broken Bridge', ents: [['skeleton', 4, 2], ['bat', 7, 5]], items: [['key', 8, 3]] }),
    '0,2': R(`
      ##########
      #i______i#
      #_S____S_#
      #_________
      #_________
      #_S____S_#
      #i______i#
      ##########`, { name: 'Guard Room', clear: true, ents: [['knight', 2, 3], ['mage', 4, 1]], items: [['mana', 4, 3, 'clear']] }),
    '1,1': R(`
      ####XX####
      #l__OO__l#
      #~~~__~~~#
      #________#
      #________#
      #~~~~~~~~#
      #________#
      ####__####`, { name: 'Flooded Hall', torches: true, ents: [['wisp', 2, 3], ['wisp', 7, 3]] }),
    '1,0': R(`
      ##########
      #i______i#
      #________#
      #________#
      #________#
      #________#
      #i______i#
      ####__####`, { name: 'Storm Shrine', clear: true, ents: [['golem', 4, 1]], items: [['storm', 5, 3, 'clear']] }),
  } },

  crypt: { base: '_', music: 'cave', rooms: {
    '0,1': R(`
      ####LL####
      #i______i#
      #__#__#__#
      #_________
      #_________
      #__#__#__#
      #____U___#
      ##########`, { name: 'Ember Crypt', warps: { '5,6': ['world', 0, 3, 5, 6, 'down'] }, ents: [['bat', 2, 1], ['slime', 7, 2]] }),
    '1,1': R(`
      ##########
      #____O___#
      #__O_____#
      _______O_#
      _________#
      #__O___O_#
      #_p____p_#
      ##########`, { name: 'Ember Crypt', clear: true, ents: [['skeleton', 6, 2], ['skeleton', 6, 5], ['slime', 8, 1]], items: [['key', 6, 4, 'clear']] }),
    '0,0': R(`
      ##########
      #i______i#
      #__####__#
      #________X
      #________X
      #__####__#
      #________#
      ####__####`, { name: 'Ember Crypt', clear: 'open', ents: [['skeleton', 2, 3], ['bat', 7, 1], ['bat', 2, 1]] }),
    '1,0': R(`
      ##########
      #i__i__i_#
      #________#
      _________#
      _________#
      #________#
      #i__i__i_#
      ##########`, { name: 'Ember Shrine', clear: true, ents: [['knight', 7, 3]], items: [['ember', 5, 3, 'clear']] }),
  } },

  frost: { base: '_', music: 'cave', rooms: {
    '0,1': R(`
      ##########
      #________#
      #_p____p_#
      #________X
      #________X
      #_l____l_#
      #____U___#
      ##########`, { name: 'Frost Cave', warps: { '5,6': ['world', 3, 1, 4, 3, 'down'] }, torches: true, ents: [['slime', 3, 2], ['bat', 7, 1]] }),
    '1,1': R(`
      ####__####
      ####bb####
      #________#
      ____OO___#
      ____OO___#
      #________#
      #_p____p_#
      ##########`, { name: 'Frost Cave', ents: [['skeleton', 7, 3], ['slime', 3, 5], ['slime', 6, 5]] }),
    '1,0': R(`
      ##########
      #l__OO__l#
      #___OO___#
      X________#
      X________#
      #_O____O_#
      #l______l#
      ####__####`, { name: 'Frost Cave', torches: true, ents: [['bat', 2, 2], ['bat', 7, 2], ['skeleton', 7, 4]] }),
    '0,0': R(`
      ##########
      #i______i#
      #_p____p_#
      #_________
      #_________
      #_p____p_#
      #i______i#
      ##########`, { name: 'Frost Shrine', clear: true, ents: [['bigslime', 3, 3]], items: [['frost', 4, 3, 'clear']] }),
  } },

  gale: { base: '_', music: 'cave', rooms: {
    '1,1': R(`
      ####__####
      #__~~~~__#
      #~~~~~~~~#
      L________#
      L________#
      #_i____i_#
      #____U___#
      ##########`, { name: 'Gale Cavern', warps: { '5,6': ['world', 0, 0, 4, 2, 'down'] }, ents: [['wisp', 2, 4], ['bat', 7, 3]] }),
    '1,0': R(`
      ##########
      #_~~~~~~_#
      #_~____~_#
      #_~____~_#
      #_~~~~~~_#
      #________#
      #_p____p_#
      ####__####`, { name: 'Gale Cavern', ents: [['wisp', 1, 2], ['wisp', 8, 2]], items: [['key', 4, 2]] }),
    '0,1': R(`
      ####XX####
      #l______l#
      #_~~~~~~_#
      #_~~______
      #_~~______
      #_~~~~~~_#
      #l______l#
      ##########`, { name: 'Gale Cavern', torches: true, ents: [['wisp', 5, 1], ['skeleton', 3, 6], ['wisp', 1, 3]] }),
    '0,0': R(`
      ##########
      #i__##__i#
      #________#
      #__O__O__#
      #__O__O__#
      #________#
      #i______i#
      ####__####`, { name: 'Gale Shrine', clear: true, ents: [['mage', 2, 2], ['mage', 7, 2]], items: [['gale', 5, 3, 'clear']] }),
  } },

  tower: { base: '_', music: 'cave', rooms: {
    '0,3': R(`
      ####XX####
      #i______i#
      #_S____S_#
      #________#
      #________#
      #_S____S_#
      #____U___#
      ##########`, { name: 'Hollow Tower', warps: { '5,6': ['world', 2, 0, 4, 3, 'down'] }, clear: 'open', ents: [['knight', 5, 2], ['wisp', 2, 1], ['wisp', 7, 1]] }),
    '0,2': R(`
      ####__####
      #l__bb__l#
      #OOOOOOOO#
      #________#
      #~~~~~~~~#
      #~~~~~~~~#
      #________#
      ####__####`, { name: 'Hall of Trials', ents: [['bat', 2, 3], ['bat', 7, 3]] }),
    '0,1': R(`
      ####__####
      #i______i#
      #_S____S_#
      #________#
      #________#
      #_S____S_#
      #i______i#
      ####__####`, { name: 'Last Light', safe: true, checkpoint: true, ents: [['spirit', 7, 3]] }),
    '0,0': R(`
      ##########
      #i______i#
      #________#
      #________#
      #________#
      #________#
      #i______i#
      ####__####`, { name: 'Throne of Ash', music: 'boss', clear: true, ents: [['king', 4, 1]], items: [['lantern', 5, 3, 'clear']] }),
  } },
};

export const SOLID = new Set([...'T^~bgnrhtZ#liSpLXckCY%']);
export const START = ['world', 1, 2, 5, 4];
export const FLIES = 8;
// Waystones: room -> where you arrive
export const STONES = { '1,2': [7, 5], '2,0': [6, 6], '5,1': [3, 6], '1,4': [7, 3], '5,5': [7, 2] };

// What to do next: shown on the pause screen and by the Elder.
export function objective(G) {
  const s = G.s;
  if (!s.spells.includes('ember')) return 'Find the EMBER rune in the crypt. Go west, then south to the Old Graves.';
  if (!s.spells.includes('frost')) return 'Burn the brambles far to the east, then seek the FROST rune in the snow.';
  if (!s.spells.includes('gale')) return 'Freeze a path over Mirror Lake, north-west. The GALE rune sleeps on the bluff.';
  if (!s.spells.includes('storm')) return 'Dash the Long Drop, east of Bramble Gate. The STORM rune lies in the far desert.';
  return 'Climb the Hollow Tower beyond the Stony Hills. Dash over the chasm.';
}

const girlChat = G => [G.s.spells.length > 1 ? 'Wow, you can do ICE? Do the pond! Do the pond!'
    : G.s.spells.length ? 'Your sleeve is on fire. Is that normal for wizards?'
      : 'Tall grass hides glims. I am not allowed a sword, so you should hit it for me.'];

export const TALK = {
  elder: G => G.s.flags.metElder ? [objective(G)] : (G.s.flags.metElder = 1, [
    'ELDER: Wren! You felt it too? The Great Lantern has gone dark.',
    'The Hollow King took its flame to his tower, and night creeps closer to our doors.',
    'Four runes can unseal the tower: EMBER, FROST, GALE and STORM. Each will teach you its magic.',
    objective(G),
    'Your old sword will do for now. Press A to swing it. START shows your map.',
  ]),
  girl: G => {
    const s = G.s, n = s.flies;
    if (n >= 4 && !s.flags.flies4) { s.flags.flies4 = 1; return { pages: ['You found four of my fireflies! Here, this bottle tastes funny. You have it.'], done: () => G.gain('mana') }; }
    if (n >= FLIES && !s.flags.flies8) { s.flags.flies8 = 1; return { pages: ['All eight! They missed you. I mean me. Take my best treasure!'], done: () => G.gain('heart+') }; }
    if (n) return [n >= FLIES ? 'They glow all night now. I am not even scared of the dark.' : ['My fireflies flew off when it got dark. You have found {n} of {all}! Bring me four for a prize.', { n, all: FLIES }]];
    return girlChat(G);
  },
  nomad: G => [G.s.spells.includes('storm') ? 'ISRA: Thunder walks with you! Try it on the cracked rocks. My people hid things behind them.'
    : 'ISRA: The Storm Vault stands to the north-east, past the oasis. Its keeper is stone. Watch the ground when it stamps.'],
  zaza: () => ['ZAZA: Fine goods, honest sand! Press A at the counter, my friend.'],
  witch: G => (G.heal(), ['MOGGIN: Sit. Drink. Do not ask what is in it. There, all better.', G.s.spells.includes('storm') ? 'I hear three cracked rocks hum: hills, cliffs and knoll.' : 'Toads spit when they land. Hit them as they gulp.']),
  sailor: () => ['Lights on the water, they say. I say fireflies. One is stuck behind the lighthouse.', 'Touch every waystone you see. They remember each other, and they will carry you.'],
  stone: G => G.waystone(),
  fisher: G => [G.s.spells.includes('frost') ? 'Frost magic! You could walk clean out to that island, east of here.'
    : 'Nothing biting. There is an island east of the cove, but I am no swimmer.'],
  pip: () => ['PIP: Welcome, welcome! Step up to the counter and press A on what you fancy.'],
  spirit: G => (G.heal(), ['Rest, little light. Your wounds and your magic are restored.']),
};

export const ITEM_TEXT = {
  ember: 'You learned EMBER! Press B to cast fire. It burns brambles and lights torches.',
  frost: 'You learned FROST! It chills foes and turns water to ice. SELECT swaps spells.',
  gale: 'You learned GALE! Dash on the wind, over pits and past danger.',
  storm: 'You learned STORM! Lightning strikes through every foe in line and shatters cracked rock.',
  purse: 'A fat purse! 20 glims.',
  key: 'You found a rusty key.',
  'heart+': 'A heart vessel! You can take more hits now.',
  mana: 'A mana vessel! You can hold more magic.',
  elixir: 'A phoenix elixir! It will revive you once.',
  lantern: 'You reclaimed the Lantern Flame!',
};
