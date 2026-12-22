export type MqttStatus = "disabled" | "connecting" | "connected" | "disconnected" | "error";
export type MqttDirection = "up" | "down";

export interface MqttMessage {
  id: number;
  topic: string;
  payload: string;
  direction: MqttDirection;
  at: number;
  origin?: "broker" | "proxy";
}

export interface MqttConfig {
  host: string;
  port: number;
  path: string;
  topicPrefix: string;
  clientId: string;
}

interface MqttStatusPayload {
  status: MqttStatus;
  enabled: boolean;
  error: string | null;
  config: Pick<MqttConfig, "host" | "port" | "topicPrefix">;
}

const env = import.meta.env;
const initialPrefix = String(env.VITE_MQTT_TOPIC_PREFIX ?? "iot/groupe07").replace(/^\/+|\/+$/g, "");
let publicConfig: MqttConfig = {
  host: "",
  port: 0,
  path: "",
  topicPrefix: initialPrefix,
  clientId: String(env.VITE_MQTT_CLIENT_ID ?? "smart-city-dashboard"),
};

export const mqttTopics = ["telemetry", "status", "alerts", "rfid", "commands", "ack", "predictions"] as const;

export const topicFor = (suffix: string): string => `${publicConfig.topicPrefix || initialPrefix}/${suffix}`;

const statusListeners = new Set<(status: MqttStatus, error: string | null) => void>();
const messageListeners = new Set<(message: MqttMessage) => void>();

let enabled = false;
let status: MqttStatus = "disabled";
let lastError: string | null = null;
let messageId = 0;
let eventSource: EventSource | null = null;
let statusTimer: number | null = null;

const emitStatus = (next: MqttStatus, error: string | null = lastError): void => {
  status = next;
  lastError = error;
  statusListeners.forEach((listener) => listener(status, lastError));
};

const emitMessage = (message: MqttMessage): void => {
  const next = { ...message, id: message.id || ++messageId };
  messageId = Math.max(messageId, next.id);
  messageListeners.forEach((listener) => listener(next));
};

export const getMqttStatus = (): MqttStatus => status;
export const getMqttError = (): string | null => lastError;
export const isMqttEnabled = (): boolean => enabled;
export const isMqttConnected = (): boolean => status === "connected";

export const onMqttStatus = (listener: (status: MqttStatus, error: string | null) => void): (() => void) => {
  statusListeners.add(listener);
  listener(status, lastError);
  return () => statusListeners.delete(listener);
};

export const onMqttMessage = (listener: (message: MqttMessage) => void): (() => void) => {
  messageListeners.add(listener);
  return () => messageListeners.delete(listener);
};

const applyStatusPayload = (payload: MqttStatusPayload): void => {
  if (payload.config) {
    publicConfig = {
      ...publicConfig,
      host: payload.config.host || "",
      port: Number(payload.config.port) || 0,
      topicPrefix: String(payload.config.topicPrefix || initialPrefix).replace(/^\/+|\/+$/g, ""),
    };
  }
  emitStatus(payload.status, payload.error || null);
};

const request = async (path: string, init?: RequestInit): Promise<Record<string, unknown>> => {
  const response = await fetch(`/api/mqtt${path}`, init);
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok || data.ok === false) {
    if (typeof data.status === "string") {
      applyStatusPayload(data as unknown as MqttStatusPayload);
    }
    throw new Error(typeof data.error === "string" ? data.error : `Erreur MQTT (${response.status})`);
  }
  return data;
};

const openEvents = (): void => {
  if (eventSource) return;
  eventSource = new EventSource("/api/mqtt/events");
  eventSource.addEventListener("status", (event) => {
    try {
      applyStatusPayload(JSON.parse((event as MessageEvent).data) as MqttStatusPayload);
    } catch {
      // Ignore malformed events; the status poll remains the fallback.
    }
  });
  eventSource.addEventListener("message", (event) => {
    try {
      const message = JSON.parse((event as MessageEvent).data) as MqttMessage;
      if (typeof message.topic === "string" && typeof message.payload === "string") emitMessage(message);
    } catch {
      // Ignore malformed events without interrupting the MQTT stream.
    }
  });
  eventSource.onerror = () => {
    if (enabled && status !== "error") emitStatus("disconnected", null);
  };
};

const refreshStatus = async (): Promise<void> => {
  if (!enabled) return;
  try {
    const data = await request("/status");
    applyStatusPayload(data as unknown as MqttStatusPayload);
  } catch (error) {
    emitStatus("error", error instanceof Error ? error.message : "Proxy MQTT local indisponible");
  }
};

/** Start the server-side broker connection. No broker is contacted in simulation mode. */
export const connectMqtt = (): boolean => {
  enabled = true;
  openEvents();
  if (statusTimer === null) statusTimer = window.setInterval(() => void refreshStatus(), 2000);
  void (async () => {
    await request("/connect", { method: "POST" });
    await refreshStatus();
  })().catch((error: unknown) => {
    emitStatus("error", error instanceof Error ? error.message : "Impossible de contacter le proxy MQTT local");
  });
  return true;
};

export const disconnectMqtt = (): void => {
  enabled = false;
  eventSource?.close();
  eventSource = null;
  if (statusTimer !== null) {
    window.clearInterval(statusTimer);
    statusTimer = null;
  }
  void request("/disconnect", { method: "POST" }).catch(() => undefined);
  emitStatus("disabled", null);
};

export const publishMqtt = (topic: string, payload: string, _qos: 0 | 1 | 2 = 1): boolean => {
  if (!enabled || status !== "connected") return false;
  void request("/publish", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ topic, payload }),
  }).catch((error: unknown) => {
    emitStatus("error", error instanceof Error ? error.message : "Publication MQTT impossible");
  });
  return true;
};

export interface CityCommand {
  commandId: string;
  device: string;
  system: string;
  action: "set_system" | "set_target" | "set_time" | "reset";
  value: unknown;
  timestamp: number;
}

let commandId = 0;

export const publishSystemCommand = (
  system: string,
  action: CityCommand["action"],
  value: unknown,
): boolean => {
  const command: CityCommand = {
    commandId: `dashboard-${Date.now()}-${++commandId}`,
    device: "smart-city-esp32",
    system,
    action,
    value,
    timestamp: Math.floor(Date.now() / 1000),
  };
  return publishMqtt(topicFor("commands"), JSON.stringify(command), 1);
};

/** Public, non-secret configuration for the UI. Credentials stay on the server. */
export const publicMqttConfig = (): MqttConfig => ({ ...publicConfig });
