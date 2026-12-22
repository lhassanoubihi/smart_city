/**
 * Static city model: districts, systems catalogue, moments, sensors and the
 * ML models that advise the control room. Everything is simulated locally —
 * the payloads mirror the MQTT/HTTPS contract of the IoT course.
 */

export type DistrictId =
  | "residential"
  | "industry"
  | "energy"
  | "agri"
  | "parking"
  | "environment"
  | "civic";

export type SystemId =
  | "home-lights"
  | "hvac"
  | "door"
  | "line"
  | "highbay"
  | "anomaly"
  | "solar"
  | "turbines"
  | "battery"
  | "irrigation"
  | "growlights"
  | "barrier"
  | "chargers"
  | "air"
  | "streetlights"
  | "shuttle"
  | "cctv"
  | "store"
  | "studio"
  | "health"
  | "school";

export type SystemKind =
  | "lights"
  | "hvac"
  | "lock"
  | "machine"
  | "ml"
  | "solar"
  | "turbine"
  | "battery"
  | "irrigation"
  | "gate"
  | "charger"
  | "sensor"
  | "transit"
  | "camera"
  | "store"
  | "studio"
  | "health"
  | "school";

export type TimeOfDay = "day" | "dusk" | "night";
export type PanelTab = "city" | "systems" | "energy" | "network";
export type SceneId = "dawn" | "rush" | "production" | "eco" | "nightwatch" | "custom";
export type PresetSceneId = Exclude<SceneId, "custom">;
export type ViewTarget = "city" | DistrictId;

export interface SystemState {
  on: boolean;
  level: number; // 0..1 — meaning depends on the kind
}

export interface SystemDef {
  id: SystemId;
  name: string;
  short: string;
  kind: SystemKind;
  district: DistrictId;
  icon: string; // lucide name, resolved in components/icons.tsx
  memory: number; // level restored when switched back on
}

export interface DistrictDef {
  id: DistrictId;
  name: string;
  note: string;
  icon: string;
  color: string;
}

export const DISTRICTS: DistrictDef[] = [
  {
    id: "residential",
    name: "Meadow Row",
    note: "Homes that learn the rhythm of the day.",
    icon: "house",
    color: "#3f644e",
  },
  {
    id: "industry",
    name: "Foundry Yards",
    note: "A factory that listens to its own machines.",
    icon: "factory",
    color: "#b07a58",
  },
  {
    id: "energy",
    name: "Solar Ridge",
    note: "Sun, wind and a battery that keeps the lights calm.",
    icon: "sun",
    color: "#d99a52",
  },
  {
    id: "agri",
    name: "Glass Fields",
    note: "Greenhouses watered by the forecast, not the clock.",
    icon: "sprout",
    color: "#7d9a6a",
  },
  {
    id: "parking",
    name: "Transit Court",
    note: "Shared cars, quietly charged overnight.",
    icon: "parking",
    color: "#8b93a1",
  },
  {
    id: "environment",
    name: "Air Garden",
    note: "The park that measures the sky it sits under.",
    icon: "wind",
    color: "#6f8f9b",
  },
  {
    id: "civic",
    name: "Civic Heart",
    note: "School, care, store, studio and the city's open control room.",
    icon: "landmark",
    color: "#5c6e5e",
  },
];

export const DISTRICT_BY_ID: Record<DistrictId, DistrictDef> = Object.fromEntries(
  DISTRICTS.map((d) => [d.id, d]),
) as Record<DistrictId, DistrictDef>;

