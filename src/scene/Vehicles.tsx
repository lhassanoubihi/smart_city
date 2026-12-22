import type { ReactNode } from "react";
import { Bar, RSlab, Slab } from "./primitives";

const wheel = (x: number, z: number, key: string): ReactNode => (
  <Bar
    key={key}
    radius={0.1}
    height={0.08}
    position={[x, 0.1, z]}
    rotation={[0, 0, Math.PI / 2]}
    color="#565b57"
    roughness={0.85}
  />
);

export const Car = ({
  color = "#dfd8ca",
  glow = 0,
  scale = 1,
  roofBox = false,
}: {
  color?: string;
  glow?: number;
  scale?: number;
  roofBox?: boolean;
}) => (
  <group scale={scale}>
    <RSlab position={[0, 0.22, 0]} size={[1.02, 0.26, 0.48]} radius={0.09} color={color} roughness={0.42} metalness={0.12} />
    <RSlab position={[-0.06, 0.42, 0]} size={[0.56, 0.22, 0.42]} radius={0.08} color="#cdd6d6" opacity={0.92} roughness={0.2} metalness={0.2} />
    {roofBox && <Slab position={[-0.06, 0.55, 0]} size={[0.28, 0.05, 0.26]} color="#b9c2bd" roughness={0.6} />}
    {wheel(0.32, 0.24, "a")}
    {wheel(0.32, -0.24, "b")}
    {wheel(-0.32, 0.24, "c")}
    {wheel(-0.32, -0.24, "d")}
    <Slab position={[0.5, 0.24, 0.14]} size={[0.04, 0.09, 0.1]} color="#fff4d8" emissive="#ffd79a" emissiveIntensity={glow * 2.2} roughness={0.3} />
    <Slab position={[0.5, 0.24, -0.14]} size={[0.04, 0.09, 0.1]} color="#fff4d8" emissive="#ffd79a" emissiveIntensity={glow * 2.2} roughness={0.3} />
    <Slab position={[-0.51, 0.24, 0.14]} size={[0.03, 0.08, 0.1]} color="#f0b2a0" emissive="#e0705c" emissiveIntensity={glow * 1.6} roughness={0.4} />
    <Slab position={[-0.51, 0.24, -0.14]} size={[0.03, 0.08, 0.1]} color="#f0b2a0" emissive="#e0705c" emissiveIntensity={glow * 1.6} roughness={0.4} />
  </group>
);

export const Shuttle = ({ glow = 0, charging = false }: { glow?: number; charging?: boolean }) => (
  <group>
    <RSlab position={[0, 0.3, 0]} size={[1.75, 0.42, 0.72]} radius={0.12} color="#f1ece1" roughness={0.55} />
    <RSlab position={[0, 0.58, 0]} size={[1.5, 0.24, 0.66]} radius={0.1} color="#b8d1cf" opacity={0.85} roughness={0.25} metalness={0.1} />
    <Slab position={[0, 0.71, 0]} size={[1.2, 0.04, 0.5]} color="#e8a45f" emissive="#f0a95f" emissiveIntensity={0.6 + glow * 1.4} roughness={0.4} />
    <Slab position={[0.88, 0.32, 0.2]} size={[0.03, 0.12, 0.16]} color="#fff3d6" emissive="#ffd79a" emissiveIntensity={glow * 2.4} roughness={0.3} />
    <Slab position={[0.88, 0.32, -0.2]} size={[0.03, 0.12, 0.16]} color="#fff3d6" emissive="#ffd79a" emissiveIntensity={glow * 2.4} roughness={0.3} />
    {wheel(0.58, 0.34, "sa")}
    {wheel(0.58, -0.34, "sb")}
    {wheel(-0.58, 0.34, "sc")}
    {wheel(-0.58, -0.34, "sd")}
    {charging && (
      <group position={[-0.95, 0.3, 0.3]}>
        <Bar radius={0.02} height={0.42} position={[0, 0, 0]} rotation={[0, 0, 0.6]} color="#7f8b84" roughness={0.6} />
      </group>
    )}
  </group>
);
