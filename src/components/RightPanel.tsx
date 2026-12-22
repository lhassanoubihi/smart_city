import { useEffect, useMemo, useState } from "react";
import {
  DISTRICTS,
  DISTRICT_BY_ID,
  MODELS,
  MQTT_TOPICS,
  SCENES,
  SENSORS,
  SYSTEMS,
  SYSTEMS_BY_DISTRICT,
  WEATHER,
  type PanelTab,
  type PresetSceneId,
  type SystemDef,
  type SystemId,
} from "../data";
import {
  activeSystemCount,
  districtCounts,
  sceneName,
  systemStatus,
  useCity,
  type CityState,
} from "../store";
import {
  TARIFF,
  costToday,
  districtBreakdown,
  generationKW,
  hourlyKWh,
  liveKW,
  peakKWh,
  predictLoad,
  renewableShare,
  todayKWh,
} from "../energy";
import { Icon } from "./icons";
import { Card, Pill, QuickButton, RangeRow, SectionLabel, StepButton, Switch } from "./ui";
import { ClimateGauge, HourChart, Sparkline } from "./Charts";
import { MqttPanel } from "./MqttPanel";

const TABS: { id: PanelTab; label: string; icon: string }[] = [
  { id: "city", label: "City", icon: "home" },
  { id: "systems", label: "Systems", icon: "sliders" },
  { id: "energy", label: "Energy", icon: "zap" },
  { id: "network", label: "Network", icon: "radio" },
];

const PROJECTS: [string, string, string][] = [
  ["01", "Smart Home", "Meadow Row"],
  ["02", "Smart Agriculture", "Glass Fields"],
  ["03", "Smart Store", "Civic Heart"],
  ["04", "Smart Studio", "Civic Heart"],
  ["05", "Smart Parking", "Transit Court"],
  ["06", "Smart Health", "Civic Heart · care room"],
  ["07", "Smart School", "Civic Heart · school"],
  ["08", "Smart Factory", "Foundry Yards"],
  ["09", "Smart Energy", "Solar Ridge"],
  ["10", "Smart Environment", "Air Garden"],
];

const SCENE_ICONS: Record<PresetSceneId, string> = {
  dawn: "sun",
  rush: "sunset",
  production: "cog",
  eco: "leaf",
  nightwatch: "moon",
};