export const SYSTEMS: SystemDef[] = [
  {
    id: "home-lights",
    name: "Home lighting",
    short: "Lights",
    kind: "lights",
    district: "residential",
    icon: "bullet",
    memory: 0.72,
  },
  {
    id: "hvac",
    name: "Home climate",
    short: "Climate",
    kind: "hvac",
    district: "residential",
    icon: "thermometer",
    memory: 0.5,
  },
  {
    id: "door",
    name: "Resident RFID door",
    short: "Door",
    kind: "lock",
    district: "residential",
    icon: "lock",
    memory: 0.5,
  },
  {
    id: "line",
    name: "Assembly line",
    short: "Line",
    kind: "machine",
    district: "industry",
    icon: "cog",
    memory: 0.68,
  },
  {
    id: "highbay",
    name: "Foundry high bay",
    short: "High bay",
    kind: "lights",
    district: "industry",
    icon: "lamp",
    memory: 0.85,
  },
  {
    id: "anomaly",
    name: "Vibration watchdog",
    short: "Watchdog",
    kind: "ml",
    district: "industry",
    icon: "waves",
    memory: 0.62,
  },
  {
    id: "solar",
    name: "Solar field",
    short: "Solar",
    kind: "solar",
    district: "energy",
    icon: "solar",
    memory: 0.6,
  },
  {
    id: "turbines",
    name: "Wind turbines",
    short: "Wind",
    kind: "turbine",
    district: "energy",
    icon: "wind",
    memory: 0.55,
  },
  {
    id: "battery",
    name: "Grid battery",
    short: "Battery",
    kind: "battery",
    district: "energy",
    icon: "battery",
    memory: 0.7,
  },
  {
    id: "irrigation",
    name: "Greenhouse irrigation",
    short: "Irrigation",
    kind: "irrigation",
    district: "agri",
    icon: "droplet",
    memory: 0.4,
  },
  {
    id: "growlights",
    name: "Grow lights",
    short: "Grow",
    kind: "lights",
    district: "agri",
    icon: "sun",
    memory: 0.55,
  },
  {
    id: "barrier",
    name: "Parking barrier",
    short: "Barrier",
    kind: "gate",
    district: "parking",
    icon: "gate",
    memory: 0.5,
  },
  {
    id: "chargers",
    name: "EV chargers",
    short: "Chargers",
    kind: "charger",
    district: "parking",
    icon: "plug",
    memory: 0.45,
  },
  {
    id: "air",
    name: "Air quality alarm",
    short: "Air alarm",
    kind: "sensor",
    district: "environment",
    icon: "gauge",
    memory: 0.5,
  },
  {
    id: "streetlights",
    name: "Street lighting",
    short: "Streets",
    kind: "lights",
    district: "environment",
    icon: "streetlamp",
    memory: 0.8,
  },
  {
    id: "shuttle",
    name: "Autonomous shuttle",
    short: "Shuttle",
    kind: "transit",
    district: "civic",
    icon: "bus",
    memory: 0.5,
  },
  {
    id: "cctv",
    name: "City CCTV",
    short: "CCTV",
    kind: "camera",
    district: "civic",
    icon: "camera",
    memory: 0.5,
  },
  {
    id: "store",
    name: "Smart Store checkout",
    short: "Store",
    kind: "store",
    district: "civic",
    icon: "building",
    memory: 0.6,
  },
  {
    id: "studio",
    name: "Smart Studio mode",
    short: "Studio",
    kind: "studio",
    district: "civic",
    icon: "cpu",
    memory: 0.5,
  },
  {
    id: "health",
    name: "Connected care room",
    short: "Care",
    kind: "health",
    district: "civic",
    icon: "shield",
    memory: 0.55,
  },
  {
    id: "school",
    name: "Smart School occupancy",
    short: "School",
    kind: "school",
    district: "civic",
    icon: "home",
    memory: 0.5,
  },
];

export const SYSTEM_BY_ID: Record<SystemId, SystemDef> = Object.fromEntries(
  SYSTEMS.map((s) => [s.id, s]),
) as Record<SystemId, SystemDef>;

export const SYSTEM_IDS = SYSTEMS.map((s) => s.id);

export const SYSTEMS_BY_DISTRICT = DISTRICTS.map((d) => ({
  district: d,
  systems: SYSTEMS.filter((s) => s.district === d.id),
}));

export const isLightKind = (kind: SystemKind): boolean => kind === "lights";

export const TIME_OPTIONS: { id: TimeOfDay; label: string; icon: string }[] = [
  { id: "day", label: "Day", icon: "sun" },
  { id: "dusk", label: "Dusk", icon: "sunset" },
  { id: "night", label: "Night", icon: "moon" },
];

export const WEATHER: Record<TimeOfDay, { label: string; greeting: string; temp: number }> = {
  day: { label: "Clear skies", greeting: "Good morning", temp: 24 },
  dusk: { label: "Golden hour", greeting: "Good evening", temp: 18 },
  night: { label: "Calm night", greeting: "Good night", temp: 13 },
};

