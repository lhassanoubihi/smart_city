import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "./icons";
import { Switch } from "./ui";
import { useCity, activeSystemCount, sceneName, systemStatus } from "../store";
import { DISTRICT_BY_ID, SYSTEMS, TIME_OPTIONS, WEATHER, type SystemId, type TimeOfDay } from "../data";
import { SceneCanvas } from "../scene/SceneCanvas";
import { registerPin } from "../scene/hotspotBus";

const STARS = Array.from({ length: 34 }, (_, i) => {
  const a = (i * 137.508) % 360;
  const r = 12 + ((i * 53) % 76);
  return {
    left: `${r}%`,
    top: `${(Math.sin((a * Math.PI) / 180) * 0.5 + 0.5) * 44 + 2}%`,
    size: 1 + ((i * 7) % 3) * 0.5,
    delay: `${(i % 9) * 0.37}s`,
    duration: `${2.6 + ((i * 11) % 20) / 10}s`,
  };
});

const SkyBackdrop = ({ time }: { time: TimeOfDay }) => (
  <div aria-hidden className="absolute inset-0 overflow-hidden rounded-[30px]">
    {(["day", "dusk", "night"] as TimeOfDay[]).map((tone) => (
      <div
        key={tone}
        className={`sky-${tone} sky-layer absolute inset-0 ${time === tone ? "opacity-100" : "opacity-0"}`}
      />
    ))}
    <div
      className="cloud cloud-a absolute left-[16%] top-[12%] h-[62px] w-[230px]"
      style={{ opacity: time === "night" ? 0.12 : 0.6 }}
    />
    <div
      className="cloud cloud-b absolute right-[26%] top-[26%] h-[44px] w-[168px]"
      style={{ opacity: time === "night" ? 0.08 : 0.45 }}
    />
    <div className="sun-orb" data-tone={time} />
    {time === "night" &&
      STARS.map((star, i) => (
        <span
          key={i}
          className="star"
          style={{
            left: star.left,
            top: star.top,
            width: star.size,
            height: star.size,
            animationDelay: star.delay,
            animationDuration: star.duration,
          }}
        />
      ))}
  </div>
);

