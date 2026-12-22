import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { useCity } from "../store";
import { DISTRICT_CENTERS, GROUND_Y, PLAZA_Y } from "./layout";
import { districtHandlers } from "./interactions";
import { Ball, Bar, Cone, Panel, RSlab, Slab } from "./primitives";
import { Bush, Hedge, Tree } from "./Plants";
import { texture } from "./textures";

const WALL_TONES = ["#f0e4d3", "#e9dccb", "#f3e9dd", "#e6d8c6", "#eee0cd"];
const ROOF_TONES = ["#b9785a", "#a9674c", "#c08a63", "#9c7052", "#b2785f"];

interface HouseProps {
  position: [number, number, number];
  seed: number;
  glow: number;
}

const House = ({ position, seed, glow }: HouseProps) => {
  const hvac = useCity((s) => s.systems.hvac);
  const fan = useRef<THREE.Group>(null);
  const wall = WALL_TONES[seed % WALL_TONES.length];
  const roof = ROOF_TONES[seed % ROOF_TONES.length];
  const emissive = glow > 0.03 ? "#ffcf96" : "#8ba0b8";
  const windows = [
    [-0.55, 0.48],
    [0.05, 0.48],
  ] as const;

  useFrame(({ clock }) => {
    if (fan.current) fan.current.rotation.x = hvac.on ? clock.elapsedTime * (2 + hvac.level * 5) : 0;
  });

  return (
    <group position={position}>
      <Slab position={[0, 0.06, 0]} size={[2.35, 0.12, 2.15]} color="#d9cdb9" roughness={0.9} />
      <RSlab position={[0, 0.72, 0]} size={[2.05, 1.2, 1.85]} radius={0.05} color={wall} roughness={0.88} />
      <Cone
        position={[0, 1.62, 0]}
        radius={1.55}
        height={0.72}
        segments={4}
        rotation={[0, Math.PI / 4, 0]}
        color={roof}
        roughness={0.85}
        flatShading
      />
      <Bar radius={0.085} height={0.42} position={[0.62, 1.92, -0.42]} color="#a98d74" roughness={0.9} />
      {/* door + step */}
      <Slab position={[0.02, 0.42, 0.94]} size={[0.34, 0.62, 0.05]} color="#8a6a4c" roughness={0.8} />
      <Slab position={[0.02, 0.18, 1.02]} size={[0.5, 0.1, 0.24]} color="#cbbda6" roughness={0.9} />
      {/* glowing windows */}
      {windows.map(([x, y], i) => (
        <Slab
          key={i}
          position={[x, y + 0.42, 0.94]}
          size={[0.42, 0.44, 0.04]}
          color="#f4e3c4"
          emissive={emissive}
          emissiveIntensity={glow}
          roughness={0.4}
        />
      ))}
      <Slab
        position={[-1.04, 0.78, -0.2]}
        size={[0.04, 0.42, 0.5]}
        color="#f4e3c4"
        emissive={emissive}
        emissiveIntensity={glow * 0.8}
        roughness={0.4}
      />
      {/* roof solar tile */}
      <Slab
        position={[-0.45, 1.6, 0.34]}
        size={[0.62, 0.04, 0.44]}
        rotation={[Math.PI / 4, Math.PI / 4, 0]}
        color="#38566b"
        roughness={0.35}
        metalness={0.2}
      />
      {/* wall-mounted HVAC unit with a visible fan and status LED */}
      <group position={[1.09, 0.72, 0.25]}>
        <RSlab size={[0.2, 0.44, 0.56]} radius={0.035} color="#e7dfd1" roughness={0.65} />
        <group ref={fan} position={[0.12, 0, 0]}>
          <Bar radius={0.14} height={0.025} rotation={[0, 0, Math.PI / 2]} color="#a8b5ad" roughness={0.5} />
          {[0, 1, 2].map((blade) => (
            <Slab key={blade} position={[0.02, 0.07, 0]} size={[0.025, 0.2, 0.035]} rotation={[blade * (Math.PI * 2) / 3, 0, 0]} color="#7f958a" roughness={0.55} />
          ))}
        </group>
        <Ball radius={0.025} position={[0.13, 0.17, 0.2]} color={hvac.on ? "#bfe3ca" : "#cfc6b6"} emissive={hvac.on ? "#63d6a0" : "#8b8272"} emissiveIntensity={hvac.on ? 1.5 : 0.1} segments={7} />
      </group>
      <Hedge position={[-0.94, 0.19, 1.16]} size={[0.7, 0.26, 0.22]} />
      <Bush position={[0.92, 0.02, 1.12]} scale={0.8} />
    </group>
  );
};

