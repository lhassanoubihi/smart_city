import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { useCity } from "../store";
import { GROUND_Y, PLAZA_Y } from "./layout";
import { districtHandlers, systemHandlers } from "./interactions";
import { Ball, Bar, Cone, RSlab, Slab } from "./primitives";
import { Bush, Tree } from "./Plants";

const ClockTower = ({ beacon }: { beacon: number }) => (
  <group position={[1.7, GROUND_Y, -7.2]}>
    {/* base */}
    <RSlab position={[0, 0.1, 0]} size={[2.5, 0.2, 2.1]} radius={0.04} color="#ddd4c4" roughness={0.9} />
    <RSlab position={[0, 0.62, 0]} size={[2.2, 0.86, 1.85]} radius={0.04} color="#efe6d6" roughness={0.88} />
    {/* portico columns */}
    {[-0.72, -0.24, 0.24, 0.72].map((x) => (
      <Bar key={x} radius={0.06} height={0.72} position={[x, 0.52, 0.86]} color="#f4ecdd" roughness={0.85} />
    ))}
    <Slab position={[0, 0.92, 0.82]} size={[2.0, 0.1, 0.42]} color="#e6dbc9" roughness={0.86} />
    {/* windows */}
    {[-0.55, 0.55].map((x) => (
      <Slab key={x} position={[x, 0.6, 0.94]} size={[0.34, 0.4, 0.03]} color="#f6e5c6" emissive="#ffcf96" emissiveIntensity={0.9} roughness={0.4} />
    ))}
    {/* tower */}
    <RSlab position={[0, 1.85, -0.1]} size={[0.86, 2.0, 0.86]} radius={0.04} color="#f0e7d7" roughness={0.86} />
    <Slab position={[0, 2.3, 0.34]} size={[0.44, 0.44, 0.04]} color="#f8f1e2" emissive="#ffe0b0" emissiveIntensity={0.55} roughness={0.45} />
    <Slab position={[0, 2.3, 0.37]} size={[0.03, 0.16, 0.02]} color="#54655b" roughness={0.6} noShadow />
    <Slab position={[0, 2.34, 0.37]} size={[0.12, 0.025, 0.02]} color="#54655b" roughness={0.6} noShadow />
    <Cone radius={0.62} height={0.5} position={[0, 3.05, -0.1]} segments={4} rotation={[0, Math.PI / 4, 0]} color="#b6795c" roughness={0.85} flatShading />
    <Ball radius={0.075} position={[0, 3.38, -0.1]} color="#ffe9c4" emissive="#ffbe73" emissiveIntensity={beacon} segments={10} />
    {/* clock pole flag */}
    <Bar radius={0.025} height={0.6} position={[1.2, 1.2, -0.3]} color="#b0a897" roughness={0.7} />
    <Slab position={[1.34, 1.42, -0.3]} size={[0.26, 0.14, 0.015]} color="#c98f70" roughness={0.8} />
  </group>
);

const School = () => {
  const school = useCity((s) => s.systems.school);
  return (
  <group position={[4.6, GROUND_Y, -7.6]}>
    <RSlab position={[0, 0.08, 0]} size={[1.85, 0.16, 2.7]} radius={0.03} color="#ddd3c2" roughness={0.9} />
    <RSlab position={[0, 0.62, 0]} size={[1.7, 0.95, 2.55]} radius={0.03} color="#e9dfcd" roughness={0.88} />
    <Slab position={[0, 1.14, 0]} size={[1.8, 0.08, 2.65]} color="#c9bba4" roughness={0.85} />
    {[-0.8, 0, 0.8].map((z) => (
      <group key={z}>
        <Slab position={[0.86, 0.7, z]} size={[0.03, 0.36, 0.34]} color="#f4e6c8" emissive="#ffd39b" emissiveIntensity={school.on ? 0.75 : 0.05} roughness={0.4} />
        <Slab position={[-0.86, 0.7, z]} size={[0.03, 0.36, 0.34]} color="#f4e6c8" emissive="#ffd39b" emissiveIntensity={school.on ? 0.55 : 0.05} roughness={0.4} />
      </group>
    ))}
    <Slab position={[0.86, 0.28, 0]} size={[0.03, 0.34, 0.4]} color="#8e7a5f" roughness={0.8} />
    {/* playground */}
    <Slab position={[0, 0.02, 1.75]} size={[1.5, 0.02, 0.9]} color="#cdc3ae" roughness={0.95} />
    <Bar radius={0.02} height={0.42} position={[-0.4, 0.22, 1.7]} color="#9aa79a" roughness={0.6} />
    <Slab position={[-0.4, 0.44, 1.7]} size={[0.42, 0.03, 0.1]} color="#b6a081" roughness={0.7} />
  </group>
  );
};

