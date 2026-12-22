import { create } from "zustand";
import {
  BADGES,
  DISTRICTS,
  SCENE_BY_ID,
  SENSORS,
  SYSTEM_BY_ID,
  SYSTEMS,
  type DistrictId,
  type PanelTab,
  type PresetSceneId,
  type SceneId,
  type SystemId,
  type SystemState,
  type TimeOfDay,
  type ViewTarget,
} from "./data";

export interface CityAlert {
  id: number;
  at: number;
  district: DistrictId;
  severity: "info" | "warn" | "critical";
  text: string;
}

export interface FeedItem {
  id: number;
  topic: string;
  payload: string;
  direction: "up" | "down";
}

export interface BadgeEvent {
  id: number;
  at: number;
  uid: string;
  holder: string;
  role: string;
  scope: string;
  allowed: boolean;
}

interface Climate {
  target: number;
  outdoor: number;
  humidity: number;
  aqi: number;
}

export interface CityState {
  systems: Record<SystemId, SystemState>;
  climate: Climate;
  scene: SceneId;
  time: TimeOfDay;
  selected: SystemId | null;
  tab: PanelTab;
  view: { target: ViewTarget; nonce: number };
  autoRotate: boolean;
  showPins: boolean;
  readings: Record<string, number>;
  alerts: CityAlert[];
  feed: FeedItem[];
  badges: BadgeEvent[];
  ticks: number;

  toggleSystem: (id: SystemId) => void;
  setLevel: (id: SystemId, value: number) => void;
  setTarget: (value: number) => void;
  applyScene: (id: PresetSceneId) => void;
  setTime: (time: TimeOfDay) => void;
  selectSystem: (id: SystemId | null) => void;
  setTab: (tab: PanelTab) => void;
  focusDistrict: (target: ViewTarget) => void;
  toggleAutoRotate: () => void;
  togglePins: () => void;
  tick: () => void;
}

/* deterministic pseudo-random so the demo never jumps around */
let seed = 20260417;
const rnd = (): number => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

const initialSystems = (): Record<SystemId, SystemState> => {
  const preset = SCENE_BY_ID.rush;
  const out = {} as Record<SystemId, SystemState>;
  for (const def of SYSTEMS) out[def.id] = { ...preset.systems[def.id] };
  return out;
};

const initialReadings = (): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const sn of SENSORS) {
    out[sn.id] = Number((sn.base + (rnd() - 0.5) * sn.jitter).toFixed(sn.digits));
  }
  return out;
};

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

const topicPayload = (topic: string, state: CityState): string => {
  const first = state.readings["air-temp"]?.toFixed(1) ?? "21.0";
  switch (topic) {
    case "telemetry":
      return `{"site":"meadow-row","t":${first},"lux":${Math.round(state.readings["lux"] ?? 0)}}`;
    case "status":
      return `{"node":"esp32-${6 + Math.floor(rnd() * 9)}","online":true,"rssi":-${54 + Math.floor(rnd() * 18)}}`;
    case "commands":
      return `{"cmd":"set_level","target":"${SYSTEMS[Math.floor(rnd() * SYSTEMS.length)].id}","qos":1}`;
    case "ack":
      return `{"cmd":"ok","latency_ms":${18 + Math.floor(rnd() * 40)}}`;
    case "alerts":
      return `{"rule":"${["vibration>p95", "aqi>threshold", "tank<15%", "gas-index"][Math.floor(rnd() * 4)]}","state":"raised"}`;
    case "rfid":
      return `{"uid":"${BADGES[Math.floor(rnd() * BADGES.length)].uid}","role":"resident"}`;
    default:
      return `{"model":"${["occupancy", "soil", "fan", "load"][Math.floor(rnd() * 4)]}","score":${(0.6 + rnd() * 0.35).toFixed(2)}}`;
  }
};