/* ------------------------------------------------------------------ */
/* Moments: one snapshot of the whole city, sky included.              */
/* ------------------------------------------------------------------ */

export interface ScenePreset {
  id: PresetSceneId;
  name: string;
  note: string;
  time: TimeOfDay;
  target: number; // city climate target (°C)
  systems: Record<SystemId, SystemState>;
}

const s = (on: boolean, level: number): SystemState => ({ on, level });

const preset = (
  id: PresetSceneId,
  name: string,
  note: string,
  time: TimeOfDay,
  target: number,
  states: Partial<Record<SystemId, SystemState>>,
  fallback: (def: SystemDef) => SystemState,
): ScenePreset => {
  const systems = {} as Record<SystemId, SystemState>;
  for (const def of SYSTEMS) systems[def.id] = states[def.id] ?? fallback(def);
  return { id, name, note, time, target, systems };
};

const always = (def: SystemDef): SystemState => ({ on: true, level: def.memory });

export const SCENES: ScenePreset[] = [
  preset(
    "dawn",
    "Dawn shift",
    "The city wakes up slowly: doors unlocked, streets still warm, greenhouse already drinking.",
    "day",
    21,
    {
      "home-lights": s(true, 0.32),
      hvac: s(true, 0.4),
      door: s(false, 0.5),
      line: s(true, 0.28),
      highbay: s(false, 0.5),
      anomaly: s(true, 0.62),
      solar: s(true, 0.42),
      turbines: s(true, 0.38),
      battery: s(true, 0.55),
      irrigation: s(true, 0.5),
      growlights: s(true, 0.35),
      barrier: s(true, 0.5),
      chargers: s(true, 0.3),
      air: s(true, 0.5),
      streetlights: s(false, 0.3),
      shuttle: s(true, 0.5),
      cctv: s(false, 0.5),
    },
    always,
  ),
  preset(
    "rush",
    "Rush hour",
    "Every door, charger and pendulum is busy — and the grid still keeps its head.",
    "dusk",
    22,
    {
      "home-lights": s(true, 0.82),
      hvac: s(true, 0.5),
      door: s(false, 0.5),
      line: s(true, 0.74),
      highbay: s(true, 0.9),
      anomaly: s(true, 0.7),
      solar: s(true, 0.3),
      turbines: s(true, 0.52),
      battery: s(true, 0.55),
      irrigation: s(false, 0.4),
      growlights: s(true, 0.6),
      barrier: s(false, 0.5),
      chargers: s(true, 0.85),
      air: s(true, 0.5),
      streetlights: s(true, 0.7),
      shuttle: s(true, 0.5),
      cctv: s(true, 0.5),
    },
    always,
  ),
  preset(
    "production",
    "Production peak",
    "Foundry at full tilt, battery covering the spike, watchdog watching every spindle.",
    "day",
    23,
    {
      "home-lights": s(false, 0.35),
      hvac: s(true, 0.5),
      door: s(true, 0.5),
      line: s(true, 1),
      highbay: s(true, 1),
      anomaly: s(true, 0.82),
      solar: s(true, 0.92),
      turbines: s(true, 0.78),
      battery: s(true, 0.85),
      irrigation: s(false, 0.4),
      growlights: s(false, 0.55),
      barrier: s(true, 0.5),
      chargers: s(true, 0.65),
      air: s(true, 0.5),
      streetlights: s(false, 0.6),
      shuttle: s(true, 0.5),
      cctv: s(true, 0.5),
    },
    always,
  ),
  preset(
    "eco",
    "Eco balance",
    "Nothing runs for the sake of running. Sun leads, the battery steps in, the city leans out.",
    "day",
    25,
    {
      "home-lights": s(false, 0.25),
      hvac: s(true, 0.3),
      door: s(true, 0.5),
      line: s(true, 0.46),
      highbay: s(false, 0.3),
      anomaly: s(true, 0.55),
      solar: s(true, 1),
      turbines: s(true, 0.7),
      battery: s(false, 0.4),
      irrigation: s(true, 0.22),
      growlights: s(false, 0.2),
      barrier: s(true, 0.5),
      chargers: s(true, 0.18),
      air: s(false, 0.5),
      streetlights: s(false, 0.2),
      shuttle: s(true, 0.5),
      cctv: s(true, 0.5),
    },
    always,
  ),
  preset(
    "nightwatch",
    "Night watch",
    "Low light, armed cameras, grow lights breathing over the seedlings.",
    "night",
    19,
    {
      "home-lights": s(true, 0.18),
      hvac: s(true, 0.2),
      door: s(true, 0.5),
      line: s(false, 0.2),
      highbay: s(false, 0.2),
      anomaly: s(true, 0.45),
      solar: s(false, 0.4),
      turbines: s(true, 0.28),
      battery: s(true, 0.5),
      irrigation: s(false, 0.3),
      growlights: s(true, 0.62),
      barrier: s(true, 0.5),
      chargers: s(true, 0.4),
      air: s(true, 0.5),
      streetlights: s(true, 0.88),
      shuttle: s(false, 0.5),
      cctv: s(true, 0.5),
    },
    always,
  ),
];