const Clinic = () => {
  const health = useCity((s) => s.systems.health);
  return (
  <group position={[4.55, GROUND_Y, -4.5]}>
    <RSlab position={[0, 0.5, 0]} size={[1.15, 0.95, 1.3]} radius={0.04} color="#f4eee2" roughness={0.85} />
    <Slab position={[0, 1.0, 0]} size={[1.2, 0.07, 1.35]} color="#dcd2c0" roughness={0.85} />
    <Slab position={[0, 0.72, 0.66]} size={[0.3, 0.3, 0.03]} color="#f8f4e9" emissive="#e7f2e4" emissiveIntensity={0.5} roughness={0.4} />
    <Slab position={[0, 0.72, 0.68]} size={[0.06, 0.2, 0.02]} color="#6e9a7b" roughness={0.6} noShadow />
    <Slab position={[0, 0.72, 0.68]} size={[0.2, 0.06, 0.02]} color="#6e9a7b" roughness={0.6} noShadow />
    <Slab position={[-0.86, 0.5, 0]} size={[0.02, 0.32, 0.5]} color="#f4e6c8" emissive="#ffd39b" emissiveIntensity={health.on ? 0.6 : 0.05} roughness={0.4} />
  </group>
  );
};

const Store = () => {
  const store = useCity((s) => s.systems.store);
  return (
  <group position={[0.25, GROUND_Y, -4.65]}>
    <RSlab position={[0, 0.42, 0]} size={[1.0, 0.76, 1.1]} radius={0.04} color="#eee4d3" roughness={0.86} />
    <Slab position={[0, 0.84, 0]} size={[1.12, 0.08, 1.2]} color="#b77b5c" roughness={0.85} />
    <Slab position={[0, 0.58, 0.57]} size={[0.82, 0.26, 0.04]} color="#f5e5c7" emissive="#ffd39b" emissiveIntensity={store.on ? 0.65 : 0.05} roughness={0.4} />
    <Slab position={[0, 0.25, 0.58]} size={[0.28, 0.42, 0.04]} color="#8b6b50" roughness={0.8} />
    <Slab position={[0, 0.91, 0.62]} size={[0.72, 0.12, 0.04]} color="#3f644e" roughness={0.7} />
    <Ball radius={0.035} position={[0.36, 0.58, 0.61]} color="#a8dcc0" emissive="#63d6a0" emissiveIntensity={store.on ? 1.4 : 0.1} segments={7} />
  </group>
  );
};

const Studio = () => {
  const studio = useCity((s) => s.systems.studio);
  return (
  <group position={[2.75, GROUND_Y, -4.85]}>
    <RSlab position={[0, 0.46, 0]} size={[1.15, 0.84, 1.0]} radius={0.04} color="#e4ddce" roughness={0.86} />
    <Slab position={[0, 0.9, 0]} size={[1.25, 0.08, 1.1]} color="#7c8e83" roughness={0.8} />
    <Slab position={[0, 0.58, 0.52]} size={[0.72, 0.34, 0.04]} color="#c4d8d3" emissive="#b9e1d5" emissiveIntensity={studio.on ? 0.45 + studio.level * 0.5 : 0.04} roughness={0.25} />
    <Slab position={[0, 0.25, 0.53]} size={[0.26, 0.4, 0.04]} color="#7d6c58" roughness={0.8} />
    <Bar radius={0.025} height={0.36} position={[0.42, 1.1, 0]} color="#8f948c" metalness={0.3} roughness={0.55} />
    <Ball radius={0.045} position={[0.42, 1.3, 0]} color="#f1d8a8" emissive="#d99a52" emissiveIntensity={studio.on ? 1.1 : 0.08} segments={8} />
  </group>
  );
};

const CCTV = ({ armed }: { armed: boolean }) => {
  const head = useRef<THREE.Group>(null);
  const led = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (head.current) head.current.rotation.y = armed ? Math.sin(t * 0.5) * 0.42 : 0;
    if (led.current) {
      const mat = led.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = armed ? 0.3 + Math.abs(Math.sin(t * 1.7)) * 1.6 : 0.12;
    }
  });

  return (
    <group position={[4.75, GROUND_Y, -5.9]}>
      <Bar radius={0.04} height={2.75} position={[0, 1.38, 0]} color="#8f948c" metalness={0.3} roughness={0.55} />
      <group ref={head} position={[0, 2.7, 0]}>
        <Slab position={[0.16, 0, 0]} size={[0.36, 0.14, 0.16]} color="#f2ece1" roughness={0.55} />
        <Cone radius={0.09} height={0.16} position={[0.34, 0, 0]} rotation={[0, 0, -Math.PI / 2]} color="#d8d1c3" roughness={0.5} />
        <mesh ref={led} position={[0.34, 0.09, 0]}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <meshStandardMaterial color="#ffe4cf" emissive="#e8894f" emissiveIntensity={1.2} roughness={0.35} />
        </mesh>
      </group>
      <Slab position={[0, 0.1, 0]} size={[0.26, 0.2, 0.26]} color="#c9c1b2" roughness={0.85} />
    </group>
  );
};

