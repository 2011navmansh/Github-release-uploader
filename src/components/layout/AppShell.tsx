import { useStore } from "../../store";
import { DashboardView } from "../dashboard/DashboardView";
import { ReleasesManager } from "../ReleasesManager";
import { ReposAuth } from "../ReposAuth";
import { TransferLogs } from "../TransferLogs";
import { SettingsView } from "../SettingsView";
import { BandwidthView } from "../BandwidthView";
import { Sidebar } from "./Sidebar";

export function AppShell() {
  const view = useStore((state) => state.view);

  return (
    <div className="flex min-h-0 flex-1">
      <Sidebar />
      <main className="min-w-0 flex-1 overflow-y-auto bg-canvas">
        {view === "uploader" && <DashboardView />}
        {view === "releases" && <ReleasesManager />}
        {view === "repos" && <ReposAuth />}
        {view === "logs" && <TransferLogs />}
        {view === "bandwidth" && <BandwidthView />}
        {view === "settings" && <SettingsView />}
      </main>
    </div>
  );
}
