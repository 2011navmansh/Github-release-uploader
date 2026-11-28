import { useEffect, useState } from "react";
import { Minus, Square, X, Github } from "lucide-react";
import { getCurrentWindow } from "@tauri-apps/api/window";

import { useStore } from "../store";
import { formatClock, formatDate } from "../lib/format";

export function TopBar() {
  const [now, setNow] = useState(() => new Date());
  const apiStatusOn = useStore((state) => state.apiStatusOn);
  const setApiStatus = useStore((state) => state.setApiStatus);
  const rateLimit = useStore((state) => state.rateLimit);
  const rateLoading = useStore((state) => state.rateLoading);
  const session = useStore((state) => state.session);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const windowControls = [
    { label: "Minimize", icon: <Minus size={14} />, action: () => getCurrentWindow().minimize() },
    {
      label: "Maximize",
      icon: <Square size={12} />,
      action: () => getCurrentWindow().toggleMaximize(),
    },
    { label: "Close", icon: <X size={15} />, action: () => getCurrentWindow().close() },
  ];

  return (
    <header
      data-tauri-drag-region
      className="drag-region relative z-10 flex h-[46px] shrink-0 items-center gap-3 px-5"
    >
      <div className="flex items-center gap-2.5">
        <div className="flex h-7 w-7 items-center justify-center rounded-[10px] border border-white/20 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
          <Github size={16} className="text-white" />
        </div>
        <div className="leading-none">
          <div className="text-[12px] font-semibold tracking-tight text-white">
            Release Uploader
          </div>
          <div className="mt-[3px] text-[10px] text-white/45">Spatial workspace</div>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2.5 no-drag">
        <div className="hidden text-right leading-none sm:block">
          <div className="tnum text-[13px] font-medium text-white">{formatClock(now)}</div>
          <div className="mt-[3px] text-[10px] text-white/45">{formatDate(now)}</div>
        </div>

        <button
          type="button"
          onClick={() => setApiStatus(!apiStatusOn)}
          title="GitHub API status"
          className={`glass-pill no-drag flex h-[26px] items-center gap-1.5 px-2.5 text-[10px] transition-colors duration-200 ${
            apiStatusOn ? "text-white" : "text-white/45"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              rateLoading
                ? "bg-amber-300"
                : apiStatusOn
                  ? "bg-[#38BDF8] shadow-[0_0_8px_rgba(56,189,248,0.9)]"
                  : "bg-white/35"
            }`}
          />
          <span className="tnum">
            {!apiStatusOn
              ? "API off"
              : rateLimit
                ? `${rateLimit.remaining.toLocaleString()} / ${rateLimit.limit.toLocaleString()}`
                : session
                  ? "GitHub API"
                  : "API"}
          </span>
        </button>

        <div className="glass-pill flex items-center gap-0.5 p-0.5">
          {windowControls.map((control) => (
            <button
              key={control.label}
              type="button"
              aria-label={control.label}
              title={control.label}
              onClick={control.action}
              className="no-drag flex h-[22px] w-[26px] items-center justify-center rounded-full text-white/60 transition-colors duration-150 hover:bg-white/15 hover:text-white"
            >
              {control.icon}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