const ShuttleStop = ({ active }: { active: boolean }) => (
  <group position={[2.55, GROUND_Y, -1.55]}>
    <Slab position={[0, 0.02, 0]} size={[2.0, 0.04, 1.2]} color="#ddd5c5" roughness={0.92} />
    {[-0.85, 0.85].map((x) => (
      <Bar key={x} radius={0.04} height={1.15} position={[x, 0.58, -0.45]} color="#9aa196" metalness={0.25} roughness={0.6} />
    ))}
    <Slab position={[0, 1.18, -0.45]} size={[2.0, 0.06, 0.9]} color="#f0e9db" roughness={0.8} />
    <Slab position={[0, 1.06, 0.02]} size={[1.7, 0.1, 0.08]} color="#f7ead2" emissive="#ffcb8a" emissiveIntensity={active ? 1.2 : 0.3} roughness={0.4} />
    <Slab position={[0, 0.3, -0.1]} size={[1.3, 0.08, 0.34]} color="#c3a983" roughness={0.85} />
    {[-0.5, 0.5].map((x) => (
      <Bar key={x} radius={0.03} height={0.3} position={[x, 0.16, -0.1]} color="#9aa196" roughness={0.7} />
    ))}
    <group position={[1.15, 0, -0.4]}>
      <Bar radius={0.03} height={0.8} position={[0, 0.4, 0]} color="#9aa196" roughness={0.7} />
      <Slab position={[0, 0.8, 0]} size={[0.3, 0.18, 0.03]} color="#3f644e" roughness={0.7} />
      <Ball radius={0.025} position={[0.1, 0.84, 0.02]} color="#a8dcc0" emissive="#63d6a0" emissiveIntensity={active ? 1.6 : 0.3} segments={6} />
    </group>
  </group>
);

export const Civic = () => {
  const cctv = useCity((s) => s.systems.cctv);
  const shuttle = useCity((s) => s.systems.shuttle);
  const time = useCity((s) => s.time);
  const beacon = cctv.on ? 1.4 + Math.sin(Date.now() / 700) * 0.5 : 0.35;

  return (
    <group {...districtHandlers("civic")}>
      <Slab position={[2.9, PLAZA_Y - 0.01, -7.2]} size={[5.4, 0.02, 3.4]} color="#ded6c6" roughness={0.92} />
      <ClockTower beacon={beacon} />
      <group {...systemHandlers("school")}><School /></group>
      <group {...systemHandlers("health")}><Clinic /></group>
      <group {...systemHandlers("store")}><Store /></group>
      <group {...systemHandlers("studio")}><Studio /></group>
      <group {...systemHandlers("cctv")}>
        <CCTV armed={cctv.on} />
      </group>
      <group {...systemHandlers("shuttle")}>
        <ShuttleStop active={shuttle.on} />
      </group>

      {/* benches on the square */}
      {[
        [1.1, -2.4],
        [4.6, -2.4],
      ].map(([x, z]) => (
        <group key={x} position={[x, PLAZA_Y, z]}>
          <Slab position={[0, 0.18, 0]} size={[0.7, 0.06, 0.26]} color="#c1a582" roughness={0.85} />
          <Slab position={[0, 0.3, -0.12]} size={[0.7, 0.2, 0.05]} color="#c1a582" roughness={0.85} />
          {[-0.28, 0.28].map((sx) => (
            <Bar key={sx} radius={0.022} height={0.18} position={[sx, 0.09, 0]} color="#8f8b7c" roughness={0.7} />
          ))}
        </group>
      ))}

      <Tree position={[0.7, GROUND_Y, -5.4]} scale={0.95} tone="forest" />
      <Tree position={[5.4, GROUND_Y, -2.9]} scale={0.85} tone="olive" phase={2.2} />
      <Bush position={[3.9, GROUND_Y, -8.9]} scale={0.85} />

      {/* night lanterns */}
      {time === "night" && (
        <Ball radius={0.04} position={[2.9, PLAZA_Y + 0.5, -2.6]} color="#ffe6bd" emissive="#ffc27a" emissiveIntensity={2} segments={6} noShadow />
      )}
    </group>
  );
};
