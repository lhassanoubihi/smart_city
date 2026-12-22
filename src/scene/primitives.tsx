import { RoundedBox } from "@react-three/drei";
import type { ThreeElements } from "@react-three/fiber";
import type * as THREE from "three";
import type { ReactNode } from "react";

type MeshProps = ThreeElements["mesh"];

export interface SolidProps extends Omit<MeshProps, "children" | "args" | "ref"> {
  color?: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  transparent?: boolean;
  flatShading?: boolean;
  map?: THREE.Texture | null;
  noShadow?: boolean;
}

const material = (p: SolidProps) => (
  <meshStandardMaterial
    color={p.color ?? "#ffffff"}
    roughness={p.roughness ?? 0.82}
    metalness={p.metalness ?? 0}
    emissive={p.emissive ?? "#000000"}
    emissiveIntensity={p.emissiveIntensity ?? 0}
    opacity={p.opacity ?? 1}
    transparent={p.transparent ?? (p.opacity !== undefined && p.opacity < 1)}
    flatShading={p.flatShading ?? false}
    map={p.map ?? null}
    toneMapped
  />
);

const shadowFlags = (p: SolidProps) =>
  p.noShadow ? { castShadow: false, receiveShadow: false } : { castShadow: true, receiveShadow: true };

/** Keep material-only props off THREE.Mesh; R3F otherwise tries to assign them
 * to the Object3D and emits console warnings (or fails on newer three versions). */
const splitProps = (p: SolidProps): { meshProps: Omit<SolidProps, "color" | "roughness" | "metalness" | "emissive" | "emissiveIntensity" | "opacity" | "transparent" | "flatShading" | "map" | "noShadow">; materialProps: SolidProps } => {
  const {
    color: _color,
    roughness: _roughness,
    metalness: _metalness,
    emissive: _emissive,
    emissiveIntensity: _emissiveIntensity,
    opacity: _opacity,
    transparent: _transparent,
    flatShading: _flatShading,
    map: _map,
    noShadow: _noShadow,
    ...meshProps
  } = p;
  return { meshProps, materialProps: p };
};

/* ---------------------------------------------------------------- */

export const Slab = ({ size, ...rest }: SolidProps & { size: [number, number, number] }) => {
  const { meshProps } = splitProps(rest);
  return (
    <mesh {...meshProps} {...shadowFlags(rest)}>
      <boxGeometry args={size} />
      {material(rest)}
    </mesh>
  );
};

export const RSlab = ({ size, radius = 0.06, ...rest }: SolidProps & { size: [number, number, number]; radius?: number }) => {
  const r = Math.min(radius, Math.min(size[0], size[1], size[2]) / 2 - 0.001);
  const { meshProps } = splitProps(rest);
  return (
    <RoundedBox args={size} radius={Math.max(0.001, r)} smoothness={3} {...meshProps} {...shadowFlags(rest)}>
      {material(rest)}
    </RoundedBox>
  );
};

export const Bar = ({
  radius = 0.1,
  height = 1,
  radialSegments = 14,
  ...rest
}: SolidProps & { radius?: number; height?: number; radialSegments?: number }) => {
  const { meshProps } = splitProps(rest);
  return (
    <mesh {...meshProps} {...shadowFlags(rest)}>
      <cylinderGeometry args={[radius, radius, height, radialSegments]} />
      {material(rest)}
    </mesh>
  );
};

export const TaperedBar = ({
  bottom = 0.1,
  top = 0.06,
  height = 1,
  radialSegments = 12,
  ...rest
}: SolidProps & { bottom?: number; top?: number; height?: number; radialSegments?: number }) => {
  const { meshProps } = splitProps(rest);
  return (
    <mesh {...meshProps} {...shadowFlags(rest)}>
      <cylinderGeometry args={[top, bottom, height, radialSegments]} />
      {material(rest)}
    </mesh>
  );
};

export const Ball = ({
  radius = 0.2,
  segments = 16,
  ...rest
}: SolidProps & { radius?: number; segments?: number }) => {
  const { meshProps } = splitProps(rest);
  return (
    <mesh {...meshProps} {...shadowFlags(rest)}>
      <sphereGeometry args={[radius, segments, Math.max(8, segments / 2)]} />
      {material(rest)}
    </mesh>
  );
};

export const Cone = ({
  radius = 0.2,
  height = 0.4,
  segments = 14,
  ...rest
}: SolidProps & { radius?: number; height?: number; segments?: number }) => {
  const { meshProps } = splitProps(rest);
  return (
    <mesh {...meshProps} {...shadowFlags(rest)}>
      <coneGeometry args={[radius, height, segments]} />
      {material(rest)}
    </mesh>
  );
};

export const Torus = ({
  radius = 0.3,
  tube = 0.05,
  segments = 20,
  ...rest
}: SolidProps & { radius?: number; tube?: number; segments?: number }) => {
  const { meshProps } = splitProps(rest);
  return (
    <mesh {...meshProps} {...shadowFlags(rest)}>
      <torusGeometry args={[radius, tube, 10, segments]} />
      {material(rest)}
    </mesh>
  );
};

export const Panel = ({ size, ...rest }: SolidProps & { size: [number, number] }) => {
  const { meshProps } = splitProps(rest);
  return (
    <mesh {...meshProps} rotation={meshProps.rotation ?? [-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={size} />
      {material(rest)}
    </mesh>
  );
};

/* Small wrapper when a custom material/children are needed. */
export const Mat = ({
  color = "#ffffff",
  roughness = 0.8,
  metalness = 0,
  emissive,
  emissiveIntensity = 0,
  opacity = 1,
  transparent,
  map,
  flatShading,
  side,
}: {
  color?: string;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  transparent?: boolean;
  map?: THREE.Texture | null;
  flatShading?: boolean;
  side?: THREE.Side;
}): ReactNode => (
  <meshStandardMaterial
    color={color}
    roughness={roughness}
    metalness={metalness}
    emissive={emissive}
    emissiveIntensity={emissiveIntensity}
    opacity={opacity}
    transparent={transparent ?? opacity < 1}
    map={map ?? null}
    flatShading={flatShading}
    side={side}
  />
);
