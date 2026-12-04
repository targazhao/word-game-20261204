// The dictionary for Letter Tide: what counts as a word, what prefixes
// a word can start with, the letter bag for dealing tiles, the solver
// that finds every playable word on a board (used to guarantee a dealt
// board always has words, and to power the Hint button), and the search
// for one exact word (used by keyboard typing).
import { WORDS_TEXT } from './words-data.js';
import { LETTER_BAG } from './config.js';

export const WORD_SET = new Set(WORDS_TEXT.split(' '));

// Every proper prefix of every word, for pruning the board search.
const PREFIX_SET = new Set();
for (const word of WORD_SET) {
  for (let i = 1; i < word.length; i++) PREFIX_SET.add(word.slice(0, i));
}

export function isWord(text) {
  return WORD_SET.has(text);
}

export function isPrefix(text) {
  return PREFIX_SET.has(text);
}

// A letter drawn from the frequency-weighted bag.
export function randomLetter(rng) {
  return LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)];
}

// All words of 3+ letters spelled by a path of adjacent tiles (8-way,
// each tile used once). `isPlayable(r, c)` says whether a tile can be
// used (flooded tiles are out). Returns [{ word, path }] with the path
// as a list of [row, col] pairs.
export function findWords(cells, rows, cols, isPlayable) {
  const found = [];
  const seen = new Set();
  const path = [];
  const used = new Set();
  const key = (r, c) => r * cols + c;

  function walk(r, c, text) {
    if (!isPlayable(r, c) || used.has(key(r, c))) return;
    const next = text + cells[r][c].letter.toLowerCase();
    if (!isPrefix(next) && !isWord(next)) return;
    used.add(key(r, c));
    path.push([r, c]);
    if (next.length >= 3 && isWord(next) && !seen.has(next)) {
      seen.add(next);
      found.push({ word: next, path: path.slice() });
    }
    if (next.length < 7) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) walk(nr, nc, next);
        }
      }
    }
    path.pop();
    used.delete(key(r, c));
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (isPlayable(r, c)) walk(r, c, '');
    }
  }
  return found;
}

// One exact word, as a path of adjacent playable tiles, or null when the
// board cannot spell it. Used by keyboard typing: the typed letters are
// either spellable on the board or the keypress is ignored.
export function findPathForWord(cells, rows, cols, word, isPlayable) {
  const target = word.toLowerCase();
  const used = new Set();
  const path = [];
  const key = (r, c) => r * cols + c;

  function dfs(r, c, i) {
    if (!isPlayable(r, c) || used.has(key(r, c))) return false;
    if (cells[r][c].letter.toLowerCase() !== target[i]) return false;
    used.add(key(r, c));
    path.push([r, c]);
    if (i === target.length - 1) return true;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && dfs(nr, nc, i + 1)) return true;
      }
    }
    path.pop();
    used.delete(key(r, c));
    return false;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (dfs(r, c, 0)) return path;
    }
  }
  return null;
}
