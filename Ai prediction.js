// ============================================================
// AI MOVE AND MODEL PREDICTION
// ============================================================

let modelLoaded = false;
let currentOpponent = 0;

const opponents = [
  { name: 'Stockfish', icon: '🏆', elo: 3500, color: '#e8c96d', desc: 'World-class engine', delay: 600 },
  { name: 'Leela', icon: '🧠', elo: 3400, color: '#4fc3f7', desc: 'Neural network AI', delay: 800 },
  { name: 'Komodo', icon: '🐉', elo: 3300, color: '#f06292', desc: 'Positional master', delay: 700 },
  { name: 'Maia', icon: '👁', elo: 1800, color: '#81c784', desc: 'Human-like play', delay: 1200 },
  { name: 'Beginner', icon: '🌱', elo: 800, desc: 'Easy practice', color: '#9575cd', delay: 400 },
];

function getAiMove() {
  const diff = +document.getElementById('diffSlider').value;
  const allMoves = getAllLegalMoves('b');
  if (allMoves.length === 0) return null;

  // Scored moves
  const scored = allMoves.map(mv => {
    const save = JSON.parse(JSON.stringify(board));
    const saveEP = enPassant;
    const saveCR = JSON.parse(JSON.stringify(castleRights));
    executeMoveSilent(mv.fr, mv.fc, mv.r, mv.c);
    let s = -evaluateBoard() + (Math.random() - 0.5) * ((20 - diff) / 10);
    // Restore
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) board[i][j] = save[i][j];
    enPassant = saveEP;
    castleRights = saveCR;
    return { ...mv, score: s };
  });
  scored.sort((a, b) => b.score - a.score);
  // With low difficulty, sometimes pick suboptimal move
  const pick = Math.random() < diff / 20 ? 0 : Math.floor(Math.random() * Math.min(5, scored.length));
  return scored[pick];
}

function executeMoveSilent(fr, fc, tr, tc) {
  const piece = board[fr][fc];
  if (!piece) return;
  const color = piece[0];
  if (piece[1] === 'P' && fc !== tc && !board[tr][tc]) board[fr][tc] = null;
  board[tr][tc] = piece;
  board[fr][fc] = null;
  if (piece[1] === 'K') {
    if (tc - fc === 2) { board[tr][7] = null; board[tr][5] = color + 'R'; }
    if (fc - tc === 2) { board[tr][0] = null; board[tr][3] = color + 'R'; }
    castleRights[color + 'K'] = false;
    castleRights[color + 'Q'] = false;
  }
  if (piece[1] === 'P' && (tr === 0 || tr === 7)) board[tr][tc] = color + 'Q';
  enPassant = (piece[1] === 'P' && Math.abs(tr - fr) === 2) ? { r: (fr + tr) / 2, c: fc } : null;
}

function scheduleAiMove() {
  if (!gameActive || turn !== 'b') return;
  const opp = opponents[currentOpponent];
  aiThinking = true;
  document.getElementById('turnBadge').textContent = opp.name + ' thinking...';
  document.getElementById('turnBadge').className = 'badge badge-offline';

  if (modelLoaded) simulateModelPrediction();

  setTimeout(() => {
    const mv = getAiMove();
    if (mv) {
      executeMove(mv.fr, mv.fc, mv.r, mv.c, mv);
      renderBoard();
    }
    aiThinking = false;
    document.getElementById('turnBadge').textContent = 'Your Turn';
    document.getElementById('turnBadge').className = 'badge badge-model';
  }, opp.delay + Math.random() * 300);
}

