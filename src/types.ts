export type Severity = "intact" | "warning" | "leak" | "unknown";

export type TrackMode = "auto" | "step" | "manual";

export type ScanFrame = {
  type: "frame";
  mode: "demo" | "serial";
  point: {
    x: number;
    y: number;
    distance_cm: number;
    variation_cm: number;
    severity: Severity;
    confidence: number;
    timestamp: number;
  };
  grid: number[][];
  severity_grid: string[][];
  sensor_path: { x: number; y: number; severity: string; heat: number }[];
  stats: {
    samples: number;
    leak_cells: number;
    baseline_cm: number | null;
    coverage: number;
  };
  ai: {
    risk_level: string;
    latest_severity: string;
    headline: string;
    explanation: string;
    fix_steps: string[];
    recommended_tools: string[];
    urgency: string;
    hotspots: {
      id: number;
      size: number;
      center: { x: number; y: number };
      cells: { x: number; y: number }[];
    }[];
    tips: string[];
  };
  leds: { green: boolean; yellow: boolean; red: boolean };
  track_mode?: "auto" | "step" | "manual";
  cursor?: { x: number; y: number };
};