const initialFeed = (): FeedItem[] => {
  const topics = ["telemetry", "status", "predictions", "ack", "alerts", "rfid"];
  const base = [] as FeedItem[];
  for (let i = 0; i < 7; i += 1) {
    const topic = topics[i % topics.length];
    base.push({
      id: i,
      topic,
      payload:
        topic === "telemetry"
          ? `{"site":"glass-fields","soil":${(34 + rnd() * 6).toFixed(0)}}`
          : topic === "predictions"
            ? `{"model":"load","h":15,"kw":${(410 + rnd() * 40).toFixed(0)}}`
            : topicPayload(topic, { readings: {}, systems: {} } as unknown as CityState),
      direction: topic === "commands" || topic === "ack" ? "down" : "up",
    });
  }
  return base.reverse();
};

const initialAlerts = (): CityAlert[] => [
  {
    id: 1,
    at: Date.now() - 1000 * 60 * 4,
    district: "industry",
    severity: "warn",
    text: "Spindle vibration above p95 on press 3 — watchdog watching.",
  },
  {
    id: 2,
    at: Date.now() - 1000 * 60 * 11,
    district: "agri",
    severity: "info",
    text: "Tank at 62% — irrigation plan accepted for 6 minutes.",
  },
  {
    id: 3,
    at: Date.now() - 1000 * 60 * 26,
    district: "parking",
    severity: "info",
    text: "Badge 3A90·E1 refused at Transit Court barrier.",
  },
];

const initialBadges = (): BadgeEvent[] => [
  { id: 1, at: Date.now() - 1000 * 70, uid: "04A2·F1", holder: "Amina R.", role: "Resident", scope: "Meadow Row door", allowed: true },
  { id: 2, at: Date.now() - 1000 * 240, uid: "1C77·B0", holder: "Youssef T.", role: "Operator", scope: "Foundry gate", allowed: true },
  { id: 3, at: Date.now() - 1000 * 420, uid: "3A90·E1", holder: "Unknown badge", role: "Unregistered", scope: "Transit Court", allowed: false },
  { id: 4, at: Date.now() - 1000 * 610, uid: "5F64·D2", holder: "Maintenance", role: "Technician", scope: "Solar Ridge", allowed: true },
];