// ============================================================
// MODEL PREDICTION SIMULATION
// ============================================================
function simulateModelPrediction() {
  document.getElementById('thinkingIndicator').classList.add('show');
  setTimeout(() => {
    document.getElementById('thinkingIndicator').classList.remove('show');
    const allMoves = getAllLegalMoves('b');
    if (allMoves.length === 0) return;

    // Generate fake top moves with probabilities
    const files = 'abcdefgh';
    const shuffled = [...allMoves].sort(() => Math.random() - 0.5).slice(0, 5);
    let probs = shuffled.map(() => Math.random());
    const sum = probs.reduce((a, b) => a + b, 0);
    probs = probs.map(p => p / sum);
    probs.sort((a, b) => b - a);

    const topMove = shuffled[0];
    const conf = Math.round(probs[0] * 100);

    // Update prediction display
    document.getElementById('predFrom').textContent = PIECES[board[topMove.fr][topMove.fc]] || '?';
    document.getElementById('predFromLabel').textContent = files[topMove.fc] + (8 - topMove.fr);
    document.getElementById('predTo').textContent = board[topMove.r][topMove.c] ? PIECES[board[topMove.r][topMove.c]] : '·';
    document.getElementById('predToLabel').textContent = files[topMove.c] + (8 - topMove.r);
    document.getElementById('confScore').textContent = conf + '%';
    document.getElementById('confBar').style.width = conf + '%';

    // Top moves list
    const list = document.getElementById('topMovesList');
    list.innerHTML = '';
    shuffled.slice(0, 5).forEach((mv, i) => {
      const p = board[mv.fr][mv.fc];
      const notation = (p && p[1] !== 'P' ? p[1] : '') + files[mv.fc] + (8 - mv.fr) + (board[mv.r][mv.c] ? 'x' : '') + files[mv.c] + (8 - mv.r);
      const pct = Math.round(probs[i] * 100);
      const row = document.createElement('div');
      row.className = 'move-row' + (i === 0 ? ' top' : '');
      row.innerHTML = `<span class="move-rank">${i + 1}</span>
        <span class="move-notation">${notation}</span>
        <div class="move-prob-bar"><div class="move-prob-fill" style="width:${pct}%"></div></div>
        <span class="move-prob">${pct}%</span>`;
      list.appendChild(row);
    });
  }, 600);
}

function triggerManualPredict() {
  if (!modelLoaded) {
    alert('Please load your model first!');
    return;
  }
  simulateModelPrediction();
  document.getElementById('thinkingIndicator').classList.add('show');
}

// ============================================================
// OPPONENT MANAGEMENT
// ============================================================
function renderOpponents() {
  const container = document.getElementById('opponentsList');
  container.innerHTML = '';
  opponents.forEach((opp, i) => {
    const card = document.createElement('div');
    card.className = 'opponent-card' + (i === currentOpponent ? ' active' : '');
    card.innerHTML = `<div class="opp-avatar" style="background:${opp.color}22;border:1px solid ${opp.color}44">${opp.icon}</div>
      <div class="opp-info"><div class="opp-name">${opp.name}</div><div class="opp-desc">${opp.desc}</div></div>
      <div class="opp-elo">${opp.elo}</div>`;
    card.onclick = () => {
      currentOpponent = i;
      document.getElementById('aiName').textContent = opp.name;
      document.getElementById('aiElo').textContent = opp.elo;
      document.getElementById('aiAvatar').textContent = opp.icon;
      renderOpponents();
    };
    container.appendChild(card);
  });
}

// ============================================================
// MODEL UPLOAD
// ============================================================
document.getElementById('modelFile').addEventListener('change', function (e) {
  const f = e.target.files[0];
  if (!f) return;
  modelLoaded = true;
  document.getElementById('modelName').textContent = f.name;
  document.getElementById('modelSub').textContent = (f.size / 1024).toFixed(1) + ' KB · Ready';
  document.getElementById('modelLoaded').style.display = 'flex';
  document.getElementById('modelStatusBadge').textContent = '🧠 Model Active';
  document.getElementById('modelStatusBadge').className = 'badge badge-ready';
});

const zone = document.getElementById('uploadZone');
zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
zone.addEventListener('drop', e => {
  e.preventDefault();
  zone.classList.remove('dragover');
  const f = e.dataTransfer.files[0];
  if (f) {
    const input = document.getElementById('modelFile');
    const dt = new DataTransfer();
    dt.items.add(f);
    input.files = dt.files;
    input.dispatchEvent(new Event('change'));
  }
});