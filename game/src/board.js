// The board for Letter Tide: a grid of letter tiles, dealt so the game
// is always winnable, plus clearing and gravity after a word is played.
import { ROWS, COLS } from './config.js';
import { findWords, randomLetter } from './words.js';

let nextUid = 1;

function dealCells(rng) {
  const cells = [];
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      row.push({ letter: randomLetter(rng), uid: nextUid++ });
    }
    cells.push(row);
  }
  return cells;
}

// Deal a board that has at least `minWords` playable words on it, so the
// player is never stuck on an empty grid. Keeps the best try if unlucky.
export function createBoard(rng, minWords = 8) {
  let best = dealCells(rng);
  let bestCount = findWords(best, ROWS, COLS, () => true).length;
  for (let attempt = 0; attempt < 40 && bestCount < minWords; attempt++) {
    const cells = dealCells(rng);
    const count = findWords(cells, ROWS, COLS, () => true).length;
    if (count > bestCount) {
      best = cells;
      bestCount = count;
    }
  }
  return best;
}

// Remove the tiles of a played word (set them to null).
export function clearPath(cells, path) {
  for (const [r, c] of path) cells[r][c] = null;
}

// Let letters fall to fill gaps, then deal fresh letters in at the top.
// Flooded rows are frozen: their tiles neither fall nor refill, and new
// letters never fall through them.
export function applyGravity(cells, rng, isFlooded) {
  for (let c = 0; c < COLS; c++) {
    // Collect the surviving letters of this column, top to bottom,
    // skipping flooded rows (their tiles stay put).
    const survivors = [];
    for (let r = 0; r < ROWS; r++) {
      if (!isFlooded(r) && cells[r][c] !== null) survivors.push(cells[r][c]);
    }
    // Write them back from the bottom of the dry region upwards.
    let write = ROWS - 1;
    while (write >= 0 && isFlooded(write)) write--;
    for (let i = survivors.length - 1; i >= 0; i--) {
      cells[write][c] = survivors[i];
      write--;
      while (write >= 0 && isFlooded(write)) write--;
    }
    // Fill whatever dry space is left at the top with fresh letters.
    while (write >= 0) {
      if (!isFlooded(write)) {
        cells[write][c] = { letter: randomLetter(rng), uid: nextUid++ };
      }
      write--;
    }
  }
}
