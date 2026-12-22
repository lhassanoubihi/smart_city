import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { Ball, Bar, Slab, TaperedBar } from "./primitives";

interface TreeProps {
  position: [number, number, number];
  scale?: number;
  tone?: "sage" | "forest" | "olive";
  phase?: number;
}

const CANOPY: Record<string, [string, string, string]> = {
  sage: ["#8fa87c", "#7d9969", "#a3b992"],
  forest: ["#5f7d5f", "#4f6b50", "#718e6c"],
  olive: ["#98a271", "#89945f", "#a9b381"],
};

export const Tree = ({ position, scale = 1, tone = "sage", phase = 0 }: TreeProps) => {
  const group = useRef<THREE.Group>(null);
  const tones = CANOPY[tone];

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime + phase;
    group.current.rotation.z = Math.sin(t / 12.1) * 0.011;
    group.current.rotation.x = Math.sin(t / 15.3) * 0.007;
  });

  return (
    <group ref={group} position={position} scale={scale}>
      <TaperedBar bottom={0.075} top={0.05} height={0.62} position={[0, 0.31, 0]} color="#8a6a4c" roughness={0.95} />
      <Ball radius={0.34} position={[0, 0.82, 0]} color={tones[0]} roughness={0.94} segments={14} />
      <Ball radius={0.24} position={[-0.19, 0.68, 0.06]} color={tones[1]} roughness={0.94} segments={12} />
      <Ball radius={0.22} position={[0.18, 0.66, -0.1]} color={tones[2]} roughness={0.94} segments={12} />
      <Ball radius={0.17} position={[0.02, 1.01, 0.02]} color={tones[1]} roughness={0.94} segments={12} />
    </group>
  );
};

export const Bush = ({
  position,
  scale = 1,
  color = "#7f9a6c",
}: {
  position: [number, number, number];
  scale?: number;
  color?: string;
}) => (
  <group position={position} scale={scale}>
    <Ball radius={0.19} position={[0, 0.16, 0]} color={color} roughness={0.95} segments={12} />
    <Ball radius={0.14} position={[0.16, 0.12, 0.08]} color="#729062" roughness={0.95} segments={10} />
    <Ball radius={0.12} position={[-0.14, 0.11, -0.06]} color="#8aa677" roughness={0.95} segments={10} />
  </group>
);

export const Hedge = ({
  position,
  size,
  color = "#6f8a61",
}: {
  position: [number, number, number];
  size: [number, number, number];
  color?: string;
}) => <Slab position={position} size={size} color={color} roughness={0.96} />;

export const FlowerBed = ({
  position,
  radius = 0.5,
}: {
  position: [number, number, number];
  radius?: number;
}) => (
  <group position={position}>
    <Bar radius={radius} height={0.08} position={[0, 0.04, 0]} color="#b7a68c" roughness={0.95} />
    {Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      return (
        <Ball
          key={i}
          radius={0.045}
          position={[Math.cos(a) * radius * 0.6, 0.1, Math.sin(a) * radius * 0.6]}
          color={i % 3 === 0 ? "#d9a175" : i % 3 === 1 ? "#e0cf9a" : "#c58b72"}
          roughness={0.8}
          segments={8}
        />
      );
    })}
  </group>
);

export const CropRow = ({
  position,
  length = 2.4,
  rows = 4,
  gap = 0.24,
  color = "#7f9a63",
}: {
  position: [number, number, number];
  length?: number;
  rows?: number;
  gap?: number;
  color?: string;
}) => (
  <group position={position}>
    {Array.from({ length: rows }, (_, r) => (
      <group key={r} position={[0, 0, r * gap - ((rows - 1) * gap) / 2]}>
        <Slab
          position={[0, 0.03, 0]}
          size={[length, 0.05, 0.14]}
          color="#8b7355"
          roughness={0.98}
        />
        <Slab position={[0, 0.07, 0]} size={[length - 0.06, 0.05, 0.11]} color={color} roughness={0.95} />
      </group>
    ))}
  </group>
);
