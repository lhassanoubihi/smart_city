import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useCity } from "../store";
import { GROUND_Y, PLAZA_Y, ROAD_Y, ROADS } from "./layout";
import { Ball, Bar, Panel, RSlab, Slab, TaperedBar } from "./primitives";
import { Bush, FlowerBed, Tree } from "./Plants";
import { texture } from "./textures";

export const Plinth = () => (
  <group>
    <RSlab
      position={[0, GROUND_Y - 0.36, 0]}
      size={[28, 0.72, 19]}
      radius={0.24}
      color="#c9b8a3"
      roughness={0.94}
    />
    <RSlab
      position={[0, GROUND_Y - 0.03, 0]}
      size={[28.08, 0.12, 19.08]}
      radius={0.06}
      color="#e0d2bc"
      roughness={0.9}
    />
    <Panel
      position={[0, GROUND_Y + 0.002, 0]}
      size={[27.8, 18.8]}
      map={texture("grass")}
      roughness={0.97}
    />
    <RSlab
      position={[0, GROUND_Y - 0.76, 0]}
      size={[27.2, 0.16, 18.2]}
      radius={0.09}
      color="#ab9078"
      roughness={0.96}
    />
  </group>
);

const Dashes = ({
  count,
  axis,
  at,
  start,
  step,
}: {
  count: number;
  axis: "x" | "z";
  at: number;
  start: number;
  step: number;
}) => (
  <group>
    {Array.from({ length: count }, (_, i) => {
      const p = start + i * step;
      return axis === "x" ? (
        <Slab
          key={i}
          position={[p, ROAD_Y + 0.035, at]}
          size={[1.1, 0.02, 0.075]}
          color="#f2ede2"
          noShadow
          roughness={0.7}
        />
      ) : (
        <Slab
          key={i}
          position={[at, ROAD_Y + 0.035, p]}
          size={[0.075, 0.02, 1.1]}
          color="#f2ede2"
          noShadow
          roughness={0.7}
        />
      );
    })}
  </group>
);

const Fountain = () => {
  const water = useRef<THREE.Group>(null);
  const jets = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return { x: Math.cos(a) * 0.78, z: Math.sin(a) * 0.78, phase: i * 0.6 };
      }),
    [],
  );

  useFrame(({ clock }) => {
    if (!water.current) return;
    const t = clock.elapsedTime;
    water.current.children.forEach((child, i) => {
      const p = jets[i];
      if (!p) return;
      const lift = (Math.sin(t * 1.6 + p.phase) * 0.5 + 0.5) * 0.24;
      child.position.y = 0.24 + lift;
      child.scale.setScalar(0.7 + lift * 1.1);
    });
  });

  return (
    <group position={[ROADS.ring.x, ROAD_Y + 0.02, ROADS.ring.z]}>
      <Bar radius={1.62} height={0.16} position={[0, 0.08, 0]} color="#ded4c2" roughness={0.9} />
      <Bar radius={1.34} height={0.1} position={[0, 0.19, 0]} color="#9dc3c4" roughness={0.18} metalness={0.15} />
      <Bar radius={0.18} height={0.9} position={[0, 0.55, 0]} color="#cbbda6" roughness={0.85} />
      <TaperedBar bottom={0.3} top={0.16} height={0.22} position={[0, 1.04, 0]} color="#d8cbb5" roughness={0.85} />
      <Ball radius={0.1} position={[0, 1.24, 0]} color="#f3d6a4" emissive="#ffca7d" emissiveIntensity={1.6} roughness={0.35} />
      <Bar radius={0.95} height={0.04} position={[0, 0.24, 0]} color="#cfe3e1" roughness={0.1} metalness={0.1} opacity={0.55} transparent />
      <group ref={water}>
        {jets.map((p, i) => (
          <Ball key={i} radius={0.055} position={[p.x, 0.24, p.z]} color="#eaf5f2" noShadow opacity={0.75} transparent segments={8} />
        ))}
      </group>
    </group>
  );
};

