// Letter Tide — tuning constants. One place for every number that shapes
// how the game feels: board size, tide speed, scoring and costs.
export const ROWS = 6;
export const COLS = 6;
export const MIN_WORD = 3;

// The tide: a new row of water floods the board every interval. Each
// interval the water climbs one row; finding words pushes it back down.
export const TIDE_START_MS = 15000;
export const TIDE_MIN_MS = 7000;
export const TIDE_STEP_MS = 1000;
export const WORDS_PER_LEVEL = 5;

// Water drained (in rows) per tile cleared by a word.
export const DRAIN_PER_TILE = 0.25;

// Chain: words found within this window of each other build a combo.
export const CHAIN_WINDOW_MS = 6000;
export const CHAIN_STEP_BONUS = 0.25;

// Scrabble-style letter values.
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5,
  L: 1, M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4,
  W: 4, X: 8, Y: 4, Z: 10,
};

// Score multiplier by word length (7+ uses the 7 entry).
export const LENGTH_MULT = { 3: 1, 4: 1.5, 5: 2, 6: 3, 7: 4 };

// Letter bag for dealing tiles, weighted by English frequency.
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUVVWWXYYZ';

export const HINT_COST = 100;
export const SHUFFLE_COST = 150;
