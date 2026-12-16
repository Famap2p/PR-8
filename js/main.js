import { Game2048 } from './Game2048.js';
import { StorageService } from './StorageService.js';
import { GameUI } from './GameUI.js';

const storage = new StorageService();
const game = new Game2048();
const saved = storage.loadGameState();
if (saved) {
  if (game.restore(saved)) storage.saveBestScore(game.score);
  else storage.clearGameState();
}
new GameUI(game, storage);
