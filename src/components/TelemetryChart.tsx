import { useMemo } from "react";
import { BarChart3 } from "lucide-react";

import { useStore } from "../store";

export function TelemetryChart() {
  const history = useStore((state) => state.history);

  const { days, counts, peak, peakIndex, total } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const days = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(today);
      date.setDate(today.getDate() - (5 - index));
      return date;
    });
    const counts = days.map((day) =>
      history.filter((entry) => {
        if (entry.Status !== 2) return false;
        const finished = new Date(entry.FinishedAt);
        return (
          finished.getFullYear() === day.getFullYear() &&
          finished.getMonth() === day.getMonth() &&
          finished.getDate() === day.getDate()
        );
      }).length,
    );
    const peak = Math.max(0, ...counts);
    return {
      days,
      counts,
      peak,
      peakIndex: counts.indexOf(peak),
      total: counts.reduce((sum, value) => sum + value, 0),
    };
  }, [history]);

  return (
    <section className="glass flex h-full min-h-0 flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="label">Release telemetry</div>
          <div className="heading mt-1 text-[14px]">Upload activity</div>
        </div>
        <div className="flex h-7 w-7 items-center justify-center rounded-[10px] border border-white/12 bg-white/[0.06] text-white/55">
          <BarChart3 size={14} />
        </div>
      </div>

      <div className="mt-3 flex h-[120px] items-end justify-between gap-1.5">
        {counts.map((count, index) => {
          const active = peak > 0 && index === peakIndex;
          const height = count === 0 ? 6 : 20 + (88 * count) / Math.max(1, peak);
          return (
            <div key={index} className="relative flex h-full flex-1 items-end justify-center">
              {active && (
                <div
                  className="glass-pill tnum absolute -top-2 whitespace-nowrap px-2 py-0.5 text-[9px] font-semibold text-white shadow-[0_6px_18px_rgba(0,0,0,0.3)]"
                  style={{ transform: "translateZ(0)" }}
                >
                  {count} upload{count === 1 ? "" : "s"}
                </div>
              )}
              <div
                className={`w-full max-w-[20px] rounded-[7px] border transition-[height,background] duration-300 ease-spatial ${
                  active
                    ? "border-sky-200/50 bg-gradient-to-t from-sky-500/80 to-sky-300 shadow-[0_0_16px_rgba(56,189,248,0.45)]"
                    : "border-white/12 bg-white/15"
                }`}
                style={{ height }}
              />
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex justify-between gap-1.5">
        {days.map((day, index) => (
          <span
            key={index}
            className={`tnum flex-1 text-center text-[9px] ${
              peak > 0 && index === peakIndex ? "text-sky-200" : "text-white/40"
            }`}
          >
            {day.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 3)}
          </span>
        ))}
      </div>

      <div className="label mt-auto pt-2">
        {total === 0 ? "No uploads recorded yet" : `${total} file(s) in 6 days`}
      </div>
    </section>
  );
}
