// Local-only MQTT proxy for the Smart City dashboard.
// Credentials are read from .env on the server and are never sent to the browser.
// Run with: npm run mqtt-proxy

import http from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import mqtt from "mqtt";

const root = process.cwd();
const envPath = resolve(root, ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match || line.trimStart().startsWith("#")) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (process.env[match[1]] === undefined) process.env[match[1]] = value;
  }
}

const port = Number(process.env.MQTT_PROXY_PORT || 8787);
// The browser reaches this process through Vite's same-origin proxy. Keep the
// MQTT control socket local unless a deliberately hardened deployment says otherwise.
const proxyHost = process.env.MQTT_PROXY_HOST || "127.0.0.1";
const prefix = String(process.env.MQTT_TOPIC_PREFIX || "iot/groupe07").replace(/^\/+|\/+$/g, "");
const allowedSuffixes = new Set(["telemetry", "status", "alerts", "rfid", "commands", "ack", "predictions"]);
const clients = new Set();
const recentOutgoing = new Map();
let broker = null;
let enabled = false;
let status = "disabled";
let lastError = null;
let messageId = 0;

const publicConfig = () => ({
  host: String(process.env.HIVEMQ_HOST || ""),
  port: Number(process.env.HIVEMQ_PORT || 8883),
  topicPrefix: prefix,
});

const statusPayload = () => ({
  status,
  enabled,
  error: lastError,
  config: publicConfig(),
});

function writeEvent(event, data) {
  const body = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const response of clients) response.write(body);
}

function setStatus(next, error = null) {
  status = next;
  lastError = error;
  writeEvent("status", statusPayload());
}

function safeError(error) {
  // Do not log connection options or credentials. MQTT errors normally contain
  // only the host and a network/TLS reason; keep the message useful but bounded.
  const message = error instanceof Error ? error.message : String(error || "MQTT error");
  return message.slice(0, 240);
}

function broadcastMessage(topic, payload, direction, origin = "broker") {
  const message = {
    id: ++messageId,
    topic,
    payload,
    direction,
    origin,
    at: Date.now(),
  };
  writeEvent("message", message);
}

function subscribe() {
  if (!broker) return;
  for (const suffix of allowedSuffixes) broker.subscribe(`${prefix}/${suffix}`, { qos: 1 });
}

function startBroker() {
  const host = String(process.env.HIVEMQ_HOST || "").trim();
  const username = String(process.env.HIVEMQ_USERNAME || "");
  const password = String(process.env.HIVEMQ_PASSWORD || "");
  const missing = [];
  if (!host) missing.push("HIVEMQ_HOST");
  if (!username) missing.push("HIVEMQ_USERNAME");
  if (!password) missing.push("HIVEMQ_PASSWORD");
  if (missing.length) {
    setStatus("error", `Configuration serveur incomplète : ${missing.join(", ")}. Remplissez .env localement.`);
    return false;
  }
  if (broker) void broker.end(true, {});
  enabled = true;
  setStatus("connecting");
  broker = mqtt.connect({
    protocol: "mqtts",
    host,
    port: Number(process.env.HIVEMQ_PORT || 8883),
    username,
    password,
    clientId: `smart-city-proxy-${Date.now()}`,
    clean: true,
    reconnectPeriod: 5000,
    connectTimeout: 10_000,
    keepalive: 60,
    rejectUnauthorized: true,
  });
  broker.on("connect", () => {
    setStatus("connected");
    subscribe();
  });
  broker.on("message", (topic, payload) => {
    const body = payload.toString();
    const key = `${topic}\u0000${body}`;
    const recent = recentOutgoing.get(key);
    if (recent && Date.now() - recent < 5000) {
      recentOutgoing.delete(key);
      return;
    }
    const suffix = topic.split("/").pop() || topic;
    broadcastMessage(topic, body, suffix === "commands" || suffix === "ack" ? "down" : "up");
  });
  broker.on("error", (error) => setStatus("error", safeError(error)));
  broker.on("close", () => {
    if (enabled && status !== "error") setStatus("disconnected");
  });
  broker.on("offline", () => {
    if (enabled) setStatus("connecting");
  });
  return true;
}

function stopBroker() {
  enabled = false;
  if (broker) {
    const oldBroker = broker;
    broker = null;
    void oldBroker.end(true, {});
  }
  setStatus("disabled");
}

function json(response, statusCode, body) {
  response.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
}

async function readBody(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 65_536) throw new Error("Request body too large");
  }
  return body ? JSON.parse(body) : {};
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url || "/", "http://local");
  if (url.pathname === "/api/mqtt/events" && request.method === "GET") {
    response.writeHead(200, {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache",
      connection: "keep-alive",
    });
    response.write("retry: 3000\n\n");
    response.write(`event: status\ndata: ${JSON.stringify(statusPayload())}\n\n`);
    clients.add(response);
    request.on("close", () => clients.delete(response));
    return;
  }
  if (url.pathname === "/api/mqtt/status" && request.method === "GET") {
    json(response, 200, statusPayload());
    return;
  }
  if (url.pathname === "/api/mqtt/connect" && request.method === "POST") {
    const ok = startBroker();
    json(response, ok ? 200 : 400, { ok, ...statusPayload() });
    return;
  }
  if (url.pathname === "/api/mqtt/disconnect" && request.method === "POST") {
    stopBroker();
    json(response, 200, { ok: true, ...statusPayload() });
    return;
  }
  if (url.pathname === "/api/mqtt/publish" && request.method === "POST") {
    try {
      const body = await readBody(request);
      if (!enabled || !broker?.connected) return json(response, 409, { ok: false, error: "MQTT n’est pas connecté" });
      // The dashboard may only send commands. Telemetry, alerts, status,
      // predictions and device acknowledgements remain device/backend topics.
      if (body.topic !== `${prefix}/commands` || typeof body.payload !== "string") {
        return json(response, 400, { ok: false, error: "Seule la publication de commandes est autorisée" });
      }
      const key = `${body.topic}\u0000${body.payload}`;
      recentOutgoing.set(key, Date.now());
      broker.publish(body.topic, body.payload, { qos: 1 }, (error) => {
        if (error) setStatus("error", safeError(error));
      });
      broadcastMessage(body.topic, body.payload, "down", "proxy");
      json(response, 200, { ok: true });
    } catch (error) {
      json(response, 400, { ok: false, error: error instanceof Error ? error.message : "Requête invalide" });
    }
    return;
  }
  json(response, 404, { ok: false, error: "Route introuvable" });
});

server.listen(port, proxyHost, () => {
  console.log(`Smart City MQTT proxy listening on ${proxyHost}:${port}`);
  console.log("Credentials are read from .env on the server; no credentials are exposed to browsers.");
});
