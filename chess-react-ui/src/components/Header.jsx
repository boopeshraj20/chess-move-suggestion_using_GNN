export default function Header({ modelLoaded, turn, aiThinking, oppName }) {
  let badgeText = "Your Turn";
  let badgeClass = "badge badge-model";
  if (aiThinking) {
    badgeText = `${oppName} thinking...`;
    badgeClass = "badge badge-offline";
  } else if (turn === 'b') {
    badgeText = `${oppName}'s Turn`;
    badgeClass = "badge badge-offline";
  }

  return (
    <header>
      <div className="logo">Deep<span>Chess</span></div>
      <div className="status-bar">
        {modelLoaded ? 
          <span className="badge badge-ready">🧠 Model Active</span> :
          <span className="badge badge-offline">No Model Loaded</span>
        }
        <span className={badgeClass}>{badgeText}</span>
      </div>
    </header>
  );
}
