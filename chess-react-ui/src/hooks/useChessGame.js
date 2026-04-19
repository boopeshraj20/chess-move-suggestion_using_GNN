import { useState, useEffect, useRef, useCallback } from 'react';

export const PIECES = {
  wK:'♔', wQ:'♕', wR:'♖', wB:'♗', wN:'♘', wP:'♙',
  bK:'♚', bQ:'♛', bR:'♜', bB:'♝', bN:'♞', bP:'♟'
};

export const opponents = [
  { name: 'Stockfish', icon: '🏆', elo: 3500, color: '#e8c96d', desc: 'World-class engine', delay: 600 },
  { name: 'Leela', icon: '🧠', elo: 3400, color: '#4fc3f7', desc: 'Neural network AI', delay: 800 },
  { name: 'Komodo', icon: '🐉', elo: 3300, color: '#f06292', desc: 'Positional master', delay: 700 },
  { name: 'Maia', icon: '👁', elo: 1800, color: '#81c784', desc: 'Human-like play', delay: 1200 },
  { name: 'Beginner', icon: '🌱', elo: 800, desc: 'Easy practice', color: '#9575cd', delay: 400 },
];

const pieceValues = {P:1,N:3,B:3,R:5,Q:9,K:0};
const centerBonus = [[0,0,0,0,0,0,0,0],[0,0,0,1,1,0,0,0],[0,0,1,2,2,1,0,0],[0,1,2,3,3,2,1,0],[0,1,2,3,3,2,1,0],[0,0,1,2,2,1,0,0],[0,0,0,1,1,0,0,0],[0,0,0,0,0,0,0,0]];

