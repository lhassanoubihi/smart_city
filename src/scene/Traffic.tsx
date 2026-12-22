import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { useCity } from "../store";
import { GROUND_Y, ROADS } from "./layout";
import { Car, Shuttle } from "./Vehicles";

const CAR_TONES = ["#e6dfd1", "#c2cfc6", "#cfae95", "#aeb9c4", "#d9cfc1"];

interface CarProps {
  axis: "x" | "z";
  lane: number;
  offset: number;
  speed: number;
  reverse: boolean;
  tone: number;
  glow: number;
}

const MovingCar = ({ axis, lane, offset, speed, reverse, tone, glow }: CarProps) => {
  const group = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const span = axis === "x" ? 27.4 : 18.2;
    const u = ((clock.elapsedTime * speed + offset) % 1 + 1) % 1;
    const p = -span / 2 + u * span;
    if (axis === "x") {
      group.current.position.set(reverse ? -p : p, GROUND_Y + 0.03, lane);
      group.current.rotation.y = reverse ? Math.PI : 0;
    } else {
      group.current.position.set(lane, GROUND_Y + 0.03, reverse ? -p : p);
      group.current.rotation.y = reverse ? -Math.PI / 2 : Math.PI / 2;
    }
    group.current.visible = u > 0.02 && u < 0.98;
  });

  return (
    <group ref={group}>
      <Car color={CAR_TONES[tone % CAR_TONES.length]} glow={glow} scale={0.85} />
    </group>
  );
};

const ShuttleRoute = () => {
  const active = useCity((s) => s.systems.shuttle.on);
  const level = useCity((s) => s.systems.shuttle.level);
  const time = useCity((s) => s.time);
  const group = useRef<THREE.Group>(null);
  const night = time === "night" ? 1 : time === "dusk" ? 0.5 : 0.05;

  useFrame(({ clock }) => {
    if (!group.current) return;
    if (!active) {
      group.current.position.set(4.6, GROUND_Y + 0.03, -1.55);
      group.current.rotation.y = Math.PI;
      return;
    }
    const cycle = 34 - level * 12;
    const t = (clock.elapsedTime % cycle) / cycle;
    const u = t < 0.5 ? t * 2 : 2 - t * 2;
    const dir = t < 0.5 ? 1 : -1;
    group.current.position.set(-11.5 + u * 22, GROUND_Y + 0.03, ROADS.avenueZ + 0.72);
    group.current.rotation.y = dir > 0 ? 0 : Math.PI;
  });

  return (
    <group ref={group}>
      <Shuttle glow={night} charging={!active} />
    </group>
  );
};

export const Traffic = () => {
  const time = useCity((s) => s.time);
  const glow = time === "night" ? 1 : time === "dusk" ? 0.6 : 0.05;

  return (
    <group>
      <MovingCar axis="x" lane={ROADS.avenueZ + 0.72} offset={0.1} speed={0.035} reverse={false} tone={0} glow={glow} />
      <MovingCar axis="x" lane={ROADS.avenueZ + 0.72} offset={0.55} speed={0.03} reverse={false} tone={1} glow={glow} />
      <MovingCar axis="x" lane={ROADS.avenueZ - 0.72} offset={0.32} speed={0.032} reverse tone={2} glow={glow} />
      <MovingCar axis="x" lane={ROADS.avenueZ - 0.72} offset={0.78} speed={0.028} reverse tone={4} glow={glow} />
      <MovingCar axis="z" lane={ROADS.crossX + 0.72} offset={0.22} speed={0.026} reverse={false} tone={3} glow={glow} />
      <MovingCar axis="z" lane={ROADS.crossX - 0.72} offset={0.66} speed={0.03} reverse tone={1} glow={glow} />
      <ShuttleRoute />
    </group>
  );
};