export const SCENE_BY_ID: Record<PresetSceneId, ScenePreset> = Object.fromEntries(
  SCENES.map((sc) => [sc.id, sc]),
) as Record<PresetSceneId, ScenePreset>;

/* ------------------------------------------------------------------ */
/* Sensors, badges, topics and models                                  */
/* ------------------------------------------------------------------ */

export interface SensorDef {
  id: string;
  name: string;
  hardware: string;
  unit: string;
  district: DistrictId;
  base: number;
  jitter: number;
  digits: number;
}

export const SENSORS: SensorDef[] = [
  { id: "air-temp", name: "Air temperature", hardware: "DHT22", unit: "°C", district: "environment", base: 21.4, jitter: 0.3, digits: 1 },
  { id: "air-rh", name: "Humidity", hardware: "DHT22", unit: "%", district: "environment", base: 46, jitter: 1.2, digits: 0 },
  { id: "pm25", name: "Particulates", hardware: "PM sensor", unit: "µg/m³", district: "environment", base: 11.8, jitter: 1.4, digits: 1 },
  { id: "wind", name: "Wind speed", hardware: "Anemometer", unit: "km/h", district: "energy", base: 14.2, jitter: 1.8, digits: 1 },
  { id: "pressure", name: "Pressure", hardware: "BMP180", unit: "hPa", district: "environment", base: 1014, jitter: 0.8, digits: 0 },
  { id: "soil", name: "Soil moisture", hardware: "Capacitive", unit: "%", district: "agri", base: 38, jitter: 1.5, digits: 0 },
  { id: "tank", name: "Tank level", hardware: "HC-SR04", unit: "cm", district: "agri", base: 62, jitter: 1.1, digits: 0 },
  { id: "vibration", name: "Spindle vibration", hardware: "MPU6050", unit: "mg", district: "industry", base: 128, jitter: 9, digits: 0 },
  { id: "motor-temp", name: "Motor temperature", hardware: "DS18B20", unit: "°C", district: "industry", base: 44.6, jitter: 0.7, digits: 1 },
  { id: "current", name: "Grid current", hardware: "ACS712", unit: "A", district: "energy", base: 18.4, jitter: 1.2, digits: 1 },
  { id: "presence", name: "PIR presence", hardware: "HC-SR501", unit: "events", district: "residential", base: 3, jitter: 2, digits: 0 },
  { id: "gas", name: "Air index", hardware: "MQ-2", unit: "index", district: "residential", base: 214, jitter: 18, digits: 0 },
  { id: "slots", name: "Free bays", hardware: "IR pairs", unit: "bays", district: "parking", base: 6, jitter: 1, digits: 0 },
  { id: "lux", name: "Daylight", hardware: "LDR", unit: "lux", district: "civic", base: 640, jitter: 40, digits: 0 },
  { id: "co2", name: "CO₂ indicator", hardware: "CO₂ sensor", unit: "ppm", district: "civic", base: 620, jitter: 45, digits: 0 },
  { id: "noise", name: "Noise level", hardware: "Sound sensor", unit: "dB", district: "civic", base: 48, jitter: 5, digits: 0 },
  { id: "queue", name: "Store queue", hardware: "IR pairs", unit: "orders", district: "civic", base: 7, jitter: 2, digits: 0 },
  { id: "occupancy", name: "Room occupancy", hardware: "PIR + counter", unit: "people", district: "civic", base: 24, jitter: 5, digits: 0 },
];

