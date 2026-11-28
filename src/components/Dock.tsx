import {
  LayoutDashboard,
  Tags,
  FolderGit2,
  ScrollText,
  Settings,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";

import { useStore } from "../store";
import type { ViewId } from "../types";

const ITEMS: { id: ViewId; label: string; icon: ReactNode }[] = [
  { id: "uploader", label: "Uploader Workspace", icon: <LayoutDashboard size={17} /> },
  { id: "releases", label: "Releases Manager", icon: <Tags size={17} /> },
  { id: "repos", label: "Repos & Auth", icon: <FolderGit2 size={17} /> },
  { id: "logs", label: "Transfer Logs", icon: <ScrollText size={17} /> },
];

export function Dock() {
  const view = useStore((state) => state.view);
  const setView = useStore((state) => state.setView);
  const login = useStore((state) => state.session?.login ?? "");

  return (
    <nav
      aria-label="Main navigation"
      className="glass-pill absolute left-[10px] top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-1.5 px-1.5 py-2.5"
    >
      {ITEMS.map((item) => {
        const active = view === item.id;
        return (
          <button
            key={item.id}
            type="button"
            title={item.label}
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
            onClick={() => setView(item.id)}
            className={`no-drag relative flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 ease-spatial ${
              active
                ? "border border-sky-200/40 bg-sky-400/25 text-white shadow-[0_0_18px_rgba(56,189,248,0.45),inset_0_1px_0_rgba(255,255,255,0.35)]"
                : "border border-transparent text-white/55 hover:bg-white/10 hover:text-white"
            }`}
          >
            {item.icon}
          </button>
        );
      })}

      <div className="my-0.5 h-px w-6 bg-white/12" />

      <button
        type="button"
        title="Settings & profile"
        aria-label="Settings & profile"
        onClick={() => setView("settings")}
        className={`no-drag flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-200 ease-spatial ${
          view === "settings"
            ? "border-sky-200/40 bg-sky-400/25 text-white shadow-[0_0_18px_rgba(56,189,248,0.45)]"
            : "border-white/10 bg-white/[0.06] text-white/60 hover:text-white"
        }`}
      >
        <Settings size={17} />
      </button>
      <div
        title={login || "Not signed in"}
        className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-gradient-to-br from-sky-400/70 to-indigo-500/60 text-[10px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
      >
        {login ? login.slice(0, 2).toUpperCase() : <UserRound size={13} />}
      </div>
    </nav>
  );
}
