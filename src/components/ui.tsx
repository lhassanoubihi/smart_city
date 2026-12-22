import type { ReactNode } from "react";

export const Card = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={`rounded-[24px] border border-line/85 bg-surface p-4 shadow-[0_24px_50px_-38px_rgba(40,50,40,0.5)] sm:p-[18px] ${className}`}
  >
    {children}
  </div>
);

export const Switch = ({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={(event) => {
      event.stopPropagation();
      onChange();
    }}
    className={`relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/45 focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-40 ${
      checked ? "bg-forest" : "bg-[#ddd7cb]"
    }`}
  >
    <span
      className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
        checked ? "translate-x-[19px]" : "translate-x-[3px]"
      }`}
    />
  </button>
);

export const QuickButton = ({
  children,
  onClick,
  active = false,
  ariaLabel,
}: {
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  ariaLabel?: string;
}) => (
  <button
    type="button"
    onClick={(event) => {
      event.stopPropagation();
      onClick();
    }}
    aria-pressed={active}
    aria-label={ariaLabel}
    className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 ${
      active
        ? "bg-forest text-cream"
        : "border border-line bg-[#f7f4ec] text-muted hover:border-forest/30 hover:text-ink"
    }`}
  >
    {children}
  </button>
);

export const StepButton = ({
  icon,
  onClick,
  label,
  disabled = false,
}: {
  icon: ReactNode;
  onClick: () => void;
  label: string;
  disabled?: boolean;
}) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    disabled={disabled}
    onClick={(event) => {
      event.stopPropagation();
      onClick();
    }}
    className="flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-forest/35 hover:text-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/40 disabled:opacity-40"
  >
    {icon}
  </button>
);

export const Pill = ({
  children,
  tone = "sage",
}: {
  children: ReactNode;
  tone?: "sage" | "amber" | "forest" | "plain";
}) => {
  const tones: Record<string, string> = {
    sage: "bg-sage-light text-moss",
    amber: "bg-honey/50 text-[#8a5d2b]",
    forest: "bg-forest text-cream",
    plain: "border border-line bg-[#f7f4ec] text-muted",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-[0.02em] ${tones[tone]}`}
    >
      {children}
    </span>
  );
};

export const RangeRow = ({
  label,
  value,
  display,
  onChange,
  disabled = false,
  min = 0,
  max = 100,
  step = 1,
  color = "#24402f",
  ariaLabel,
}: {
  label: string;
  value: number;
  display: string;
  onChange: (value: number) => void;
  disabled?: boolean;
  min?: number;
  max?: number;
  step?: number;
  color?: string;
  ariaLabel?: string;
}) => {
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-[11px] font-medium text-muted">{label}</span>
        <span className="text-[11px] font-semibold tabular-nums text-ink">{display}</span>
      </div>
      <input
        type="range"
        className="city-range mt-2"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-label={ariaLabel ?? label}
        onChange={(event) => onChange(Number(event.target.value))}
        style={
          {
            "--range-fill": `${fill}%`,
            "--range-color": color,
          } as React.CSSProperties
        }
      />
    </div>
  );
};

export const SectionLabel = ({ children }: { children: ReactNode }) => (
  <p className="text-[9.5px] font-semibold uppercase tracking-[0.18em] text-muted/80">{children}</p>
);
