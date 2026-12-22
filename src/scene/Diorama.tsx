import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { SystemId } from "../data";
import { useCity } from "../store";
import { CityBase, ContactShadow } from "./City";
import { Residential } from "./Houses";
import { Industry } from "./Industry";
import { EnergyFarm } from "./EnergyFarm";
import { Agriculture } from "./Agriculture";
import { Parking } from "./Parking";
import { Civic } from "./Civic";
import { AirGarden } from "./Garden";
import { Traffic } from "./Traffic";
import { CityLetters } from "./Letters";
import { GROUND_Y, HOTSPOTS as PIN_ANCHORS } from "./layout";
import { getPins, plotOffset } from "./hotspotBus";

interface PracticalDef {
  id: SystemId;
  position: [number, number, number];
  max: number;
  distance: number;
  color: string;
}

const PRACTICALS: PracticalDef[] = [
  { id: "home-lights", position: [-8.4, 2.4, -4.8], max: 34, distance: 13, color: "#ffcf9c" },
  { id: "highbay", position: [9.9, 3.2, -5.6], max: 52, distance: 15, color: "#ffd6a8" },
  { id: "growlights", position: [-8.4, 2.0, 5.2], max: 30, distance: 12, color: "#ffd9c2" },
  { id: "streetlights", position: [-4.2, 2.4, 1.9], max: 26, distance: 14, color: "#ffd2a0" },
  { id: "streetlights", position: [8.6, 2.4, 1.9], max: 22, distance: 13, color: "#ffd2a0" },
  { id: "chargers", position: [1.4, 1.4, 5.6], max: 14, distance: 9, color: "#cfe8ff" },
  { id: "cctv", position: [4.6, 2.8, -5.8], max: 12, distance: 9, color: "#ffe2c0" },
  { id: "solar", position: [9.8, 1.2, 5.4], max: 10, distance: 10, color: "#d8ecff" },
];

const PracticalLights = () => {
  const systems = useCity((s) => s.systems);
  const refs = useRef<(THREE.PointLight | null)[]>([]);

  useFrame(() => {
    PRACTICALS.forEach((def, i) => {
      const light = refs.current[i];
      if (!light) return;
      const st = systems[def.id];
      const target = st.on ? (0.3 + st.level * 0.7) * def.max : 0;
      light.intensity += (target - light.intensity) * 0.14;
    });
  });

  return (
    <group>
      {PRACTICALS.map((def, i) => (
        <pointLight
          key={`${def.id}-${i}`}
          ref={(node) => {
            refs.current[i] = node;
          }}
          position={def.position}
          distance={def.distance}
          decay={2}
          color={def.color}
          intensity={0}
        />
      ))}
    </group>
  );
};

const HotspotProjector = () => {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const coords = useRef(new THREE.Vector3());

  useFrame(() => {
    camera.updateMatrixWorld();
    getPins().forEach((element, id) => {
      const anchor = PIN_ANCHORS[id];
      if (!anchor) return;
      coords.current.set(anchor[0], anchor[1] + plotOffset.y, anchor[2]).project(camera);
      const x = (coords.current.x * 0.5 + 0.5) * size.width;
      const y = (-coords.current.y * 0.5 + 0.5) * size.height;
      const visible = coords.current.z > -1 && coords.current.z < 1;
      const inside =
        x > -24 && x < size.width + 24 && y > -24 && y < size.height + 24 && visible;
      element.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      element.style.opacity = inside ? "1" : "0";
      element.style.pointerEvents = inside ? "auto" : "none";
    });
  });

  return null;
};

export const Diorama = () => {
  const plot = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!plot.current) return;
    const y = Math.sin(clock.elapsedTime * 0.5) * 0.028;
    plot.current.position.y = y;
    plotOffset.y = y;
  });

  return (
    <>
      <group ref={plot} position={[0, 0, 0]}>
        <CityBase />
        <CityLetters />
        <Residential />
        <Industry />
        <EnergyFarm />
        <Agriculture />
        <Parking />
        <Civic />
        <AirGarden />
        <Traffic />
        <PracticalLights />
        {/* faint ground bounce under the plinth edge */}
        <pointLight position={[0, GROUND_Y + 0.1, 0]} color="#ffe3bd" intensity={2.4} distance={9} decay={2} />
      </group>
      <ContactShadow />
      <HotspotProjector />
    </>
  );
};
