import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { useCity } from "../store";
import { GROUND_Y } from "./layout";
import { districtHandlers, systemHandlers } from "./interactions";
import { Ball, Bar, Cone, Panel, RSlab, Slab, TaperedBar } from "./primitives";
import { Bush, Tree } from "./Plants";
import { texture } from "./textures";

const Smoke = ({ origin, strength }: { origin: [number, number, number]; strength: number }) => {
  const group = useRef<THREE.Group>(null);
  const puffs = useMemo(
    () => Array.from({ length: 5 }, (_, i) => ({ offset: i / 5, drift: (i % 2 === 0 ? 1 : -1) * (0.1 + i * 0.04) })),
    [],
  );

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      const p = puffs[i];
      const life = (t * 0.16 + p.offset) % 1;
      child.position.y = life * 2.1;
      child.position.x = p.drift * life * 1.6;
      const scale = 0.24 + life * 0.75;
      child.scale.setScalar(scale);
      const mat = (child as THREE.Sprite).material as THREE.SpriteMaterial;
      mat.opacity = Math.max(0, (1 - life) * 0.5 * strength);
      mat.rotation = t * 0.12 + i;
    });
  });

  return (
    <group ref={group} position={origin}>
      {puffs.map((_, i) => (
        <sprite key={i} scale={0.6}>
          <spriteMaterial map={texture("smoke")} transparent opacity={0.3} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
};

const Press = ({ running, watchdog }: { running: number; watchdog: number }) => {
  const head = useRef<THREE.Group>(null);
  const led = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (head.current) {
      const bob = running > 0.02 ? Math.abs(Math.sin(t * (1.4 + running * 2.4))) * 0.14 : 0;
      head.current.position.y = 0.66 + bob;
      head.current.rotation.z = running > 0.02 ? Math.sin(t * 9) * 0.004 * watchdog : 0;
    }
    if (led.current) {
      const mat = led.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = watchdog > 0.02 ? 0.8 + Math.sin(t * 4.2) * 0.7 : 0.1;
    }
  });

  return (
    <group>
      <Slab position={[0, 0.08, 0]} size={[0.9, 0.16, 0.8]} color="#b9b0a2" roughness={0.9} />
      <Slab position={[-0.34, 0.52, 0]} size={[0.16, 0.8, 0.6]} color="#8c948d" metalness={0.35} roughness={0.55} />
      <Slab position={[0.34, 0.52, 0]} size={[0.16, 0.8, 0.6]} color="#8c948d" metalness={0.35} roughness={0.55} />
      <Slab position={[0, 0.98, 0]} size={[0.86, 0.18, 0.62]} color="#7f8b86" metalness={0.4} roughness={0.5} />
      <group ref={head}>
        <Slab position={[0, 0, 0]} size={[0.5, 0.28, 0.36]} color="#a9b3ac" metalness={0.5} roughness={0.42} />
        <Bar radius={0.04} height={0.2} position={[0, -0.2, 0]} color="#c9a877" metalness={0.6} roughness={0.3} />
      </group>
      {/* watchdog LED */}
      <mesh ref={led} position={[0, 1.14, 0.22]}>
        <sphereGeometry args={[0.055, 10, 8]} />
        <meshStandardMaterial color="#f2d9bd" emissive="#e8894f" emissiveIntensity={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
};

const Conveyor = ({ active }: { active: number }) => {
  const boxes = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!boxes.current) return;
    boxes.current.children.forEach((child, i) => {
      const t = (clock.elapsedTime * (0.12 + active * 0.4) + i / 4) % 1;
      child.position.x = -1.1 + t * 2.2;
      const m = child as THREE.Group;
      m.visible = active > 0.02;
    });
  });

  return (
    <group position={[0, 0, 0]}>
      <Slab position={[0, 0.62, 0]} size={[2.6, 0.08, 0.5]} rotation={[0, 0, 0.12]} color="#8f9689" metalness={0.3} roughness={0.6} />
      {[-1.1, 0, 1.1].map((x) => (
        <Bar key={x} radius={0.035} height={0.62} position={[x, 0.3, 0]} color="#7f8579" metalness={0.35} roughness={0.6} />
      ))}
      <group ref={boxes}>
        {Array.from({ length: 4 }, (_, i) => (
          <group key={i} position={[-1.1 + i * 0.55, 0.82, 0]}>
            <RSlab size={[0.26, 0.22, 0.28]} radius={0.02} color="#c99c74" roughness={0.9} />
          </group>
        ))}
      </group>
    </group>
  );
};

