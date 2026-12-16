export class StorageService {
  getBestScore() {
    try { return Math.max(0, parseInt(localStorage.getItem('cascade_best'), 10) || 0); }
    catch { return 0; }
  }
  saveBestScore(score) {
    if (score <= this.getBestScore()) return;
    try { localStorage.setItem('cascade_best', score); } catch {}
  }
  loadGameState() {
    try {
      const saved = localStorage.getItem('cascade_state');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  }
  saveGameState(record) {
    try { localStorage.setItem('cascade_state', JSON.stringify(record)); } catch {}
  }
  clearGameState() {
    try { localStorage.removeItem('cascade_state'); } catch {}
  }
}