export const useCity = create<CityState>((set, get) => ({
  systems: initialSystems(),
  climate: { target: 22, outdoor: 24.6, humidity: 46, aqi: 32 },
  scene: "rush",
  time: "dusk",
  selected: null,
  tab: "city",
  view: { target: "city", nonce: 0 },
  autoRotate: false,
  showPins: true,
  readings: initialReadings(),
  alerts: initialAlerts(),
  feed: initialFeed(),
  badges: initialBadges(),
  ticks: 0,

  toggleSystem: (id) => {
    const state = get();
    const current = state.systems[id];
    const def = SYSTEM_BY_ID[id];
    const next: SystemState =
      current.on || current.level > 0.02
        ? { on: !current.on, level: current.level }
        : { on: true, level: def.memory };
    set({
      systems: { ...state.systems, [id]: next },
      scene: "custom",
    });
  },

  setLevel: (id, value) => {
    const state = get();
    const level = clamp01(Number(value.toFixed(3)));
    set({
      systems: {
        ...state.systems,
        [id]: { on: level > 0.02, level },
      },
      scene: "custom",
    });
  },

  setTarget: (value) => {
    const state = get();
    const target = Math.min(28, Math.max(16, Math.round(value * 2) / 2));
    set({ climate: { ...state.climate, target }, scene: "custom" });
  },

  applyScene: (id) => {
    const preset = SCENE_BY_ID[id];
    const state = get();
    const systems = {} as Record<SystemId, SystemState>;
    for (const def of SYSTEMS) systems[def.id] = { ...preset.systems[def.id] };
    set({
      systems,
      time: preset.time,
      scene: id,
      climate: { ...state.climate, target: preset.target },
    });
  },

  setTime: (time) => set({ time, scene: "custom" }),

  selectSystem: (id) =>
    set((state) => ({
      selected: id,
      tab: id ? "systems" : state.tab,
    })),

  setTab: (tab) => set({ tab }),

  focusDistrict: (target) =>
    set((state) => ({ view: { target, nonce: state.view.nonce + 1 } })),

  toggleAutoRotate: () => set((state) => ({ autoRotate: !state.autoRotate })),
  togglePins: () => set((state) => ({ showPins: !state.showPins })),

  tick: () => {
    const state = get();
    const ambient = state.time === "day" ? 25.4 : state.time === "dusk" ? 21.6 : 17.2;
    const gap = ambient - state.climate.outdoor;
    const step = Math.min(Math.abs(gap), 0.05) * Math.sign(gap);
    const outdoor = Number((state.climate.outdoor + (Math.abs(gap) < 0.05 ? 0 : step)).toFixed(2));
    const humidity = Math.round(
      Math.min(88, Math.max(28, state.climate.humidity + (state.time === "night" ? 1 : state.time === "day" ? -1 : 0) + (rnd() - 0.5))),
    );
    const aqi = Math.round(
      Math.min(120, Math.max(12, state.climate.aqi + (rnd() - 0.47) * 3 + (state.systems.line.on ? state.systems.line.level * 1.6 : -0.8))),
    );

    const readings: Record<string, number> = { ...state.readings };
    for (const sn of SENSORS) {
      const drift = (rnd() - 0.5) * sn.jitter;
      const bias =
        sn.id === "air-temp"
          ? (outdoor - sn.base) * 0.9
          : sn.id === "vibration"
            ? state.systems.line.level * 70 - 40
            : sn.id === "current"
              ? (state.systems.line.level * 8 + Number(state.systems.chargers.on) * 4) - 4
              : sn.id === "lux"
                ? state.time === "day" ? 240 : state.time === "dusk" ? -160 : -560
                : 0;
      const next = (state.readings[sn.id] ?? sn.base) * 0.72 + (sn.base + bias + drift) * 0.28;
      readings[sn.id] = Number(next.toFixed(sn.digits));
    }

    const topics = ["telemetry", "status", "predictions", "ack", "alerts", "rfid", "commands"];
    const topic = topics[Math.floor(rnd() * topics.length)];
    const feedItem: FeedItem = {
      id: Math.max(0, ...state.feed.map((item) => item.id)) + 1,
      topic,
      payload: topicPayload(topic, { ...state, readings }),
      direction: topic === "commands" || topic === "ack" ? "down" : "up",
    };
    const feed = [...state.feed, feedItem].slice(-14);

    let badges = state.badges;
    if (state.ticks % 3 === 0) {
      const badge = BADGES[Math.floor(rnd() * BADGES.length)];
      const allowed = badge.role !== "Unregistered";
      badges = [
        {
          id: Math.max(0, ...state.badges.map((item) => item.id)) + 1,
          at: Date.now(),
          uid: badge.uid,
          holder: badge.holder,
          role: badge.role,
          scope: badge.scope,
          allowed,
        },
        ...state.badges,
      ].slice(0, 6);
    }

    let alerts = state.alerts;
    if (state.ticks % 7 === 0 && alerts.length < 6) {
      const candidates: CityAlert[] = [];
      if (readings.vibration > 190 && state.systems.anomaly.on) {
        candidates.push({
          id: Date.now(),
          at: Date.now(),
          district: "industry",
          severity: "critical",
          text: `Vibration at ${Math.round(readings.vibration)} mg — watchdog score ${(0.55 + state.systems.anomaly.level * 0.4).toFixed(2)}.`,
        });
      }
      if (aqi > 62) {
        candidates.push({
          id: Date.now(),
          at: Date.now(),
          district: "environment",
          severity: "warn",
          text: `Air garden AQI at ${aqi} — alarm ${state.systems.air.on ? "armed" : "muted"}.`,
        });
      }
      if (readings.soil < 33 && !state.systems.irrigation.on) {
        candidates.push({
          id: Date.now() + 1,
          at: Date.now(),
          district: "agri",
          severity: "warn",
          text: `Soil at ${Math.round(readings.soil)}% and no watering plan — forecast suggests 4 min.`,
        });
      }
      if (candidates.length) alerts = [candidates[0], ...alerts].slice(0, 6);
    }

    set({
      climate: { ...state.climate, outdoor, humidity, aqi },
      readings,
      feed,
      badges,
      alerts,
      ticks: state.ticks + 1,
    });
  },
}));

