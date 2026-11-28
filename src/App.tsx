import { useEffect } from "react";
import { CloudUpload } from "lucide-react";

import { useStore } from "./store";
import { TopBar } from "./components/TopBar";
import { Dock } from "./components/Dock";
import { UploaderWorkspace } from "./components/UploaderWorkspace";
import { ReleasesManager } from "./components/ReleasesManager";
import { ReposAuth } from "./components/ReposAuth";
import { TransferLogs } from "./components/TransferLogs";
import { SettingsView } from "./components/SettingsView";
import { LoginScreen } from "./components/LoginScreen";
import { SetupOverlay } from "./components/SetupOverlay";
import { ToastStack } from "./components/ToastStack";

export default function App() {
  const initialize = useStore((state) => state.initialize);
  const view = useStore((state) => state.view);
  const theme = useStore((state) => state.theme);
  const session = useStore((state) => state.session);
  const dragging = useStore((state) => state.dragging);
  const getRateLimit = useStore((state) => state.getRateLimit);
  const apiStatusOn = useStore((state) => state.apiStatusOn);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (session && apiStatusOn) void getRateLimit();
  }, [session, apiStatusOn, getRateLimit]);

  return (
    <div
      className={`absolute inset-0 overflow-hidden ${
        theme === "light" ? "theme-light" : ""
      }`}
    >
      <div className="ambient-layer" aria-hidden />
      <div className="ambient-vignette" aria-hidden />

      <div className="glass-shell absolute inset-y-[10px] left-[76px] right-[10px] flex flex-col overflow-hidden">
        <TopBar />
        <div className="min-h-0 flex-1 px-4 pb-2">
          {!session ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <div className="heading text-[20px]">Sign in to continue</div>
                <div className="label mt-2">
                  Token, browser OAuth and device code are all supported.
                </div>
              </div>
            </div>
          ) : view === "uploader" ? (
            <UploaderWorkspace />
          ) : view === "releases" ? (
            <ReleasesManager />
          ) : view === "repos" ? (
            <ReposAuth />
          ) : view === "logs" ? (
            <TransferLogs />
          ) : (
            <SettingsView />
          )}
        </div>
      </div>

      {session && <Dock />}

      {dragging && session && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-sky-500/10 backdrop-blur-[2px]">
          <div className="glass-pill flex items-center gap-2 px-5 py-3 text-[13px] font-medium text-white shadow-[0_20px_50px_rgba(0,0,0,0.35)]">
            <CloudUpload size={18} /> Release to add files
          </div>
        </div>
      )}

      <SetupOverlay />
      <LoginScreen />
      <ToastStack />
    </div>
  );
}