export const CityGround = () => (
  <group>
    {/* main avenues */}
    <Slab
      position={[0, ROAD_Y, ROADS.avenueZ]}
      size={[27.7, 0.05, ROADS.avenueWidth]}
      map={texture("asphalt")}
      color="#b9b3a8"
      roughness={0.96}
    />
    <Slab
      position={[ROADS.crossX, ROAD_Y, 0]}
      size={[ROADS.crossWidth, 0.05, 18.4]}
      map={texture("asphalt")}
      color="#b9b3a8"
      roughness={0.96}
    />
    {/* sidewalks */}
    <Slab position={[0, ROAD_Y + 0.05, ROADS.avenueZ - 1.53]} size={[27.7, 0.1, 0.42]} color="#e2dacb" roughness={0.92} />
    <Slab position={[0, ROAD_Y + 0.05, ROADS.avenueZ + 1.53]} size={[27.7, 0.1, 0.42]} color="#e2dacb" roughness={0.92} />
    <Slab position={[ROADS.crossX - 1.53, ROAD_Y + 0.05, 0]} size={[0.42, 0.1, 18.4]} color="#e2dacb" roughness={0.92} />
    <Slab position={[ROADS.crossX + 1.53, ROAD_Y + 0.05, 0]} size={[0.42, 0.1, 18.4]} color="#e2dacb" roughness={0.92} />

    <Dashes count={10} axis="x" at={ROADS.avenueZ} start={-12.4} step={2.7} />
    <Dashes count={7} axis="z" at={ROADS.crossX} start={-8.4} step={2.7} />

    {/* roundabout */}
    <Bar radius={3.45} height={0.06} position={[ROADS.ring.x, ROAD_Y + 0.005, ROADS.ring.z]} color="#b9b3a8" roughness={0.95} />
    <Bar radius={2.05} height={0.1} position={[ROADS.ring.x, ROAD_Y + 0.05, ROADS.ring.z]} color="#e4dccd" roughness={0.92} />
    <Fountain />

    {/* civic square */}
    <Panel position={[2.9, PLAZA_Y, -2.6]} size={[5.2, 2.9]} map={texture("plaza")} roughness={0.9} />
    <FlowerBed position={[0.9, PLAZA_Y, -1.9]} radius={0.55} />
    <FlowerBed position={[4.8, PLAZA_Y, -1.9]} radius={0.5} />
    <Tree position={[1.0, PLAZA_Y, -3.9]} scale={0.95} tone="olive" phase={1.4} />
    <Tree position={[4.9, PLAZA_Y, -3.9]} scale={0.9} tone="sage" phase={3.1} />
    <Bush position={[2.9, PLAZA_Y, -3.95]} scale={0.8} />

    {/* lamps along the avenue */}
    {[-11.8, -6.2, 3.4, 8.6, 12.2].map((x, i) => (
      <AvenueLamp key={x} position={[x, GROUND_Y, ROADS.avenueZ - 1.53]} phase={i} />
    ))}
  </group>
);

const AvenueLamp = ({ position, phase }: { position: [number, number, number]; phase: number }) => {
  const streets = useCity((s) => s.systems.streetlights);
  const time = useCity((s) => s.time);
  const night = time === "night" ? 1 : time === "dusk" ? 0.4 : 0.04;
  const glow = streets.on ? 0.5 + streets.level * 1.9 : night * 0.1;
  const arm = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (arm.current) arm.current.rotation.z = Math.sin(clock.elapsedTime / 8 + phase) * 0.02;
  });

  return (
    <group position={position}>
      <Bar radius={0.045} height={2.2} position={[0, 1.1, 0]} color="#767a6e" metalness={0.35} roughness={0.55} />
      <group ref={arm}>
        <Bar radius={0.03} height={0.7} position={[0, 2.24, -0.3]} rotation={[Math.PI / 2.6, 0, 0]} color="#767a6e" metalness={0.35} roughness={0.55} />
        <Ball radius={0.09} position={[0, 2.12, -0.62]} color="#ffe8c6" emissive="#ffc57e" emissiveIntensity={glow} roughness={0.3} segments={10} />
      </group>
    </group>
  );
};

export const ContactShadow = () => (
  <group position={[0, -0.4, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
      <planeGeometry args={[34, 25]} />
      <shadowMaterial opacity={0.22} color="#33291f" transparent />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
      <planeGeometry args={[33, 24]} />
      <meshBasicMaterial map={texture("soft-shadow")} transparent opacity={0.5} depthWrite={false} />
    </mesh>
  </group>
);

export const CityBase = () => (
  <group>
    <Plinth />
    <CityGround />
  </group>
);
