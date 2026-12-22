import { DISTRICTS, SYSTEM_BY_ID, SYSTEMS, type DistrictId, type SystemId } from "./data";
import type { CityState } from "./store";

/** Tariff used by the course budget sheet (DH per kWh). */
export const TARIFF = 1.42;

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

/** Instantaneous demand of one system, in kW. Generation is returned negative for solar/wind. */
export const systemKW = (state: CityState, id: SystemId): number => {
  const st = state.systems[id];
  const level = st.level;
  switch (id) {
    case "home-lights":
      return st.on ? 2.4 * (0.3 + 0.7 * level) : 0;
    case "hvac":
      return st.on
        ? 7 + clamp(state.climate.outdoor - state.climate.target, 0, 9) * 1.1 + level * 3
        : 0;
    case "door":
      return 0.08;
    case "line":
      return st.on ? 12 + 62 * level : 1.2;
    case "highbay":
      return st.on ? 9 * (0.35 + 0.65 * level) : 0;
    case "anomaly":
      return 0.7;
    case "solar":
      return st.on ? -(9 + 38 * level) : 0;
    case "turbines":
      return st.on ? -(4 + 21 * level) : 0;
    case "battery":
      return st.on ? -(5 + 13 * level) : 4 + 8 * (1 - level);
    case "irrigation":
      return st.on ? 3.4 * (0.5 + level) : 0.2;
    case "growlights":
      return st.on ? 5.6 * (0.3 + 0.7 * level) : 0;
    case "barrier":
      return 0.15;
    case "chargers":
      return st.on ? 6 + 34 * level : 0.6;
    case "air":
      return 0.25;
    case "streetlights":
      return st.on ? 7.5 * (0.25 + 0.75 * level) : 0;
    case "shuttle":
      return st.on ? 3.2 + 4.4 * level : 0.4;
    case "cctv":
      return st.on ? 1.6 : 0.3;
    case "store":
      return st.on ? 4 + 8 * level : 0.2;
    case "studio":
      return st.on ? 3 + 7 * level : 0.2;
    case "health":
      return st.on ? 2.5 : 0.2;
    case "school":
      return st.on ? 3 + 5 * level : 0.2;
    default:
      return 0;
  }
};

const CITY_BASELINE_KW = 18;

export const liveKW = (state: CityState): number => {
  let total = CITY_BASELINE_KW;
  for (const def of SYSTEMS) total += systemKW(state, def.id);
  return Math.max(0, total);
};

export const generationKW = (state: CityState): number => {
  let total = 0;
  for (const def of SYSTEMS) total += Math.min(0, systemKW(state, def.id));
  return -total;
};

export const renewableShare = (state: CityState): number => {
  const demand = liveKW(state);
  const gen = generationKW(state);
  return demand <= 0 ? 1 : clamp(gen / demand, 0, 1);
};

export const districtKW = (state: CityState, district: DistrictId): number => {
  const defs = SYSTEMS.filter((s) => s.district === district);
  const own = defs.reduce((sum, def) => sum + systemKW(state, def.id), 0);
  const share = defs.length / SYSTEMS.length;
  return Math.max(0, own + CITY_BASELINE_KW * share);
};

export const districtBreakdown = (
  state: CityState,
): { id: DistrictId; name: string; color: string; kw: number; share: number }[] => {
  const rows = DISTRICTS.map((d) => ({
    id: d.id,
    name: d.name,
    color: d.color,
    kw: districtKW(state, d.id),
  }));
  const total = rows.reduce((sum, r) => sum + r.kw, 0) || 1;
  return rows
    .map((r) => ({ ...r, share: r.kw / total }))
    .sort((a, b) => b.kw - a.kw);
};

/** Deterministic 24-hour shape (kWh per hour) biased by the current city state. */
export const hourlyKWh = (state: CityState, now: number): number[] => {
  const live = liveKW(state);
  const scale = live / 520;
  return Array.from({ length: 24 }, (_, h) => {
    const morning = Math.exp(-((h - 8) ** 2) / 9) * 0.9;
    const noon = Math.exp(-((h - 13) ** 2) / 16) * 0.65;
    const evening = Math.exp(-((h - 20) ** 2) / 11) * 1.15;
    const night = h < 6 || h > 22 ? 0.24 : 0.36;
    const shape = (night + morning + noon + evening) * 0.62;
    return Number((shape * scale * 46 + (h === now ? live : 0) * 0.35).toFixed(2));
  });
};

export const todayKWh = (state: CityState, now: number): number => {
  const hours = hourlyKWh(state, now);
  const past = hours.slice(0, now).reduce((a, b) => a + b, 0);
  return Number((past + hours[now] * (new Date().getMinutes() / 60)).toFixed(1));
};

export const peakKWh = (state: CityState, now: number): number => {
  const hours = hourlyKWh(state, now);
  return Math.max(...hours.filter((_, h) => h <= now), 1);
};

export const costToday = (state: CityState, now: number): number =>
  Math.round(todayKWh(state, now) * TARIFF);

/** Very small linear model standing in for the exported scikit-learn estimator. */
export const predictLoad = (state: CityState): number => {
  const live = liveKW(state);
  const trend =
    state.systems.line.on ? state.systems.line.level * 14 : 0;
  const chargers = state.systems.chargers.on ? state.systems.chargers.level * 9 : 0;
  return Math.round(live * 1.06 + trend + chargers);
};

export const SYSTEM_LABEL = (id: SystemId): string => SYSTEM_BY_ID[id].name;
