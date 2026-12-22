import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { useCity } from "../store";
import { GROUND_Y } from "./layout";
import { districtHandlers, systemHandlers } from "./interactions";
import { Ball, Bar, Cone, Panel, RSlab, Slab, TaperedBar } from "./primitives";
import { Bush, CropRow, FlowerBed, Tree } from "./Plants";

interface GreenhouseProps {
  position: [number, number, number];
  size: [number, number, number]; // width (x), height, depth (z)
  glow: number;
}

const Greenhouse = ({ position, size: [w, h, d], glow }: GreenhouseProps) => {
  const ribs = useMemo(() => {
    const list: number[] = [];
    for (let i = 0; i <= 4; i += 1) list.push(-w / 2 + (i * w) / 4);
    return list;
  }, [w]);

  return (
    <group position={position}>
      <Slab position={[0, 0.04, 0]} size={[w + 0.2, 0.08, d + 0.2]} color="#cdc4b4" roughness={0.92} />
      {/* low walls */}
      <Slab position={[0, 0.28, d / 2]} size={[w, 0.5, 0.06]} color="#eae3d5" roughness={0.8} />
      <Slab position={[0, 0.28, -d / 2]} size={[w, 0.5, 0.06]} color="#eae3d5" roughness={0.8} />
      <Slab position={[w / 2, 0.28, 0]} size={[0.06, 0.5, d]} color="#eae3d5" roughness={0.8} />
      <Slab position={[-w / 2, 0.28, 0]} size={[0.06, 0.5, d]} color="#eae3d5" roughness={0.8} />
      {/* glass body */}
      <RSlab position={[0, 0.75, 0]} size={[w - 0.1, 0.9, d - 0.1]} radius={0.03} color="#dcece6" opacity={0.35} transparent roughness={0.15} metalness={0.05} />
      {/* pitched glass roof */}
      <Slab position={[0, h - 0.12, d / 4]} size={[w, 0.05, d / 2 + 0.1]} rotation={[0.26, 0, 0]} color="#e2f0ea" opacity={0.42} transparent roughness={0.12} />
      <Slab position={[0, h - 0.12, -d / 4]} size={[w, 0.05, d / 2 + 0.1]} rotation={[-0.26, 0, 0]} color="#e2f0ea" opacity={0.42} transparent roughness={0.12} />
      <Slab position={[0, h + 0.05, 0]} size={[w + 0.05, 0.05, 0.08]} color="#f2ede3" roughness={0.7} />
      {/* frame ribs */}
      {ribs.map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          <Slab position={[0, h / 2 + 0.06, d / 2]} size={[0.05, h, 0.05]} color="#f4efe5" roughness={0.7} />
          <Slab position={[0, h / 2 + 0.06, -d / 2]} size={[0.05, h, 0.05]} color="#f4efe5" roughness={0.7} />
        </group>
      ))}
      {/* grow lights */}
      {[-1.5, 0, 1.5].map((x) => (
        <group key={x} position={[x, h - 0.42, 0]}>
          <Slab size={[0.9, 0.05, 0.12]} color="#f7e6d6" emissive="#ffc7a1" emissiveIntensity={glow * 1.4} roughness={0.4} />
          <Bar radius={0.012} height={0.14} position={[0, 0.1, 0]} color="#c9c2b4" roughness={0.6} />
        </group>
      ))}
      {/* planting beds inside */}
      {[-d / 4, 0, d / 4].map((z) => (
        <Slab key={z} position={[0, 0.12, z]} size={[w - 0.6, 0.16, 0.34]} color="#8f7a5e" roughness={0.98} />
      ))}
      {[-d / 4, 0, d / 4].map((z) => (
        <Slab key={`c-${z}`} position={[0, 0.22, z]} size={[w - 0.75, 0.08, 0.26]} color="#82a068" roughness={0.95} />
      ))}
    </group>
  );
};

const Jets = ({ active }: { active: number }) => {
  const group = useRef<THREE.Group>(null);
  const drops = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        angle: (i / 14) * Math.PI * 2,
        phase: (i % 7) / 7,
        radius: 0.9 + (i % 3) * 0.22,
      })),
    [],
  );

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      const d = drops[i];
      const life = (t * 0.7 + d.phase) % 1;
      child.position.set(
        Math.cos(d.angle) * d.radius * life,
        0.28 + Math.sin(life * Math.PI) * 0.55,
        Math.sin(d.angle) * d.radius * life,
      );
      const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      mat.opacity = Math.max(0, (1 - life) * 0.85 * active);
      child.visible = active > 0.02;
      child.scale.setScalar(0.55 + life * 0.5);
    });
  });

  return (
    <group ref={group}>
      {drops.map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.035, 6, 5]} />
          <meshStandardMaterial color="#cfe6e4" transparent opacity={0.7} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
};

