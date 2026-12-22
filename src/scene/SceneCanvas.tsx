import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useCity } from "../store";
import type { TimeOfDay } from "../data";
import { CAMERA_FOV, DIRECTION, VIEWS } from "./layout";
import { Diorama } from "./Diorama";

interface RigPreset {
  sun: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  fill: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  sky: string;
  ground: string;
  hemiIntensity: number;
  envIntensity: number;
  exposure: number;
}

const RIG: Record<TimeOfDay, RigPreset> = {
  day: {
    sun: [-9, 18, 12],
    sunColor: "#fff2dd",
    sunIntensity: 2.7,
    fill: [9, 7.5, 12],
    fillColor: "#dbe9ff",
    fillIntensity: 0.5,
    sky: "#e9f0f1",
    ground: "#c0af99",
    hemiIntensity: 0.58,
    envIntensity: 0.48,
    exposure: 1.0,
  },
  dusk: {
    sun: [-13, 9, 6.5],
    sunColor: "#ffbd86",
    sunIntensity: 2.5,
    fill: [8, 7, 12],
    fillColor: "#d8dcff",
    fillIntensity: 0.36,
    sky: "#ffe0c4",
    ground: "#92847c",
    hemiIntensity: 0.46,
    envIntensity: 0.36,
    exposure: 1.02,
  },
  night: {
    sun: [-9, 15, 9],
    sunColor: "#a4b6ff",
    sunIntensity: 0.55,
    fill: [8, 6, 12],
    fillColor: "#8aa0c8",
    fillIntensity: 0.16,
    sky: "#34425d",
    ground: "#232829",
    hemiIntensity: 0.3,
    envIntensity: 0.16,
    exposure: 1.1,
  },
};

const SceneEnvironment = () => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.4;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  return null;
};

const SceneLights = () => {
  const time = useCity((s) => s.time);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const sun = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const current = useRef<RigPreset>({ ...RIG[time] });
  const sunColor = useRef(new THREE.Color(RIG[time].sunColor));
  const fillColor = useRef(new THREE.Color(RIG[time].fillColor));
  const skyColor = useRef(new THREE.Color(RIG[time].sky));
  const groundColor = useRef(new THREE.Color(RIG[time].ground));
  const envIntensity = useRef(RIG[time].envIntensity);
  const exposure = useRef(RIG[time].exposure);
  const shadowSize = useThree((s) => (s.size.width < 900 || s.size.height < 620 ? 1024 : 2048));

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const k = 1 - Math.exp(-2.2 * dt);
    const to = RIG[time];
    const rig = current.current;

    rig.sunIntensity += (to.sunIntensity - rig.sunIntensity) * k;
    rig.fillIntensity += (to.fillIntensity - rig.fillIntensity) * k;
    rig.hemiIntensity += (to.hemiIntensity - rig.hemiIntensity) * k;
    envIntensity.current += (to.envIntensity - envIntensity.current) * k;
    exposure.current += (to.exposure - exposure.current) * k;

    if (sun.current) {
      sun.current.position.lerp(new THREE.Vector3(...to.sun), k);
      sun.current.intensity = rig.sunIntensity;
      sunColor.current.lerp(new THREE.Color(to.sunColor), k);
      sun.current.color.copy(sunColor.current);
    }
    if (fill.current) {
      fill.current.position.lerp(new THREE.Vector3(...to.fill), k);
      fill.current.intensity = rig.fillIntensity;
      fillColor.current.lerp(new THREE.Color(to.fillColor), k);
      fill.current.color.copy(fillColor.current);
    }
    if (hemi.current) {
      hemi.current.intensity = rig.hemiIntensity;
      skyColor.current.lerp(new THREE.Color(to.sky), k);
      groundColor.current.lerp(new THREE.Color(to.ground), k);
      hemi.current.color.copy(skyColor.current);
      hemi.current.groundColor.copy(groundColor.current);
    }

    scene.environmentIntensity = envIntensity.current;
    gl.toneMappingExposure = exposure.current;
  });

  return (
    <>
      <directionalLight
        ref={sun}
        position={RIG[time].sun}
        color={RIG[time].sunColor}
        intensity={RIG[time].sunIntensity}
        castShadow
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-left={-19}
        shadow-camera-right={19}
        shadow-camera-top={19}
        shadow-camera-bottom={-19}
        shadow-camera-near={1}
        shadow-camera-far={80}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
      <directionalLight
        ref={fill}
        position={RIG[time].fill}
        color={RIG[time].fillColor}
        intensity={RIG[time].fillIntensity}
      />
      <hemisphereLight
        ref={hemi}
        color={RIG[time].sky}
        groundColor={RIG[time].ground}
        intensity={RIG[time].hemiIntensity}
      />
    </>
  );
};

