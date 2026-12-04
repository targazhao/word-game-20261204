// Letter Tide — game controller: the state machine, the tide loop, and
// what happens when a word is played. One round: spell words from the
// letter grid before the rising tide floods the board.
import { ROWS, COLS, MIN_WORD, DRAIN_PER_TILE, CHAIN_WINDOW_MS, WORDS_PER_LEVEL, HINT_COST, SHUFFLE_COST } from './config.js';
import { mulberry32 } from './random.js';
import { isWord, findWords, findPathForWord } from './words.js';
import { createBoard, clearPath, applyGravity } from './board.js';
import { Tide } from './tide.js';
import { scoreWord, letterPoints } from './scoring.js';
import { attachInput } from './input.js';
import { Renderer } from './render.js';

// Best score, kept safe: some contexts (file://, private mode) refuse
// localStorage, and the game must keep working without it.
const store = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // No persistence here; the game plays on regardless.
    }
  },
};

const BEST_KEY = 'letter-tide-best';

const renderer = new Renderer();
let rng = mulberry32((Math.random() * 1e9) | 0);
let input = null;

const state = {
  mode: 'menu', // 'menu' | 'playing' | 'over'
  cells: null,
  tide: new Tide(),
  score: 0,
  level: 1,
  wordsFound: [],
  bestWord: null,
  chainStep: 0,
  lastWordAt: null,
  wordsThisLevel: 0,
  selection: [],
  hintPath: null,
};

function isFloodedRow(r) {
  return state.tide.isFlooded(r);
}

function isSelectable(r, c) {
  return state.mode === 'playing' && state.cells[r][c] !== null && !isFloodedRow(r);
}

function pathWord(path) {
  return path.map(([r, c]) => state.cells[r][c].letter).join('').toLowerCase();
}

function currentChainStep(now) {
  if (state.lastWordAt === null) return 0;
  return now - state.lastWordAt <= CHAIN_WINDOW_MS ? state.chainStep + 1 : 0;
}

function refresh() {
  renderer.renderBoard(state.cells, state.tide.waterRows, state.selection);
  renderer.renderHud(state);
  const word = pathWord(state.selection);
  renderer.showWord(
    word.toUpperCase(),
    word.length >= MIN_WORD ? scoreWord(word, currentChainStep(performance.now())) : 0,
  );
}

function newGame(seed) {
  rng = mulberry32(seed ?? ((Math.random() * 1e9) | 0));
  state.cells = createBoard(rng);
  state.tide = new Tide();
  state.score = 0;
  state.level = 1;
  state.wordsFound = [];
  state.bestWord = null;
  state.chainStep = 0;
  state.lastWordAt = null;
  state.wordsThisLevel = 0;
  state.selection = [];
  state.hintPath = null;
  state.mode = 'playing';
  renderer.hideOverlays();
  renderer.message('Spell a word — drag across letters, or type.');
  refresh();
}

function gameOver() {
  state.mode = 'over';
  const best = Number(store.get(BEST_KEY) || 0);
  if (state.score > best) store.set(BEST_KEY, String(state.score));
  renderer.showGameOver({
    score: state.score,
    words: state.wordsFound.length,
    bestWord: state.bestWord,
    level: state.level,
  });
}

function submitPath(path) {
  if (state.mode !== 'playing' || path.length === 0) return;
  state.hintPath = null;
  if (path.length < MIN_WORD) {
    renderer.message(`Too short — words need at least ${MIN_WORD} letters.`, 'bad');
    renderer.shakeBoard();
    return;
  }
  const word = pathWord(path);
  if (!isWord(word)) {
    renderer.message(`"${word.toUpperCase()}" is not in the word list.`, 'bad');
    renderer.shakeBoard();
    return;
  }
  const now = performance.now();
  const chainStep = currentChainStep(now);
  const points = scoreWord(word, chainStep);
  state.chainStep = chainStep;
  state.lastWordAt = now;
  state.score += points;
  const entry = { word: word.toUpperCase(), points };
  state.wordsFound.push(entry);
  if (!state.bestWord || points > state.bestWord.points) state.bestWord = entry;
  state.wordsThisLevel += 1;
  if (state.wordsThisLevel >= WORDS_PER_LEVEL) {
    state.wordsThisLevel = 0;
    state.level += 1;
    state.tide.levelUp();
    renderer.toast(`LEVEL ${state.level} — the tide quickens!`, 'level');
  }
  clearPath(state.cells, path);
  applyGravity(state.cells, rng, (r) => isFloodedRow(r));
  state.tide.drain(path.length * DRAIN_PER_TILE);
  renderer.toast(`+${points}  ${entry.word}`, chainStep > 0 ? 'combo' : '');
  renderer.message(
    chainStep > 0
      ? `${entry.word} — ${points} pts, combo x${chainStep + 1}! The tide falls back.`
      : `${entry.word} — ${points} pts. The tide falls back.`,
    'good',
  );
  refresh();
}

