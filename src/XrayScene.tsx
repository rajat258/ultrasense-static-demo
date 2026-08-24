import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls as OrbitControlsImpl } from "three/examples/jsm/controls/OrbitControls.js";
import * as THREE from "three";
import type { ScanFrame } from "./types";

const CELL_W = 0.42;
const CELL_H = 0.42;

function heatColor(heat: number, severity: string): THREE.Color {
  if (severity === "leak" || heat > 0.72) return new THREE.Color("#e85d4c");
  if (severity === "warning" || heat > 0.35) return new THREE.Color("#e6a23c");
  if (severity === "intact") return new THREE.Color("#2f9e7b");
  return new THREE.Color("#3a4654");
}

function pipeSegmentColor(severity: string, heat: number): THREE.Color {
  if (severity === "leak" || heat > 0.65) return new THREE.Color("#ff2d20");
  if (severity === "warning" || heat > 0.3) return new THREE.Color("#ff8c00");
  if (severity === "intact") return new THREE.Color("#22c55e");
  return new THREE.Color("#64748b");
}

/** Worst severity + max heat for one pipe column (all wall rows at x). */
function columnScan(
  sev: string[][] | undefined,
  grid: number[][] | undefined,
  x: number,
  height: number
): { severity: string; heat: number } {
  const rank: Record<string, number> = { leak: 3, warning: 2, intact: 1, unknown: 0 };
  let severity = "unknown";
  let heat = 0;
  for (let y = 0; y < height; y++) {
    const s = sev?.[y]?.[x] ?? "unknown";
    const h = grid?.[y]?.[x] ?? 0;
    heat = Math.max(heat, h);
    if ((rank[s] ?? 0) > (rank[severity] ?? 0)) severity = s;
  }
  if (severity === "intact" && heat > 0.65) severity = "leak";
  else if (severity === "intact" && heat > 0.3) severity = "warning";
  return { severity, heat };
}

function OrbitControls() {
  const { camera, gl } = useThree();
  const controls = useMemo(
    () => new OrbitControlsImpl(camera, gl.domElement),
    [camera, gl]
  );

  useEffect(() => {
    controls.enablePan = true;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 5;
    controls.maxDistance = 16;
    return () => controls.dispose();
  }, [controls]);

  useFrame(() => controls.update());
  return null;
}

function ColorCodedPipe({
  frame,
  width,
  height,
}: {
  frame: ScanFrame | null;
  width: number;
  height: number;
}) {
  const sev = frame?.severity_grid;
  const grid = frame?.grid;
  const segments = width;
  const segLen = (width * CELL_W * 0.88) / segments;

  const columnAt = (i: number) => columnScan(sev, grid, i, height);

  return (
    <group position={[0, 0.12, 0.42]}>
      {Array.from({ length: segments }, (_, i) => {
        const { severity, heat } = columnAt(i);
        const col = pipeSegmentColor(severity, heat);
        const x = (i - segments / 2 + 0.5) * segLen;
        const isFault = severity === "leak" || severity === "warning" || heat > 0.3;
        const scanned = severity !== "unknown";
        return (
          <group key={i} position={[x, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.22, 0.22, segLen * 0.96, 20]} />
              <meshStandardMaterial
                color={col}
                emissive={isFault && scanned ? col : new THREE.Color("#000000")}
                emissiveIntensity={severity === "leak" ? 0.85 : isFault ? 0.45 : 0}
                metalness={0.25}
                roughness={0.4}
              />
            </mesh>
          </group>
        );
      })}
      {(() => {
        const elbowIdx = Math.floor(width * 0.85);
        const { severity, heat } = columnAt(elbowIdx);
        const elbowCol = pipeSegmentColor(severity, heat);
        return (
          <>
            <mesh position={[width * CELL_W * 0.44, -0.55, 0]} rotation={[0, 0, Math.PI / 2]}>
              <torusGeometry args={[0.55, 0.22, 12, 24, Math.PI / 2]} />
              <meshStandardMaterial
                color={elbowCol}
                emissive={severity === "leak" ? elbowCol : new THREE.Color("#000000")}
                emissiveIntensity={severity === "leak" ? 0.7 : 0.2}
                metalness={0.25}
                roughness={0.4}
              />
            </mesh>
            <mesh position={[width * CELL_W * 0.44 + 0.55, -1.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 1.1, 20]} />
              <meshStandardMaterial
                color={severity === "leak" || severity === "warning" ? elbowCol : new THREE.Color("#22c55e")}
                emissive={severity === "leak" ? elbowCol : new THREE.Color("#000000")}
                emissiveIntensity={severity === "leak" ? 0.5 : 0}
                metalness={0.25}
                roughness={0.4}
              />
            </mesh>
          </>
        );
      })()}
    </group>
  );
}

