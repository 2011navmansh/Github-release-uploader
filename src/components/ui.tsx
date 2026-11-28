import type { ReactNode } from "react";

export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={on}
      onClick={(event) => {
        event.stopPropagation();
        onChange();
      }}
      className={`no-drag toggle-track relative h-[18px] w-[32px] shrink-0 rounded-full border ${
        on
          ? "border-sky-300/50 bg-[#38BDF8]"
          : "border-white/20 bg-white/15"
      }`}
    >
      <span
        className="toggle-knob absolute left-[2px] top-[2px] h-[12px] w-[12px] rounded-full bg-white shadow-sm"
        style={{ transform: on ? "translateX(14px)" : "translateX(0)" }}
      />
    </button>
  );
}

export function IconButton({
  children,
  onClick,
  title,
  active = false,
  disabled = false,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  title: string;
  active?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.();
      }}
      className={`no-drag flex h-8 w-8 items-center justify-center rounded-[11px] border transition-all duration-200 ease-spatial ${
        active
          ? "border-sky-300/40 bg-sky-400/25 text-white"
          : "border-white/12 bg-white/[0.06] text-white/70 hover:bg-white/[0.12] hover:text-white"
      } disabled:cursor-not-allowed disabled:opacity-35 ${className}`}
    >
      {children}
    </button>
  );
}

export function MiniPill({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: ReactNode;
}) {
  return (
    <div className="glass-subcard flex min-w-0 flex-1 flex-col justify-center gap-1 px-3 py-2">
      <div className="flex items-center gap-1.5 text-white/55">
        {icon}
        <span className="label truncate">{label}</span>
      </div>
      <div className="tnum truncate text-[17px] font-semibold leading-none text-white">
        {value}
      </div>
    </div>
  );
}

export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="heading truncate text-[15px]">{title}</div>
        {subtitle && <div className="label mt-0.5 truncate">{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

export function SelectField({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  label: string;
}) {
  return (
    <label className="block min-w-0">
      <span className="label mb-1 block">{label}</span>
      <select
        className="field no-drag appearance-none pr-6"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