const scrollToScene = (): void => {
  if (typeof window !== "undefined" && window.innerWidth < 1024) {
    document.getElementById("scene-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
};

const timeLabel = (at: number): string =>
  new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const setSystemOn = (id: SystemId, on: boolean): void => {
  const state = useCity.getState();
  if (state.systems[id].on !== on) state.toggleSystem(id);
};

/* ------------------------------------------------------------------ */
/* System controls                                                     */
/* ------------------------------------------------------------------ */

const SystemControls = ({ def, state }: { def: SystemDef; state: CityState }) => {
  const st = state.systems[def.id];
  const level = Math.round(st.level * 100);
  const setLevel = (value: number) => useCity.getState().setLevel(def.id, value);
  const setTarget = (value: number) => useCity.getState().setTarget(value);

  switch (def.kind) {
    case "lights":
      return (
        <div className="space-y-3">
          <RangeRow
            label="Brightness"
            value={level}
            display={`${level}%`}
            onChange={(value) => setLevel(value / 100)}
            disabled={!st.on}
            ariaLabel={`${def.name} brightness`}
          />
          <div className="flex gap-1.5">
            {[25, 50, 100].map((value) => (
              <QuickButton key={value} active={st.on && level === value} onClick={() => setLevel(value / 100)}>
                {value}%
              </QuickButton>
            ))}
          </div>
          <p className="text-[10.5px] text-muted">{st.on ? "Warm white · 2700 K · dimmable" : "Switched off"}</p>
        </div>
      );
    case "hvac":
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted">Target</span>
            <div className="flex items-center gap-2">
              <StepButton icon={<Icon name="minus" className="h-3.5 w-3.5" />} label="Lower target" onClick={() => setTarget(state.climate.target - 0.5)} />
              <span className="min-w-14 text-center text-[12px] font-semibold tabular-nums">{state.climate.target.toFixed(1)}°</span>
              <StepButton icon={<Icon name="plus" className="h-3.5 w-3.5" />} label="Raise target" onClick={() => setTarget(state.climate.target + 0.5)} />
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[18, 20, 22, 24].map((value) => (
              <QuickButton key={value} active={state.climate.target === value} onClick={() => setTarget(value)}>
                {value}°
              </QuickButton>
            ))}
          </div>
          <p className="text-[10.5px] leading-relaxed text-muted">
            Indoor target is {state.climate.target.toFixed(1)}° · outdoor {state.climate.outdoor.toFixed(1)}° · {state.climate.humidity}% RH
          </p>
        </div>
      );
    case "lock":
      return (
        <div className="space-y-3">
          <div className="flex gap-1.5">
            <QuickButton active={st.on} onClick={() => setSystemOn(def.id, true)}>Locked</QuickButton>
            <QuickButton active={!st.on} onClick={() => setSystemOn(def.id, false)}>Unlocked</QuickButton>
          </div>
          <p className="text-[10.5px] text-muted">RFID badge reader · command acknowledged over MQTT</p>
        </div>
      );
    case "machine":
      return (
        <div className="space-y-3">
          <RangeRow label="Line speed" value={level} display={`${level}%`} onChange={(value) => setLevel(value / 100)} ariaLabel="Assembly line speed" />
          <div className="flex gap-1.5">
            <QuickButton active={!st.on} onClick={() => setLevel(0)}>Idle</QuickButton>
            <QuickButton active={st.on && level < 80} onClick={() => setLevel(0.68)}>Normal</QuickButton>
            <QuickButton active={st.on && level >= 80} onClick={() => setLevel(1)}>Peak</QuickButton>
          </div>
          <p className="text-[10.5px] text-muted">MPU6050 spindle watch · Isolation Forest anomaly model</p>
        </div>
      );
    case "ml":
      return (
        <div className="space-y-3">
          <RangeRow label="Watch sensitivity" value={level} display={st.level.toFixed(2)} onChange={(value) => setLevel(value / 100)} ariaLabel="Watchdog sensitivity" />
          <p className="text-[10.5px] leading-relaxed text-muted">
            {st.on ? `Watching · score ${st.level.toFixed(2)} · alerts route to iot/groupe07/alerts` : "Paused · fixed thresholds only"}
          </p>
        </div>
      );
    case "solar":
      return (
        <div className="space-y-3">
          <RangeRow label="Panel tracking" value={level} display={`${Math.round(12 + st.level * 42)}°`} onChange={(value) => setLevel(value / 100)} disabled={!st.on} ariaLabel="Solar panel tracking" />
          <div className="flex gap-1.5">
            <QuickButton active={!st.on} onClick={() => setSystemOn(def.id, false)}>Parked</QuickButton>
            <QuickButton active={st.on} onClick={() => setSystemOn(def.id, true)}>Tracking</QuickButton>
          </div>
          <p className="text-[10.5px] text-muted">Photovoltaic field · maximum power point estimator</p>
        </div>
      );
    case "turbine":
      return (
        <div className="space-y-3">
          <RangeRow label="Wind response" value={level} display={`${level}%`} onChange={(value) => setLevel(value / 100)} disabled={!st.on} ariaLabel="Wind turbine response" />
          <p className="text-[10.5px] text-muted">Anemometer input · {Math.round(8 + st.level * 32)} km/h nominal</p>
        </div>
      );
    case "battery":
      return (
        <div className="space-y-3">
          <RangeRow label="Charge / supply" value={level} display={`${level}%`} onChange={(value) => setLevel(value / 100)} ariaLabel="Battery charge or supply level" />
          <p className="text-[10.5px] text-muted">{st.on ? "Supplying the city loop" : "Charging from solar and wind"}</p>
        </div>
      );
    case "irrigation": {
      const minutes = 1 + Math.round(st.level * 14);
      return (
        <div className="space-y-3">
          <RangeRow
            label="Run length"
            min={1}
            max={15}
            value={minutes}
            display={`${minutes} min`}
            onChange={(value) => setLevel((value - 1) / 14)}
            disabled={!st.on}
            ariaLabel="Irrigation run length in minutes"
          />
          <div className="flex gap-1.5">
            {[4, 8, 12].map((value) => (
              <QuickButton key={value} active={st.on && minutes === value} onClick={() => setLevel((value - 1) / 14)}>{value} min</QuickButton>
            ))}
          </div>
          <p className="text-[10.5px] text-muted">{st.on ? "Watering now · soil probe feedback active" : "Idle · forecast plan waiting"}</p>
        </div>
      );
    }
    case "gate":
      return (
        <div className="space-y-3">
          <div className="flex gap-1.5">
            <QuickButton active={!st.on} onClick={() => setSystemOn(def.id, false)}>Closed</QuickButton>
            <QuickButton active={st.on} onClick={() => setSystemOn(def.id, true)}>Open</QuickButton>
          </div>
          <p className="text-[10.5px] text-muted">HC-SR04 bay sensors · barrier interlock</p>
        </div>
      );
    case "charger":
      return (
        <div className="space-y-3">
          <RangeRow label="Charge power" value={level} display={`${(7 + st.level * 15).toFixed(1)} kW`} onChange={(value) => setLevel(value / 100)} disabled={!st.on} ariaLabel="EV charger power" />
          <div className="flex gap-1.5">
            {[30, 60, 100].map((value) => (
              <QuickButton key={value} active={st.on && level === value} onClick={() => setLevel(value / 100)}>{value}%</QuickButton>
            ))}
          </div>
          <p className="text-[10.5px] text-muted">Two AC chargers · load shared with the grid battery</p>
        </div>
      );
    case "sensor":
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-[14px] bg-[#eef4ea] px-3 py-2">
            <span className="text-[11px] font-medium text-moss">Air quality index</span>
            <span className="text-[16px] font-semibold tabular-nums text-forest">{state.climate.aqi}</span>
          </div>
          <p className="text-[10.5px] leading-relaxed text-muted">{st.on ? `Armed · PM2.5, temperature and wind reporting every 5 s` : "Muted · sensors still publish telemetry"}</p>
        </div>
      );
    case "transit":
      return (
        <div className="space-y-3">
          <div className="flex gap-1.5">
            <QuickButton active={st.on} onClick={() => setSystemOn(def.id, true)}>In service</QuickButton>
            <QuickButton active={!st.on} onClick={() => setSystemOn(def.id, false)}>Docked</QuickButton>
          </div>
          <p className="text-[10.5px] text-muted">Autonomous shuttle · loop C · Civic Heart stop</p>
        </div>
      );
    case "camera":
      return (
        <div className="space-y-3">
          <div className="flex gap-1.5">
            <QuickButton active={st.on} onClick={() => setSystemOn(def.id, true)}>Armed</QuickButton>
            <QuickButton active={!st.on} onClick={() => setSystemOn(def.id, false)}>Disarmed</QuickButton>
          </div>
          <p className="text-[10.5px] text-muted">{st.on ? "Streaming · 6 streams · motion alerts on" : "Standby · motion alerts off"}</p>
        </div>
      );
    case "store":
      return (
        <div className="space-y-3">
          <RangeRow label="Checkout load" value={level} display={`${level}%`} onChange={(value) => setLevel(value / 100)} disabled={!st.on} ariaLabel="Smart Store checkout load" />
          <div className="flex gap-1.5">
            <QuickButton active={st.on} onClick={() => setSystemOn(def.id, true)}>Open</QuickButton>
            <QuickButton active={!st.on} onClick={() => setSystemOn(def.id, false)}>Closed</QuickButton>
          </div>
          <p className="text-[10.5px] leading-relaxed text-muted">RFID subscriber badge · {Math.round(state.readings.queue ?? 0)} orders in the simulated queue</p>
        </div>
      );
    case "studio": {
      const mode = !st.on || st.level <= 0.33 ? "Standby" : st.level <= 0.66 ? "Presentation" : "Recording";
      return (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            <QuickButton active={mode === "Standby"} onClick={() => setLevel(0.1)}>Standby</QuickButton>
            <QuickButton active={mode === "Presentation"} onClick={() => setLevel(0.5)}>Presentation</QuickButton>
            <QuickButton active={mode === "Recording"} onClick={() => setLevel(0.9)}>Recording</QuickButton>
          </div>
          <p className="text-[10.5px] leading-relaxed text-muted">Sound, light, presence and vibration select the mode · no audio recording</p>
        </div>
      );
    }
    case "health":
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-[14px] bg-[#eef4ea] px-3 py-2">
            <span className="text-[11px] font-medium text-moss">CO₂ indicator</span>
            <span className="text-[15px] font-semibold tabular-nums text-forest">{Math.round(state.readings.co2 ?? 0)} ppm</span>
          </div>
          <div className="flex gap-1.5">
            <QuickButton active={st.on} onClick={() => setSystemOn(def.id, true)}>Monitoring</QuickButton>
            <QuickButton active={!st.on} onClick={() => setSystemOn(def.id, false)}>Paused</QuickButton>
          </div>
          <p className="text-[10.5px] leading-relaxed text-muted">Environmental comfort only · no diagnosis or personal health data</p>
        </div>
      );
    case "school":
      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-[14px] bg-[#eef4ea] px-3 py-2">
            <span className="text-[11px] font-medium text-moss">Room occupancy</span>
            <span className="text-[15px] font-semibold tabular-nums text-forest">{Math.round(state.readings.occupancy ?? 0)} people</span>
          </div>
          <div className="flex gap-1.5">
            <QuickButton active={st.on} onClick={() => setSystemOn(def.id, true)}>Active</QuickButton>
            <QuickButton active={!st.on} onClick={() => setSystemOn(def.id, false)}>Sleep mode</QuickButton>
          </div>
          <p className="text-[10.5px] leading-relaxed text-muted">Aggregated PIR + counter data · occupancy predicted in 15 min</p>
        </div>
      );
    default:
      return null;
  }
};