export const Industry = () => {
  const line = useCity((s) => s.systems.line);
  const highbay = useCity((s) => s.systems.highbay);
  const watchdog = useCity((s) => s.systems.anomaly);
  const time = useCity((s) => s.time);

  const night = time === "night" ? 1 : time === "dusk" ? 0.45 : 0.1;
  const bayGlow = highbay.on ? 0.5 + highbay.level * 1.8 : 0.05 + night * 0.1;
  const lineLevel = line.on ? line.level : 0;

  return (
    <group {...districtHandlers("industry")}>
      {/* yard floor */}
      <Panel position={[9.7, GROUND_Y + 0.018, -5.2]} size={[7.0, 7.6]} color="#cfc7b8" roughness={0.96} />
      <Slab position={[9.7, GROUND_Y + 0.03, -5.1]} size={[6.9, 0.04, 3.4]} color="#c4bcae" roughness={0.95} />

      {/* hall */}
      <group {...systemHandlers("highbay")}>
        <RSlab position={[9.9, GROUND_Y + 1.0, -6.3]} size={[4.7, 2.0, 3.4]} radius={0.05} color="#d8cfc1" roughness={0.9} />
        {/* sawtooth roof */}
        {[-1.05, 0, 1.05].map((z, i) => (
          <group key={z} position={[9.9, GROUND_Y + 2.12, -6.3 + z]}>
            <Slab size={[4.75, 0.09, 1.24]} rotation={[0.34, 0, 0]} color="#c3b9aa" roughness={0.88} />
            <Slab position={[0, 0.18, 0.52]} size={[4.6, 0.4, 0.05]} rotation={[0.34, 0, 0]} color="#bfd6d2" emissive="#ffe1b0" emissiveIntensity={bayGlow * 0.5} roughness={0.3} opacity={0.75} transparent />
            <Slab position={[0, 0.1, -0.02]} size={[4.7, 0.06, 0.12]} color="#a89e90" roughness={0.9} />
            <Ball radius={0.05} position={[i % 2 === 0 ? -1.6 : 1.5, 0.0, 0.5]} color="#fff0d0" emissive="#ffce8d" emissiveIntensity={bayGlow} segments={8} />
          </group>
        ))}
        {/* glazed band */}
        {[-0.9, 0, 0.9].map((x) => (
          <Slab key={x} position={[9.9 + x, GROUND_Y + 1.1, -4.57]} size={[0.72, 0.62, 0.06]} color="#f3e4c8" emissive="#ffd39b" emissiveIntensity={bayGlow * 0.9} roughness={0.35} />
        ))}
        {/* roll-up door */}
        <Slab position={[9.9, GROUND_Y + 0.52, -4.56]} size={[1.1, 0.95, 0.07]} color="#a9a196" metalness={0.2} roughness={0.7} />
        <Slab position={[9.9, GROUND_Y + 0.52, -4.51]} size={[1.0, 0.86, 0.02]} color="#c8bfb0" emissive="#ffcb8f" emissiveIntensity={bayGlow * 0.25} roughness={0.6} />
      </group>

      {/* chimneys + smoke */}
      {[
        { x: 11.6, z: -7.4, h: 2.9, r: 0.19 },
        { x: 12.5, z: -6.6, h: 2.3, r: 0.15 },
      ].map((c, i) => (
        <group key={c.x} position={[c.x, GROUND_Y, c.z]}>
          <TaperedBar bottom={c.r} top={c.r * 0.8} height={c.h} position={[0, c.h / 2, 0]} color="#cdc3b4" roughness={0.9} />
          <Bar radius={c.r * 1.12} height={0.12} position={[0, c.h - 0.1, 0]} color="#b3a695" roughness={0.85} />
          <Smoke origin={[0, c.h + 0.1, 0]} strength={0.55 + lineLevel * 0.8} />
          {i === 0 && <Slab position={[0, c.h * 0.62, c.r + 0.02]} size={[0.12, 0.3, 0.04]} color="#8f9a92" roughness={0.6} />}
        </group>
      ))}

      {/* silo + conveyor */}
      <group position={[7.3, GROUND_Y, -7.8]}>
        <Bar radius={0.48} height={1.7} position={[0, 0.85, 0]} color="#ded5c6" roughness={0.9} />
        <Cone radius={0.52} height={0.42} position={[0, 1.9, 0]} color="#c9bfae" roughness={0.88} />
        <Bar radius={0.49} height={0.08} position={[0, 1.2, 0]} color="#b3a898" roughness={0.85} />
      </group>
      <group position={[7.3, GROUND_Y + 0.1, -5.6]} rotation={[0, 0, 0.6]}>
        <Conveyor active={lineLevel} />
      </group>

      {/* press line */}
      <group {...systemHandlers("line")}>
        <group position={[7.6, GROUND_Y, -3.8]}>
          <Press running={lineLevel} watchdog={watchdog.on ? watchdog.level : 0} />
        </group>
        <Slab position={[8.9, GROUND_Y + 0.03, -3.8]} size={[1.6, 0.06, 0.9]} color="#9aa09a" metalness={0.3} roughness={0.7} />
        <Slab position={[9.4, GROUND_Y + 0.5, -3.8]} size={[0.7, 0.9, 0.7]} color="#c2b8a9" roughness={0.85} />
        <Slab position={[9.4, GROUND_Y + 0.95, -3.8]} size={[0.5, 0.12, 0.5]} color="#8d968f" metalness={0.4} roughness={0.5} />
      </group>

      {/* loading dock + truck */}
      <group {...systemHandlers("line")}>
        <Slab position={[12.4, GROUND_Y + 0.18, -3.6]} size={[1.9, 0.36, 2.6]} color="#c8bfb0" roughness={0.9} />
        <group position={[12.3, GROUND_Y + 0.36, -2.5]}>
          <RSlab size={[0.85, 0.34, 1.5]} radius={0.05} color="#eee6d8" roughness={0.7} />
          <RSlab position={[0.1, 0.42, 0.46]} size={[0.78, 0.42, 0.5]} radius={0.06} color="#e2d9cb" roughness={0.7} />
          {[-0.4, 0.4].map((x) =>
            [-0.5, 0.5].map((z) => (
              <Bar key={`${x}-${z}`} radius={0.11} height={0.09} position={[x, -0.16, z]} rotation={[0, 0, Math.PI / 2]} color="#5f655f" roughness={0.8} />
            )),
          )}
          <Slab position={[0, 0.19, 0.72]} size={[0.62, 0.14, 0.04]} color="#c99c74" roughness={0.85} />
        </group>
      </group>

      {/* pallets */}
      {[
        [6.6, -2.6],
        [6.2, -2.2],
      ].map(([x, z], i) => (
        <group key={i} position={[x, GROUND_Y, z]}>
          <Slab position={[0, 0.06, 0]} size={[0.4, 0.12, 0.4]} color="#c2a179" roughness={0.95} />
          <Slab position={[0, 0.2, 0]} size={[0.34, 0.16, 0.34]} color="#d1b18c" roughness={0.95} />
        </group>
      ))}

      {/* yard fence */}
      {[-0.4, 2.4, 5.2].map((x) => (
        <group key={x} position={[6.25, GROUND_Y, -1.9 - x]}>
          <Bar radius={0.04} height={0.7} color="#b6ab99" roughness={0.8} />
        </group>
      ))}
      <Slab position={[6.25, GROUND_Y + 0.55, -4.3]} size={[0.04, 0.04, 4.6]} color="#b6ab99" roughness={0.8} />

      <Tree position={[12.7, GROUND_Y, -1.6]} scale={0.85} tone="olive" />
      <Bush position={[6.9, GROUND_Y, -1.5]} scale={1.0} color="#7f9469" />

      {/* vibration sensor pole */}
      <group position={[8.05, GROUND_Y, -3.15]}>
        <Bar radius={0.025} height={0.5} position={[0, 0.25, 0]} color="#7d8479" metalness={0.3} roughness={0.6} />
        <Slab position={[0, 0.53, 0]} size={[0.16, 0.1, 0.1]} color="#e9e2d6" roughness={0.6} />
      </group>
      <Slab position={[11.9, GROUND_Y + 0.02, -1.55]} size={[1.0, 0.04, 0.5]} color="#b7af9f" roughness={0.9} noShadow />
    </group>
  );
};