type ControlsRef = React.ComponentRef<typeof OrbitControls>;

const CameraRig = ({ controls }: { controls: React.RefObject<ControlsRef | null> }) => {
  const view = useCity((s) => s.view);
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const defaultControls = useThree((s) => s.controls);
  const animating = useRef(false);
  const destPos = useRef(new THREE.Vector3());
  const destTarget = useRef(new THREE.Vector3());

  useEffect(() => {
    const def = VIEWS[view.target];
    const aspect = size.width / Math.max(1, size.height);
    const pull =
      view.target === "city"
        ? THREE.MathUtils.clamp(1.04 / Math.min(1, aspect / 1.1), 1, 1.4)
        : aspect < 0.95
          ? 1.2
          : 1.02;
    const target = new THREE.Vector3(...def.target);
    destTarget.current.copy(target);
    destPos.current
      .copy(target)
      .add(new THREE.Vector3(...DIRECTION).multiplyScalar(def.distance * pull));
    animating.current = true;
  }, [view, size.width, size.height]);

  useEffect(() => {
    const ctrl = defaultControls as ControlsRef | null;
    if (!ctrl) return;
    const cancel = () => {
      animating.current = false;
    };
    ctrl.addEventListener("start", cancel);
    return () => ctrl.removeEventListener("start", cancel);
  }, [defaultControls]);

  useFrame((_, delta) => {
    const ctrl = controls.current;
    if (!animating.current || !ctrl) return;
    const step = 1 - Math.exp(-2.8 * Math.min(delta, 0.06));
    camera.position.lerp(destPos.current, step);
    ctrl.target.lerp(destTarget.current, step);
    camera.lookAt(ctrl.target);
    if (
      camera.position.distanceTo(destPos.current) < 0.018 &&
      ctrl.target.distanceTo(destTarget.current) < 0.018
    ) {
      camera.position.copy(destPos.current);
      ctrl.target.copy(destTarget.current);
      ctrl.update();
      animating.current = false;
    }
  });

  useEffect(() => {
    const ctrl = controls.current;
    if (!ctrl) return;
    const def = VIEWS.city;
    ctrl.target.set(...def.target);
    camera.position
      .copy(new THREE.Vector3(...def.target))
      .add(new THREE.Vector3(...DIRECTION).multiplyScalar(def.distance));
    ctrl.update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
};

export const SceneCanvas = () => {
  const autoRotate = useCity((s) => s.autoRotate);
  const controls = useRef<ControlsRef | null>(null);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      camera={{ fov: CAMERA_FOV, near: 0.1, far: 220, position: [17, 17, 22] }}
      style={{ position: "absolute", inset: 0 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.shadowMap.type = THREE.PCFShadowMap;
      }}
    >
      <SceneEnvironment />
      <SceneLights />
      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping
        dampingFactor={0.07}
        rotateSpeed={0.65}
        zoomSpeed={0.8}
        panSpeed={0.8}
        minDistance={8}
        maxDistance={64}
        minPolarAngle={0.32}
        maxPolarAngle={Math.PI * 0.46}
        autoRotate={autoRotate}
        autoRotateSpeed={0.42}
      />
      <CameraRig controls={controls} />
      <Diorama />
    </Canvas>
  );
};
