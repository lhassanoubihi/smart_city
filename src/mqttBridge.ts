import { useEffect } from "react";
import { DISTRICTS, SENSORS, SYSTEMS } from "./data";
import {
  isMqttConnected,
  isMqttEnabled,
  onMqttMessage,
  onMqttStatus,
  publishSystemCommand,
  type MqttMessage,
} from "./mqtt";
import { useMqttStore } from "./mqttStore";
import { useCity } from "./store";

const parseJson = (payload: string): Record<string, unknown> | null => {
  try {
    const value: unknown = JSON.parse(payload);
    return value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

const text = (value: unknown, fallback = ""): string =>
  typeof value === "string" || typeof value === "number" ? String(value) : fallback;

const booleanValue = (value: unknown): boolean => value === true || value === "true" || value === 1;

let eventId = Date.now();
const nextEventId = (): number => ++eventId;

const appendFeed = (message: MqttMessage): void => {
  const suffix = message.topic.split("/").pop() ?? message.topic;
  useCity.setState((state) => ({
    feed: [
      ...state.feed,
      {
        id: nextEventId(),
        topic: suffix,
        payload: message.payload,
        direction: message.direction,
      },
    ].slice(-14),
  }));
};

const telemetryAliases: Record<string, string[]> = {
  "air-temp": ["air-temp", "temperature", "temp"],
  "air-rh": ["air-rh", "humidity", "rh"],
  pm25: ["pm25", "particulates"],
  wind: ["wind", "wind-speed"],
  pressure: ["pressure", "pressure-hpa"],
  soil: ["soil", "soil-moisture"],
  tank: ["tank", "tank-level"],
  vibration: ["vibration", "spindle-vibration"],
  "motor-temp": ["motor-temp", "motor-temperature"],
  current: ["current", "grid-current"],
  presence: ["presence", "pir"],
  gas: ["gas", "gas-index"],
  slots: ["slots", "free-bays"],
  lux: ["lux", "light"],
  co2: ["co2", "co₂"],
  noise: ["noise", "noise-level"],
  queue: ["queue", "orders"],
  occupancy: ["occupancy", "people"],
};

const handleTelemetry = (payload: string): void => {
  const data = parseJson(payload);
  if (!data) return;
  const state = useCity.getState();
  const readings = { ...state.readings };
  for (const sensor of SENSORS) {
    const keys = telemetryAliases[sensor.id] ?? [sensor.id];
    const raw = keys.map((key) => data[key]).find((value) => value !== undefined);
    const value = Number(raw);
    if (raw !== undefined && Number.isFinite(value)) {
      readings[sensor.id] = Number(value.toFixed(sensor.digits));
    }
  }
  useCity.setState({ readings });
};

const handleAlert = (payload: string): void => {
  const data = parseJson(payload);
  if (!data) return;
  const district = text(data.district, "environment");
  const severity: "info" | "warn" | "critical" =
    data.severity === "critical" ? "critical" : data.severity === "info" ? "info" : "warn";
  useCity.setState((state) => ({
    alerts: [
      {
        id: nextEventId(),
        at: Date.now(),
        district: DISTRICTS.some((item) => item.id === district) ? (district as (typeof DISTRICTS)[number]["id"]) : "environment",
        severity,
        text: text(data.text ?? data.message ?? data.rule, "Alerte MQTT reçue"),
      },
      ...state.alerts,
    ].slice(0, 6),
  }));
};

const handleRfid = (payload: string): void => {
  const data = parseJson(payload);
  if (!data) return;
  const uid = text(data.uid, "unknown");
  useCity.setState((state) => ({
    badges: [
      {
        id: nextEventId(),
        at: Date.now(),
        uid,
        holder: text(data.holder, uid),
        role: text(data.role, "Unregistered"),
        scope: text(data.scope, "Smart City"),
        allowed: booleanValue(data.allowed),
      },
      ...state.badges,
    ].slice(0, 6),
  }));
};

const handleMessage = (message: MqttMessage): void => {
  useMqttStore.getState().messageReceived(message);
  appendFeed(message);
  const suffix = message.topic.split("/").pop();
  if (suffix === "telemetry") handleTelemetry(message.payload);
  if (suffix === "alerts") handleAlert(message.payload);
  if (suffix === "rfid") handleRfid(message.payload);
};

const publishChanges = (state: ReturnType<typeof useCity.getState>, previous: ReturnType<typeof useCity.getState>): void => {
  if (!isMqttEnabled() || !isMqttConnected()) return;
  for (const def of SYSTEMS) {
    const before = previous.systems[def.id];
    const after = state.systems[def.id];
    if (before.on !== after.on || before.level !== after.level) {
      publishSystemCommand(def.id, "set_system", { on: after.on, level: after.level });
    }
  }
  if (previous.climate.target !== state.climate.target) {
    publishSystemCommand("hvac", "set_target", { target: state.climate.target });
  }
  if (previous.time !== state.time) {
    publishSystemCommand("city", "set_time", { time: state.time });
  }
};

/** Send the current dashboard state once the broker connection is ready. */
const syncCityToMqtt = (): void => {
  if (!isMqttEnabled() || !isMqttConnected()) return;
  const state = useCity.getState();
  for (const def of SYSTEMS) {
    publishSystemCommand(def.id, "set_system", state.systems[def.id]);
  }
  publishSystemCommand("hvac", "set_target", { target: state.climate.target });
  publishSystemCommand("city", "set_time", { time: state.time });
};

/** Mount once at the application root. No broker connection is made in simulation mode. */
export const MqttBridge = (): null => {
  useEffect(() => {
    const removeStatus = onMqttStatus((status, error) => {
      useMqttStore.getState().setStatus(status, error);
      if (status === "connected") syncCityToMqtt();
    });
    const removeMessage = onMqttMessage(handleMessage);
    const removeCity = useCity.subscribe(publishChanges);
    return () => {
      removeStatus();
      removeMessage();
      removeCity();
    };
  }, []);

  return null;
};