function hint() {
  if (state.mode !== 'playing') return;
  if (state.score < HINT_COST) {
    renderer.message(`A hint costs ${HINT_COST} pts — keep spelling!`, 'bad');
    return;
  }
  const options = findWords(state.cells, ROWS, COLS, (r, c) => isSelectable(r, c));
  if (options.length === 0) {
    renderer.message('No word on the board right now — shuffle!', 'bad');
    return;
  }
  state.score -= HINT_COST;
  const pick = options[Math.floor(rng() * options.length)];
  state.hintPath = pick.path;
  state.selection = pick.path;
  refresh();
  renderer.message(`Hint: ${pick.word.toUpperCase()} is on the board.`, 'good');
  setTimeout(() => {
    if (state.mode === 'playing') {
      state.selection = [];
      state.hintPath = null;
      refresh();
    }
  }, 2500);
}

function shuffleBoard() {
  if (state.mode !== 'playing') return;
  if (state.score < SHUFFLE_COST) {
    renderer.message(`A shuffle costs ${SHUFFLE_COST} pts — keep spelling!`, 'bad');
    return;
  }
  state.score -= SHUFFLE_COST;
  const letters = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isFloodedRow(r) && state.cells[r][c] !== null) letters.push(state.cells[r][c].letter);
    }
  }
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  let i = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (!isFloodedRow(r) && state.cells[r][c] !== null) state.cells[r][c].letter = letters[i++];
    }
  }
  renderer.message('Board shuffled — fresh letters, same tide.', '');
  refresh();
}

// ---- wiring ---------------------------------------------------------------

input = attachInput(document.getElementById('board'), {
  rows: ROWS,
  cols: COLS,
  isActive: () => state.mode === 'playing',
  isSelectable,
  letterAt: (r, c) => (state.cells[r][c] ? state.cells[r][c].letter : ''),
  findPath: (word) => findPathForWord(state.cells, ROWS, COLS, word, isSelectable),
  onChange: (path) => {
    state.selection = path;
    refresh();
  },
  onSubmit: submitPath,
  onCancel: () => {
    state.selection = [];
    refresh();
  },
});

document.getElementById('startBtn').addEventListener('click', () => newGame());
document.getElementById('againBtn').addEventListener('click', () => newGame());
document.getElementById('menuBtn').addEventListener('click', () => {
  state.mode = 'menu';
  renderer.showStart(Number(store.get(BEST_KEY) || 0));
});
document.getElementById('hintBtn').addEventListener('click', hint);
document.getElementById('shuffleBtn').addEventListener('click', shuffleBoard);
document.getElementById('helpBtn').addEventListener('click', () => {
  state.mode = 'menu';
  renderer.showStart(Number(store.get(BEST_KEY) || 0));
});

// ---- the tide loop ----------------------------------------------------------

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(100, ts - lastTs);
  lastTs = ts;
  if (state.mode === 'playing') {
    const event = state.tide.tick(dt);
    if (event === 'rose') {
      renderer.message('The tide rises — a row floods!', 'warn');
      refresh();
    } else if (event === 'flood') {
      refresh();
      gameOver();
    }
    renderer.renderTide(state.tide.fraction, state.tide.timeLeftMs / 1000);
  }
  requestAnimationFrame(loop);
}

// ---- screenshot states ------------------------------------------------------
// ?shot=howto shows the start screen (the default). ?shot=mid starts a
// seeded game with a word already selected, and ?shot=end shows the
// game-over screen — so the screenshots are real renders of this code.
// The mode can also be passed in (screenshot tooling calls it directly).
function applyShotMode(forced) {
  const shot = forced || new URLSearchParams(location.search).get('shot') || 'howto';
  if (shot === 'mid') {
    newGame(20261204);
    // Play two words for real, through the same submit path a player
    // uses, so the score, the toast, the found list and the combo are all
    // genuine — then select a fresh long word as the current pick.
    const bestWordOnBoard = () =>
      findWords(state.cells, ROWS, COLS, (r, c) => isSelectable(r, c))
        .filter((o) => o.word.length >= 4)
        .sort((a, b) => scoreWord(b.word, 0) - scoreWord(a.word, 0))[0];
    for (let n = 0; n < 2; n++) {
      const pick = bestWordOnBoard();
      if (!pick) break;
      submitPath(pick.path);
    }
    const current = findWords(state.cells, ROWS, COLS, (r, c) => isSelectable(r, c))
      .filter((o) => o.word.length >= 5)
      .sort((a, b) => scoreWord(b.word, 0) - scoreWord(a.word, 0))[0];
    if (current) state.selection = current.path;
    state.tide.waterRows = 1.5;
    refresh();
  } else if (shot === 'end') {
    newGame(20261204);
    state.score = 1875;
    state.wordsFound = [
      { word: 'TIDAL', points: 320 },
      { word: 'CORAL', points: 180 },
      { word: 'WAVE', points: 120 },
      { word: 'SHORE', points: 210 },
      { word: 'STORM', points: 240 },
      { word: 'PEARL', points: 190 },
      { word: 'REEF', points: 150 },
      { word: 'SAND', points: 110 },
      { word: 'FOAM', points: 130 },
      { word: 'SAIL', points: 140 },
      { word: 'FISH', points: 90 },
    ];
    state.bestWord = { word: 'TIDAL', points: 320 };
    state.level = 3;
    state.tide.waterRows = ROWS;
    refresh();
    gameOver();
  } else {
    state.cells = createBoard(mulberry32(20261204));
    state.mode = 'menu';
    renderer.renderBoard(state.cells, 0, []);
    renderer.showStart(Number(store.get(BEST_KEY) || 0));
  }
}

applyShotMode();
window.__letterTideShot = applyShotMode;
requestAnimationFrame(loop);
