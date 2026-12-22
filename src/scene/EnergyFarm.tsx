import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { useCity } from "../store";
import { GROUND_Y } from "./layout";
import { districtHandlers, systemHandlers } from "./interactions";
import { Ball, Bar, Cone, Panel, RSlab, Slab, TaperedBar } from "./primitives";
import { Bush, Tree } from "./Plants";
import { texture } from "./textures";

const SolarPanel = ({ position, tilt }: { position: [number, number, number]; tilt: number }) => {
  const panel = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!panel.current) return;
    panel.current.rotation.x = -(0.18 + tilt * 0.62);
  });

  return (
    <group position={position}>
      <Bar radius={0.055} height={0.42} position={[0, 0.21, 0]} color="#8d948c" metalness={0.35} roughness={0.55} />
      <group ref={panel} position={[0, 0.42, 0]}>
        <Slab size={[1.12, 0.05, 0.72]} position={[0, 0.04, 0]} map={texture("solar")} roughness={0.32} metalness={0.15} />
        <Slab size={[1.16, 0.02, 0.76]} position={[0, 0.005, 0]} color="#9aa3a8" metalness={0.55} roughness={0.4} />
        <Slab size={[0.04, 0.05, 0.74]} position={[0, 0.03, 0]} color="#b9c2c4" metalness={0.4} roughness={0.45} noShadow />
      </group>
    </group>
  );
};

const Turbine = ({
  position,
  height,
  level,
  phase,
}: {
  position: [number, number, number];
  height: number;
  level: number;
  phase: number;
}) => {
  const rotor = useRef<THREE.Group>(null);
  const nacelle = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const speed = level > 0.02 ? 0.12 + level * 2.1 : 0;
    if (rotor.current) rotor.current.rotation.z += delta * speed;
    if (nacelle.current) nacelle.current.rotation.y = Math.sin(phase + performance.now() / 9000) * 0.22;
  });

  return (
    <group position={position}>
      <TaperedBar bottom={0.15} top={0.075} height={height} position={[0, height / 2, 0]} color="#f2ece1" roughness={0.55} />
      <Bar radius={0.2} height={0.1} position={[0, 0.05, 0]} color="#d9d1c2" roughness={0.8} />
      <group ref={nacelle} position={[0, height, 0]}>
        <RSlab size={[0.28, 0.24, 0.72]} radius={0.09} color="#f6f1e7" roughness={0.45} />
        <group ref={rotor} position={[0, 0, 0.42]}>
          <Ball radius={0.1} color="#e5ddd0" roughness={0.5} segments={12} />
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]}>
              <Slab position={[0, 0.52, 0]} size={[0.075, 0.98, 0.035]} color="#f4eee4" roughness={0.5} />
            </group>
          ))}
        </group>
      </group>
    </group>
  );
};

const BatteryStack = ({ active, level }: { active: boolean; level: number }) => {
  const cells = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!cells.current) return;
    cells.current.children.forEach((child, i) => {
      const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
      const pulse = active ? 0.6 + Math.sin(clock.elapsedTime * 2.2 - i * 0.6) * 0.4 : 0.08;
      mat.emissiveIntensity = pulse * (0.4 + level);
      mat.emissive.set(active ? "#8fd6a4" : "#c9a06b");
    });
  });

  return (
    <group>
      <RSlab size={[1.15, 0.72, 0.82]} radius={0.06} color="#8c9c90" roughness={0.65} />
      <RSlab position={[0, 0.4, 0]} size={[1.05, 0.08, 0.74]} radius={0.03} color="#7d8d82" roughness={0.6} />
      <Slab position={[0, 0.02, 0.42]} size={[0.5, 0.16, 0.04]} color="#c8d3c8" roughness={0.5} />
      <group ref={cells} position={[0.36, 0.02, 0.42]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0, 0.16 - i * 0.1, 0]}>
            <boxGeometry args={[0.1, 0.06, 0.03]} />
            <meshStandardMaterial color="#d7e6da" emissive="#8fd6a4" emissiveIntensity={0.4} roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

