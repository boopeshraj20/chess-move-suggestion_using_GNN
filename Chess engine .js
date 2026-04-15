// ============================================================
// CHESS ENGINE (Lightweight JS implementation)
// ============================================================

const PIECES = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
};

let board = [];
let turn = 'w';
let selected = null;
let legalMoves = [];
let moveHistory = [];
let lastMove = null;
let enPassant = null;
let castleRights = { wK: true, wQ: true, bK: true, bQ: true };
let flipped = false;
let gameActive = false;
let clockInterval = null;
let whiteTime = 600;
let blackTime = 600;
let pendingPromotion = null;
let aiThinking = false;

function initBoard() {
  board = Array(8).fill(null).map(() => Array(8).fill(null));
  const backRank = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  for (let c = 0; c < 8; c++) {
    board[0][c] = 'b' + backRank[c];
    board[1][c] = 'bP';
    board[6][c] = 'wP';
    board[7][c] = 'w' + backRank[c];
  }
  turn = 'w';
  selected = null;
  legalMoves = [];
  moveHistory = [];
  lastMove = null;
  enPassant = null;
  castleRights = { wK: true, wQ: true, bK: true, bQ: true };
  whiteTime = 600;
  blackTime = 600;
  gameActive = true;
  updateClocks();
  startClock();
}

function renderBoard() {
  const cb = document.getElementById('chessboard');
  cb.innerHTML = '';
  for (let rr = 0; rr < 8; rr++) {
    for (let cc = 0; cc < 8; cc++) {
      const r = flipped ? 7 - rr : rr;
      const c = flipped ? 7 - cc : cc;
      const cell = document.createElement('div');
      cell.className = 'cell ' + ((r + c) % 2 === 0 ? 'light' : 'dark');
      cell.dataset.r = r;
      cell.dataset.c = c;

      if (lastMove && ((r === lastMove.fr && c === lastMove.fc) || (r === lastMove.tr && c === lastMove.tc)))
        cell.classList.add('last-move');
      if (selected && r === selected.r && c === selected.c)
        cell.classList.add('selected');
      if (legalMoves.some(m => m.r === r && m.c === c)) {
        cell.classList.add('hint');
        if (board[r][c]) cell.classList.add('capture');
      }

      if (board[r][c]) {
        const sp = document.createElement('span');
        sp.className = 'piece';
        sp.textContent = PIECES[board[r][c]];
        cell.appendChild(sp);
      }
      cell.addEventListener('click', onCellClick);
      cb.appendChild(cell);
    }
  }
  renderCoords();
}

function renderCoords() {
  const left = document.getElementById('coordsLeft');
  const bottom = document.getElementById('coordsBottom');
  left.innerHTML = '';
  bottom.innerHTML = '';
  const ranks = flipped ? ['1', '2', '3', '4', '5', '6', '7', '8'] : ['8', '7', '6', '5', '4', '3', '2', '1'];
  const files = flipped ? ['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'] : ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  ranks.forEach(r => { const s = document.createElement('span'); s.className = 'coord'; s.textContent = r; left.appendChild(s); });
  files.forEach(f => { const s = document.createElement('span'); s.className = 'coord'; s.textContent = f; bottom.appendChild(s); });
}

function onCellClick(e) {
  if (!gameActive || turn !== 'w' || aiThinking) return;
  const r = +e.currentTarget.dataset.r;
  const c = +e.currentTarget.dataset.c;

  if (selected) {
    const mv = legalMoves.find(m => m.r === r && m.c === c);
    if (mv) {
      executeMove(selected.r, selected.c, r, c, mv);
      selected = null;
      legalMoves = [];
      renderBoard();
      if (gameActive) scheduleAiMove();
      return;
    }
  }
  if (board[r][c] && board[r][c][0] === turn) {
    selected = { r, c };
    legalMoves = getLegalMoves(r, c);
  } else {
    selected = null;
    legalMoves = [];
  }
  renderBoard();
}

