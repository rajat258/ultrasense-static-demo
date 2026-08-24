export function ColorLegend() {
  return (
    <div className="color-legend">
      <p className="legend-title">Color indication</p>
      <div className="legend-scale">
        <div className="legend-gradient" />
        <div className="legend-labels">
          <span>High fault</span>
          <span>Warning</span>
          <span>Normal</span>
        </div>
      </div>
      <ul className="legend-items">
        <li>
          <span className="dot good" />
          Green → Normal pipe condition
        </li>
        <li>
          <span className="dot warn" />
          Yellow → Early thinning / watch zone
        </li>
        <li>
          <span className="dot bad" />
          Red → High probability of fault
        </li>
      </ul>
    </div>
  );
}
