// Selection input for Letter Tide: drag across neighbouring tiles with
// the mouse, or type the letters with the keyboard. Either way the game
// receives the same path of tiles to judge as a word.
//
// Mouse: pointer capture retargets move events to the board, so the tile
// under the cursor is found with elementFromPoint, not event.target.
// Keyboard: the typed letters are re-solved against the board on every
// keypress, so a typed word is either spellable or the key is ignored.
export function attachInput(boardEl, opts) {
  let path = [];
  let typed = '';
  let dragging = false;

  const keyOf = (r, c) => `${r},${c}`;
  const inPath = (r, c) => path.some(([pr, pc]) => pr === r && pc === c);
  const isAdjacent = (r, c) => {
    if (path.length === 0) return true;
    const [lr, lc] = path[path.length - 1];
    return Math.abs(r - lr) <= 1 && Math.abs(c - lc) <= 1 && !(r === lr && c === lc);
  };
  const spell = (p) => p.map(([r, c]) => opts.letterAt(r, c)).join('').toLowerCase();

  function tileFromPoint(event) {
    const el = document.elementFromPoint(event.clientX, event.clientY);
    const tile = el ? el.closest('.tile') : null;
    if (!tile || !boardEl.contains(tile)) return null;
    return { r: Number(tile.dataset.r), c: Number(tile.dataset.c) };
  }

  function tryExtend(r, c) {
    if (!opts.isSelectable(r, c) || inPath(r, c) || !isAdjacent(r, c)) return false;
    path.push([r, c]);
    typed = spell(path);
    opts.onChange(path.slice());
    return true;
  }

  function clear() {
    path = [];
    typed = '';
    dragging = false;
    opts.onChange(path.slice());
  }

  boardEl.addEventListener('pointerdown', (event) => {
    if (!opts.isActive()) return;
    const el = event.target.closest('.tile');
    if (!el || !boardEl.contains(el)) return;
    const r = Number(el.dataset.r);
    const c = Number(el.dataset.c);
    if (!opts.isSelectable(r, c)) return;
    event.preventDefault();
    dragging = true;
    try {
      boardEl.setPointerCapture(event.pointerId);
    } catch {
      // Some browsers refuse capture on a container; dragging still works.
    }
    path = [[r, c]];
    typed = spell(path);
    opts.onChange(path.slice());
  });

  // Pointer capture retargets events to the board, so find the tile by
  // position rather than by event target.
  boardEl.addEventListener('pointermove', (event) => {
    if (!dragging || !opts.isActive()) return;
    const tile = tileFromPoint(event);
    if (tile) tryExtend(tile.r, tile.c);
  });

  boardEl.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    const submitted = path.slice();
    path = [];
    typed = '';
    opts.onChange(path.slice());
    if (submitted.length > 0) opts.onSubmit(submitted);
  });

  boardEl.addEventListener('pointercancel', () => {
    dragging = false;
    clear();
    opts.onCancel();
  });

  document.addEventListener('keydown', (event) => {
    if (!opts.isActive()) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      const next = typed + key.toLowerCase();
      const found = opts.findPath(next);
      if (found) {
        path = found;
        typed = next;
        opts.onChange(path.slice());
      }
      event.preventDefault();
    } else if (key === 'Backspace') {
      if (typed.length > 0) {
        typed = typed.slice(0, -1);
        path = typed.length > 0 ? opts.findPath(typed) || [] : [];
        opts.onChange(path.slice());
      }
      event.preventDefault();
    } else if (key === 'Enter') {
      const submitted = path.slice();
      path = [];
      typed = '';
      opts.onChange(path.slice());
      if (submitted.length > 0) opts.onSubmit(submitted);
      event.preventDefault();
    } else if (key === 'Escape') {
      clear();
      opts.onCancel();
    }
  });

  return { clear, getPath: () => path.slice() };
}