function executeMove(fr, fc, tr, tc, mv) {
  const piece = board[fr][fc];
  const color = piece[0];
  const type = piece[1];
  const captured = board[tr][tc];

  // En passant capture
  if (type === 'P' && fc !== tc && !board[tr][tc]) {
    board[fr][tc] = null;
  }
  // Move piece
  board[tr][tc] = piece;
  board[fr][fc] = null;

  // Castling
  if (type === 'K') {
    if (tc - fc === 2) { board[tr][7] = null; board[tr][5] = color + 'R'; }
    if (fc - tc === 2) { board[tr][0] = null; board[tr][3] = color + 'R'; }
    castleRights[color + 'K'] = false;
    castleRights[color + 'Q'] = false;
  }
  if (type === 'R') {
    if (fc === 0) castleRights[color + 'Q'] = false;
    if (fc === 7) castleRights[color + 'K'] = false;
  }

  // En passant flag
  enPassant = (type === 'P' && Math.abs(tr - fr) === 2) ? { r: (fr + tr) / 2, c: fc } : null;

  lastMove = { fr, fc, tr, tc };

  // Promotion
  if (type === 'P' && (tr === 0 || tr === 7)) {
    if (color === 'w') {
      pendingPromotion = { r: tr, c: tc, color };
      document.getElementById('promoModal').classList.add('show');
    } else {
      board[tr][tc] = 'bQ';
    }
  }

  const san = toSAN(piece, fr, fc, tr, tc, captured, mv);
  const turnNum = Math.ceil((moveHistory.length + 1) / 2);

  if (color === 'w') {
    moveHistory.push({ num: turnNum, white: san, black: '' });
  } else {
    if (moveHistory.length > 0) moveHistory[moveHistory.length - 1].black = san;
    else moveHistory.push({ num: turnNum, white: '...', black: san });
  }

  turn = turn === 'w' ? 'b' : 'w';
  updateHistoryPanel();
  checkGameState();
  updateEval();
}

function doPromotion(piece) {
  if (!pendingPromotion) return;
  const map = { q: 'Q', r: 'R', b: 'B', n: 'N' };
  board[pendingPromotion.r][pendingPromotion.c] = pendingPromotion.color + map[piece];
  pendingPromotion = null;
  document.getElementById('promoModal').classList.remove('show');
  renderBoard();
}

function toSAN(piece, fr, fc, tr, tc, captured, mv) {
  const files = 'abcdefgh';
  const t = piece[1];
  const dest = files[tc] + (8 - tr);
  const cap = captured ? 'x' : '';
  if (t === 'P') {
    const f = cap ? files[fc] + 'x' : '';
    return f + dest;
  }
  const typeMap = { K: 'K', Q: 'Q', R: 'R', B: 'B', N: 'N' };
  return typeMap[t] + cap + dest;
}

