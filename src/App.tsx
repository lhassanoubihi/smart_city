import { useEffect } from "react";
import { Icon } from "./components/icons";
import { RightPanel } from "./components/RightPanel";
import { SceneCard } from "./components/SceneCard";
import { WEATHER } from "./data";
import { useCity } from "./store";
import { MqttBridge } from "./mqttBridge";

const Header = () => {
  const time = useCity((s) => s.time);
  const setTab = useCity((s) => s.setTab);
  const focusDistrict = useCity((s) => s.focusDistrict);
  const weather = WEATHER[time];
  const weatherIcon = time === "day" ? "sun" : time === "dusk" ? "sunset" : "moon";

  return (
    <header className="shrink-0">
      <div className="mx-auto flex h-[68px] w-full max-w-[1760px] items-center gap-3 px-4 sm:h-[72px] sm:gap-4 sm:px-5 xl:px-8">
        <button
          type="button"
          onClick={() => {
            focusDistrict("city");
            setTab("city");
          }}
          className="flex shrink-0 items-center gap-2.5 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
          aria-label="The Smart City — back to the city overview"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-forest text-honey shadow-[0_8px_18px_-12px_rgba(36,64,47,0.8)]">
            <Icon name="house" className="h-5 w-5" strokeWidth={1.65} />
          </span>
          <span className="hidden font-display text-[28px] leading-none tracking-[-0.02em] text-ink sm:block">smart city</span>
        </button>

        <span className="hidden h-8 w-px bg-line sm:block" />

        <div className="hidden min-w-0 md:block">
          <p className="truncate text-[12px] font-semibold leading-tight text-ink">The Smart City</p>
          <p className="mt-1 flex items-center gap-1 text-[10.5px] leading-tight text-muted">
            <Icon name="pin" className="h-3 w-3" />
            Fès, Morocco
          </p>
        </div>

        <div className="flex-1" />

        <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/70 bg-white/45 px-2.5 py-1.5 backdrop-blur-sm sm:px-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-honey/60 text-[#95662c]">
            <Icon name={weatherIcon} className="h-4 w-4" />
          </span>
          <span className="text-[12px] font-semibold tabular-nums text-ink">{weather.temp}°</span>
          <span className="hidden text-[10.5px] text-muted sm:inline">{weather.label}</span>
        </div>

        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          <div className="text-right">
            <p className="text-[11.5px] font-semibold leading-tight text-ink">City operator</p>
            <p className="mt-1 text-[10px] leading-tight text-muted">Local demo</p>
          </div>
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full text-[11px] font-bold text-white ring-2 ring-white/80"
            style={{ background: "linear-gradient(145deg, #c99b6d, #8f6148)" }}
            aria-hidden
          >
            SC
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setTab("network");
            if (typeof window !== "undefined" && window.innerWidth < 1024) {
              document.getElementById("right-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }}
          className="flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-[11px] font-semibold text-ink transition-colors hover:border-forest/30 hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
        >
          <Icon name="sliders" className="h-4 w-4" />
          <span className="hidden sm:inline">Control room</span>
          <span className="rounded-full bg-sage-light px-1.5 py-0.5 text-[8px] font-bold tracking-[0.08em] text-moss">API</span>
        </button>
      </div>
    </header>
  );
};

export default function App() {
  useEffect(() => {
    const interval = window.setInterval(() => useCity.getState().tick(), 2500);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-paper text-ink lg:h-[100dvh] lg:overflow-hidden">
      <MqttBridge />
      <Header />
      <main className="mx-auto flex w-full max-w-[1760px] flex-1 flex-col gap-3 px-3 pb-4 sm:gap-4 sm:px-5 sm:pb-5 lg:min-h-0 lg:flex-row lg:gap-5 lg:px-6 lg:pb-5 xl:px-8">
        <SceneCard />
        <RightPanel />
      </main>
    </div>
  );
}
