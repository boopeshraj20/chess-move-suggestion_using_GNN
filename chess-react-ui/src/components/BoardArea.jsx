import Chessboard from './Chessboard';
import { opponents } from '../hooks/useChessGame';

export default function BoardArea({ game, formatTime }) {
  const { st, initBoard, onCellClick, flipBoard, resign, triggerManualPredict } = game;
  const opp = opponents[st.currentOpponent];

  return (
    <div className="board-area">
      <div className="player-strip" id="topPlayerStrip">
        <div className="player-info">
          <div className="player-avatar ai-avatar" style={{background: `${opp.color}22`, borderColor: `${opp.color}44`}}>{opp.icon}</div>
          <div>
            <div className="player-name">{opp.name}</div>
            <div className="player-color">Black · ELO <span>{opp.elo}</span></div>
          </div>
        </div>
        <div className={`clock ${st.turn === 'b' ? 'active' : ''}`}>{formatTime(st.blackTime)}</div>
      </div>

      <div className="board-wrapper">
        <div className="board-coords-col">
          {st.flipped ? 
            ['1','2','3','4','5','6','7','8'].map(c => <div key={c} className="coord">{c}</div>) :
            ['8','7','6','5','4','3','2','1'].map(c => <div key={c} className="coord">{c}</div>)
          }
        </div>
        
        <Chessboard st={st} onCellClick={onCellClick} />
        
        <div className="board-coords-row">
          {st.flipped ? 
            ['h','g','f','e','d','c','b','a'].map(c => <div key={c} className="coord">{c}</div>) :
            ['a','b','c','d','e','f','g','h'].map(c => <div key={c} className="coord">{c}</div>)
          }
        </div>
      </div>

      <div className="player-strip">
        <div className="player-info">
          <div className="player-avatar user-avatar">👤</div>
          <div>
            <div className="player-name">You</div>
            <div className="player-color">White · + Your DL Model</div>
          </div>
        </div>
        <div className={`clock ${st.turn === 'w' ? 'active' : ''}`}>{formatTime(st.whiteTime)}</div>
      </div>

      <div className="board-controls">
        <button className="btn btn-primary" onClick={initBoard}>⚡ New Game</button>
        <button className="btn" onClick={() => alert('Undo requires full move stack integration with your model. Implement via moveHistory array!')}>↩ Undo</button>
        <button className="btn" onClick={flipBoard}>⇅ Flip</button>
        <button className="btn" onClick={triggerManualPredict}>🧠 Predict</button>
        <button className="btn btn-danger" onClick={resign}>⚑ Resign</button>
      </div>
    </div>
  );
}
