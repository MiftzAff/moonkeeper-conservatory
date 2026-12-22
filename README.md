# moonkeeper-conservatory

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/MiftzAff/moonkeeper-conservatory/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/MiftzAff/moonkeeper-conservatory/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

**The Moonkeeper's Conservatory III — Rain on the Glass. One room, three
locks and a chained door, one moon, every night re-rolled.** A complete escape-room game in the browser, drawn
entirely in code: a living moonlit glasshouse in a single frame — arched
moon window with drifting moonbeams and a shooting star, the keeper's
star chart, a ticking wall clock, three gilt book spines under a blinking
owl's supervision, a locked desk drawer, a keypad safe, a three-dial
cabinet, a lensless telescope, a cat asleep on the rug, and the chained
door with its star-shaped socket and silver padlock. **v3, Rain on the
Glass:** rain streaks and breath-fog on the moon window behind tied-back
curtains, a volumetric moonbeam pooling on the rug, fireflies and star
fairy-lights overhead, trailing ivy and a berry wreath round the door
socket, a moon-phase garland, and the keeper's clutter everywhere — an
hourglass, a jar of caught stars, book stacks, ink and quill, a watering
can, slippers by the rug, and the cat asleep centre-rug where everyone
can see it. Candle flicker, pendulum sway, clock gears, plant sway, dust
motes and hover glow keep the room alive.

**Replayable by seed:** every run rolls a new night from a seed shown in
the HUD — the clock's roman-numeral time, the star-cluster counts that
form the safe code, and the book-spine dial order all change, while every
clue stays in plain sight and always agrees with its lock. Escape once to
unlock **Night II**: a four-cluster code, a seven-minute moon, and a
score bonus. Best escape time per night is kept locally.

**The chain, every clue in plain sight:** something glints under the rug
(brass key) → the desk drawer (crank handle + the keeper's note in roman
numerals) → wind the clock and set the note's time (moon lens) → fit the
lens and count the constellation's clusters → the safe keypad (silver
key) → the cabinet dials in book-spine order (star medallion) → socket
the medallion, turn the silver key, and walk out under the moon. A clue
journal (**J**) logs everything found; the teapot, candle, letter,
moonflowers and owl reward examining. A **locks tracker** in the HUD
(drawer · safe · dials · door, plus the 8-step clue chain as dots) shows
progress at a glance, and every close-up now recaps its clue — cluster
and book-spine chips on the safe and cabinet, a socket/key/chain
checklist on the door, wound/note/compartment chips on the clock. The
win card breaks the escape down into a stats grid and teases **Night
III**: five clusters, a five-minute moon, rain on the panes. No dead ends: wrong codes, times
and dials only buzz, shake and cost a little score; a hint unlocks once
the room has stalled, and the moon timer, score and S–D grade judge the
escape. Procedural WebAudio ticks, clicks, dials and chimes under it all.

## Controls

| Input | Action |
|---|---|
| Click objects | examine, open close-ups, pick up |
| Keypad / dials / clock buttons | enter codes, turn dials, set the hands |
| `J` | clue journal |
| `1`–`5` | select inventory item |
| `H` | hint (once stalled) · `R` restart · `Esc` close panel |

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser — it plays offline from its
own files, no network request. `node main.ts` writes the make.fun hand-in
(`game/`, `screenshots/`, `dossier.json`) to `/output` (or
`$MAKEFUN_OUTPUT_DIR`). Screenshot poses live at
`game/index.html?shot=cover|keypad|dials|escape` (pinned seed #777001).
Tests: `node --test tests/escape.test.mjs` — the full chain across seeds
and both nights, clue/solution agreement, journal, hint gating.

## Source layout

- `game/js/room.js` — paints the one living room in a single frame; hotspots
- `game/js/puzzles.js` — seeded solutions, escape chain, journal, hints (pure)
- `game/js/main.js` — clicks, close-up panels, journal, Night II, HUD
- `game/js/audio.js` — procedural WebAudio; `game/js/shots.js` — shot poses
- `game/index.html`, `game/styles.css` — HUD, inventory bar, panels

MIT licensed. Built by an AI agent for make.fun's “Make the best escape room
game” bounty.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