function getLegalMoves(r, c) {
  const piece = board[r][c];
  if (!piece) return [];
  const color = piece[0];
  const type = piece[1];
  const moves = [];

  const add = (nr, nc) => {
    if (nr < 0 || nr > 7 || nc < 0 || nc > 7) return false;
    if (board[nr][nc] && board[nr][nc][0] === color) return false;
    moves.push({ r: nr, c: nc });
    return !board[nr][nc];
  };
  const slide = (dr, dc) => {
    for (let i = 1; i < 8; i++) { if (!add(r + dr * i, c + dc * i)) break; }
  };

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1;
    const start = color === 'w' ? 6 : 1;
    if (!board[r + dir]?.[c]) {
      moves.push({ r: r + dir, c });
      if (r === start && !board[r + 2 * dir]?.[c]) moves.push({ r: r + 2 * dir, c });
    }
    [[dir, -1], [dir, 1]].forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        if (board[nr][nc] && board[nr][nc][0] !== color) moves.push({ r: nr, c: nc });
        if (enPassant && nr === enPassant.r && nc === enPassant.c) moves.push({ r: nr, c: nc });
      }
    });
  }
  if (type === 'N') [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]].forEach(([dr, dc]) => add(r + dr, c + dc));
  if (type === 'B' || type === 'Q') [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([dr, dc]) => slide(dr, dc));
  if (type === 'R' || type === 'Q') [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => slide(dr, dc));
  if (type === 'K') {
    [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([dr, dc]) => add(r + dr, c + dc));
    // Castling
    if (!isInCheck(color)) {
      if (castleRights[color + 'K'] && !board[r][5] && !board[r][6])
        if (!isSquareAttacked(r, 5, color) && !isSquareAttacked(r, 6, color)) moves.push({ r, c: c + 2, castle: 'K' });
      if (castleRights[color + 'Q'] && !board[r][3] && !board[r][2] && !board[r][1])
        if (!isSquareAttacked(r, 3, color) && !isSquareAttacked(r, 2, color)) moves.push({ r, c: c - 2, castle: 'Q' });
    }
  }

  // Filter moves that leave own king in check
  return moves.filter(mv => {
    const save = JSON.parse(JSON.stringify(board));
    const saveEP = enPassant;
    const captured2 = board[mv.r][mv.c];
    if (piece[1] === 'P' && c !== mv.c && !board[mv.r][mv.c]) board[r][mv.c] = null;
    board[mv.r][mv.c] = piece;
    board[r][c] = null;
    if (piece[1] === 'K') {
      if (mv.c - c === 2) { board[r][7] = null; board[r][5] = color + 'R'; }
      if (c - mv.c === 2) { board[r][0] = null; board[r][3] = color + 'R'; }
    }
    const inCheck = isInCheck(color);
    // Restore
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) board[i][j] = save[i][j];
    enPassant = saveEP;
    return !inCheck;
  });
}

function isSquareAttacked(r, c, friendColor) {
  const enemy = friendColor === 'w' ? 'b' : 'w';
  for (let rr = 0; rr < 8; rr++) for (let cc = 0; cc < 8; cc++) {
    const p = board[rr][cc];
    if (!p || p[0] !== enemy) continue;
    // Quick attack check
    const dr = r - rr, dc = c - cc;
    const t = p[1];
    if (t === 'P') { const d = enemy === 'w' ? -1 : 1; if (rr + d === r && Math.abs(cc - c) === 1) return true; }
    else if (t === 'N') { if ((Math.abs(dr) === 2 && Math.abs(dc) === 1) || (Math.abs(dr) === 1 && Math.abs(dc) === 2)) return true; }
    else if (t === 'K') { if (Math.abs(dr) <= 1 && Math.abs(dc) <= 1) return true; }
    else if (t === 'Q' || t === 'R') {
      if (dr === 0 || dc === 0) {
        const sdx = Math.sign(dc), sdy = Math.sign(dr);
        let cr = rr + sdy, cx = cc + sdx;
        while (cr !== r || cx !== c) {
          if (board[cr][cx]) break;
          cr += sdy; cx += sdx;
        }
        if (cr === r && cx === c) return true;
      }
    }
    if (t === 'Q' || t === 'B') {
      if (Math.abs(dr) === Math.abs(dc) && dr !== 0) {
        const sdy = Math.sign(dr), sdx = Math.sign(dc);
        let cr = rr + sdy, cx = cc + sdx;
        while (cr !== r || cx !== c) {
          if (board[cr][cx]) break;
          cr += sdy; cx += sdx;
        }
        if (cr === r && cx === c) return true;
      }
    }
  }
  return false;
}

function isInCheck(color) {
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++)
    if (board[r][c] === color + 'K') return isSquareAttacked(r, c, color);
  return false;
}

function getAllLegalMoves(color) {
  const all = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++)
    if (board[r][c] && board[r][c][0] === color)
      getLegalMoves(r, c).forEach(mv => all.push({ fr: r, fc: c, ...mv }));
  return all;
}

