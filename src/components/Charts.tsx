import { useState } from "react";

const polar = (cx: number, cy: number, radius: number, degrees: number) => {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return { x: cx + radius * Math.cos(radians), y: cy + radius * Math.sin(radians) };
};

export const ClimateGauge = ({
  target,
  enabled,
}: {
  target: number;
  enabled: boolean;
}) => {
  const fraction = Math.min(1, Math.max(0, (target - 16) / 12));
  const circumference = 2 * Math.PI * 54;
  const arc = circumference * 0.75;
  const angle = 135 + fraction * 270;
  const knob = polar(70, 70, 54, angle);

  return (
    <svg
      viewBox="0 0 140 140"
      className="h-[136px] w-[136px] shrink-0"
      role="img"
      aria-label={`Target temperature ${target.toFixed(1)} degrees Celsius`}
    >
      <circle
        cx="70"
        cy="70"
        r="54"
        fill="none"
        stroke="#eae5dc"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={`${arc} ${circumference}`}
        transform="rotate(135 70 70)"
      />
      <circle
        cx="70"
        cy="70"
        r="54"
        fill="none"
        stroke={enabled ? "#24402f" : "#b8b9ae"}
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={`${Math.max(0.001, arc * fraction)} ${circumference}`}
        transform="rotate(135 70 70)"
      />
      {Array.from({ length: 7 }, (_, i) => {
        const a = 135 + (i * 270) / 6;
        const p1 = polar(70, 70, 43, a);
        const p2 = polar(70, 70, 47, a);
        return (
          <line
            key={i}
            x1={p1.x}
            y1={p1.y}
            x2={p2.x}
            y2={p2.y}
            stroke={enabled ? "#24402f" : "#b8b9ae"}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.5"
          />
        );
      })}
      <circle cx={knob.x} cy={knob.y} r="6" fill="#f7f1e7" stroke="#d99a52" strokeWidth="2.5" />
      <circle cx={knob.x} cy={knob.y} r="3.7" fill={enabled ? "#24402f" : "#8b8d82"} />
      <text
        x="70"
        y="70"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#1c2a22"
        fontSize="34"
        fontFamily="Instrument Serif, Georgia, serif"
      >
        {target.toFixed(1)}°
      </text>
      <text
        x="70"
        y="94"
        textAnchor="middle"
        fill="#7a8176"
        fontSize="8"
        fontWeight="700"
        letterSpacing="1.8"
      >
        TARGET
      </text>
    </svg>
  );
};

const hourLabel = (hour: number): string => {
  if (hour === 0) return "12 am";
  if (hour === 12) return "12 pm";
  return hour < 12 ? `${hour} am` : `${hour - 12} pm`;
};

export const HourChart = ({ values, now }: { values: number[]; now: number }) => {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(...values, 0.01);
  const shown = active ?? now;

  return (
    <div>
      <div className="mb-2 flex h-5 items-center justify-between">
        <span className="text-[10px] font-medium text-muted">
          {hourLabel(shown)} · {values[shown]?.toFixed(2) ?? "0.00"} kWh
        </span>
        <span className="text-[9.5px] uppercase tracking-[0.12em] text-muted/70">24 h estimate</span>
      </div>
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-[25%] border-t border-dashed border-line" />
        <div className="pointer-events-none absolute inset-x-0 top-[55%] border-t border-dashed border-line" />
        <div className="pointer-events-none absolute inset-x-0 top-[85%] border-t border-dashed border-line" />
        <div className="relative flex h-28 items-end gap-[3px]">
          {values.map((value, hour) => {
            const isActive = active === hour;
            const isNow = hour === now;
            const dim = active !== null && !isActive;
            return (
              <button
                key={hour}
                type="button"
                className="group relative flex h-full min-w-0 flex-1 items-end rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
                aria-label={`${hourLabel(hour)}: ${value.toFixed(2)} kilowatt-hours`}
                onMouseEnter={() => setActive(hour)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(hour)}
                onBlur={() => setActive(null)}
              >
                <span
                  className={`w-full rounded-t-[3px] transition-all duration-200 ${
                    isNow
                      ? "bg-amber"
                      : hour <= now
                        ? "bg-forest"
                        : "bg-[#d7d2c7]"
                  } ${dim ? "opacity-35" : "opacity-90"}`}
                  style={{ height: `${Math.max(5, (value / max) * 100)}%` }}
                />
                {isActive && (
                  <span className="pointer-events-none absolute bottom-[calc(100%+4px)] left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-forest px-2 py-1 text-[9px] font-semibold text-cream shadow-lg">
                    {hourLabel(hour)} · {value.toFixed(2)} kWh
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex justify-between text-[9px] font-medium text-muted/75">
        <span>12 am</span>
        <span>6 am</span>
        <span>12 pm</span>
        <span>6 pm</span>
        <span>11 pm</span>
      </div>
    </div>
  );
};

export const Sparkline = ({ values, color = "#3f644e" }: { values: number[]; color?: string }) => {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(0.001, max - min);
  const points = values
    .map((value, i) => `${(i / Math.max(1, values.length - 1)) * 100},${28 - ((value - min) / range) * 24}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" className="h-8 w-full" aria-hidden preserveAspectRatio="none">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};
