import { PIECES } from '../hooks/useChessGame';

export default function Chessboard({ st, onCellClick }) {
  const squares = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const realR = st.flipped ? 7 - r : r;
      const realC = st.flipped ? 7 - c : c;
      const isLight = (realR + realC) % 2 === 0;
      
      const pieceStr = st.board[realR][realC];
      const piece = pieceStr ? PIECES[pieceStr] : null;

      let cls = `cell ${isLight ? 'light' : 'dark'}`;
      
      if(st.lastMove && ((realR===st.lastMove.fr && realC===st.lastMove.fc) || (realR===st.lastMove.tr && realC===st.lastMove.tc))) cls += ' last-move';
      if(st.selected && realR===st.selected.r && realC===st.selected.c) cls += ' selected';
      
      const isLegal = st.legalMoves.find(m => m.r === realR && m.c === realC);
      if(isLegal) {
        cls += ' hint';
        if(pieceStr) cls += ' capture';
      }

      squares.push(
        <div key={`${r}-${c}`} className={cls} onClick={() => onCellClick(realR, realC)}>
          {piece && <span className="piece">{piece}</span>}
        </div>
      );
    }
  }
  
  return (
    <div id="chessboard">
      {squares}
    </div>
  );
}
