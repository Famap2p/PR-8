const DIRECTIONS = ['left', 'right', 'up', 'down'];
const noMove = () => ({ moved: false, gainedScore: 0, spawned: null });

export class Game2048 {
  constructor(size = 4, maxHistory = 10, random = Math.random) {
    this.size = size;
    this.maxHistory = maxHistory;
    this.random = random;
    this.reset();
  }

  emptyBoard() {
    return Array.from({ length: this.size }, () => Array(this.size).fill(0));
  }

  reset() {
    this.board = this.emptyBoard();
    this.score = 0;
    this.status = 'playing';
    this.keepPlaying = false;
    this.history = [];
    this.spawnTile();
    this.spawnTile();
  }

  spawnTile() {
    const available = [];
    this.board.forEach((line, row) => line.forEach((value, col) => {
      if (value === 0) available.push({ row, col });
    }));
    if (!available.length) return null;
    const { row, col } = available[Math.floor(this.random() * available.length)];
    const value = this.random() < 0.9 ? 2 : 4;
    this.board[row][col] = value;
    return { row, col, value };
  }

  transform(direction) {
    const edge = this.size - 1;
    const coordinates = {
      left: (lane, step) => [lane, step],
      right: (lane, step) => [lane, edge - step],
      up: (lane, step) => [step, lane],
      down: (lane, step) => [edge - step, lane]
    }[direction];
    const board = this.emptyBoard();
    let gainedScore = 0;
    for (let lane = 0; lane < this.size; lane++) {
      const positions = board[lane].map((_, step) => coordinates(lane, step));
      const tiles = positions.map(([row, col]) => this.board[row][col]);
      const result = this.slideAndMergeRow(tiles);
      positions.forEach(([row, col], index) => {
        board[row][col] = result.row[index];
      });
      gainedScore += result.gained;
    }
    return { board, gainedScore };
  }

  slideAndMergeRow(row) {
    const result = [];
    let gained = 0;
    let locked = false;
    for (const tile of row.filter(Boolean)) {
      const previous = result.length - 1;
      if (!locked && result[previous] === tile) {
        result[previous] = tile * 2;
        gained += result[previous];
        locked = true;
      } else {
        result.push(tile);
        locked = false;
      }
    }
    return { row: result.concat(Array(this.size - result.length).fill(0)), gained };
  }

  preview(direction) {
    if (this.status !== 'playing' || !DIRECTIONS.includes(direction)) return null;
    const { board, gainedScore } = this.transform(direction);
    const moved = board.some((row, y) => row.some((value, x) => value !== this.board[y][x]));
    return { board, gainedScore, moved };
  }

  move(direction) {
    const result = this.preview(direction);
    if (!result?.moved) return noMove();
    this.history.push(this.serialize());
    if (this.history.length > this.maxHistory) this.history.shift();
    this.board = result.board;
    this.score += result.gainedScore;
    const spawned = this.spawnTile();
    this.updateStatus();
    return { moved: true, gainedScore: result.gainedScore, spawned };
  }

  hasAvailableMoves() {
    return this.board.some((line, row) => line.some((value, col) =>
      value === 0 || value === line[col + 1] || value === this.board[row + 1]?.[col]
    ));
  }

  updateStatus() {
    if (!this.keepPlaying && this.board.some(row => row.some(tile => tile >= 2048))) {
      this.status = 'won';
    } else {
      this.status = this.hasAvailableMoves() ? 'playing' : 'lost';
    }
    return this.status;
  }

  continueGame() {
    if (this.status === 'won') {
      this.keepPlaying = true;
      this.updateStatus();
    }
    return this.status;
  }

  undo() {
    const previous = this.history.pop();
    if (!previous) return false;
    this.board = previous.board;
    this.score = previous.score;
    this.keepPlaying = previous.keepPlaying;
    this.status = 'playing';
    return true;
  }

  serialize() {
    return {
      board: this.board.map(row => [...row]),
      score: this.score,
      status: this.status,
      keepPlaying: this.keepPlaying
    };
  }

  restore(snapshot) {
    const { board, score = 0, keepPlaying = false } = snapshot ?? {};
    if (!Array.isArray(board) || board.length !== this.size || !board.every(row =>
      Array.isArray(row) && row.length === this.size && row.every(tile => Number.isSafeInteger(tile) && tile >= 0)
    ) || !Number.isSafeInteger(score) || score < 0 || typeof keepPlaying !== 'boolean') return false;
    this.board = board.map(row => [...row]);
    this.score = score;
    this.keepPlaying = keepPlaying;
    this.history = [];
    this.updateStatus();
    return true;
  }
}