const TimeToggle = () => {
  const time = useCity((s) => s.time);
  const setTime = useCity((s) => s.setTime);
  const night = time === "night";

  return (
    <div
      className={`pointer-events-auto flex items-center gap-1 rounded-full border p-1 backdrop-blur-md ${
        night ? "border-white/15 bg-white/10" : "border-white/55 bg-white/45"
      }`}
      role="group"
      aria-label="Time of day"
    >
      {TIME_OPTIONS.map((option) => {
        const active = option.id === time;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => setTime(option.id)}
            aria-pressed={active}
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:px-3 ${
              active
                ? night
                  ? "bg-[#f2e5d2] text-[#1d2f25]"
                  : "bg-forest text-cream"
                : night
                  ? "text-white/70 hover:text-white"
                  : "text-ink/60 hover:text-ink"
            }`}
          >
            <Icon name={option.icon} className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
};

const ScenePin = ({ id }: { id: SystemId }) => {
  const selected = useCity((s) => s.selected === id);
  const active = useCity((s) => s.systems[id].on);
  const selectSystem = useCity((s) => s.selectSystem);
  const def = SYSTEMS.find((s) => s.id === id)!;

  const setRef = (element: HTMLDivElement | null) => registerPin(id, element);

  return (
    <div ref={setRef} className="absolute left-0 top-0 h-0 w-0 opacity-0" style={{ willChange: "transform" }}>
      <button
        type="button"
        onClick={() => selectSystem(id)}
        aria-label={`Open ${def.name}`}
        aria-pressed={selected}
        title={def.name}
        className={`group absolute left-0 top-0 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border shadow-[0_10px_22px_-12px_rgba(20,35,26,0.7)] backdrop-blur-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
          selected
            ? "h-9 w-9 border-[#f0d9b6] bg-[#f5e7d2] text-[#7c4f24]"
            : "h-7 w-7 border-white/70 bg-white/85 text-forest hover:bg-white"
        }`}
      >
        <Icon name={def.icon} className={selected ? "h-4 w-4" : "h-3.5 w-3.5"} />
        {active && !selected && (
          <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber ring-2 ring-white/80" />
        )}
        {selected && (
          <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-[#f2d7ab]/70" />
        )}
        <span className="pointer-events-none absolute left-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#22362b] px-2 py-0.5 text-[9.5px] font-semibold text-cream opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
          {def.name}
        </span>
      </button>
    </div>
  );
};

const ScenePins = () => (
  <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
    {SYSTEMS.map((def) => (
      <ScenePin key={def.id} id={def.id} />
    ))}
  </div>
);

const SelectedDock = ({ id }: { id: SystemId }) => {
  const def = SYSTEMS.find((s) => s.id === id)!;
  const status = useCity((s) => systemStatus(s, id));
  const on = useCity((s) => s.systems[id].on);
  const toggleSystem = useCity((s) => s.toggleSystem);
  const selectSystem = useCity((s) => s.selectSystem);

  return (
    <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-white/60 bg-white/75 py-1.5 pl-1.5 pr-2 shadow-[0_18px_40px_-26px_rgba(25,40,30,0.7)] backdrop-blur-md">
      <button
        type="button"
        onClick={() => selectSystem(id)}
        className="flex items-center gap-2.5 rounded-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-forest text-cream">
          <Icon name={def.icon} className="h-4 w-4" />
        </span>
        <span className="pr-1">
          <span className="block text-[11.5px] font-semibold leading-tight text-ink">{def.name}</span>
          <span className="block text-[10px] leading-tight text-muted">{status}</span>
        </span>
      </button>
      <Switch checked={on} onChange={() => toggleSystem(id)} label={`Toggle ${def.name}`} />
      <button
        type="button"
        onClick={() => selectSystem(null)}
        aria-label="Close selection"
        className="flex h-7 w-7 items-center justify-center rounded-full text-muted transition-colors hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
      >
        <Icon name="close" className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};

const Toolbar = ({
  fullscreen,
  onFullscreen,
}: {
  fullscreen: boolean;
  onFullscreen: (() => void) | null;
}) => {
  const autoRotate = useCity((s) => s.autoRotate);
  const showPins = useCity((s) => s.showPins);
  const toggleAutoRotate = useCity((s) => s.toggleAutoRotate);
  const togglePins = useCity((s) => s.togglePins);
  const focusDistrict = useCity((s) => s.focusDistrict);

  const base =
    "pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40";

  return (
    <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/60 bg-white/70 p-1 shadow-[0_18px_40px_-30px_rgba(25,40,30,0.6)] backdrop-blur-md">
      <button
        type="button"
        onClick={toggleAutoRotate}
        aria-pressed={autoRotate}
        aria-label="Auto-orbit the city"
        title="Auto-orbit"
        className={`${base} ${autoRotate ? "bg-forest text-cream" : "text-ink/70 hover:bg-white"}`}
      >
        <Icon name="rotate" className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => focusDistrict("city")}
        aria-label="Back to the whole city"
        title="Whole city"
        className={`${base} text-ink/70 hover:bg-white`}
      >
        <Icon name="home" className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={togglePins}
        aria-pressed={showPins}
        aria-label="Show equipment pins"
        title="Equipment pins"
        className={`${base} ${showPins ? "bg-forest text-cream" : "text-ink/70 hover:bg-white"}`}
      >
        <Icon name="pin" className="h-4 w-4" />
      </button>
      {onFullscreen && (
        <button
          type="button"
          onClick={onFullscreen}
          aria-label={fullscreen ? "Exit full screen" : "Enter full screen"}
          title={fullscreen ? "Exit full screen" : "Full screen"}
          className={`${base} text-ink/70 hover:bg-white`}
        >
          <Icon name={fullscreen ? "shrink" : "expand"} className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};

const Fallback = () => (
  <div className="absolute inset-0 z-[2] flex items-center justify-center p-8 text-center">
    <div className="max-w-sm rounded-[22px] border border-white/60 bg-white/70 p-6 backdrop-blur-md">
      <p className="font-display text-2xl text-ink">The diorama needs WebGL.</p>
      <p className="mt-2 text-[12px] leading-relaxed text-muted">
        Your browser could not open a 3D context, so the city is shown as a plan. Everything in the
        control room keeps working: districts, systems, energy and the MQTT feed.
      </p>
    </div>
  </div>
);

export const SceneCard = () => {
  const time = useCity((s) => s.time);
  const scene = useCity((s) => s.scene);
  const selected = useCity((s) => s.selected);
  const activeCount = useCity((s) => activeSystemCount(s));
  const viewTarget = useCity((s) => s.view.target);
  const focusDistrict = useCity((s) => s.focusDistrict);
  const showPins = useCity((s) => s.showPins);
  const sectionRef = useRef<HTMLElement>(null);

  const [webgl, setWebgl] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [fullscreenOk, setFullscreenOk] = useState(false);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const ok = Boolean(window.WebGLRenderingContext && (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")));
      setWebgl(ok);
    } catch {
      setWebgl(false);
    }
    const ok =
      typeof document !== "undefined" &&
      document.fullscreenEnabled === true &&
      typeof sectionRef.current?.requestFullscreen === "function";
    setFullscreenOk(ok);
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const requestFullscreen = useMemo(() => {
    if (!fullscreenOk) return null;
    return () => {
      const node = sectionRef.current;
      if (!node) return;
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => setFullscreenOk(false));
      } else {
        void node.requestFullscreen().catch(() => setFullscreenOk(false));
      }
    };
  }, [fullscreenOk]);

  const night = time === "night";
  const district = viewTarget === "city" ? null : DISTRICT_BY_ID[viewTarget];
  const titleColor = night ? "#f0d6b0" : "#3d5f4b";

  return (
    <section
      id="scene-card"
      ref={sectionRef}
      aria-label="Interactive 3D model of the smart city"
      className={`relative h-[min(62vh,620px)] min-h-[430px] w-full min-w-0 overflow-hidden rounded-[30px] border border-white/60 bg-paper shadow-[0_36px_80px_-44px_rgba(40,48,38,0.5)] sm:h-[min(62vh,680px)] lg:h-auto lg:min-h-0 lg:flex-1 ${
        fullscreen ? "h-[100dvh] w-screen rounded-none border-0" : ""
      }`}
    >
      <SkyBackdrop time={time} />
      {webgl ? <SceneCanvas /> : <Fallback />}
      {showPins && webgl && <ScenePins />}

      {/* legibility veils */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-[6] h-60"
        style={{
          background: night
            ? "radial-gradient(120% 100% at 12% 0%, rgba(7,12,17,0.78), rgba(7,12,17,0) 72%)"
            : "radial-gradient(120% 100% at 12% 0%, rgba(246,243,235,0.92), rgba(246,243,235,0) 72%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] h-44"
        style={{
          background: night
            ? "linear-gradient(to top, rgba(11,17,22,0.72), rgba(11,17,22,0))"
            : "linear-gradient(to top, rgba(233,231,224,0.72), rgba(233,231,224,0))",
        }}
      />

      <div className="pointer-events-none absolute inset-0 z-10 flex flex-col p-4 sm:p-6 xl:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p
              className={`text-[10px] font-semibold uppercase tracking-[0.2em] sm:text-[10.5px] ${
                night ? "text-cream/55" : "text-ink/55"
              }`}
            >
              {WEATHER[time].greeting} · the smart city
            </p>
            <h1
              className={`mt-2 font-display text-[33px] leading-[0.94] tracking-[-0.012em] sm:text-[43px] xl:text-[53px] ${
                night ? "text-[#f5efe3]" : "text-ink"
              }`}
            >
              One city,
              <br />
              <span className="italic" style={{ color: titleColor }}>
                breathing together.
              </span>
            </h1>
            <p
              className={`mt-3 hidden max-w-[30ch] text-[12px] leading-relaxed sm:block ${
                night ? "text-cream/70" : "text-muted"
              }`}
            >
              Seven districts, one nervous system. Sensors, panels and pumps all answer to the same
              calm loop — pick a district, or step inside and make it yours.
            </p>
          </div>
          <TimeToggle />
        </div>

        <div className="flex-1" />

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-2">
            {selected ? (
              <SelectedDock id={selected} />
            ) : (
              <span className="pointer-events-auto inline-flex w-fit items-center gap-2 rounded-full border border-white/60 bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-ink backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-amber" />
                {sceneName(scene)} · {activeCount} systems active
              </span>
            )}
            <div className="hidden items-center gap-2 lg:flex">
              <span className={`text-[10.5px] ${night ? "text-cream/60" : "text-muted"}`}>
                Drag to orbit · Click a district to dive in
              </span>
              {district && (
                <button
                  type="button"
                  onClick={() => focusDistrict("city")}
                  className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-forest/90 px-2 py-0.5 text-[10px] font-semibold text-cream backdrop-blur-sm transition-colors hover:bg-forest"
                >
                  <Icon name="arrow-down" className="h-3 w-3 rotate-45" />
                  {district.name} · back to city
                </button>
              )}
            </div>
          </div>
          <Toolbar fullscreen={fullscreen} onFullscreen={requestFullscreen} />
        </div>
      </div>
    </section>
  );
};
