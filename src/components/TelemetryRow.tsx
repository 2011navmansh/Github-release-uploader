import { Gauge, TimerReset, Tags, RefreshCw } from "lucide-react";

import { useStore } from "../store";
import { formatSpeed } from "../lib/format";

function Card({
  label,
  value,
  caption,
  icon,
  action,
}: {
  label: string;
  value: string;
  caption: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="glass hover-card flex min-h-[78px] flex-col justify-between px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-white/55">
          {icon}
          <span className="label">{label}</span>
        </div>
        {action}
      </div>
      <div>
        <div className="tnum truncate text-[19px] font-semibold leading-none text-white">{value}</div>
        <div className="label mt-1.5 truncate">{caption}</div>
      </div>
    </section>
  );
}

export function TelemetryRow() {
  const speed = useStore((state) =>
    state.uploads
      .filter((item) => item.status === "uploading")
      .reduce((sum, item) => sum + item.bytesPerSecond, 0),
  );
  const rateLimit = useStore((state) => state.rateLimit);
  const rateLoading = useStore((state) => state.rateLoading);
  const releases = useStore((state) => state.releases.length);
  const getRateLimit = useStore((state) => state.getRateLimit);
  const selectedRepo = useStore((state) => state.selectedRepo);

  return (
    <div className="grid grid-cols-3 gap-3">
      <Card
        label="Live speed"
        value={formatSpeed(speed)}
        caption={speed > 0 ? "Across active uploads" : "Idle"}
        icon={<Gauge size={12} />}
      />
      <Card
        label="API rate limit"
        value={
          rateLimit
            ? `${rateLimit.remaining.toLocaleString()} / ${rateLimit.limit.toLocaleString()}`
            : "— / —"
        }
        caption={rateLimit ? "REST requests remaining" : "Not loaded"}
        icon={<TimerReset size={12} />}
        action={
          <button
            type="button"
            title="Refresh rate limit"
            onClick={() => void getRateLimit()}
            className="no-drag text-white/40 transition-colors hover:text-white"
          >
            <RefreshCw size={12} className={rateLoading ? "animate-spin" : ""} />
          </button>
        }
      />
      <Card
        label="Total releases"
        value={releases.toString()}
        caption={selectedRepo ? selectedRepo.split("/").pop() || "Repository" : "No repository"}
        icon={<Tags size={12} />}
      />
    </div>
  );
}
