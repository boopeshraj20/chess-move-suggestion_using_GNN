// ============================================================
// UI CONTROLS AND GAME MANAGEMENT
// ============================================================

function startNewGame() {
  document.getElementById('gameOverlay').classList.remove('show');
  initBoard();
  renderBoard();
  updateHistoryPanel();
  updateEval();
  document.getElementById('topMovesList').innerHTML = '';
  document.getElementById('confBar').style.width = '0%';
  document.getElementById('confScore').textContent = '—';
  document.getElementById('predFromLabel').textContent = '—';
  document.getElementById('predToLabel').textContent = '—';
  document.getElementById('predFrom').textContent = '♟';
  document.getElementById('predTo').textContent = '⬜';
}

// Button event listeners
document.getElementById('newGameBtn').onclick = startNewGame;

document.getElementById('resignBtn').onclick = () => {
  if (gameActive) showGameOver('resign', 'Black');
};

document.getElementById('flipBtn').onclick = () => {
  flipped = !flipped;
  renderBoard();
};

document.getElementById('predictBtn').onclick = triggerManualPredict;

document.getElementById('undoBtn').onclick = () => {
  // Simplified undo — reload from scratch isn't ideal, just show message
  alert('Undo requires full move stack integration with your model. Implement via moveHistory array!');
};

// Difficulty slider
document.getElementById('diffSlider').addEventListener('input', function () {
  document.getElementById('diffLabel').textContent = this.value;
});