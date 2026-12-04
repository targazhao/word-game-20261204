// The tide for Letter Tide: a clock that floods the board one row at a
// time, and the drain that words push back against it.
import { ROWS, TIDE_START_MS, TIDE_MIN_MS, TIDE_STEP_MS } from './config.js';

export class Tide {
  constructor() {
    this.intervalMs = TIDE_START_MS;
    this.timeLeftMs = TIDE_START_MS;
    // Water height in rows, measured from the bottom of the board.
    this.waterRows = 0;
  }

  // Advance the clock by dtMs. Returns 'rose' when a row floods,
  // 'flood' when the water reaches the top, otherwise null.
  tick(dtMs) {
    this.timeLeftMs -= dtMs;
    if (this.timeLeftMs > 0) return null;
    this.timeLeftMs += this.intervalMs;
    this.waterRows += 1;
    return this.waterRows >= ROWS ? 'flood' : 'rose';
  }

  // Words push the water back down; it never goes below empty.
  drain(rows) {
    this.waterRows = Math.max(0, this.waterRows - rows);
  }

  // The tide quickens as the player levels up.
  levelUp() {
    this.intervalMs = Math.max(TIDE_MIN_MS, this.intervalMs - TIDE_STEP_MS);
  }

  // Fraction of the current interval spent (0..1), for the timer bar.
  get fraction() {
    return 1 - this.timeLeftMs / this.intervalMs;
  }

  // Is the row (0 = top) underwater right now?
  isFlooded(row) {
    return ROWS - 1 - row < this.waterRows;
  }
}
