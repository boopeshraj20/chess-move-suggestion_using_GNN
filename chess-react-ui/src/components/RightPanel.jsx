import { PIECES } from '../hooks/useChessGame';

export default function RightPanel({ game }) {
  const { st } = game;
  const p = st.predictions;

  const evalPct = Math.min(Math.max(50 + st.evalScore*5, 5), 95);
  const evalStr = (st.evalScore >= 0 ? '+' : '') + st.evalScore.toFixed(2);

  const fPieceStr = p && p.fromPiece ? PIECES[p.fromPiece] : '?';
  const tPieceStr = p && p.toPiece ? PIECES[p.toPiece] : '·';

  return (
    <div className="right-col">
      <div className="ai-prediction-panel panel">
        <div className="panel-header"><div className="dot" style={{background: "var(--accent2)"}}></div> YOUR MOVE SUGGESTIONS</div>
        <div className="pred-content">
          <div className={`thinking ${st.isThinkingPred ? 'show' : ''}`} style={{ display: st.isThinkingPred ? 'flex' : 'none' }}>
            <span>Model analyzing</span>
            <div className="think-dots"><span></span><span></span><span></span></div>
          </div>
          
          <div className="pred-move-display">
            <div className="pred-from">
              <div className="pred-square">{p ? fPieceStr : '♟'}</div>
              <div className="pred-sq-label">{p ? p.from : '—'}</div>
            </div>
            <div className="pred-arrow-icon">→</div>
            <div className="pred-to">
               <div className="pred-square">{p ? tPieceStr : '⬜'}</div>
               <div className="pred-sq-label">{p ? p.to : '—'}</div>
            </div>
          </div>
          
          <div className="confidence-bar">
            <div className="conf-label">
              <span style={{color: "var(--muted)"}}>Confidence</span>
              <span style={{color: "var(--accent)"}}>{p ? p.conf + '%' : '—'}</span>
            </div>
            <div className="bar-track"><div className="bar-fill" style={{width: p ? p.conf + '%' : '0%'}}></div></div>
          </div>
          
          <div className="top-moves">
            <div className="top-moves-title">Top Candidate Moves</div>
            <div>
              {p && p.topMoves.map((mv, i) => (
                <div key={i} className={`move-row ${i === 0 ? 'top' : ''}`}>
                  <div className="move-rank">{mv.rank}</div>
                  <div className="move-notation">{mv.notation}</div>
                  {i===0 && <div className="move-prob-bar"><div className="move-prob-fill" style={{width: mv.pct+'%'}}></div></div>}
                  <div className="move-prob" style={i===0?{background:'rgba(232,201,109,0.1)', color:'var(--accent)'}:{}}>{mv.pct}%</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        
        <div className="eval-section">
          <div className="eval-label">Position Evaluation</div>
          <div className="eval-bar-wrap">
            <div className="eval-bar"><div className="eval-white-fill" style={{width: evalPct + "%"}}></div></div>
            <div className="eval-score" >{evalStr}</div>
          </div>
        </div>
      </div>

      <div className="move-history panel">
        <div className="panel-header"><div className="dot" style={{background: "var(--accent3)"}}></div> MOVE HISTORY</div>
        <div className="history-list" style={{display: 'flex', flexDirection: 'column'}}>
             {st.moveHistory.map((m, i) => (
               <div key={i} className="history-row">
                 <div className="history-num">{m.num}.</div>
                 <div className="history-white">{m.white}</div>
                 <div className="history-black">{m.black}</div>
               </div>
             ))}
        </div>
      </div>
    </div>
  );
}
