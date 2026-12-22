import type { DistrictId, SystemId, ViewTarget } from "../data";

/** ~1 unit = 1 metre at house scale; the city is compressed for readability. */
export const PLATFORM = { w: 28, d: 19, h: 0.66 };
export const GROUND_Y = 0.3; // top of the plinth
export const ROAD_Y = GROUND_Y + 0.012;
export const PLAZA_Y = GROUND_Y + 0.03;
export const CAMERA_FOV = 31;

/** Normalised viewing direction (azimuth ≈ 38°, elevation ≈ 30°). */
export const DIRECTION: [number, number, number] = [0.5329, 0.5, 0.6823];

export const ROADS = {
  avenueZ: 0.55,
  avenueWidth: 2.7,
  crossX: -1.35,
  crossWidth: 2.7,
  ring: { x: -1.35, z: 0.55, radius: 3.1 },
};

export interface ViewDef {
  target: [number, number, number];
  distance: number;
}

export const VIEWS: Record<ViewTarget, ViewDef> = {
  city: { target: [0.2, 1.1, 0.4], distance: 42 },
  residential: { target: [-8.1, 1.3, -5.1], distance: 16.5 },
  industry: { target: [9.2, 1.9, -5.1], distance: 18 },
  energy: { target: [9.5, 1.9, 5.3], distance: 18.5 },
  agri: { target: [-8.4, 1.1, 5.3], distance: 16 },
  parking: { target: [2.4, 0.9, 5.7], distance: 14 },
  environment: { target: [6.2, 1.3, 5.4], distance: 12.5 },
  civic: { target: [2.1, 2.1, -5.2], distance: 16.5 },
};

/** Anchor of every equipment pin, in world units. */
export const HOTSPOTS: Record<SystemId, [number, number, number]> = {
  "home-lights": [-9.35, 2.35, -5.2],
  hvac: [-6.95, 2.1, -6.9],
  door: [-11.3, 1.45, -3.6],
  line: [9.0, 1.75, -4.6],
  highbay: [10.7, 3.15, -6.2],
  anomaly: [8.05, 1.3, -3.15],
  solar: [9.6, 1.15, 4.5],
  turbines: [11.9, 6.3, 6.6],
  battery: [12.2, 1.45, 5.5],
  irrigation: [-9.8, 1.7, 6.4],
  growlights: [-6.1, 2.1, 6.4],
  barrier: [0.8, 1.55, 2.75],
  chargers: [0.9, 1.35, 5.1],
  air: [5.55, 1.9, 6.6],
  streetlights: [3.4, 2.7, -0.98],
  shuttle: [2.55, 1.15, -1.55],
  cctv: [4.75, 3.2, -6.0],
  store: [0.3, 1.45, -4.6],
  studio: [2.8, 1.55, -4.8],
  health: [4.55, 1.45, -4.5],
  school: [4.6, 1.65, -7.6],
};

export const DISTRICT_CENTERS: Record<DistrictId, [number, number, number]> = {
  residential: [-8.1, 0.6, -5.1],
  industry: [9.2, 0.6, -5.1],
  energy: [9.5, 0.6, 5.3],
  agri: [-8.4, 0.6, 5.3],
  parking: [2.4, 0.6, 5.7],
  environment: [6.2, 0.6, 5.4],
  civic: [2.1, 0.6, -5.2],
};
