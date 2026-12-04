// Rendering for Letter Tide: turns game state into DOM. The board tiles
// are built once and updated in place; the HUD, the rising water and the
// feedback toasts are updated on every state change.
import { ROWS, COLS } from './config.js';

export class Renderer {
  constructor() {
    this.boardEl = document.getElementById('board');
    this.waterEl = document.getElementById('water');
    this.tideFillEl = document.getElementById('tideFill');
    this.tideLabelEl = document.getElementById('tideLabel');
    this.scoreEl = document.getElementById('score');
    this.levelEl = document.getElementById('level');
    this.wordsEl = document.getElementById('wordsCount');
    this.bestEl = document.getElementById('bestWord');
    this.chainEl = document.getElementById('chainBadge');
    this.wordEl = document.getElementById('currentWord');
    this.pointsEl = document.getElementById('currentPoints');
    this.messageEl = document.getElementById('message');
    this.foundEl = document.getElementById('foundList');
    this.toastEl = document.getElementById('toasts');
    this.startOverlay = document.getElementById('startOverlay');
    this.overOverlay = document.getElementById('overOverlay');
    this.bestScoreEl = document.getElementById('bestScore');
    this.finalScoreEl = document.getElementById('finalScore');
    this.finalWordsEl = document.getElementById('finalWords');
    this.finalBestEl = document.getElementById('finalBest');
    this.finalLevelEl = document.getElementById('finalLevel');

    // Build the tile elements once; their letters change as tiles fall.
    this.tiles = [];
    for (let r = 0; r < ROWS; r++) {
      const row = [];
      for (let c = 0; c < COLS; c++) {
        const tile = document.createElement('div');
        tile.className = 'tile';
        tile.dataset.r = String(r);
        tile.dataset.c = String(c);
        const ord = document.createElement('span');
        ord.className = 'ord';
        tile.appendChild(ord);
        const letter = document.createElement('span');
        letter.className = 'letter';
        tile.appendChild(letter);
        this.boardEl.appendChild(tile);
        row.push(tile);
      }
      this.tiles.push(row);
    }
  }

  // Paint the board: letters, flooded rows, the selected path in order.
  renderBoard(cells, waterRows, selection) {
    const order = new Map();
    selection.forEach(([r, c], i) => order.set(`${r},${c}`, i + 1));
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const tile = this.tiles[r][c];
        const cell = cells[r][c];
        const flooded = ROWS - 1 - r < waterRows;
        tile.querySelector('.letter').textContent = cell ? cell.letter : '';
        tile.classList.toggle('flooded', flooded);
        tile.classList.toggle('empty', cell === null);
        const n = order.get(`${r},${c}`);
        tile.classList.toggle('selected', n !== undefined);
        tile.querySelector('.ord').textContent = n !== undefined ? String(n) : '';
      }
    }
    // The water overlay climbs from the bottom of the board.
    this.waterEl.style.height = `${(waterRows / ROWS) * 100}%`;
  }

  // The tide timer bar: fills as the next rise approaches.
  renderTide(fraction, secondsLeft) {
    this.tideFillEl.style.width = `${Math.round(fraction * 100)}%`;
    this.tideLabelEl.textContent = `Next rise in ${Math.ceil(secondsLeft)}s`;
  }

  renderHud(state) {
    this.scoreEl.textContent = String(state.score);
    this.levelEl.textContent = String(state.level);
    this.wordsEl.textContent = String(state.wordsFound.length);
    this.bestEl.textContent = state.bestWord ? state.bestWord.word : '—';
    if (state.chainStep > 0) {
      this.chainEl.textContent = `COMBO x${state.chainStep + 1}`;
      this.chainEl.classList.remove('hidden');
    } else {
      this.chainEl.classList.add('hidden');
    }
    const found = state.wordsFound.slice(-8).reverse();
    this.foundEl.innerHTML = found
      .map((w) => `<li><b>${w.word}</b><span>+${w.points}</span></li>`)
      .join('');
  }

  // The word currently being spelled, with its would-be points.
  showWord(word, points) {
    this.wordEl.textContent = word || '—';
    this.pointsEl.textContent = word ? `worth ${points} pts` : '';
  }

  message(text, kind = '') {
    this.messageEl.textContent = text;
    this.messageEl.className = `message ${kind}`;
  }

  // A floating "+240" that rises and fades over the board.
  toast(text, kind = '') {
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = text;
    this.toastEl.appendChild(el);
    setTimeout(() => el.remove(), 1400);
  }

  shakeBoard() {
    this.boardEl.classList.remove('shake');
    void this.boardEl.offsetWidth;
    this.boardEl.classList.add('shake');
  }

  showStart(bestScore) {
    this.overOverlay.classList.add('hidden');
    this.startOverlay.classList.remove('hidden');
    this.bestScoreEl.textContent = bestScore > 0 ? `Best score: ${bestScore}` : '';
  }

  showGameOver(stats) {
    this.startOverlay.classList.add('hidden');
    this.finalScoreEl.textContent = String(stats.score);
    this.finalWordsEl.textContent = String(stats.words);
    this.finalBestEl.textContent = stats.bestWord ? stats.bestWord.word : '—';
    this.finalLevelEl.textContent = String(stats.level);
    this.overOverlay.classList.remove('hidden');
  }

  hideOverlays() {
    this.startOverlay.classList.add('hidden');
    this.overOverlay.classList.add('hidden');
  }
}