export const EnergyFarm = () => {
  const solar = useCity((s) => s.systems.solar);
  const turbines = useCity((s) => s.systems.turbines);
  const battery = useCity((s) => s.systems.battery);

  const solarTilt = solar.on ? solar.level : 0;
  const windLevel = turbines.on ? turbines.level : 0;

  return (
    <group {...districtHandlers("energy")}>
      <Panel position={[10.2, GROUND_Y + 0.018, 5.4]} size={[6.2, 7.0]} color="#cfc8b8" roughness={0.96} />
      <Slab position={[10.2, GROUND_Y + 0.03, 5.4]} size={[5.6, 0.04, 6.4]} color="#c8c0b1" roughness={0.95} />
      <Panel position={[10.2, GROUND_Y + 0.05, 5.4]} size={[5.2, 0.9]} color="#d8d1c2" roughness={0.9} />

      <group {...systemHandlers("solar")}>
        {[3.0, 4.6, 6.2, 7.8].map((z) =>
          [8.5, 9.9, 11.3].map((x) => (
            <SolarPanel key={`${x}-${z}`} position={[x, GROUND_Y + 0.05, z]} tilt={solarTilt} />
          )),
        )}
        <Slab position={[11.3, GROUND_Y + 0.02, 2.55]} size={[3.2, 0.04, 0.5]} color="#d3cabb" roughness={0.9} />
      </group>

      <group {...systemHandlers("turbines")}>
        <Turbine position={[12.9, GROUND_Y, 2.9]} height={4.4} level={windLevel} phase={0} />
        <Turbine position={[7.4, GROUND_Y, 8.5]} height={4.9} level={windLevel} phase={2.2} />
        <Turbine position={[12.9, GROUND_Y, 8.4]} height={3.9} level={windLevel} phase={4.1} />
      </group>

      <group {...systemHandlers("battery")}>
        <group position={[12.2, GROUND_Y + 0.05, 6.0]}>
          <BatteryStack active={battery.on} level={battery.level} />
        </group>
        <group position={[12.2, GROUND_Y + 0.05, 5.0]}>
          <BatteryStack active={battery.on} level={battery.level * 0.85} />
        </group>
        <Slab position={[12.2, GROUND_Y + 0.02, 5.5]} size={[1.5, 0.04, 1.9]} color="#bfb7a8" roughness={0.92} />
      </group>

      {/* inverter + transformer station */}
      <group position={[8.0, GROUND_Y, 4.4]}>
        <RSlab size={[0.7, 0.95, 0.5]} radius={0.04} color="#e3dccd" roughness={0.75} />
        <Slab position={[0, 0.18, 0.26]} size={[0.44, 0.3, 0.03]} color="#8f9a93" metalness={0.3} roughness={0.5} />
        <Ball radius={0.035} position={[0.22, 0.55, 0.26]} color="#a8d8b4" emissive="#7fd39a" emissiveIntensity={solar.on ? 1.8 : 0.1} segments={8} />
      </group>
      {[-0.35, 0.35].map((x) => (
        <Bar key={x} radius={0.09} height={0.9} position={[9.4 + x, GROUND_Y + 0.6, 8.9]} color="#cfc6b6" roughness={0.8} />
      ))}
      <Slab position={[9.4, GROUND_Y + 1.05, 8.9]} size={[1.1, 0.08, 0.24]} color="#b9b0a0" roughness={0.85} />
      <Cone radius={0.16} height={0.22} position={[10.1, GROUND_Y + 1.15, 8.9]} color="#c9bfae" roughness={0.8} />

      <Tree position={[7.9, GROUND_Y, 2.5]} scale={0.95} tone="olive" />
      <Tree position={[8.1, GROUND_Y, 6.4]} scale={0.8} tone="sage" phase={1.7} />
      <Bush position={[11.0, GROUND_Y, 8.7]} scale={0.9} color="#8fa377" />
      <Bush position={[7.2, GROUND_Y, 5.6]} scale={0.75} />
    </group>
  );
};
