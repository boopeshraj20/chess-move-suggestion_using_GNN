import { useChessGame } from './hooks/useChessGame';
import { opponents } from './hooks/useChessGame';
import Header from './components/Header';
import LeftPanel from './components/LeftPanel';
import BoardArea from './components/BoardArea';
import RightPanel from './components/RightPanel';
import './index.css';

function App() {
  const game = useChessGame();
  const { st, doPromotion } = game;

  if (st.board.length === 0) return null;

  const formatTime = (s) => Math.floor(s/60)+':'+(s%60<10?'0':'')+s%60;

  return (
    <>
      <Header modelLoaded={st.modelLoaded} turn={st.turn} aiThinking={st.aiThinking} oppName={opponents[st.currentOpponent].name} />
      <div className="main">
        <LeftPanel game={game} />
        <BoardArea game={game} formatTime={formatTime} />
        <RightPanel game={game} />
      </div>

      <div className={`game-overlay ${st.gameOver ? 'show' : ''}`} id="gameOverlay">
        {st.gameOver && (
          <div className="game-message">
            <div className="emoji">{st.gameOver.type === 'checkmate' ? (st.gameOver.winner === 'White' ? '🏆' : '💀') : '🤝'}</div>
            <h2>{st.gameOver.type === 'checkmate' ? 'CHECKMATE' : 'STALEMATE'}</h2>
            <p>{st.gameOver.type === 'checkmate' ? `${st.gameOver.winner} wins! Brilliant game.` : `No legal moves available. It's a draw!`}</p>
            <button className="btn btn-primary" onClick={game.initBoard}>⚡ Play Again</button>
          </div>
        )}
      </div>

      <div className={`promo-modal ${st.pendingPromotion ? 'show' : ''}`} id="promoModal">
        <div className="promo-box">
          <div className="promo-piece" onClick={() => doPromotion('q')}>♛</div>
          <div className="promo-piece" onClick={() => doPromotion('r')}>♜</div>
          <div className="promo-piece" onClick={() => doPromotion('b')}>♝</div>
          <div className="promo-piece" onClick={() => doPromotion('n')}>♞</div>
        </div>
      </div>
    </>
  );
}

export default App;
