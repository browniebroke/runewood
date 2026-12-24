# Runewood

A pocket-sized adventure for the browser, drawn in four shades at 160×144 like an old handheld. It is built for a phone held upright, and also works sideways, on a desktop and with a gamepad.

**Play: https://browniebroke.github.io/runewood/**

![Runewood on a phone](docs/screenshot.png)

The Great Lantern has gone dark. Play as Wren, an apprentice wizard, and find four runes. Each one teaches a spell, and each spell opens more of the map:

- **Ember** burns brambles and lights torches
- **Frost** freezes water to walk on, and enemies to hit harder
- **Gale** dashes over pits
- **Storm** strikes every foe in line and shatters cracked rock

Then climb the Hollow Tower. There are 42 outdoor screens across woods, snow, desert, marsh and coast, with four dungeons, two shops, hidden grottos and a final boss. Eight lost fireflies are waiting to be found, and waystones let you travel between places you have visited.

## Controls

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Move | D-pad | Arrows or WASD | D-pad or left stick |
| Swing, talk, buy | A | X, K or Space | A |
| Cast spell | B | Z or J | B or X |
| Swap spell | Select | Shift or C | Back or Y |
| Map and hint | Start | Enter or Esc | Start |

The game follows your browser's language: English, French, Spanish, German or Italian. The button under the screen switches it. Tap the colour name to change palette. Progress saves in the browser each time you change screen. Add the page to your home screen to play full screen. It works offline once you have opened it there with a connection.

## Development

Plain ES modules, with no dependencies and no build step.

```sh
npm start   # http://localhost:8080
npm test    # needs Node 20 or later
```

- `js/maps.js`: rooms as text grids, plus dialogue and signs
- `js/game.js`: the rules, with no DOM
- `js/lang.js`: all the text, one row per line with its translations. To add a language, add a column and its code in `LANGS`
- `js/art.js`, `js/render.js`: sprites as text, and drawing
- `js/audio.js`: music and effects, made with Web Audio
- `js/input.js`: touch, keyboard and gamepad

The tests check the maps and sprites, confirm that every room and item can be reached, then a bot plays the quest from start to finish using button presses. It can't take damage, so it proves the game can be completed, not that it is balanced. Add `?debug` to the URL to get `window.runewood` in the console.

GitHub Pages serves the `main` branch as it is.
