const keys = new Map([
  ['KeyA','left'], ['ArrowLeft','left'], ['KeyD','right'], ['ArrowRight','right'],
  ['KeyS','down'], ['ArrowDown','down'], ['KeyW','up'], ['ArrowUp','up']
]);

export class GameUI {
  constructor(game, storage) {
    this.game = game;
    this.storage = storage;
    this.dom = Object.fromEntries([...document.querySelectorAll('[id]')].map(node => [node.id, node]));
    this.high = Math.max(storage.getBestScore(), game.score);
    this.cells = [];
    for (let row = 0; row < game.size; row++) {
      const line = [];
      for (let col = 0; col < game.size; col++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        this.dom.board.append(cell);
        line.push(cell);
      }
      this.cells.push(line);
    }

    for (const id of ['continue', 'undo', 'undo-lost', 'restart', 'retry']) this.dom[id].addEventListener('click', this);
    for (const type of ['touchstart','touchend','touchcancel']) this.dom.board.addEventListener(type, this, { passive: true });
    document.addEventListener('keydown', this);
    this.dom.gain.addEventListener('animationend', () => { this.dom.gain.hidden = true; });
    this.refresh();
  }

  handleEvent(event) {
    switch (event.type) {
      case 'touchstart':
        this.finger = event.touches.length === 1 && !event.target.closest('button') ? event.touches[0] : null;
        return;
      case 'touchcancel':
        this.finger = null;
        return;
      case 'touchend': {
        const origin = this.finger;
        this.finger = null;
        if (!origin) return;
        const end = Array.from(event.changedTouches).find(item => item.identifier === origin.identifier);
        if (!end) return;
        const x = end.clientX - origin.clientX, y = end.clientY - origin.clientY;
        if (Math.max(Math.abs(x), Math.abs(y)) < 30) return;
        this.go(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down'));
        return;
      }
      case 'keydown': {
        if (event.altKey) return;
        if (event.ctrlKey || event.metaKey) {
          if (event.code === 'KeyZ') {
            event.preventDefault();
            this.historyBack();
          }
          return;
        }
        const move = keys.get(event.code);
        if (move) { event.preventDefault(); this.go(move); }
        return;
      }
      case 'click':
        switch (event.currentTarget.id) {
          case 'continue': this.game.continueGame(); this.save(); this.refresh(); break;
          case 'undo':
          case 'undo-lost': this.historyBack(); break;
          default: this.storage.clearGameState(); this.game.reset(); this.refresh();
        }
    }
  }

  historyBack() {
    if (this.game.undo()) {
      this.save();
      this.refresh();
    }
  }

  go(direction) {
    const outcome = this.game.move(direction);
    if (!outcome.moved) return;
    this.save();
    this.refresh(outcome);
  }

  save() {
    this.high = Math.max(this.high, this.game.score, this.storage.getBestScore());
    this.storage.saveBestScore(this.high);
    this.storage.saveGameState(this.game.serialize());
  }

  refresh({ spawned, gainedScore } = {}) {
    const { board, score, status, history } = this.game;
    const ui = this.dom;
    let bestRow = 0;
    for (let y = 0; y < board.length; y++) {
      let rowGoal = 0;
      for (let x = 0; x < board[y].length; x++) {
        const value = board[y][x];
        const cell = this.cells[y][x];
        cell.className = 'cell tile-' + (value > 2048 ? 'super' : value);
        if (value >= 16) rowGoal++;
        cell.textContent = value || '';
      }
      bestRow = Math.max(bestRow, rowGoal);
    }
    if (spawned) {
      const cell = this.cells[spawned.row][spawned.col];
      cell.getBoundingClientRect();
      cell.classList.add('tile-new');
    }
    ui.score.textContent = score;
    ui.best.textContent = this.high;
    ui.undo.textContent = 'Отменить ход (' + history.length + ')';
    ui.undo.disabled = history.length === 0;
    ui.objective.textContent = 'В ряду: ' + Math.min(3, bestRow) + ' из 3';
    ui.gain.hidden = true;
    if (gainedScore) {
      ui.gain.textContent = '+' + gainedScore;
      ui.gain.getBoundingClientRect();
      ui.gain.hidden = false;
    }

    const won = status === 'won';
    const lost = status === 'lost';
    const wasHidden = ui.overlay.hidden;
    ui.overlay.hidden = !won && !lost;
    ui.continue.hidden = !won;
    ui['undo-lost'].hidden = !lost || !history.length;
    ui.outcome.textContent = won ? 'Победа! Вы собрали 2048' : 'Игра окончена';
    ui.retry.textContent = won ? 'Начать заново' : 'Попробовать снова';
    ui.result.textContent = 'Итоговый счёт ' + score;
    if (wasHidden && !ui.overlay.hidden) (won ? ui.continue : ui.retry).focus({ preventScroll: true });
    if (!wasHidden && ui.overlay.hidden) ui.board.focus({ preventScroll: true });
  }
}
