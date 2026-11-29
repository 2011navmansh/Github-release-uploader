import {
  CheckCircle2,
  Clock3,
  Copy,
  Eraser,
  Link2,
  Trash2,
  XCircle,
} from "lucide-react";

import { useStore } from "../store";
import { formatSize, linkFor, tagLinkFor } from "../lib/format";
import type { UploadStatus } from "../types";
import { Card, IconButton, Progress, SectionHeading, StatusBadge } from "./ui";

const STATUS_KEYS: UploadStatus[] = ["queued", "uploading", "completed", "canceled", "paused", "failed"];

export function TransferLogs() {
  const history = useStore((state) => state.history);
  const uploads = useStore((state) => state.uploads);
  const copyLink = useStore((state) => state.copyLink);
  const clearHistory = useStore((state) => state.clearHistory);
  const removeUpload = useStore((state) => state.removeUpload);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-7 py-6">
      <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">Transfer logs</h1>
      <p className="mt-1 text-[12px] text-muted">A record of every asset you have published to GitHub.</p>

      <Card className="mt-6 flex min-h-[420px] flex-col p-5">
        <SectionHeading
          title="History"
          subtitle={`${history.length} saved record(s) · ${uploads.length} in queue`}
          action={
            <IconButton title="Clear all history" onClick={() => void clearHistory()}>
              <Eraser className="h-3.5 w-3.5" />
            </IconButton>
          }
        />

        {uploads.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-faint">Current queue</p>
            <div className="scroll-thin flex gap-1.5 overflow-x-auto pb-1">
              {uploads.map((item) => (
                <div key={item.id} className="min-w-[170px] rounded-lg border border-line bg-canvas p-2.5">
                  <p className="truncate text-[10px] font-medium text-ink">{item.fileName}</p>
                  <Progress value={item.progress} className="mt-2 h-1" />
                  <div className="mt-2 flex items-center justify-between gap-1">
                    <StatusBadge status={item.status} />
                    <button type="button" onClick={() => removeUpload(item.id)} className="text-faint hover:text-danger">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="scroll-thin mt-4 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
          {history.length === 0 && (
            <div className="flex h-full items-center justify-center text-[12px] text-faint">No transfers recorded yet.</div>
          )}
          {history.map((entry, index) => {
            const status = STATUS_KEYS[entry.Status] ?? "failed";
            const link = linkFor(entry.Repository, entry.TagName, entry.FileName);
            const Icon = status === "completed" ? CheckCircle2 : status === "failed" || status === "canceled" ? XCircle : Clock3;
            return (
              <div key={`${entry.FilePath}-${index}`} className="flex items-center gap-3 rounded-lg border border-line bg-canvas px-3 py-2.5">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    status === "completed"
                      ? "bg-success/10 text-success"
                      : status === "failed" || status === "canceled"
                        ? "bg-danger/10 text-danger"
                        : "bg-raised text-muted"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-ink">{entry.FileName}</p>
                  <p className="truncate font-mono text-[10px] text-faint">
                    {entry.Repository} · {entry.TagName} · {formatSize(entry.FileSizeBytes)}
                  </p>
                  {entry.ErrorMessage && <p className="mt-0.5 truncate text-[10px] text-danger">{entry.ErrorMessage}</p>}
                </div>
                <span className="shrink-0 font-mono text-[10px] tabular text-faint">
                  {new Date(entry.FinishedAt).toLocaleString()}
                </span>
                <div className="flex shrink-0 gap-1">
                  <IconButton title="Copy direct link" onClick={() => void copyLink(link)}>
                    <Link2 className="h-3.5 w-3.5" />
                  </IconButton>
                  <IconButton title="Copy tag link" onClick={() => void copyLink(tagLinkFor(entry.Repository, entry.TagName))}>
                    <Copy className="h-3.5 w-3.5" />
                  </IconButton>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
