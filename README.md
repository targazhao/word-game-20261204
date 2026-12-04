# Letter Tide — a word game against the rising sea

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/targazhao/word-game-20261204/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/targazhao/word-game-20261204/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Entry for the make.fun bounty
[Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

## The game

**Letter Tide** is a word game against the rising sea. The tide climbs one
row every few seconds — every word you spell pushes the water back down.
The board never runs out of letters; the sea does. You are not racing a
clock, you are holding back the tide with vocabulary.

- **Board:** 6×6 letter tiles, dealt from a frequency-weighted bag.
- **Spell:** words of 3 letters or more from neighbouring tiles (8-way,
  each tile once) — drag across them with the mouse, or just type the
  letters. Enter plays a word, Esc clears your pick.
- **Score:** Scrabble letter values × a length multiplier (3:×1, 4:×1.5,
  5:×2, 6:×3, 7:×4) × a combo (words within 6 seconds chain, +25% per
  step). A valid word also drains the water 0.25 rows per cleared tile.
- **Lose:** flooded rows can't be played. When the water reaches the top
  row, the board drowns and the game ends.
- **Tools:** Hint (100 pts) reveals a word on the board; Shuffle (150 pts)
  re-deals the dry letters. Level up every 5 words and the tide rises
  faster. Best score is kept in localStorage.
- **Fairness:** every dealt board is checked to hold at least 8 playable
  words, so a game never starts unwinnable.

## How to play it

Open `game/index.html` in a desktop browser (Chrome). No build step, no
network — every script, the word list and the styles are files under
`game/`.

## Files

```
game/index.html        entry point: board, HUD, overlays
game/style.css         all styling (no external fonts or images)
game/src/config.js     board size, tide timing, scoring, letter bag
game/src/random.js     seeded RNG (mulberry32)
game/src/words-data.js the word list: 6,149 words of 3–7 letters
game/src/words.js      dictionary, prefix index, board solver, word search
game/src/board.js      dealing, clearing, gravity refill
game/src/tide.js       the rising water
game/src/scoring.js    Scrabble values and length multipliers
game/src/input.js      mouse drag and keyboard typing
game/src/render.js     board and HUD rendering
game/src/main.js       state machine, rules, screenshot states
main.ts                hand-in program: copies game/ + screenshots/ to
                       /output and writes /output/dossier.json
screenshots/           1-howto.png (rules), 2-mid.png (a round in progress),
                       3-end.png (game over) — real renders of this code
vendor/makefun-game.ts make.fun's vendored game library, copied unchanged
                       from the starter kit
```

## Testing

- Node logic tests (dictionary, dealing, clearing, gravity, tide, scoring,
  solver adjacency): 20/20 pass.
- Browser play test (real mouse drag, real keyboard typing, a made-up word
  refused): 12/12 pass, no page errors.
- `main.ts` runs locally (`MAKEFUN_OUTPUT_DIR=out node main.ts`) and writes
  a valid dossier: 3 screenshots under 256 KiB each, dossier text 81,297
  bytes (cap 163,840).

## License

MIT — see `LICENSE`.