function WallScan({ frame }: { frame: ScanFrame | null }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const probeRef = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Mesh>(null);

  const width = frame?.grid[0]?.length ?? 24;
  const height = frame?.grid.length ?? 16;
  const count = width * height;

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const color = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }) => {
    const mesh = meshRef.current;
    if (!mesh) return;

    const grid = frame?.grid;
    const sev = frame?.severity_grid;
    let i = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const heat = grid?.[y]?.[x] ?? 0;
        const severity = sev?.[y]?.[x] ?? "unknown";
        const scanned = severity !== "unknown";
        const elev = scanned ? 0.04 + heat * 0.45 : 0.02;
        dummy.position.set(
          (x - width / 2) * CELL_W,
          (height / 2 - y) * CELL_H,
          elev / 2 - 0.02
        );
        dummy.scale.set(0.94, 0.94, Math.max(0.04, elev));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        color.copy(scanned ? heatColor(heat, severity) : new THREE.Color("#1e2830"));
        mesh.setColorAt(i, color);
        i++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    if (frame && probeRef.current) {
      const px = (frame.point.x - width / 2) * CELL_W;
      const py = (height / 2 - frame.point.y) * CELL_H;
      probeRef.current.position.lerp(new THREE.Vector3(px, py, 1.05), 0.35);
      if (beamRef.current) {
        const pulse = 0.5 + Math.sin(clock.elapsedTime * 8) * 0.3;
        (beamRef.current.material as THREE.MeshBasicMaterial).opacity = pulse;
      }
    }
  });

  return (
    <group>
      {/* Wall slab */}
      <mesh position={[0, 0, -0.1]} receiveShadow>
        <boxGeometry args={[width * CELL_W + 1.4, height * CELL_H + 1.4, 0.14]} />
        <meshStandardMaterial color="#9a9088" roughness={0.95} metalness={0.02} />
      </mesh>

      {/* Grid floor */}
      <gridHelper
        args={[width * CELL_W + 0.5, width, "#2a3644", "#1a222c"]}
        position={[0, 0, -0.04]}
        rotation={[Math.PI / 2, 0, 0]}
      />

      <ColorCodedPipe frame={frame} width={width} height={height} />

      <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
        <boxGeometry args={[CELL_W, CELL_H, 1]} />
        <meshStandardMaterial vertexColors roughness={0.5} metalness={0.1} transparent opacity={0.72} />
      </instancedMesh>

      {/* Handheld probe */}
      <group ref={probeRef} position={[0, 0, 1.05]}>
        <mesh>
          <boxGeometry args={[0.38, 0.58, 0.28]} />
          <meshStandardMaterial color="#2a3038" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.1, 0.18]}>
          <boxGeometry args={[0.28, 0.22, 0.06]} />
          <meshStandardMaterial color="#111820" emissive="#1a2830" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 0, -0.38]} ref={beamRef}>
          <coneGeometry args={[0.24, 0.75, 16]} />
          <meshBasicMaterial color="#4ecdc4" transparent opacity={0.6} />
        </mesh>
        {/* Ultrasonic arcs */}
        {[0.5, 0.75, 1.0].map((s, idx) => (
          <mesh key={idx} position={[0, 0, -0.55 - idx * 0.12]} rotation={[Math.PI / 2, 0, 0]}>
            <ringGeometry args={[s * 0.3, s * 0.32, 32, 1, 0, Math.PI]} />
            <meshBasicMaterial color="#4ecdc4" transparent opacity={0.18 - idx * 0.04} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export function XrayScene({ frame }: { frame: ScanFrame | null }) {
  const coverage = frame ? Math.round(frame.stats.coverage * 100) : 0;

  return (
    <div className="xray-wrap">
      <Canvas camera={{ position: [0, -3.2, 8.2], fov: 40 }} dpr={[1, 2]}>
        <color attach="background" args={["#eef2f6"]} />
        <fog attach="fog" args={["#eef2f6", 12, 22]} />
        <ambientLight intensity={0.75} />
        <directionalLight position={[5, 8, 6]} intensity={1.2} castShadow />
        <directionalLight position={[-4, 2, 3]} intensity={0.35} />
        <WallScan frame={frame} />
        <OrbitControls />
      </Canvas>
      <div className="scan-progress">
        <svg viewBox="0 0 36 36" className="progress-ring">
          <path
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            fill="none"
            stroke="#dde3ea"
            strokeWidth="3"
          />
          <path
            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
            fill="none"
            stroke="#2f9e7b"
            strokeWidth="3"
            strokeDasharray={`${coverage}, 100`}
          />
        </svg>
        <span>{coverage}% scanned</span>
      </div>
    </div>
  );
}