export interface BadgeDef {
  uid: string;
  holder: string;
  role: string;
  scope: string;
}

export const BADGES: BadgeDef[] = [
  { uid: "04A2·F1", holder: "Amina R.", role: "Resident", scope: "Meadow Row door" },
  { uid: "1C77·B0", holder: "Youssef T.", role: "Operator", scope: "Foundry gate" },
  { uid: "9E03·C4", holder: "Salma K.", role: "Agronomist", scope: "Glass Fields" },
  { uid: "7B18·A6", holder: "Guest · Lina", role: "Guest", scope: "Meadow Row door" },
  { uid: "5F64·D2", holder: "Maintenance", role: "Technician", scope: "Solar Ridge" },
  { uid: "3A90·E1", holder: "Unknown badge", role: "Unregistered", scope: "Transit Court" },
];

export const MQTT_TOPICS = [
  { topic: "telemetry", rate: 42, note: "sensor JSON, 5 s cadence" },
  { topic: "status", rate: 12, note: "online / last-will" },
  { topic: "commands", rate: 6, note: "authorised, ACK required" },
  { topic: "ack", rate: 6, note: "command receipts" },
  { topic: "alerts", rate: 2, note: "threshold + anomaly" },
  { topic: "rfid", rate: 1, note: "badge events" },
  { topic: "predictions", rate: 4, note: "model version + score" },
] as const;

export interface ModelDef {
  id: string;
  district: DistrictId;
  task: string;
  target: string;
  model: string;
  baseline: string;
  metric: string;
  value: number;
  unit: string;
}

export const MODELS: ModelDef[] = [
  {
    id: "occupancy",
    district: "residential",
    task: "Classification",
    target: "Occupancy in 15 min",
    model: "Random Forest",
    baseline: "Logistic regression",
    metric: "F1",
    value: 0.89,
    unit: "",
  },
  {
    id: "soil",
    district: "agri",
    task: "Regression",
    target: "Soil moisture in 30 min",
    model: "RF Regressor",
    baseline: "Persistence",
    metric: "MAE",
    value: 2.4,
    unit: "%",
  },
  {
    id: "fan",
    district: "industry",
    task: "Anomaly",
    target: "Atypical spindle behaviour",
    model: "Isolation Forest",
    baseline: "Fixed thresholds",
    metric: "F1",
    value: 0.86,
    unit: "",
  },
  {
    id: "load",
    district: "energy",
    task: "Regression",
    target: "City load in 15 min",
    model: "Gradient boosting",
    baseline: "Persistence",
    metric: "MAE",
    value: 38,
    unit: " kW",
  },
  {
    id: "store-queue",
    district: "civic",
    task: "Regression",
    target: "Store queue in 30 min",
    model: "Random Forest Regressor",
    baseline: "Persistence",
    metric: "MAE",
    value: 1.8,
    unit: " orders",
  },
  {
    id: "studio-mode",
    district: "civic",
    task: "Classification",
    target: "Studio activity mode",
    model: "Random Forest",
    baseline: "Decision tree",
    metric: "F1 macro",
    value: 0.84,
    unit: "",
  },
  {
    id: "care-comfort",
    district: "civic",
    task: "Anomaly",
    target: "Care-room comfort anomaly",
    model: "Isolation Forest",
    baseline: "Fixed thresholds",
    metric: "F1",
    value: 0.82,
    unit: "",
  },
  {
    id: "school-occupancy",
    district: "civic",
    task: "Classification",
    target: "Room occupancy in 15 min",
    model: "Decision Tree",
    baseline: "Logistic regression",
    metric: "F1",
    value: 0.87,
    unit: "",
  },
  {
    id: "weather-temp",
    district: "environment",
    task: "Regression",
    target: "Temperature in 1 h",
    model: "Random Forest Regressor",
    baseline: "Persistence",
    metric: "MAE",
    value: 0.7,
    unit: " °C",
  },
];

export const LIGHT_WATTS: Record<string, number> = {
  "home-lights": 1.4,
  highbay: 6.2,
  growlights: 3.4,
  streetlights: 4.8,
};
