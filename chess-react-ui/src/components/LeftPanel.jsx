import { opponents } from '../hooks/useChessGame';

export default function LeftPanel({ game }) {
  const { st, setDifficulty, setOpponent, setModelFile } = game;

  const handleDrop = (e) => {
    e.preventDefault();
    if(e.dataTransfer.files && e.dataTransfer.files[0]) {
      setModelFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if(e.target.files && e.target.files[0]) {
      setModelFile(e.target.files[0]);
    }
  };

  return (
    <div className="left-col">
      <div className="panel">
        <div className="panel-header"><div className="dot"></div> AI MODEL</div>
        <div className="model-upload">
          <div 
            className="upload-zone" 
            onDragOver={e => e.preventDefault()} 
            onDrop={handleDrop}
            onClick={() => document.getElementById('modelFile').click()}
          >
            <input type="file" id="modelFile" accept=".json,.h5,.pt,.pth,.onnx,.pb,.tflite,.pkl,.bin" style={{display: 'none'}} onChange={handleFileChange} />
            <div className="upload-icon">🧠</div>
            <p>Drop your model file here<br/><strong>or click to browse</strong></p>
            <p style={{marginTop: "6px", fontSize: "0.68rem"}}>Supports: .json, .h5, .pt, .pth, .onnx, .pb, .tflite, .pkl</p>
          </div>
          {st.modelLoaded && (
            <div className="model-loaded" style={{display: 'flex'}}>
              <div className="icon">✅</div>
              <div>
                <div className="name">{st.modelFile.name}</div>
                <div className="sub">{(st.modelFile.size/1024).toFixed(1)} KB · Ready</div>
              </div>
            </div>
          )}
        </div>

        <div className="panel-header" style={{borderTop: "1px solid var(--border)"}}>
          <div className="dot" style={{background: "var(--accent2)"}}></div> OPPONENTS
        </div>
        <div className="opponents-list">
          {opponents.map((opp, i) => (
             <div key={i} className={`opponent-card ${st.currentOpponent === i ? 'active' : ''}`} onClick={() => setOpponent(i)}>
              <div className="opp-avatar" style={{background: `${opp.color}22`, borderColor: `${opp.color}44`}}>{opp.icon}</div>
              <div className="opp-info">
                <div className="opp-name">{opp.name}</div>
                <div className="opp-desc">{opp.desc}</div>
              </div>
              <div className="opp-elo">{opp.elo}</div>
            </div>
          ))}
        </div>
        <div className="difficulty-slider">
          <div className="slider-label">Difficulty <span>{st.difficulty}</span></div>
          <input type="range" min="1" max="20" value={st.difficulty} onChange={(e) => setDifficulty(e.target.value)} />
        </div>
      </div>
    </div>
  );
}
