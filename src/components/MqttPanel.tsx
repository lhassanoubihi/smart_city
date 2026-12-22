import { Icon } from "./icons";
import { Card, Pill, Switch } from "./ui";
import { publicMqttConfig, publishSystemCommand } from "../mqtt";
import { useMqttStore } from "../mqttStore";

const statusLabel: Record<string, string> = {
  disabled: "Simulation locale",
  connecting: "Connexion…",
  connected: "HiveMQ connecté",
  disconnected: "Déconnecté",
  error: "Configuration ou connexion",
};

export const MqttPanel = () => {
  const enabled = useMqttStore((state) => state.enabled);
  const status = useMqttStore((state) => state.status);
  const error = useMqttStore((state) => state.error);
  const messages = useMqttStore((state) => state.messages);
  const messageCount = useMqttStore((state) => state.messageCount);
  const setEnabled = useMqttStore((state) => state.setEnabled);
  const clearMessages = useMqttStore((state) => state.clearMessages);
  const config = publicMqttConfig();
  const connected = status === "connected";

  return (
    <div className="panel-enter flex flex-col gap-2.5">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted/80">MQTT / HiveMQ Cloud</p>
            <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.01em]">Simulation + commandes réelles</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Le dashboard reste simulable hors ligne. Activez le mode réel pour publier vers Wokwi.
            </p>
          </div>
          <Pill tone={connected ? "forest" : status === "error" ? "amber" : "plain"}>
            <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-cream live-dot" : "bg-current"}`} />
            {statusLabel[status]}
          </Pill>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-[14px] bg-[#f4f1e9] px-3 py-2.5">
          <div>
            <p className="text-[11px] font-semibold text-ink">Commandes MQTT réelles</p>
            <p className="mt-0.5 text-[10px] text-muted">Topic {config.topicPrefix || "iot/groupe07"}/commands</p>
          </div>
          <Switch checked={enabled} onChange={() => setEnabled(!enabled)} label="Activer les commandes MQTT réelles" />
        </div>

        <div className="mt-3 rounded-[14px] border border-line bg-[#fbfaf7] p-3">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold text-ink">
            <Icon name="server" className="h-3.5 w-4 text-moss" />
            {config.host ? `${config.host}:${config.port}` : "Proxy MQTT local · configuration serveur"}
          </div>
          <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
            Dashboard : proxy MQTT local côté serveur. ESP32 Wokwi : MQTT over TLS sur le port 8883.
          </p>
          {error && (
            <p className="mt-2 rounded-lg bg-honey/35 px-2 py-1.5 text-[10px] leading-relaxed text-[#80552b]">
              {error}
            </p>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEnabled(true)}
            disabled={enabled}
            className="rounded-full bg-forest px-3 py-1.5 text-[10.5px] font-semibold text-cream transition-colors hover:bg-moss disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
          >
            Connecter
          </button>
          <button
            type="button"
            onClick={() => setEnabled(false)}
            disabled={!enabled}
            className="rounded-full border border-line px-3 py-1.5 text-[10.5px] font-semibold text-ink transition-colors hover:border-forest/30 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
          >
            Mode simulation
          </button>
          <button
            type="button"
            disabled={!connected}
            onClick={() => publishSystemCommand("home-lights", "set_system", { on: true, level: 0.5 })}
            className="rounded-full border border-line px-3 py-1.5 text-[10.5px] font-semibold text-ink transition-colors hover:border-forest/30 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
          >
            Tester une commande
          </button>
        </div>
      </Card>

      <Card className="!bg-[#fff8ec]">
        <div className="flex items-start gap-2">
          <Icon name="shield" className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
          <p className="text-[10px] leading-relaxed text-[#80552b]">
            <strong>Sécurité :</strong> les identifiants HiveMQ restent dans <code>.env</code> côté serveur,
            ignoré par Git. Ne les placez jamais dans une variable <code>VITE_*</code> ou dans le bundle navigateur.
          </p>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon name="rss" className="h-4 w-4 text-moss" />
            <h2 className="text-[14px] font-semibold">Messages MQTT</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9.5px] tabular-nums text-muted">{messageCount} reçus</span>
            <button
              type="button"
              onClick={clearMessages}
              className="rounded-full px-2 py-1 text-[9.5px] font-semibold text-muted hover:bg-[#f4f1e9] hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            >
              Effacer
            </button>
          </div>
        </div>
        <div className="mt-3 space-y-2">
          {messages.length === 0 && (
            <p className="rounded-[12px] bg-[#f7f4ec] p-3 text-[10.5px] leading-relaxed text-muted">
              Aucun message réel pour le moment. La simulation du dashboard continue normalement.
            </p>
          )}
          {messages.map((message) => (
            <div key={message.id} className="rounded-[12px] border border-line/70 p-2">
              <div className="flex items-center gap-1.5">
                <Icon
                  name={message.direction === "up" ? "arrow-up" : "arrow-down"}
                  className="h-3 w-3 text-moss"
                />
                <code className="min-w-0 flex-1 truncate text-[9.5px] font-semibold text-ink">{message.topic}</code>
                <span className="text-[9px] text-muted/70">
                  {new Date(message.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                </span>
              </div>
              <code className="mt-1 block overflow-hidden text-ellipsis whitespace-nowrap text-[9px] text-muted">{message.payload}</code>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
