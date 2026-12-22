import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { useCity } from "../store";
import { GROUND_Y } from "./layout";
import { districtHandlers, systemHandlers } from "./interactions";
import { Ball, Bar, Panel, RSlab, Slab } from "./primitives";
import { Bush, Tree } from "./Plants";
import { texture } from "./textures";
import { Car } from "./Vehicles";

const CAR_TONES = ["#e2dbcd", "#c3cfc7", "#cfae95", "#aeb9c4", "#d8cec0", "#b6c2b3"];

export const Parking = () => {
  const barrier = useCity((s) => s.systems.barrier);
  const chargers = useCity((s) => s.systems.chargers);
  const time = useCity((s) => s.time);

  const night = time === "night" ? 1 : time === "dusk" ? 0.45 : 0.06;
  const chargerGlow = chargers.on ? 0.7 + chargers.level * 1.6 : 0.08;
  const arm = useRef<THREE.Group>(null);
  const targetAngle = useRef(0);

  targetAngle.current = barrier.on ? Math.PI / 2.1 : 0;

  useFrame((_, delta) => {
    if (!arm.current) return;
    const step = 1 - Math.exp(-3.4 * Math.min(delta, 0.06));
    arm.current.rotation.z += (targetAngle.current - arm.current.rotation.z) * step;
  });

  return (
    <group {...districtHandlers("parking")}>
      <Panel position={[2.4, GROUND_Y + 0.016, 5.7]} size={[4.2, 6.2]} color="#b6b1a6" roughness={0.96} />
      <Slab position={[2.4, GROUND_Y + 0.028, 5.7]} size={[4.1, 0.03, 6.0]} map={texture("asphalt")} color="#c2bdb2" roughness={0.95} />

      {/* stall markings */}
      {[4.15, 4.95, 6.35, 7.15].map((z) => (
        <Slab key={z} position={[2.4, GROUND_Y + 0.045, z]} size={[3.9, 0.01, 0.045]} color="#f0eade" roughness={0.8} noShadow />
      ))}
      {[0.65, 1.75, 2.85, 3.95].map((x) => (
        <group key={x}>
          <Slab position={[x, GROUND_Y + 0.045, 5.55]} size={[0.045, 0.01, 2.4]} color="#f0eade" roughness={0.8} noShadow />
        </group>
      ))}

      {/* cars — two rows, one bay left empty */}
      {[
        { x: 1.2, z: 4.55, tone: 0, rot: Math.PI / 2 },
        { x: 2.3, z: 4.55, tone: 1, rot: Math.PI / 2 },
        { x: 3.4, z: 4.55, tone: 2, rot: Math.PI / 2 },
        { x: 1.2, z: 6.75, tone: 3, rot: -Math.PI / 2 },
        { x: 3.4, z: 6.75, tone: 4, rot: -Math.PI / 2 },
      ].map((c, i) => (
        <group key={i} position={[c.x, GROUND_Y + 0.05, c.z]} rotation={[0, c.rot, 0]} scale={0.92}>
          <Car color={CAR_TONES[c.tone]} glow={night} />
        </group>
      ))}

      {/* occupancy LEDs over each bay */}
      {[
        [1.2, 4.55],
        [2.3, 4.55],
        [3.4, 4.55],
        [1.2, 6.75],
        [2.3, 6.75],
        [3.4, 6.75],
      ].map(([x, z], i) => {
        const taken = i !== 4;
        return (
          <Ball
            key={`led-${i}`}
            radius={0.035}
            position={[x, GROUND_Y + 0.16, z - 0.0]}
            color={taken ? "#e8b28d" : "#9ed3a8"}
            emissive={taken ? "#e08a5c" : "#71c98c"}
            emissiveIntensity={1.4}
            segments={7}
            noShadow
          />
        );
      })}

      {/* chargers */}
      <group {...systemHandlers("chargers")}>
        {[4.4, 6.6].map((z, i) => (
          <group key={z} position={[0.55, GROUND_Y, z]}>
            <Bar radius={0.05} height={0.9} position={[0, 0.45, 0]} color="#ece5d8" roughness={0.6} />
            <RSlab position={[0, 0.95, 0]} size={[0.22, 0.34, 0.2]} radius={0.04} color="#f6f1e7" roughness={0.5} />
            <Ball
              radius={0.04}
              position={[0, 1.0, 0.11]}
              color={chargers.on ? "#a8dcc0" : "#cfc6b6"}
              emissive={chargers.on ? "#63d6a0" : "#8b8272"}
              emissiveIntensity={chargerGlow * (i === 0 ? 1.6 : 1.2)}
              segments={8}
            />
            <Bar radius={0.014} height={0.5} position={[0.1, 0.55, 0.05]} rotation={[0.2, 0, 0.4]} color="#6f7a72" roughness={0.7} />
          </group>
        ))}
      </group>

      {/* barrier at the entrance */}
      <group {...systemHandlers("barrier")}>
        <group position={[0.8, GROUND_Y, 2.75]}>
          <Slab position={[0, 0.04, 0]} size={[0.4, 0.08, 0.4]} color="#c8c0b1" roughness={0.9} />
          <Bar radius={0.07} height={0.95} position={[0, 0.5, 0]} color="#ece6da" roughness={0.5} />
          <RSlab position={[0, 0.98, 0]} size={[0.24, 0.26, 0.24]} radius={0.04} color="#f4efe4" roughness={0.5} />
          <Ball radius={0.035} position={[0.14, 1.02, 0]} color="#f2c9a8" emissive="#e08a5c" emissiveIntensity={1.4} segments={7} />
          <group ref={arm} position={[0, 0.86, 0]} rotation={[0, Math.PI / 2, 0]}>
            <Slab position={[0, 0, -1.05]} size={[0.07, 0.07, 2.1]} color="#f0e7d8" roughness={0.6} />
            {[-0.75, -0.35, 0.05].map((z) => (
              <Slab key={z} position={[0, 0.045, z - 1.05]} size={[0.075, 0.02, 0.22]} color="#c98a63" roughness={0.6} />
            ))}
          </group>
        </group>
        {/* ticket kiosk */}
        <group position={[3.9, GROUND_Y, 2.75]}>
          <RSlab position={[0, 0.5, 0]} size={[0.5, 1.0, 0.42]} radius={0.05} color="#efe8db" roughness={0.65} />
          <Slab position={[0, 0.92, 0]} size={[0.62, 0.1, 0.52]} color="#b6aea0" roughness={0.8} />
          <Slab position={[0, 0.62, 0.22]} size={[0.26, 0.18, 0.03]} color="#93a49c" emissive="#8fd6c0" emissiveIntensity={0.5} roughness={0.4} />
        </group>
      </group>

      {/* P totem */}
      <group position={[4.35, GROUND_Y, 3.6]}>
        <Bar radius={0.06} height={1.35} position={[0, 0.68, 0]} color="#8d938c" metalness={0.3} roughness={0.55} />
        <RSlab position={[0, 1.45, 0]} size={[0.5, 0.5, 0.07]} radius={0.06} color="#3f644e" roughness={0.7} />
        <Slab position={[0, 1.5, 0.05]} size={[0.075, 0.28, 0.03]} color="#f3efe3" roughness={0.6} noShadow />
        <Ball radius={0.075} position={[0.0, 1.6, 0.05]} color="#f3efe3" roughness={0.6} noShadow segments={10} />
      </group>

      {/* shade trees along the lot */}
      <Tree position={[4.5, GROUND_Y, 7.9]} scale={0.9} tone="sage" />
      <Tree position={[0.3, GROUND_Y, 8.5]} scale={0.8} tone="olive" phase={1.1} />
      <Bush position={[4.4, GROUND_Y, 4.9]} scale={0.75} />
      <Bush position={[0.35, GROUND_Y, 3.4]} scale={0.7} />
    </group>
  );
};
