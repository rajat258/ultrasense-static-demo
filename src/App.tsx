import { ColorLegend } from "./ColorLegend";
import { Heatmap2D } from "./Heatmap2D";
import { Waveform } from "./Waveform";
import { XrayScene } from "./XrayScene";
import { useScan } from "./useScan";

export default function App() {
  const {
    frame,
    cursor,
    waveform,
    running,
    scenario,
    start,
    stop,
    selectScenario,
    reset,
    setPosition,
  } = useScan();
  const point = frame?.point;
  const ai = frame?.ai;
  const isFault = point?.severity === "leak" || point?.severity === "warning";

  return (
    <div className="app">
      <header className="top">
        <div className="brand-block">
          <p className="brand">UltraSense</p>
          <p className="tag">Manual pipe-leak demonstration · no Arduino or backend required</p>
        </div>
        <div className="top-actions">
          <div className={`link-pill ${running ? "ok" : "bad"}`}>
            {running ? "● Demo running" : "Demo paused"}
          </div>
          <button className={running ? "active" : ""} onClick={start}>
            Start
          </button>
          <button className={!running ? "active" : ""} onClick={stop}>
            Stop
          </button>
          <button className={scenario === "normal" ? "active" : ""} onClick={() => selectScenario("normal")}>
            Show normal
          </button>
          <button className={scenario === "leak" ? "active" : ""} onClick={() => selectScenario("leak")}>
            Show leak
          </button>
          <button onClick={reset}>Reset map</button>
        </div>
      </header>

      <main className="layout-main">
        <section className="viz-column">
          <div className="viz-row">
            <div className="panel-2d">
              <Heatmap2D frame={frame} cursor={cursor} onSelect={setPosition} />
            </div>
            <div className="panel-3d stage">
              <XrayScene frame={frame} />
              <div className="stage-caption">
                3D pipe map · Green = intact · Red = fault · Drag to rotate
              </div>
            </div>
            <ColorLegend />
          </div>
        </section>

        <aside className="side">
          <div className="panel readouts">
            <h2>Scanner readout</h2>
            <div className={`status-banner ${isFault ? "fault" : point ? "ok" : "idle"}`}>
              {point
                ? point.severity === "leak"
                  ? "FAULT DETECTED"
                  : point.severity === "warning"
                    ? "WARNING — CHECK ZONE"
                    : "OK — PIPE INTACT"
                : "READY TO SCAN"}
            </div>
            <Waveform
              samples={waveform}
              severity={point?.severity ?? null}
              baseline={frame?.stats.baseline_cm ?? null}
            />
            <dl className="metrics">
              <div>
                <dt>Distance</dt>
                <dd>{point ? `${point.distance_cm.toFixed(1)} cm` : "—"}</dd>
              </div>
              <div>
                <dt>Variation</dt>
                <dd>{point ? `${point.variation_cm.toFixed(2)} cm` : "—"}</dd>
              </div>
              <div>
                <dt>Confidence</dt>
                <dd>{point ? `${Math.round(point.confidence * 100)}%` : "—"}</dd>
              </div>
              <div>
                <dt>Coverage</dt>
                <dd>{frame ? `${Math.round(frame.stats.coverage * 100)}%` : "—"}</dd>
              </div>
              <div>
                <dt>Grid cell</dt>
                <dd>{point ? `${point.x}, ${point.y}` : "—"}</dd>
              </div>
              <div>
                <dt>Baseline</dt>
                <dd>{frame?.stats.baseline_cm != null ? `${frame.stats.baseline_cm} cm` : "locking…"}</dd>
              </div>
            </dl>
          </div>

          <div className="panel ai">
            <div className="ai-head">
              <h2>AI repair guide</h2>
              <span className={`risk risk-${ai?.risk_level ?? "low"}`}>{ai?.risk_level ?? "standby"}</span>
            </div>
            <h3>{ai?.headline ?? "Advisor warming up"}</h3>
            <p className="explain">{ai?.explanation ?? "Start scanning to map the wall. UltraSense will explain hotspots and how to fix them."}</p>
            {ai?.hotspots?.length ? (
              <ul className="hotspots">
                {ai.hotspots.map((h) => (
                  <li key={h.id}>
                    Hotspot {h.id}: {h.size} cells @ ({h.center.x}, {h.center.y})
                  </li>
                ))}
              </ul>
            ) : null}
            <ol className="steps">
              {(ai?.fix_steps ?? []).slice(0, 5).map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {ai?.recommended_tools?.length ? (
              <p className="tools">
                <strong>Tools:</strong> {ai.recommended_tools.join(" · ")}
              </p>
            ) : null}
          </div>
        </aside>
      </main>
    </div>
  );
}