export const Agriculture = () => {
  const irrigation = useCity((s) => s.systems.irrigation);
  const growlights = useCity((s) => s.systems.growlights);
  const time = useCity((s) => s.time);

  const glow = growlights.on ? 0.35 + growlights.level * 1.5 : time === "night" ? 0.05 : 0.02;
  const watering = irrigation.on ? 0.45 + irrigation.level * 0.55 : 0;

  return (
    <group {...districtHandlers("agri")}>
      <Panel position={[-8.4, GROUND_Y + 0.015, 5.4]} size={[10.0, 6.6]} color="#b4bfa0" roughness={0.97} />

      <group {...systemHandlers("growlights")}>
        <Greenhouse position={[-10.6, GROUND_Y, 4.3]} size={[3.9, 1.75, 3.0]} glow={glow} />
        <Greenhouse position={[-6.1, GROUND_Y, 6.4]} size={[3.3, 1.6, 2.6]} glow={glow * 0.9} />
      </group>

      <group {...systemHandlers("irrigation")}>
        <CropRow position={[-11.5, GROUND_Y, 7.2]} length={3.4} rows={4} gap={0.26} color="#7f9a63" />
        <CropRow position={[-6.2, GROUND_Y, 3.1]} length={3.2} rows={4} gap={0.26} color="#88a26c" />
        {/* sprinkler heads */}
        {[
          [-11.5, 8.2],
          [-9.0, 7.2],
          [-6.2, 2.2],
          [-4.2, 3.4],
        ].map(([x, z]) => (
          <group key={`${x}-${z}`} position={[x, GROUND_Y, z]}>
            <Bar radius={0.03} height={0.3} position={[0, 0.15, 0]} color="#8a9188" metalness={0.3} roughness={0.6} />
            <Ball radius={0.045} position={[0, 0.31, 0]} color="#cbd6cd" roughness={0.5} segments={8} />
            <Jets active={watering} />
          </group>
        ))}
        {/* water tank */}
        <group position={[-12.9, GROUND_Y, 7.9]}>
          <Bar radius={0.5} height={1.25} position={[0, 0.63, 0]} color="#c3cfc0" roughness={0.7} />
          <Cone radius={0.54} height={0.3} position={[0, 1.4, 0]} color="#b3bfae" roughness={0.75} />
          <Bar radius={0.52} height={0.06} position={[0, 0.2, 0]} color="#9fae9b" roughness={0.7} />
          <Slab position={[0, 0.72, 0.5]} size={[0.1, 0.5, 0.06]} color="#dfe8dc" roughness={0.5} />
          <Ball radius={0.03} position={[0, 0.92, 0.55]} color="#9ed2ae" emissive="#7fd39a" emissiveIntensity={watering > 0 ? 1.6 : 0.2} segments={8} />
        </group>
      </group>

      {/* soil probe + weather box */}
      <group position={[-4.3, GROUND_Y, 7.9]}>
        <Bar radius={0.025} height={0.62} position={[0, 0.31, 0]} color="#8b9187" metalness={0.3} roughness={0.6} />
        <Slab position={[0, 0.66, 0]} size={[0.2, 0.14, 0.12]} color="#efe8db" roughness={0.6} />
        <Bar radius={0.012} height={0.2} position={[0.02, 0.6, 0.08]} color="#b6bdaf" roughness={0.6} />
      </group>

      {/* tool shed */}
      <group position={[-4.2, GROUND_Y, 4.7]}>
        <RSlab position={[0, 0.34, 0]} size={[1.0, 0.68, 0.8]} radius={0.04} color="#d9cbb4" roughness={0.9} />
        <Slab position={[0, 0.72, 0]} size={[1.1, 0.08, 0.9]} rotation={[0, 0, 0]} color="#a98a6a" roughness={0.85} />
        <Slab position={[0, 0.28, 0.41]} size={[0.34, 0.56, 0.03]} color="#8d6f52" roughness={0.85} />
      </group>

      <Tree position={[-13.1, GROUND_Y, 3.0]} scale={1.0} tone="forest" />
      <Tree position={[-3.7, GROUND_Y, 8.6]} scale={0.85} tone="sage" phase={2.6} />
      <Bush position={[-8.3, GROUND_Y, 8.5]} scale={0.9} color="#8aa274" />
      <Bush position={[-12.4, GROUND_Y, 5.6]} scale={0.8} />
      <FlowerBed position={[-5.0, GROUND_Y, 8.4]} radius={0.45} />
      <TaperedBar bottom={0.06} top={0.04} height={0.5} position={[-3.2, GROUND_Y + 0.25, 2.6]} color="#9b8a70" roughness={0.9} />
    </group>
  );
};