const SystemRow = ({
  def,
  state,
  open,
  onOpen,
}: {
  def: SystemDef;
  state: CityState;
  open: boolean;
  onOpen: () => void;
}) => {
  const st = state.systems[def.id];
  const selected = state.selected === def.id;

  useEffect(() => {
    if (selected) {
      document.getElementById(`system-${def.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [selected, def.id]);

  return (
    <div
      id={`system-${def.id}`}
      className={`overflow-hidden rounded-[16px] border transition-colors ${
        selected ? "border-forest/25 bg-[#f4f1e9]" : "border-transparent"
      }`}
    >
      <div className="flex items-center gap-2 py-1.5">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
          onClick={() => {
            useCity.getState().selectSystem(def.id);
            onOpen();
          }}
          aria-expanded={open}
          aria-controls={`controls-${def.id}`}
        >
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] ${
              st.on ? "bg-forest text-cream" : "bg-[#e9e6de] text-muted"
            }`}
          >
            <Icon name={def.icon} className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-semibold text-ink">{def.name}</span>
            <span className="block truncate text-[10.5px] text-muted">{systemStatus(state, def.id)}</span>
          </span>
        </button>
        <Switch checked={st.on} onChange={() => useCity.getState().toggleSystem(def.id)} label={`Toggle ${def.name}`} />
        <button
          type="button"
          aria-label={`${open ? "Hide" : "Show"} ${def.name} controls`}
          aria-expanded={open}
          onClick={onOpen}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-white hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
        >
          <Icon name="chevron" className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-90" : ""}`} />
        </button>
      </div>
      {open && (
        <div id={`controls-${def.id}`} className="mx-1 mb-2 rounded-[14px] border border-line bg-[#fbfaf7] p-3">
          <SystemControls def={def} state={state} />
        </div>
      )}
    </div>
  );
};

const SystemsPanel = ({ state }: { state: CityState }) => {
  const [openId, setOpenId] = useState<SystemId | null>(state.selected);

  useEffect(() => {
    if (state.selected) setOpenId(state.selected);
  }, [state.selected]);

  return (
    <div className="panel-enter flex flex-col gap-2.5">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Connected systems</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">{SYSTEMS.length} devices across seven districts. Tap a row to fine-tune it.</p>
          </div>
          <Pill tone="sage">{activeSystemCount(state)} on</Pill>
        </div>
      </Card>
      {SYSTEMS_BY_DISTRICT.map(({ district, systems }) => (
        <Card key={district.id} className="!p-3">
          <div className="mb-2 flex items-center gap-2 px-1">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sage-light text-moss">
              <Icon name={district.icon} className="h-3.5 w-3.5" />
            </span>
            <SectionLabel>{district.name}</SectionLabel>
            <span className="ml-auto text-[9.5px] tabular-nums text-muted">
              {districtCounts(state, district.id).on}/{systems.length} on
            </span>
          </div>
          <div className="space-y-0.5">
            {systems.map((def) => (
              <SystemRow
                key={def.id}
                def={def}
                state={state}
                open={openId === def.id}
                onOpen={() => setOpenId((current) => (current === def.id ? null : def.id))}
              />
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* City / home panel                                                   */
/* ------------------------------------------------------------------ */

const CityPanel = ({ state }: { state: CityState }) => {
  const hvac = state.systems.hvac;
  const currentScene = SCENES.find((scene) => scene.id === state.scene);
  const weather = WEATHER[state.time];
  const climateStatus = !hvac.on
    ? "Climate is resting"
    : state.climate.outdoor - state.climate.target > 1.2
      ? "Cooling gently"
      : state.climate.target - state.climate.outdoor > 1.2
        ? "Warming gently"
        : "Holding steady";

  return (
    <div className="panel-enter flex flex-col gap-2.5">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <SectionLabel>City moments</SectionLabel>
            <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.01em]">{sceneName(state.scene)}</h2>
          </div>
          <Pill tone="plain">{weather.label}</Pill>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">
          {currentScene?.note ?? "Your own blend. Pick a moment to reset the whole city."}
        </p>
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {SCENES.map((scene) => {
            const active = state.scene === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                title={scene.note}
                aria-pressed={active}
                onClick={() => useCity.getState().applyScene(scene.id)}
                className={`flex min-w-0 flex-col items-center gap-1 rounded-[12px] border px-1 py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 ${
                  active ? "border-forest/25 bg-[#f3efe6]" : "border-transparent hover:bg-[#f4f1e9]"
                }`}
              >
                <span className={`flex h-8 w-8 items-center justify-center rounded-full ${active ? "bg-forest text-cream" : "bg-[#e9e6de] text-muted"}`}>
                  <Icon name={SCENE_ICONS[scene.id]} className="h-4 w-4" />
                </span>
                <span className="w-full truncate text-[9.5px] font-semibold text-ink">{scene.name.split(" ")[0]}</span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">City climate</h2>
            <p className="mt-1 text-[11px] text-muted">Live from the rooftop thermostat</p>
          </div>
          <Switch checked={hvac.on} onChange={() => useCity.getState().toggleSystem("hvac")} label="Toggle city climate" />
        </div>
        <div className="mt-3 flex items-center gap-3">
          <ClimateGauge target={state.climate.target} enabled={hvac.on} />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-semibold text-ink">{climateStatus}</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
              The city is {state.climate.outdoor.toFixed(1)}° outdoors at {state.climate.humidity}% humidity. AQI {state.climate.aqi}.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <StepButton icon={<Icon name="minus" className="h-3.5 w-3.5" />} label="Lower city target" onClick={() => useCity.getState().setTarget(state.climate.target - 0.5)} />
              <span className="min-w-14 text-center text-[10.5px] font-semibold tabular-nums">Set {state.climate.target.toFixed(1)}°</span>
              <StepButton icon={<Icon name="plus" className="h-3.5 w-3.5" />} label="Raise city target" onClick={() => useCity.getState().setTarget(state.climate.target + 0.5)} />
            </div>
            <p className="mt-1.5 text-[9.5px] text-muted/75">16° — 28°</p>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Districts</h2>
            <p className="mt-1 text-[11px] text-muted">Tap a district to glide the camera inside.</p>
          </div>
          <Pill tone="sage">7 spaces</Pill>
        </div>
        <div className="mt-3 space-y-1">
          {DISTRICTS.map((district) => {
            const counts = districtCounts(state, district.id);
            const focused = state.view.target === district.id;
            return (
              <button
                key={district.id}
                type="button"
                onClick={() => {
                  useCity.getState().focusDistrict(district.id);
                  scrollToScene();
                }}
                className={`flex w-full items-center gap-3 rounded-[14px] px-2 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 ${
                  focused ? "bg-[#eef1e9]" : "hover:bg-[#f4f1e9]"
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#eef1e9] text-moss">
                  <Icon name={district.icon} className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12px] font-semibold text-ink">{district.name}</span>
                  <span className="block truncate text-[10.5px] text-muted">{counts.total} systems · {counts.on} on</span>
                </span>
                <Icon name="chevron" className="h-4 w-4 shrink-0 text-muted/70" />
              </button>
            );
          })}
        </div>
      </Card>

      <Card className="!bg-[#eef4ea]">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/65 text-moss">
            <Icon name="leaf" className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-[12px] font-semibold text-forest">A calmer city, connected.</h3>
            <p className="mt-1 text-[10.5px] leading-relaxed text-moss/85">
              Sensors listen, models predict, and actuators answer. Every district shares the same MQTT and REST loop.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Energy panel                                                        */
/* ------------------------------------------------------------------ */

const EnergyPanel = ({ state }: { state: CityState }) => {
  const now = new Date().getHours();
  const hours = useMemo(() => hourlyKWh(state, now), [state, now]);
  const today = todayKWh(state, now);
  const live = liveKW(state);
  const generation = generationKW(state);
  const renewable = renewableShare(state);
  const breakdown = districtBreakdown(state);
  const prediction = predictLoad(state);

  return (
    <div className="panel-enter flex flex-col gap-2.5">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <SectionLabel>Today&apos;s energy</SectionLabel>
            <p className="mt-1 font-display text-[42px] leading-none tracking-[-0.02em] text-ink">{today.toFixed(1)} <span className="text-[22px]">kWh</span></p>
          </div>
          <Pill tone="amber">Peak {peakKWh(state, now).toFixed(2)} kW</Pill>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-muted">
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-amber" />
          <span className="font-semibold tabular-nums text-ink">{live.toFixed(1)} kW live</span>
          <span>·</span>
          <span>{generation.toFixed(1)} kW renewable</span>
        </div>
        <div className="mt-2"><Sparkline values={hours} /></div>
        <p className="mt-1 text-[10.5px] text-muted">Live estimate for The Smart City · tariff {TARIFF.toFixed(2)} DH/kWh</p>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">Usage by hour</h2>
          <Pill tone="plain">24 bars</Pill>
        </div>
        <HourChart values={hours} now={now} />
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">Where it goes</h2>
          <Pill tone="sage">Live</Pill>
        </div>
        <div className="mt-3 space-y-3">
          {breakdown.map((row) => (
            <div key={row.id}>
              <div className="flex items-center gap-2 text-[11px]">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: row.color }} />
                <span className="flex-1 text-ink">{row.name}</span>
                <span className="tabular-nums text-muted">{row.kw.toFixed(1)} kW</span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#eeebe4]">
                <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(3, row.share * 100)}%`, backgroundColor: row.color }} />
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[11px]">
          <span className="text-muted">Cost estimate today</span>
          <span className="font-semibold tabular-nums text-ink">{costToday(state, now)} DH</span>
        </div>
      </Card>

      <Card className="!bg-[#eef4ea]">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/65 text-moss">
            <Icon name="sparkle" className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-[12px] font-semibold text-forest">A small shift goes a long way.</h3>
            <p className="mt-1 text-[10.5px] leading-relaxed text-moss/85">
              Renewable share is {Math.round(renewable * 100)}%. The load model predicts {prediction} kW in 15 minutes.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Network / course panel                                              */
/* ------------------------------------------------------------------ */

const NetworkPanel = ({ state }: { state: CityState }) => {
  const feed = state.feed.slice(-9).reverse();
  const endpoints = [
    "/api/measurements/history",
    "/api/predictions",
    "/api/commands",
    "/api/auth/login",
    "/api/events",
  ];

  return (
    <div className="panel-enter flex flex-col gap-2.5">
      <MqttPanel />
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <SectionLabel>IoT course · project 01—10</SectionLabel>
            <h2 className="mt-1 text-[15px] font-semibold">City nervous system</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">ESP32 + Raspberry Pi · MQTT over TLS · REST · local ML</p>
          </div>
          <Pill tone="forest"><span className="live-dot h-1.5 w-1.5 rounded-full bg-cream" /> Live</Pill>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-[14px] bg-[#eef4ea] p-2.5">
            <p className="text-[10px] font-semibold text-moss">MQTT broker</p>
            <p className="mt-1 text-[10px] text-muted">tls://broker · QoS 1</p>
          </div>
          <div className="rounded-[14px] bg-[#f4f1e9] p-2.5">
            <p className="text-[10px] font-semibold text-ink">REST API</p>
            <p className="mt-1 text-[10px] text-muted">JSON · JWT auth</p>
          </div>
        </div>
      </Card>

      <Card>
        <SectionLabel>Course coverage · 10 projects</SectionLabel>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {PROJECTS.map(([number, name, place]) => (
            <div key={number} className="rounded-[11px] bg-[#f7f4ec] px-2 py-1.5">
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] font-bold tabular-nums text-amber">{number}</span>
                <span className="truncate text-[9.5px] font-semibold text-ink">{name}</span>
              </div>
              <p className="mt-0.5 truncate text-[9px] text-muted">{place}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">MQTT topics</h2>
          <Pill tone="plain">groupe07</Pill>
        </div>
        <div className="mt-3 space-y-2">
          {MQTT_TOPICS.map((topic) => (
            <div key={topic.topic} className="flex items-center gap-2 rounded-[12px] bg-[#f7f4ec] px-2.5 py-2">
              <Icon name={topic.topic === "alerts" ? "alert" : topic.topic === "predictions" ? "sparkle" : "radio"} className="h-3.5 w-3.5 shrink-0 text-moss" />
              <div className="min-w-0 flex-1">
                <code className="block truncate text-[10px] font-semibold text-ink">iot/groupe07/{topic.topic}</code>
                <span className="block text-[9.5px] text-muted">{topic.note}</span>
              </div>
              <span className="text-[9.5px] tabular-nums text-muted">{topic.rate}/s</span>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">Live message feed</h2>
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-amber" />
        </div>
        <div className="mt-3 space-y-2">
          {feed.map((item) => (
            <div key={item.id} className="rounded-[12px] border border-line/70 p-2">
              <div className="flex items-center gap-1.5">
                <Icon name={item.direction === "up" ? "arrow-up" : "arrow-down"} className="h-3 w-3 text-moss" />
                <code className="text-[9.5px] font-semibold text-ink">{item.topic}</code>
                <span className="ml-auto text-[9px] text-muted/70">{timeLabel(Date.now())}</span>
              </div>
              <code className="mt-1 block overflow-hidden text-ellipsis whitespace-nowrap text-[9px] leading-relaxed text-muted">{item.payload}</code>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">Sensor readings</h2>
          <Pill tone="sage">{SENSORS.length} nodes</Pill>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {SENSORS.map((sensor) => (
            <button
              key={sensor.id}
              type="button"
              onClick={() => {
                useCity.getState().focusDistrict(sensor.district);
                scrollToScene();
              }}
              className="rounded-[12px] border border-line/70 p-2 text-left transition-colors hover:border-forest/25 hover:bg-[#f4f1e9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
            >
              <span className="block truncate text-[9.5px] font-semibold text-ink">{sensor.name}</span>
              <span className="mt-0.5 block text-[15px] font-semibold tabular-nums text-forest">
                {state.readings[sensor.id] ?? sensor.base}<span className="ml-0.5 text-[9px] font-medium text-muted">{sensor.unit}</span>
              </span>
              <span className="block truncate text-[9px] text-muted">{sensor.hardware} · {DISTRICT_BY_ID[sensor.district].name}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">ML models</h2>
          <Pill tone="plain">{MODELS.length} tasks</Pill>
        </div>
        <div className="mt-3 space-y-2">
          {MODELS.map((model) => (
            <div key={model.id} className="rounded-[12px] bg-[#f7f4ec] p-2.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-sage-light text-moss"><Icon name="cpu" className="h-3.5 w-3.5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10.5px] font-semibold text-ink">{model.target}</p>
                  <p className="truncate text-[9.5px] text-muted">{model.model} · vs {model.baseline}</p>
                </div>
                <span className="text-[11px] font-semibold tabular-nums text-forest">{model.value}{model.unit} <span className="text-[8.5px] text-muted">{model.metric}</span></span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">RFID badges</h2>
          <Icon name="nfc" className="h-4 w-4 text-moss" />
        </div>
        <div className="mt-3 space-y-2">
          {state.badges.slice(0, 5).map((badge) => (
            <div key={badge.id} className="flex items-center gap-2 text-[10px]">
              <Icon name={badge.allowed ? "check" : "alert"} className={`h-3.5 w-3.5 shrink-0 ${badge.allowed ? "text-moss" : "text-clay"}`} />
              <code className="w-[62px] shrink-0 text-[9px] text-muted">{badge.uid}</code>
              <span className="min-w-0 flex-1 truncate text-ink">{badge.holder}</span>
              <span className={`shrink-0 text-[9px] ${badge.allowed ? "text-moss" : "text-clay"}`}>{badge.allowed ? "allowed" : "refused"}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold">Alerts</h2>
          <Pill tone="amber">{state.alerts.length} events</Pill>
        </div>
        <div className="mt-3 space-y-2">
          {state.alerts.slice(0, 4).map((alert) => (
            <div key={alert.id} className="flex items-start gap-2 rounded-[12px] bg-[#f7f4ec] p-2">
              <Icon name={alert.severity === "info" ? "check" : "alert"} className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${alert.severity === "critical" ? "text-clay" : "text-amber"}`} />
              <div>
                <p className="text-[10px] leading-relaxed text-ink">{alert.text}</p>
                <p className="mt-0.5 text-[9px] text-muted">{DISTRICT_BY_ID[alert.district].name} · {timeLabel(alert.at)}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <SectionLabel>REST contract</SectionLabel>
        <div className="mt-2 space-y-1.5">
          {endpoints.map((endpoint) => (
            <code key={endpoint} className="block rounded-lg bg-[#f4f1e9] px-2 py-1.5 text-[10px] text-moss">{endpoint}</code>
          ))}
        </div>
        <p className="mt-2 text-[9.5px] leading-relaxed text-muted">Tables: devices · measurements · users · cards · events · commands · predictions</p>
      </Card>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* Panel shell                                                         */
/* ------------------------------------------------------------------ */

export const RightPanel = () => {
  const state = useCity();
  const setTab = useCity((s) => s.setTab);

  return (
    <aside id="right-panel" className="flex w-full min-w-0 flex-col gap-3 lg:h-full lg:min-h-0 lg:w-[372px] lg:shrink-0 xl:w-[392px]">
      <div role="tablist" aria-label="Control room sections" className="grid grid-cols-4 gap-1 rounded-full border border-line/80 bg-surface p-1 shadow-[0_12px_30px_-24px_rgba(40,50,40,0.5)]">
        {TABS.map((tab) => {
          const active = state.tab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={active ? `panel-${tab.id}` : undefined}
              onClick={() => setTab(tab.id)}
              className={`flex min-w-0 items-center justify-center gap-1.5 rounded-full px-2 py-2 text-[10.5px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 ${
                active ? "bg-forest text-cream" : "text-muted hover:bg-[#f4f1e9] hover:text-ink"
              }`}
            >
              <Icon name={tab.icon} className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>
      <div
        id={`panel-${state.tab}`}
        role="tabpanel"
        aria-labelledby={`tab-${state.tab}`}
        className="thin-scroll flex min-h-0 flex-1 flex-col gap-2.5 lg:overflow-y-auto lg:pr-1 lg:pb-1"
      >
        {state.tab === "city" && <CityPanel state={state} />}
        {state.tab === "systems" && <SystemsPanel state={state} />}
        {state.tab === "energy" && <EnergyPanel state={state} />}
        {state.tab === "network" && <NetworkPanel state={state} />}
      </div>
    </aside>
  );
};
