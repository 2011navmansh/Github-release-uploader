import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { useStore } from "./store";
import { TopBar } from "./components/TopBar";
import { UploaderWorkspace } from "./components/UploaderWorkspace";
import { RepoSwitcher } from "./components/RepoSwitcher";
import "./index.css";

useStore.setState({
  session: {
    token: "test",
    login: "tester",
    name: "Tester",
    avatarUrl: "",
    id: 1,
  } as never,
  selectedRepo: "premiumapps1-design/release-f7d85b07279fca",
  pinnedRepos: [
    "premiumapps1-design/release-f7d85b07279fca",
    "akdabatda/6666",
    "ANkovv-copyrighted/verbose-invention",
  ],
  setupTag: "v20261128-1733",
  setupTitle: "Release 2026-11-28",
  releases: Array.from({ length: 9 }, (_, index) => ({
    id: index + 1,
    tag_name: `v${index}`,
    name: "Release",
    draft: false,
    prerelease: false,
    target_commitish: "main",
    assets: [],
  })) as never,
  rateLimit: { limit: 5000, remaining: 4992 } as never,
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <div className="relative overflow-hidden" style={{ width: 1366, height: 768 }}>
      <div className="ambient-layer" aria-hidden />
      <div className="ambient-vignette" aria-hidden />
      <div className="glass-shell absolute inset-y-[10px] left-[76px] right-[10px] flex flex-col overflow-hidden">
        <TopBar />
        <div className="min-h-0 flex-1 px-4 pb-2">
          <UploaderWorkspace />
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0">
        <RepoSwitcher />
      </div>
    </div>
  </StrictMode>,
);
