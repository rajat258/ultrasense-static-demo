import { useCallback, useEffect, useRef, useState } from "react";
import type { ScanFrame, Severity } from "./types";

const GRID_W = 24;
const GRID_H = 16;
const WAVEFORM_LEN = 48;
const TICK_MS = 320;

export type DemoScenario = "normal" | "leak";

const makeNumberGrid = () =>
  Array.from({ length: GRID_H }, () => Array.from({ length: GRID_W }, () => 0));

const makeSeverityGrid = () =>
  Array.from({ length: GRID_H }, () =>
    Array.from({ length: GRID_W }, () => "unknown")
  );

export function useScan() {
  const [frame, setFrame] = useState<ScanFrame | null>(null);
  const [running, setRunning] = useState(false);
  const [scenario, setScenarioState] = useState<DemoScenario>("normal");
  const [cursor, setCursor] = useState({ x: 0, y: GRID_H / 2 });
  const [waveform, setWaveform] = useState<number[]>([]);

  const gridRef = useRef(makeNumberGrid());
  const severityGridRef = useRef(makeSeverityGrid());
  const pathRef = useRef<ScanFrame["sensor_path"]>([]);
  const nextPositionRef = useRef({ x: 0, y: GRID_H / 2 });
  const previousDistanceRef = useRef<number | null>(null);
  const samplesRef = useRef(0);

  const renderSample = useCallback(
    (selectedScenario: DemoScenario = scenario) => {
      const position = nextPositionRef.current;
      const severity: Severity = selectedScenario === "leak" ? "leak" : "intact";
      const wobble = (samplesRef.current % 5) * 0.08;
      const distance = selectedScenario === "leak" ? 10 + wobble : 20 + wobble;
      const variation =
        previousDistanceRef.current === null
          ? 0
          : Math.abs(distance - previousDistanceRef.current);
      const heat = severity === "leak" ? 1 : 0.05;

      gridRef.current[position.y][position.x] = heat;
      severityGridRef.current[position.y][position.x] = severity;
      pathRef.current = [
        ...pathRef.current,
        { x: position.x, y: position.y, severity, heat },
      ].slice(-(GRID_W * GRID_H));
      samplesRef.current += 1;
      previousDistanceRef.current = distance;

      const leakCells = severityGridRef.current.flat().filter((cell) => cell === "leak").length;
      const scannedCells = severityGridRef.current
        .flat()
        .filter((cell) => cell !== "unknown").length;
      const isLeak = severity === "leak";

      setFrame({
        type: "frame",
        mode: "demo",
        point: {
          x: position.x,
          y: position.y,
          distance_cm: Number(distance.toFixed(2)),
          variation_cm: Number(variation.toFixed(2)),
          severity,
          confidence: 0.95,
          timestamp: Date.now() / 1000,
        },
        grid: gridRef.current.map((row) => [...row]),
        severity_grid: severityGridRef.current.map((row) => [...row]),
        sensor_path: [...pathRef.current],
        stats: {
          samples: samplesRef.current,
          leak_cells: leakCells,
          baseline_cm: 20,
          coverage: Number((scannedCells / (GRID_W * GRID_H)).toFixed(3)),
        },
        ai: {
          risk_level: isLeak ? "high" : "low",
          latest_severity: severity,
          headline: isLeak ? "Possible leakage zone detected" : "Pipe section looks intact",
          explanation: isLeak
            ? "The manual demo is showing a low-distance leakage reading in this zone."
            : "The manual demo is showing a stable, normal-distance reading.",
          fix_steps: isLeak
            ? [
                "Mark the highlighted location.",
                "Inspect the pipe joint or damaged section.",
                "Shut off water before attempting a repair.",
              ]
            : ["Continue the manual scan to demonstrate coverage."],
          recommended_tools: isLeak
            ? ["Pipe wrench", "Sealant", "Replacement coupling"]
            : [],
          urgency: isLeak ? "Inspect soon" : "No action required",
          hotspots: isLeak
            ? [
                {
                  id: 1,
                  size: 1,
                  center: { ...position },
                  cells: [{ ...position }],
                },
              ]
            : [],
          tips: ["Use Normal and Leak to demonstrate both outcomes without hardware."],
        },
        leds: {
          green: severity === "intact",
          yellow: false,
          red: severity === "leak",
        },
        track_mode: "auto",
        cursor: { ...position },
      });
      setCursor({ ...position });
      setWaveform((previous) => [...previous, distance].slice(-WAVEFORM_LEN));

      const nextX = position.x + 1;
      nextPositionRef.current =
        nextX < GRID_W
          ? { x: nextX, y: position.y }
          : { x: 0, y: (position.y + 1) % GRID_H };
    },
    [scenario]
  );

  useEffect(() => {
    if (!running) return;
    renderSample();
    const timer = window.setInterval(renderSample, TICK_MS);
    return () => window.clearInterval(timer);
  }, [renderSample, running]);

  const start = useCallback(() => setRunning(true), []);
  const stop = useCallback(() => setRunning(false), []);

  const selectScenario = useCallback(
    (next: DemoScenario) => {
      setScenarioState(next);
      renderSample(next);
    },
    [renderSample]
  );

  const reset = useCallback(() => {
    setRunning(false);
    setFrame(null);
    setWaveform([]);
    setCursor({ x: 0, y: GRID_H / 2 });
    gridRef.current = makeNumberGrid();
    severityGridRef.current = makeSeverityGrid();
    pathRef.current = [];
    nextPositionRef.current = { x: 0, y: GRID_H / 2 };
    previousDistanceRef.current = null;
    samplesRef.current = 0;
  }, []);

  const setPosition = useCallback((x: number, y: number) => {
    const next = {
      x: Math.max(0, Math.min(GRID_W - 1, x)),
      y: Math.max(0, Math.min(GRID_H - 1, y)),
    };
    nextPositionRef.current = next;
    setCursor(next);
  }, []);

  return {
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
  };
}
