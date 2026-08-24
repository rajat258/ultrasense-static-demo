import type { ScanFrame } from "./types";

type Props = {
  frame: ScanFrame | null;
  cursor: { x: number; y: number };
  onSelect: (x: number, y: number) => void;
};

function cellColor(heat: number, severity: string): string {
  if (severity === "leak" || heat > 0.72) return "#e85d4c";
  if (severity === "warning" || heat > 0.35) return "#e6a23c";
  if (severity === "intact") return "#2f9e7b";
  return "#2a3440";
}

export function Heatmap2D({ frame, cursor, onSelect }: Props) {
  const width = frame?.grid[0]?.length ?? 24;
  const height = frame?.grid.length ?? 16;
  const grid = frame?.grid;
  const sev = frame?.severity_grid;

  return (
    <div className="heatmap2d">
      <div className="heatmap2d-head">
        <span>Wall scan grid</span>
        <span className="hint">Click a cell to place probe</span>
      </div>
      <div
        className="heatmap2d-grid"
        style={{ gridTemplateColumns: `repeat(${width}, 1fr)` }}
      >
        {Array.from({ length: height }, (_, y) =>
          Array.from({ length: width }, (_, x) => {
            const heat = grid?.[y]?.[x] ?? 0;
            const severity = sev?.[y]?.[x] ?? "unknown";
            const scanned = severity !== "unknown";
            const isCursor = cursor.x === x && cursor.y === y;
            return (
              <button
                key={`${x}-${y}`}
                type="button"
                className={`hm-cell ${isCursor ? "cursor" : ""} ${scanned ? "scanned" : ""}`}
                style={{
                  background: scanned ? cellColor(heat, severity) : undefined,
                  opacity: scanned ? 0.55 + heat * 0.45 : 1,
                  boxShadow: severity === "leak" && heat > 0.5 ? `0 0 8px ${cellColor(heat, severity)}` : undefined,
                }}
                onClick={() => onSelect(x, y)}
                title={`Cell (${x}, ${y})`}
              />
            );
          })
        )}
      </div>
    </div>
  );
}
