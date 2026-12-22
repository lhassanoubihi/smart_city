import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { useCity } from "../store";
import { GROUND_Y } from "./layout";
import { districtHandlers, systemHandlers } from "./interactions";
import { Ball, Bar, Panel, RSlab, Slab, TaperedBar } from "./primitives";
import { Bush, FlowerBed, Tree } from "./Plants";
import { texture } from "./textures";

const Anemometer = ({ speed }: { speed: number }) => {
  const cups = useRef<THREE.Group>(null);
  const vane = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (cups.current) cups.current.rotation.y += delta * (0.6 + speed * 4.2);
    if (vane.current) vane.current.rotation.y = Math.sin(performance.now() / 6000) * 0.7;
  });

  return (
    <group position={[0, 3.15, 0]}>
      <Bar radius={0.018} height={0.18} position={[0, 0.09, 0]} color="#9aa096" metalness={0.3} roughness={0.6} />
      <group ref={cups} position={[0, 0.2, 0]}>
        {[0, 1, 2].map((i) => {
          const a = (i * Math.PI * 2) / 3;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <Bar radius={0.008} height={0.16} position={[0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]} color="#8d948a" roughness={0.6} />
              <Ball radius={0.035} position={[0.17, 0, 0]} color="#e8e2d5" roughness={0.6} segments={8} />
            </group>
          );
        })}
      </group>
      <group ref={vane} position={[0, 0.02, 0]}>
        <Slab position={[0.1, 0, 0]} size={[0.2, 0.012, 0.02]} color="#c9c1b1" roughness={0.6} />
        <Slab position={[-0.1, 0, 0]} size={[0.1, 0.06, 0.02]} color="#b6ae9e" roughness={0.6} />
      </group>
    </group>
  );
};

export const AirGarden = () => {
  const air = useCity((s) => s.systems.air);
  const aqi = useCity((s) => s.climate.aqi);
  const readings = useCity((s) => s.readings);
  const wind = readings.wind ?? 12;
  const time = useCity((s) => s.time);
  const night = time === "night" ? 1 : time === "dusk" ? 0.45 : 0.05;

  const beaconColor = aqi > 60 ? "#e08a5c" : "#7fc79a";
  const beaconPulse = air.on ? 1.2 + Math.abs(Math.sin(performance.now() / 900)) * 1.1 : 0.15;

  return (
    <group {...districtHandlers("environment")}>
      {/* park paths and pond */}
      <Panel position={[6.2, GROUND_Y + 0.014, 5.4]} size={[2.5, 6.6]} color="#a9b78f" roughness={0.97} />
      <Panel position={[6.15, GROUND_Y + 0.03, 5.4]} size={[0.7, 6.0]} map={texture("plaza")} roughness={0.9} />
      <Bar radius={0.62} height={0.06} position={[6.75, GROUND_Y + 0.02, 7.7]} color="#9fbdb8" roughness={0.2} metalness={0.1} />
      <Bar radius={0.75} height={0.04} position={[6.75, GROUND_Y + 0.012, 7.7]} color="#cfc7b6" roughness={0.9} />
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        return (
          <TaperedBar
            key={i}
            bottom={0.02}
            top={0.012}
            height={0.4 + (i % 2) * 0.12}
            position={[6.75 + Math.cos(a) * 0.6, GROUND_Y + 0.22, 7.7 + Math.sin(a) * 0.6]}
            color="#8a9a72"
            roughness={0.9}
          />
        );
      })}

      {/* weather mast */}
      <group {...systemHandlers("air")} position={[5.75, GROUND_Y, 4.1]}>
        <Bar radius={0.05} height={3.1} position={[0, 1.55, 0]} color="#c9c2b2" roughness={0.6} />
        <Slab position={[0, 0.08, 0]} size={[0.4, 0.16, 0.4]} color="#cbc2b2" roughness={0.9} />
        <RSlab position={[0, 1.35, 0]} size={[0.26, 0.34, 0.2]} radius={0.03} color="#f0eadc" roughness={0.55} />
        <Slab position={[0, 1.55, 0]} size={[0.34, 0.06, 0.26]} color="#e0d8c8" roughness={0.6} />
        <Bar radius={0.014} height={0.3} position={[0.2, 1.75, 0]} color="#9aa096" roughness={0.6} />
        <Anemometer speed={Math.min(1, wind / 40)} />
        <Ball
          radius={0.05}
          position={[0, 3.4, 0]}
          color={aqi > 60 ? "#f0b79c" : "#bfe3ca"}
          emissive={beaconColor}
          emissiveIntensity={beaconPulse}
          segments={8}
        />
        {/* small solar panel on the mast */}
        <Slab position={[0.26, 2.5, 0]} size={[0.34, 0.03, 0.26]} rotation={[0, 0, 0.4]} map={texture("solar")} roughness={0.4} />
      </group>

      {/* air quality post */}
      <group position={[5.55, GROUND_Y, 6.6]}>
        <Bar radius={0.035} height={1.25} position={[0, 0.62, 0]} color="#a8b0a2" roughness={0.65} />
        <RSlab position={[0, 1.3, 0]} size={[0.2, 0.26, 0.16]} radius={0.03} color="#f2ece0" roughness={0.55} />
        <Ball radius={0.03} position={[0, 1.4, 0.09]} color={aqi > 60 ? "#f0b79c" : "#bfe3ca"} emissive={beaconColor} emissiveIntensity={beaconPulse * 0.9} segments={7} />
      </group>

      {/* benches and beds */}
      {[
        [5.3, 3.0],
        [6.95, 4.9],
      ].map(([x, z]) => (
        <group key={`${x}-${z}`} position={[x, GROUND_Y, z]}>
          <Slab position={[0, 0.17, 0]} size={[0.66, 0.05, 0.24]} color="#c3a982" roughness={0.85} />
          <Slab position={[0, 0.28, -0.11]} size={[0.66, 0.18, 0.05]} color="#c3a982" roughness={0.85} />
          {[-0.26, 0.26].map((sx) => (
            <Bar key={sx} radius={0.02} height={0.17} position={[sx, 0.085, 0]} color="#8f8b7c" roughness={0.7} />
          ))}
        </group>
      ))}
      <FlowerBed position={[7.1, GROUND_Y, 3.1]} radius={0.4} />
      <FlowerBed position={[5.3, GROUND_Y, 8.3]} radius={0.42} />
      <Tree position={[6.95, GROUND_Y, 2.6]} scale={1.1} tone="forest" />
      <Tree position={[5.35, GROUND_Y, 5.6]} scale={0.85} tone="sage" phase={1.3} />
      <Tree position={[6.9, GROUND_Y, 8.6]} scale={0.75} tone="olive" phase={2.9} />
      <Bush position={[5.4, GROUND_Y, 7.5]} scale={0.7} />
      <Bush position={[7.0, GROUND_Y, 6.2]} scale={0.65} color="#8aa274" />

      {/* beehive + birdhouse */}
      <group position={[5.35, GROUND_Y, 2.3]}>
        <Slab position={[0, 0.2, 0]} size={[0.3, 0.4, 0.3]} color="#d8c39b" roughness={0.9} />
        <Slab position={[0, 0.42, 0]} size={[0.36, 0.05, 0.36]} color="#b89c74" roughness={0.9} />
      </group>
      {night > 0.3 && (
        <Ball radius={0.02} position={[6.4, GROUND_Y + 1.6, 4.0]} color="#ffe6bd" emissive="#ffcf8a" emissiveIntensity={1.6} segments={6} noShadow />
      )}
    </group>
  );
};