/* ------------------------------------------------------------------ */
/* Derivations                                                         */
/* ------------------------------------------------------------------ */

export const systemIsOn = (state: CityState, id: SystemId): boolean => state.systems[id].on;

export const activeSystemCount = (state: CityState): number =>
  SYSTEMS.filter((def) => state.systems[def.id].on).length;

export const districtCounts = (
  state: CityState,
  district: DistrictId,
): { total: number; on: number } => {
  const list = SYSTEMS.filter((def) => def.district === district);
  return { total: list.length, on: list.filter((def) => state.systems[def.id].on).length };
};

const pct = (v: number): string => `${Math.round(v * 100)}%`;

export const systemStatus = (state: CityState, id: SystemId): string => {
  const def = SYSTEM_BY_ID[id];
  const st = state.systems[id];
  const level = st.level;

  switch (def.kind) {
    case "lights":
      return st.on ? `On · ${pct(level)}` : "Off";
    case "hvac": {
      if (!st.on) return "Resting";
      const gap = state.climate.outdoor - state.climate.target;
      const mode = gap > 1.2 ? "Cooling" : gap < -1.2 ? "Heating" : "Holding";
      return `${mode} · ${state.climate.target.toFixed(1)}°`;
    }
    case "lock":
      return st.on ? "Locked" : "Unlocked";
    case "machine":
      return st.on ? `Running · ${pct(level)}` : "Idle";
    case "ml":
      return st.on ? `Watching · ${level.toFixed(2)}` : "Paused";
    case "solar":
      return st.on ? `Tracking · ${Math.round(12 + level * 42)}°` : "Parked";
    case "turbine":
      return st.on ? `Spinning · ${pct(level)}` : "Furled";
    case "battery":
      return st.on ? `Supplying · ${pct(level)}` : `Charging · ${pct(1 - level)}`;
    case "irrigation": {
      const minutes = 1 + Math.round(level * 14);
      return st.on ? `Watering · ${minutes} min` : "Idle";
    }
    case "gate":
      return st.on ? "Raised · open" : "Lowered · closed";
    case "charger":
      return st.on ? `Charging · ${(7 + level * 15).toFixed(1)} kW` : "Standby";
    case "sensor":
      return st.on ? `Armed · AQI ${state.climate.aqi}` : "Muted";
    case "transit":
      return st.on ? "In service · loop C" : "Docked";
    case "camera":
      return st.on ? "Armed · 6 streams" : "Disarmed";
    case "store":
      return st.on ? `Open · ${Math.round(state.readings.queue ?? 0)} in queue` : "Closed";
    case "studio":
      return st.on ? `Mode · ${st.level > 0.66 ? "Recording" : st.level > 0.33 ? "Presentation" : "Standby"}` : "Standby";
    case "health":
      return st.on ? `Monitoring · CO₂ ${Math.round(state.readings.co2 ?? 0)} ppm` : "Paused";
    case "school":
      return st.on ? `Occupancy · ${Math.round(state.readings.occupancy ?? 0)} people` : "Paused";
    default:
      return st.on ? "On" : "Off";
  }
};

export const sceneName = (id: SceneId): string =>
  id === "custom" ? "Your mix" : SCENE_BY_ID[id].name;

export const districtIsFocused = (state: CityState, district: DistrictId): boolean =>
  state.view.target === district;

export const districtList = DISTRICTS;
