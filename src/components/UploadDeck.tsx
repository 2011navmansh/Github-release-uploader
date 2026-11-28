import { useEffect, useState } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Trash2,
  Link2,
  ExternalLink,
  X,
  Radio,
} from "lucide-react";

import { useStore } from "../store";
import { formatClock, formatEta, formatSize, formatSpeed } from "../lib/format";
import { IconButton } from "./ui";

const RADIUS = 66;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const ARC = CIRCUMFERENCE * 0.75;

export function UploadDeck() {
  const uploads = useStore((state) => state.uploads);
  const startOrResume = useStore((state) => state.startOrResume);
  const pauseUpload = useStore((state) => state.pauseUpload);
  const retryAll = useStore((state) => state.retryAll);
  const clearAll = useStore((state) => state.clearAll);
  const copyLink = useStore((state) => state.copyLink);
  const openLink = useStore((state) => state.openLink);
  const cancelUploadById = useStore((state) => state.cancelUploadById);
  const apiStatusOn = useStore((state) => state.apiStatusOn);
  const setApiStatus = useStore((state) => state.setApiStatus);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const active = uploads.find((item) =>
    ["uploading", "queued", "paused", "failed"].includes(item.status),
  );
  const completed = uploads.filter((item) => item.status === "completed").length;
  const progress =
    active?.progress ??
    (uploads.length === 0 ? 0 : (100 * completed) / uploads.length);
  const safeProgress = Math.max(0, Math.min(100, progress));
  const elapsed = active?.startedAt ? Math.max(0, (now - active.startedAt) / 1000) : 0;

  return (
    <section className="glass flex h-full min-h-0 flex-col overflow-hidden p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="label">Live session</div>
          <div className="tnum mt-1 text-[16px] font-semibold text-white">
            {formatClock(new Date(now))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setApiStatus(!apiStatusOn)}
          title="GitHub API status"
          className={`glass-pill no-drag flex items-center gap-1.5 px-2.5 py-1.5 text-[10px] ${
            apiStatusOn ? "text-white" : "text-white/45"
          }`}
        >
          <Radio size={11} className={apiStatusOn ? "text-sky-300" : "text-white/40"} />
          {apiStatusOn ? "API live" : "API off"}
        </button>
      </div>

      <div className="relative mx-auto mt-3 flex h-[200px] w-[200px] shrink-0 items-center justify-center">
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-0">
          <defs>
            <linearGradient id="dialGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#67E8F9" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
            <filter id="dialGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <circle
            cx="90"
            cy="90"
            r={RADIUS}
            fill="none"
            stroke="rgba(255,255,255,0.11)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${ARC} ${CIRCUMFERENCE}`}
            transform="rotate(135 90 90)"
          />
          <circle
            cx="90"
            cy="90"
            r={RADIUS}
            fill="none"
            stroke="url(#dialGradient)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${(ARC * safeProgress) / 100} ${CIRCUMFERENCE}`}
            transform="rotate(135 90 90)"
            filter="url(#dialGlow)"
            className="dial-arc"
          />
        </svg>
        <div className="pointer-events-none absolute flex flex-col items-center">
          <div className="tnum text-[43px] font-light leading-none tracking-[-0.04em] text-white">
            {Math.round(safeProgress)}<span className="text-[22px] text-white/70">%</span>
          </div>
          <div className="label mt-1.5">Total upload</div>
          <div className="mt-1 max-w-[150px] truncate text-center text-[10px] text-white/45">
            {active ? `${active.status} · ${active.fileName}` : uploads.length ? "Queue idle" : "No active upload"}
          </div>
        </div>
      </div>

      <div className="mt-1 grid grid-cols-4 gap-2">
        <DeckButton icon={<Play size={15} />} label="Start" onClick={startOrResume} primary />
        <DeckButton
          icon={<Pause size={15} />}
          label="Pause"
          onClick={() => active && pauseUpload(active.id)}
          disabled={!active || !["uploading", "queued"].includes(active.status)}
        />
        <DeckButton icon={<RotateCcw size={15} />} label="Retry" onClick={retryAll} />
        <DeckButton icon={<Trash2 size={15} />} label="Clear" onClick={clearAll} />
      </div>

      <div className="glass mt-3 flex min-h-0 flex-1 flex-col justify-end rounded-[18px] p-3.5">
        <div className="label">Active file</div>
        <div className="mt-1 truncate text-[13px] font-medium text-white">
          {active?.fileName ?? "No file selected"}
        </div>
        <div className="label mt-0.5 truncate">
          {active ? `${active.tagName} · ${formatSize(active.fileSizeBytes)}` : "Drop files to begin"}
        </div>

        <div className="mt-3 h-[6px] overflow-hidden rounded-full bg-white/12">
          <div
            className="progress-fill h-full rounded-full bg-gradient-to-r from-cyan-300 via-sky-400 to-blue-500 shadow-[0_0_12px_rgba(56,189,248,0.65)]"
            style={{ transform: `scaleX(${(active?.progress ?? safeProgress) / 100})` }}
          />
        </div>
        <div className="tnum mt-2 flex items-center justify-between text-[10px] text-white/55">
          <span>{formatSpeed(active?.bytesPerSecond ?? 0)}</span>
          <span>
            {formatEta(elapsed)} / {formatEta(active?.etaSeconds ?? 0)}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <IconButton
              title="Copy direct link"
              onClick={() => active && void copyLink(active.directLink)}
              disabled={!active}
            >
              <Link2 size={13} />
            </IconButton>
            <IconButton
              title="Open release"
              onClick={() => active && void openLink(active.tagLink)}
              disabled={!active}
            >
              <ExternalLink size={13} />
            </IconButton>
          </div>
          <IconButton
            title="Cancel upload"
            onClick={() => active && cancelUploadById(active.id)}
            disabled={!active || active.status === "completed"}
          >
            <X size={13} />
          </IconButton>
        </div>
      </div>
    </section>
  );
}

function DeckButton({
  icon,
  label,
  onClick,
  primary = false,
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={`no-drag flex aspect-square flex-col items-center justify-center gap-1 rounded-[13px] border text-[9px] transition-all duration-200 ease-spatial ${
        primary
          ? "border-sky-200/45 bg-sky-400/25 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_16px_rgba(56,189,248,0.25)]"
          : "border-white/12 bg-white/[0.06] text-white/65 hover:bg-white/[0.12] hover:text-white"
      } disabled:cursor-not-allowed disabled:opacity-35`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}
