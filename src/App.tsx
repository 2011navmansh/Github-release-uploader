import { useEffect } from "react";

import { useStore } from "./store";
import type { ViewId } from "./types";
import { TitleBar } from "./components/layout/TitleBar";
import { AppShell } from "./components/layout/AppShell";
import { LoginScreen } from "./components/LoginScreen";
import { SetupOverlay } from "./components/SetupOverlay";
import { DragOverlay } from "./components/DragOverlay";
import { ToastStack } from "./components/ToastStack";

export default function App() {
  const initialize = useStore((state) => state.initialize);
  const session = useStore((state) => state.session);
  const theme = useStore((state) => state.theme);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    const views: Record<string, ViewId> = {
      F1: "uploader", F2: "releases", F3: "repos", F4: "logs", F5: "bandwidth", F6: "settings",
    };
    const onKey = (event: KeyboardEvent) => {
      const store = useStore.getState();
      if (views[event.key]) {
        event.preventDefault();
        store.setView(views[event.key]);
      } else if (event.key === "F7") {
        event.preventDefault();
        store.setTheme(store.theme === "dark" ? "light" : "dark");
      } else if (event.key === "F8") {
        event.preventDefault();
        store.applyDemo();
      } else if (event.key === "F9") {
        event.preventDefault();
        store.setView("uploader");
        useStore.setState({
          setupFiles: [
            { path: "C:\\Downloads\\release-tools-2.0.0-x64.msi", name: "release-tools-2.0.0-x64.msi", sizeText: "48.2 MB" },
            { path: "C:\\Downloads\\release-tools-2.0.0-arm64.msi", name: "release-tools-2.0.0-arm64.msi", sizeText: "43.4 MB" },
            { path: "C:\\Downloads\\checksums.txt", name: "checksums.txt", sizeText: "2 KB" },
          ],
          setupTag: "v2.0.0",
          setupTitle: "Release 2.0.0",
        });
      } else if (event.key === "F10") {
        event.preventDefault();
        store.setView("uploader");
        useStore.setState({ dragging: true });
      } else if (event.key === "F11") {
        event.preventDefault();
        useStore.setState({ dragging: false, setupFiles: null });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#09090b" : "#f7f8fa");
  }, [theme]);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-canvas text-ink">
      <TitleBar />
      {session ? <AppShell /> : <LoginScreen />}
      <SetupOverlay />
      <DragOverlay />
      <ToastStack />
    </div>
  );
}
