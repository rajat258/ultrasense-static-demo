import type { Severity } from "./types";

type Props = {
  samples: number[];
  severity: Severity | null;
  baseline: number | null;
};

export function Waveform({ samples, severity, baseline }: Props) {
  const w = 280;
  const h = 72;
  const mid = h / 2;
  const maxVal = Math.max(30, ...(samples.length ? samples : [20]), baseline ?? 20);

  const points = samples.length
    ? samples
        .map((v, i) => {
          const x = (i / Math.max(samples.length - 1, 1)) * w;
          const y = mid - (v / maxVal) * (h * 0.38);
          return `${x},${y}`;
        })
        .join(" ")
    : "";

  const isFault = severity === "leak" || severity === "warning";
  const stroke = isFault ? "#e85d4c" : "#2f9e7b";
  const fill = isFault ? "rgba(232,93,76,0.12)" : "rgba(47,158,123,0.1)";

  return (
    <div className="waveform">
      <div className="waveform-labels">
        <span className={isFault ? "fault-tag active" : "fault-tag"}>FAULT</span>
        <span className={!isFault && severity === "intact" ? "ok-tag active" : "ok-tag"}>OK</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="waveform-svg" preserveAspectRatio="none">
        <line x1="0" y1={mid} x2={w} y2={mid} stroke="#2a3644" strokeWidth="1" strokeDasharray="4 3" />
        {baseline != null && (
          <line
            x1="0"
            y1={mid - (baseline / maxVal) * (h * 0.38)}
            x2={w}
            y2={mid - (baseline / maxVal) * (h * 0.38)}
            stroke="#2f9e7b"
            strokeWidth="0.8"
            opacity="0.35"
          />
        )}
        {points && (
          <>
            <polyline points={`0,${mid} ${points} ${w},${mid}`} fill={fill} stroke="none" />
            <polyline points={points} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
          </>
        )}
      </svg>
    </div>
  );
}
