import { HeroCard } from "./HeroCard";
import { TelemetryChart } from "./TelemetryChart";
import { TelemetryRow } from "./TelemetryRow";
import { QuickSettings } from "./QuickSettings";
import { UploadDeck } from "./UploadDeck";
import { RepoSwitcher } from "./RepoSwitcher";

export function UploaderWorkspace() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex min-h-0 flex-1 gap-3">
        <div className="scroll-thin flex min-w-0 flex-[7] flex-col gap-3 overflow-y-auto pr-1">
          <div className="grid min-h-[340px] flex-[1.3] grid-cols-[minmax(0,1fr)_230px] gap-3">
            <HeroCard />
            <TelemetryChart />
          </div>
          <TelemetryRow />
          <div className="min-h-[92px] flex-1">
            <QuickSettings />
          </div>
        </div>
        <div className="min-w-0 flex-[3]">
          <UploadDeck />
        </div>
      </div>
      <RepoSwitcher />
    </div>
  );
}