export function useChessGame() {
  const [, forceUpdate] = useState(0);
  const triggerRender = useCallback(() => forceUpdate(n => n + 1), []);

  const st = useRef({
    board: [], turn: 'w', selected: null, legalMoves: [], moveHistory: [],
    lastMove: null, enPassant: null, castleRights: { wK:true, wQ:true, bK:true, bQ:true },
    flipped: false, gameActive: false, whiteTime: 600, blackTime: 600,
    modelLoaded: false, currentOpponent: 0, difficulty: 5, pendingPromotion: null,
    aiThinking: false, evalScore: 0, gameOver: null,
    predictions: null, isThinkingPred: false, modelFile: null
  }).current;

  const methods = useRef({});

  function evaluateBoard(targetBoard) {
    let score = 0;
    for(let r=0;r<8;r++) for(let c=0;c<8;c++){
      const p=targetBoard[r][c]; if(!p) continue;
      const v = pieceValues[p[1]] + centerBonus[r][c]*0.05;
      score += p[0]==='w' ? v : -v;
    }
    return score;
  }

  function updateEval() {
    st.evalScore = evaluateBoard(st.board);
    triggerRender();
  }

  const isSquareAttacked = (r, c, friendColor, targetBoard) => {
    const enemy = friendColor==='w' ? 'b' : 'w';
    for(let rr=0;rr<8;rr++) for(let cc=0;cc<8;cc++){
      const p = targetBoard[rr][cc];
      if(!p||p[0]!==enemy) continue;
      const dr=r-rr, dc=c-cc;
      const t=p[1];
      if(t==='P'){ const d=enemy==='w'?-1:1; if(rr+d===r&&Math.abs(cc-c)===1) return true; }
      else if(t==='N'){ if((Math.abs(dr)===2&&Math.abs(dc)===1)||(Math.abs(dr)===1&&Math.abs(dc)===2)) return true; }
      else if(t==='K'){ if(Math.abs(dr)<=1&&Math.abs(dc)<=1) return true; }
      else if(t==='Q'||t==='R'){ if(dr===0||dc===0){ const sdx=Math.sign(dc),sdy=Math.sign(dr); let cr=rr+sdy,cx=cc+sdx; while(cr!==r||cx!==c){ if(targetBoard[cr][cx]) break; cr+=sdy;cx+=sdx; } if(cr===r&&cx===c) return true; } }
      if(t==='Q'||t==='B'){ if(Math.abs(dr)===Math.abs(dc)&&dr!==0){ const sdy=Math.sign(dr),sdx=Math.sign(dc); let cr=rr+sdy,cx=cc+sdx; while(cr!==r||cx!==c){ if(targetBoard[cr][cx]) break; cr+=sdy;cx+=sdx; } if(cr===r&&cx===c) return true; } }
    }
    return false;
  };

  const isInCheck = (color, targetBoard) => {
    for(let r=0;r<8;r++) for(let c=0;c<8;c++)
      if(targetBoard[r][c]===color+'K') return isSquareAttacked(r,c,color,targetBoard);
    return false;
  };

  const getLegalMoves = (r, c, bState=st.board, crState=st.castleRights, epState=st.enPassant) => {
    const piece = bState[r][c];
    if(!piece) return [];
    const color = piece[0];
    const type = piece[1];
    const moves = [];

    const add = (nr,nc) => {
      if(nr<0||nr>7||nc<0||nc>7) return false;
      if(bState[nr][nc] && bState[nr][nc][0]===color) return false;
      moves.push({r:nr,c:nc});
      return !bState[nr][nc];
    };
    const slide = (dr,dc) => {
      for(let i=1;i<8;i++){ if(!add(r+dr*i,c+dc*i)) break; }
    };

    if(type==='P'){
      const dir = color==='w' ? -1 : 1;
      const start = color==='w' ? 6 : 1;
      if(!bState[r+dir]?.[c]) { moves.push({r:r+dir,c}); if(r===start && !bState[r+2*dir]?.[c]) moves.push({r:r+2*dir,c}); }
      [[dir,-1],[dir,1]].forEach(([dr,dc])=>{
        const nr=r+dr,nc=c+dc;
        if(nr>=0&&nr<8&&nc>=0&&nc<8){
          if(bState[nr][nc]&&bState[nr][nc][0]!==color) moves.push({r:nr,c:nc});
          if(epState&&nr===epState.r&&nc===epState.c) moves.push({r:nr,c:nc});
        }
      });
    }
    if(type==='N') [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]].forEach(([dr,dc])=>add(r+dr,c+dc));
    if(type==='B'||type==='Q') [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([dr,dc])=>slide(dr,dc));
    if(type==='R'||type==='Q') [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr,dc])=>slide(dr,dc));
    if(type==='K'){
      [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([dr,dc])=>add(r+dr,c+dc));
      if(!isInCheck(color, bState)){
        if(crState[color+'K'] && !bState[r][5] && !bState[r][6])
          if(!isSquareAttacked(r,5,color,bState) && !isSquareAttacked(r,6,color,bState)) moves.push({r,c:c+2,castle:'K'});
        if(crState[color+'Q'] && !bState[r][3] && !bState[r][2] && !bState[r][1])
          if(!isSquareAttacked(r,3,color,bState) && !isSquareAttacked(r,2,color,bState)) moves.push({r,c:c-2,castle:'Q'});
      }
    }

    return moves.filter(mv => {
      const save = JSON.parse(JSON.stringify(bState));
      if(piece[1]==='P' && c!==mv.c && !save[mv.r][mv.c]) save[r][mv.c]=null;
      save[mv.r][mv.c] = piece;
      save[r][c] = null;
      if(piece[1]==='K'){
        if(mv.c-c===2){ save[r][7]=null; save[r][5]=color+'R'; }
        if(c-mv.c===2){ save[r][0]=null; save[r][3]=color+'R'; }
      }
      return !isInCheck(color, save);
    });
  };

  const getAllLegalMoves = (color) => {
    const all = [];
    for(let r=0;r<8;r++) for(let c=0;c<8;c++)
      if(st.board[r][c]&&st.board[r][c][0]===color)
        getLegalMoves(r,c).forEach(mv=>all.push({fr:r,fc:c,...mv}));
    return all;
  };

  const toSAN = (piece, fr, fc, tr, tc, captured, mv) => {
    const files = 'abcdefgh';
    const t = piece[1];
    const dest = files[tc] + (8-tr);
    const cap = captured ? 'x' : '';
    if(t==='P'){
      const f = cap ? files[fc]+'x' : '';
      return f + dest;
    }
    const typeMap = {K:'K',Q:'Q',R:'R',B:'B',N:'N'};
    return typeMap[t] + cap + dest;
  };

  const executeMoveSilent = (fr,fc,tr,tc, bState, crState, epRef) => {
    const piece = bState[fr][fc]; if(!piece) return;
    const color = piece[0];
    if(piece[1]==='P'&&fc!==tc&&!bState[tr][tc]) bState[fr][tc]=null;
    bState[tr][tc]=piece; bState[fr][fc]=null;
    if(piece[1]==='K'){
      if(tc-fc===2){bState[tr][7]=null;bState[tr][5]=color+'R';}
      if(fc-tc===2){bState[tr][0]=null;bState[tr][3]=color+'R';}
      crState[color+'K']=false; crState[color+'Q']=false;
    }
    if(piece[1]==='P'&&(tr===0||tr===7)) bState[tr][tc]=color+'Q';
    if(epRef) epRef.current = (piece[1]==='P'&&Math.abs(tr-fr)===2)?{r:(fr+tr)/2,c:fc}:null;
  };

  const showGameOver = (type, winner) => {
    st.gameActive = false;
    st.gameOver = {type, winner};
    triggerRender();
  };

  const checkGameState = () => {
    const allMoves = getAllLegalMoves(st.turn);
    if(allMoves.length===0){
      if(isInCheck(st.turn, st.board)){
        showGameOver('checkmate', st.turn==='w' ? 'Black' : 'White');
      } else {
        showGameOver('stalemate', null);
      }
    }
  };

  const simulateModelPrediction = () => {
    st.isThinkingPred = true;
    triggerRender();
    
    setTimeout(()=>{
      st.isThinkingPred = false;
      const allMoves = getAllLegalMoves('w');
      if(allMoves.length>0){
        const files = 'abcdefgh';
        const shuffled = [...allMoves].sort(()=>Math.random()-0.5).slice(0,5);
        let probs = shuffled.map(()=>Math.random());
        const sum = probs.reduce((a,b)=>a+b,0);
        probs = probs.map(p=>p/sum).sort((a,b)=>b-a);
        
        st.predictions = {
          topMoves: shuffled.slice(0,5).map((mv, i) => {
            const p = st.board[mv.fr][mv.fc];
            const notation = (p&&p[1]!=='P'?p[1]:'')+files[mv.fc]+(8-mv.fr)+(st.board[mv.r][mv.c]?'x':'')+files[mv.c]+(8-mv.r);
            return { rank: i+1, notation, pct: Math.round(probs[i]*100), fr:mv.fr, fc:mv.fc, r:mv.r, c:mv.c };
          }),
          conf: Math.round(probs[0]*100),
          from: files[shuffled[0].fc]+(8-shuffled[0].fr),
          to: files[shuffled[0].c]+(8-shuffled[0].r),
          fromPiece: st.board[shuffled[0].fr][shuffled[0].fc],
          toPiece: st.board[shuffled[0].r][shuffled[0].c]
        };
      }
      triggerRender();
    }, 600);
  };

  const getAiMove = () => {
    const allMoves = getAllLegalMoves('b');
    if(allMoves.length===0) return null;

    const scored = allMoves.map(mv => {
      const saveB = JSON.parse(JSON.stringify(st.board));
      const saveCR = JSON.parse(JSON.stringify(st.castleRights));
      const dummyEp = { current: st.enPassant };
      executeMoveSilent(mv.fr,mv.fc,mv.r,mv.c, saveB, saveCR, dummyEp);
      let s = -evaluateBoard(saveB) + (Math.random()-0.5)*((20-st.difficulty)/10);
      return {...mv, score: s};
    });
    scored.sort((a,b)=>b.score-a.score);
    const pick = Math.random() < st.difficulty/20 ? 0 : Math.floor(Math.random()*Math.min(5,scored.length));
    return scored[pick];
  };

  const executeMove = (fr, fc, tr, tc, mv) => {
    const piece = st.board[fr][fc];
    const color = piece[0];
    const type = piece[1];
    const captured = st.board[tr][tc];

    if(type==='P' && fc!==tc && !st.board[tr][tc]) st.board[fr][tc] = null;
    st.board[tr][tc] = piece;
    st.board[fr][fc] = null;

    if(type==='K'){
      if(tc-fc===2){ st.board[tr][7]=null; st.board[tr][5]=color+'R'; }
      if(fc-tc===2){ st.board[tr][0]=null; st.board[tr][3]=color+'R'; }
      st.castleRights[color+'K']=false; st.castleRights[color+'Q']=false;
    }
    if(type==='R'){
      if(fc===0) st.castleRights[color+'Q']=false;
      if(fc===7) st.castleRights[color+'K']=false;
    }

    st.enPassant = (type==='P' && Math.abs(tr-fr)===2) ? {r:(fr+tr)/2, c:fc} : null;
    st.lastMove = {fr,fc,tr,tc};

    if(type==='P' && (tr===0||tr===7)){
      if(color==='w'){
        st.pendingPromotion = {r:tr,c:tc,color};
        triggerRender();
        return; 
      } else {
        st.board[tr][tc] = 'bQ';
      }
    }

    const san = toSAN(piece, fr, fc, tr, tc, captured, mv);
    const turnNum = Math.ceil((st.moveHistory.length+1)/2);

    if(color==='w'){
      st.moveHistory.push({num:turnNum, white:san, black:''});
    } else {
      if(st.moveHistory.length>0) st.moveHistory[st.moveHistory.length-1].black = san;
      else st.moveHistory.push({num:turnNum, white:'...', black:san});
    }

    st.turn = st.turn==='w' ? 'b' : 'w';
    updateEval();
    checkGameState();
    triggerRender();

    if(st.gameActive && st.turn==='b') {
       methods.current.scheduleAiMove();
    } else if (st.gameActive && st.turn==='w' && st.modelLoaded) {
       setTimeout(simulateModelPrediction, 800);
    }
  };

  methods.current.scheduleAiMove = () => {
    if(!st.gameActive || st.turn!=='b') return;
    const opp = opponents[st.currentOpponent];
    st.aiThinking = true;
    triggerRender();

    setTimeout(() => {
      const mv = getAiMove();
      if(mv){
        executeMove(mv.fr, mv.fc, mv.r, mv.c, mv);
      }
      st.aiThinking = false;
      triggerRender();
    }, opp.delay + Math.random()*300);
  };

  const handlers = {
    initBoard: () => {
      const newBoard = Array(8).fill(null).map(() => Array(8).fill(null));
      const backRank = ['R','N','B','Q','K','B','N','R'];
      for(let c=0;c<8;c++){
        newBoard[0][c] = 'b'+backRank[c];
        newBoard[1][c] = 'bP';
        newBoard[6][c] = 'wP';
        newBoard[7][c] = 'w'+backRank[c];
      }
      st.board = newBoard;
      st.turn = 'w';
      st.selected = null;
      st.legalMoves = [];
      st.moveHistory = [];
      st.lastMove = null;
      st.enPassant = null;
      st.castleRights = { wK:true, wQ:true, bK:true, bQ:true };
      st.whiteTime = 600; st.blackTime = 600;
      st.gameActive = true;
      st.gameOver = null;
      st.predictions = null;
      updateEval();
      triggerRender();
    },
    onCellClick: (r, c) => {
      if(!st.gameActive || st.turn!=='w' || st.aiThinking || st.pendingPromotion) return;
      
      if(st.selected){
        const mv = st.legalMoves.find(m=>m.r===r&&m.c===c);
        if(mv){
          executeMove(st.selected.r, st.selected.c, r, c, mv);
          st.selected = null; st.legalMoves = [];
          triggerRender();
          return;
        }
      }
      if(st.board[r][c] && st.board[r][c][0]===st.turn){
        st.selected = {r,c};
        st.legalMoves = getLegalMoves(r,c);
      } else {
        st.selected = null; st.legalMoves = [];
      }
      triggerRender();
    },
    doPromotion: (piece) => {
      if(!st.pendingPromotion) return;
      const map = {q:'Q',r:'R',b:'B',n:'N'};
      st.board[st.pendingPromotion.r][st.pendingPromotion.c] = st.pendingPromotion.color + map[piece];
      
      const turnNum = Math.ceil((st.moveHistory.length+1)/2);
      st.moveHistory.push({num:turnNum, white:'Promo='+map[piece], black:''});
      st.turn = 'b';
      st.pendingPromotion = null;
      
      updateEval();
      checkGameState();
      triggerRender();
      if(st.gameActive) methods.current.scheduleAiMove();
    },
    setDifficulty: (val) => { st.difficulty = +val; triggerRender(); },
    setOpponent: (idx) => { st.currentOpponent = idx; triggerRender(); },
    setModelFile: (file) => { 
      if(!file) return; 
      st.modelLoaded = true; 
      st.modelFile = file; 
      triggerRender(); 
    },
    flipBoard: () => { st.flipped = !st.flipped; triggerRender(); },
    resign: () => { if(st.gameActive) showGameOver('resign', 'Black'); },
    triggerManualPredict: () => {
      if(!st.modelLoaded){ alert('Please load your model first!'); return; }
      simulateModelPrediction();
    }
  };

  useEffect(() => {
    let interval = null;
    if(st.gameActive) {
      interval = setInterval(() => {
         if(st.turn === 'w') {
            st.whiteTime--;
            if(st.whiteTime<=0) showGameOver('timeout', 'Black');
         } else {
            st.blackTime--;
            if(st.blackTime<=0) showGameOver('timeout', 'White');
         }
         triggerRender();
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [st.gameActive, st.turn]);

  useEffect(() => {
    if(st.board.length===0) handlers.initBoard();
  }, []);

  return { st, ...handlers };
}
