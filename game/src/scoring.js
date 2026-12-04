// Scoring for Letter Tide: letter values times a length multiplier,
// with a combo bonus for words found in quick succession.
import { LETTER_VALUES, LENGTH_MULT, CHAIN_STEP_BONUS } from './config.js';

export function letterPoints(ch) {
  return LETTER_VALUES[ch.toUpperCase()] ?? 1;
}

// Points for a word at a given combo step (0 = no combo running).
export function scoreWord(word, chainStep) {
  const upper = word.toUpperCase();
  let base = 0;
  for (const ch of upper) base += letterPoints(ch);
  const mult = LENGTH_MULT[Math.min(upper.length, 7)];
  const combo = 1 + CHAIN_STEP_BONUS * chainStep;
  return Math.round(base * mult * combo);
}