function checkGameState() {
  const allMoves = getAllLegalMoves(turn);
  if (allMoves.length === 0) {
    if (isInCheck(turn)) {
      const winner = turn === 'w' ? 'Black' : 'White';
      showGameOver('checkmate', winner);
    } else {
      showGameOver('stalemate', null);
    }
  }
}

function showGameOver(type, winner) {
  gameActive = false;
  clearInterval(clockInterval);
  const overlay = document.getElementById('gameOverlay');
  overlay.classList.add('show');
  if (type === 'checkmate') {
    document.getElementById('overlayEmoji').textContent = winner === 'White' ? '🏆' : '💀';
    document.getElementById('overlayTitle').textContent = 'CHECKMATE';
    document.getElementById('overlayMsg').textContent = winner + ' wins! Brilliant game.';
  } else if (type === 'stalemate') {
    document.getElementById('overlayEmoji').textContent = '🤝';
    document.getElementById('overlayTitle').textContent = 'STALEMATE';
    document.getElementById('overlayMsg').textContent = 'No legal moves available. It\'s a draw!';
  } else if (type === 'timeout') {
    document.getElementById('overlayEmoji').textContent = '⏰';
    document.getElementById('overlayTitle').textContent = 'TIMEOUT';
    document.getElementById('overlayMsg').textContent = winner + ' wins by timeout!';
  } else if (type === 'resign') {
    document.getElementById('overlayEmoji').textContent = '🏳';
    document.getElementById('overlayTitle').textContent = 'RESIGNATION';
    document.getElementById('overlayMsg').textContent = winner + ' wins by resignation!';
  }
}

// Board evaluation
const pieceValues = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
const centerBonus = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 1, 1, 0, 0, 0], [0, 0, 1, 2, 2, 1, 0, 0], [0, 1, 2, 3, 3, 2, 1, 0], [0, 1, 2, 3, 3, 2, 1, 0], [0, 0, 1, 2, 2, 1, 0, 0], [0, 0, 0, 1, 1, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]];

function evaluateBoard() {
  let score = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r][c];
    if (!p) continue;
    const v = pieceValues[p[1]] + centerBonus[r][c] * 0.05;
    score += p[0] === 'w' ? v : -v;
  }
  return score;
}

function updateEval() {
  const score = evaluateBoard();
  const pct = Math.min(Math.max(50 + score * 5, 5), 95);
  document.getElementById('evalFill').style.width = pct + '%';
  document.getElementById('evalScore').textContent = (score >= 0 ? '+' : '') + score.toFixed(2);
}

// Clocks
function updateClocks() {
  document.getElementById('clockWhite').textContent = formatTime(whiteTime);
  document.getElementById('clockBlack').textContent = formatTime(blackTime);
}

function formatTime(s) {
  return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60;
}

function startClock() {
  clearInterval(clockInterval);
  clockInterval = setInterval(() => {
    if (!gameActive) return;
    if (turn === 'w') whiteTime--; else blackTime--;
    if (whiteTime <= 0 || blackTime <= 0) {
      clearInterval(clockInterval);
      showGameOver('timeout', whiteTime <= 0 ? 'Black' : 'White');
    }
    updateClocks();
    // Active clock highlight
    document.getElementById('clockWhite').classList.toggle('active', turn === 'w');
    document.getElementById('clockBlack').classList.toggle('active', turn === 'b');
  }, 1000);
}

// History panel
function updateHistoryPanel() {
  const list = document.getElementById('historyList');
  list.innerHTML = '';
  moveHistory.forEach(m => {
    const row = document.createElement('div');
    row.className = 'history-row';
    row.innerHTML = `<span class="history-num">${m.num}.</span><span class="history-white">${m.white}</span><span class="history-black">${m.black}</span>`;
    list.appendChild(row);
  });
  list.scrollTop = list.scrollHeight;
}