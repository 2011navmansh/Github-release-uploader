import {
  CheckCircle2,
  XCircle,
  Clock3,
  Link2,
  ExternalLink,
  Trash2,
  Eraser,
} from "lucide-react";

import { useStore } from "../store";
import { formatSize, linkFor, tagLinkFor } from "../lib/format";
import { IconButton, SectionHeading } from "./ui";
import { STATUS_LABEL, type UploadStatus } from "../types";

const STATUS_KEYS: UploadStatus[] = [
  "queued",
  "uploading",
  "completed",
  "canceled",
  "paused",
  "failed",
];

export function TransferLogs() {
  const history = useStore((state) => state.history);
  const uploads = useStore((state) => state.uploads);
  const copyLink = useStore((state) => state.copyLink);
  const openLink = useStore((state) => state.openLink);
  const clearHistory = useStore((state) => state.clearHistory);
  const removeUpload = useStore((state) => state.removeUpload);

  return (
    <section className="glass flex h-full min-h-0 flex-col p-4">
      <SectionHeading
        title="Transfer logs"
        subtitle={`${history.length} saved record(s) · ${uploads.length} in queue`}
        action={
          <IconButton
            title="Clear all history"
            onClick={() => void clearHistory().then(() => undefined)}
          >
            <Eraser size={13} />
          </IconButton>
        }
      />

      {uploads.length > 0 && (
        <div className="mt-3">
          <div className="label mb-1.5">Current queue</div>
          <div className="scroll-thin flex max-h-[110px] gap-1.5 overflow-x-auto pb-1">
            {uploads.map((item) => (
              <div key={item.id} className="glass-subcard min-w-[150px] p-2">
                <div className="truncate text-[10px] font-medium text-white">{item.fileName}</div>
                <div className="tnum mt-1 h-[3px] overflow-hidden rounded-full bg-white/12">
                  <div
                    className="progress-fill h-full rounded-full bg-sky-400"
                    style={{ transform: `scaleX(${item.progress / 100})` }}
                  />
                </div>
                <div className="label mt-1 flex items-center justify-between gap-1">
                  <span>{STATUS_LABEL[item.status]}</span>
                  <button
                    type="button"
                    className="no-drag hover:text-white"
                    onClick={() => removeUpload(item.id)}
                  >
                    <Trash2 size={9} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="scroll-thin mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
        {history.length === 0 && (
          <div className="flex h-full items-center justify-center text-[12px] text-white/40">
            No transfers recorded yet.
          </div>
        )}
        {history.map((entry, index) => {
          const status = STATUS_KEYS[entry.Status] ?? "failed";
          const link = linkFor(entry.Repository, entry.TagName, entry.FileName);
          return (
            <div key={`${entry.FilePath}-${index}`} className="glass-subcard flex items-center gap-3 p-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                  status === "completed"
                    ? "border-emerald-200/30 bg-emerald-400/15 text-emerald-200"
                    : status === "failed" || status === "canceled"
                      ? "border-rose-200/30 bg-rose-400/15 text-rose-200"
                      : "border-white/15 bg-white/[0.06] text-white/60"
                }`}
              >
                {status === "completed" ? (
                  <CheckCircle2 size={14} />
                ) : status === "failed" || status === "canceled" ? (
                  <XCircle size={14} />
                ) : (
                  <Clock3 size={14} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-medium text-white">{entry.FileName}</div>
                <div className="label truncate">
                  {entry.Repository} · {entry.TagName} · {formatSize(entry.FileSizeBytes)}
                </div>
                {entry.ErrorMessage && (
                  <div className="mt-0.5 truncate text-[10px] text-rose-200/70">
                    {entry.ErrorMessage}
                  </div>
                )}
              </div>
              <div className="label tnum shrink-0">
                {new Date(entry.FinishedAt).toLocaleString()}
              </div>
              <div className="flex shrink-0 gap-1">
                <IconButton title="Copy direct link" onClick={() => void copyLink(link)}>
                  <Link2 size={12} />
                </IconButton>
                <IconButton
                  title="Open release"
                  onClick={() => void openLink(tagLinkFor(entry.Repository, entry.TagName))}
                >
                  <ExternalLink size={12} />
                </IconButton>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
