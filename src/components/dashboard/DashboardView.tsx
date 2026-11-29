import { CalendarDays, Plus } from "lucide-react";

import { useStore } from "../../store";
import { Button } from "../ui";
import { QuickSettings } from "../QuickSettings";
import { TelemetryChart } from "../TelemetryChart";
import { AccountCard } from "./AccountCard";
import { BandwidthCard } from "./BandwidthCard";
import { DropZone } from "./DropZone";
import { LiveTransferCard } from "./LiveTransferCard";
import { RepoSwitcher } from "./RepoSwitcher";
import { StatsBar } from "./StatsBar";
import { UploadsTable } from "./UploadsTable";

export function DashboardView() {
  const openFilePicker = useStore((state) => state.openFilePicker);
  const today = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="mx-auto w-full max-w-[1440px] px-7 py-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">Dashboard</h1>
          <p className="mt-1 text-[12px] text-muted">
            Publish releases, monitor uploads and control your bandwidth.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-panel px-3 text-[11px] text-muted">
            <CalendarDays className="h-3.5 w-3.5" />
            {today}
          </span>
          <Button variant="primary" onClick={() => void openFilePicker()}>
            <Plus className="h-4 w-4" />
            New release
          </Button>
        </div>
      </div>

      <div className="mt-4">
        <RepoSwitcher />
      </div>
      <div className="mt-3">
        <StatsBar />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-[1.55fr_1fr]">
        <DropZone />
        <LiveTransferCard />
      </div>
      <div className="mt-3">
        <UploadsTable />
      </div>
      <div className="mt-3">
        <QuickSettings />
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-3">
        <BandwidthCard />
        <TelemetryChart />
        <AccountCard />
      </div>
    </div>
  );
}