export const Residential = () => {
  const lights = useCity((s) => s.systems["home-lights"]);
  const door = useCity((s) => s.systems.door);
  const streets = useCity((s) => s.systems.streetlights);
  const time = useCity((s) => s.time);

  const night = time === "night" ? 1 : time === "dusk" ? 0.45 : 0.05;
  const glow = lights.on ? (0.25 + lights.level * 1.35) * (0.55 + night * 0.75) : night * 0.12;
  const streetGlow = streets.on ? 0.4 + streets.level * 1.8 : night * 0.15;

  const lampRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (lampRef.current) {
      lampRef.current.rotation.y = Math.sin(clock.elapsedTime / 9) * 0.08;
    }
  });

  return (
    <group {...districtHandlers("residential")}>
      {/* lane + driveways */}
      <Panel
        position={[-8.1, GROUND_Y + 0.02, -2.35]}
        size={[10.4, 1.5]}
        map={texture("asphalt")}
        color="#b6b1a6"
        roughness={0.95}
      />
      {[-11.4, -8.4, -5.4].map((x) => (
        <Slab key={x} position={[x, GROUND_Y + 0.025, -3.35]} size={[0.9, 0.02, 1]} color="#cfc7b8" roughness={0.9} />
      ))}
      {[-11.4, -8.4].map((x) => (
        <Slab key={`back-${x}`} position={[x, GROUND_Y + 0.025, -6.9]} size={[0.8, 0.02, 0.9]} color="#cfc7b8" roughness={0.9} />
      ))}

      {/* front row */}
      {[-11.4, -8.4, -5.4].map((x, i) => (
        <House key={x} position={[x, PLAZA_Y, -4.6]} seed={i} glow={glow} />
      ))}
      {/* back row */}
      {[-11.4, -8.4].map((x, i) => (
        <House key={`b-${x}`} position={[x, PLAZA_Y, -7.7]} seed={i + 3} glow={glow * 0.8} />
      ))}

      {/* street lamps along the lane */}
      {[-12.4, -9.9, -7.0, -3.9].map((x, i) => (
        <group key={x} position={[x, GROUND_Y, -1.55]}>
          <Bar radius={0.035} height={1.75} position={[0, 0.87, 0]} color="#6f7368" roughness={0.6} metalness={0.35} />
          <Bar radius={0.09} height={0.1} position={[0, 1.79, 0]} color="#6f7368" metalness={0.35} roughness={0.5} />
          <Ball
            radius={0.085}
            position={[0, 1.68, 0]}
            color="#ffe6c0"
            emissive="#ffcb87"
            emissiveIntensity={streetGlow * (i % 2 === 0 ? 1 : 0.85)}
            roughness={0.3}
            segments={10}
          />
        </group>
      ))}

      {/* RFID reader by the first house */}
      <group position={[-12.55, GROUND_Y, -3.5]}>
        <Bar radius={0.05} height={0.95} position={[0, 0.47, 0]} color="#7c7f74" metalness={0.3} roughness={0.6} />
        <Slab position={[0, 0.98, 0]} size={[0.24, 0.3, 0.1]} color="#f4efe5" roughness={0.5} />
        <Ball
          radius={0.035}
          position={[0, 1.04, 0.07]}
          color={door.on ? "#c98c66" : "#7fae86"}
          emissive={door.on ? "#d9845a" : "#6fd18a"}
          emissiveIntensity={2.2}
          segments={8}
        />
      </group>

      <group ref={lampRef}>
        <Tree position={[-13.0, GROUND_Y, -4.9]} scale={1.25} tone="forest" />
        <Tree position={[-4.2, GROUND_Y, -5.2]} scale={1.05} tone="sage" phase={2} />
      </group>
      <Bush position={[-6.9, GROUND_Y, -1.9]} scale={0.9} />
      <Bush position={[-13.0, GROUND_Y, -1.8]} scale={1.1} color="#87a072" />
      <Tree position={[-10.4, GROUND_Y, -8.8]} scale={0.95} tone="olive" phase={4} />

      {/* district marker plate */}
      <group position={DISTRICT_CENTERS.residential}>
        <Ball radius={0.02} position={[0, 0.1, 0]} color="#ffffff" noShadow />
      </group>
    </group>
  );
};
