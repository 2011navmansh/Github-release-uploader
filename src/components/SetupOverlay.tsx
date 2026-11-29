import { AnimatePresence, motion } from "framer-motion";
import {
  FileArchive,
  FileImage,
  FileText,
  GitBranch,
  Loader2,
  Shuffle,
  Sparkles,
  X,
} from "lucide-react";

import { useStore } from "../store";
import { Button, IconButton } from "./ui";

function iconFor(name: string) {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  if (["zip", "rar", "7z", "tar", "gz", "msi", "exe"].includes(extension)) return FileArchive;
  if (["png", "jpg", "jpeg", "webp", "gif", "dmg"].includes(extension)) return FileImage;
  return FileText;
}

export function SetupOverlay() {
  const files = useStore((state) => state.setupFiles);
  const tag = useStore((state) => state.setupTag);
  const title = useStore((state) => state.setupTitle);
  const existingTags = useStore((state) => state.existingTags);
  const selectedRepo = useStore((state) => state.selectedRepo);
  const branch = useStore((state) => state.branch);
  const releaseMode = useStore((state) => state.releaseMode);
  const setTag = useStore((state) => state.setSetupTag);
  const setTitle = useStore((state) => state.setSetupTitle);
  const setBranch = useStore((state) => state.setBranch);
  const setReleaseMode = useStore((state) => state.setReleaseMode);
  const randomTag = useStore((state) => state.randomTag);
  const randomTitle = useStore((state) => state.randomTitle);
  const cancel = useStore((state) => state.cancelSetup);
  const start = useStore((state) => state.startSetup);
  const uploads = useStore((state) => state.uploads);

  const opening = uploads.some((item) => ["queued", "uploading"].includes(item.status));

  return (
    <AnimatePresence>
      {files && files.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/45 p-6 backdrop-blur-[3px]"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="flex max-h-[86vh] w-[min(760px,calc(100vw-48px))] flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-pop"
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-accent" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-accent">
                    New release
                  </span>
                </div>
                <h2 className="mt-1.5 text-[18px] font-semibold tracking-[-0.02em] text-ink">
                  Review &amp; configure
                </h2>
                <p className="mt-1 truncate text-[11px] text-muted">
                  {selectedRepo || "No repository selected"} · {files.length} file{files.length === 1 ? "" : "s"}
                </p>
              </div>
              <IconButton title="Cancel setup" onClick={cancel}>
                <X className="h-4 w-4" />
              </IconButton>
            </div>

            <div className="grid min-h-0 flex-1 gap-6 overflow-y-auto px-6 py-5 md:grid-cols-[0.95fr_1.05fr]">
              <section className="min-w-0">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">
                  Files in this release
                </h3>
                <div className="mt-3 max-h-[290px] space-y-1.5 overflow-y-auto pr-1">
                  {files.map((file) => {
                    const Icon = iconFor(file.name);
                    return (
                      <div
                        key={file.path}
                        className="flex items-center gap-2.5 rounded-lg border border-line bg-canvas px-2.5 py-2"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-raised text-muted">
                          <Icon className="h-3.5 w-3.5" strokeWidth={1.7} />
                        </div>
                        <p className="min-w-0 flex-1 truncate text-[11px] font-medium text-ink">{file.name}</p>
                        <span className="shrink-0 font-mono text-[10px] tabular text-muted">{file.sizeText}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 flex items-center justify-between rounded-lg border border-line bg-raised/60 px-3 py-2">
                  <span className="text-[11px] text-muted">Assets ready</span>
                  <span className="font-mono text-[12px] font-semibold tabular text-ink">
                    {files.length} file{files.length === 1 ? "" : "s"}
                  </span>
                </div>
              </section>

              <section className="min-w-0 space-y-4">
                <div>
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <label className="text-[11px] font-medium text-ink">Release tag</label>
                    <span className="font-mono text-[10px] text-faint">v1.0.0</span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={tag}
                      onChange={(event) => setTag(event.target.value)}
                      spellCheck={false}
                      className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 font-mono text-[12px] text-ink focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15"
                    />
                    <IconButton title="Random tag" onClick={randomTag}>
                      <Shuffle className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-ink">Release title</label>
                  <div className="flex gap-2">
                    <input
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                      spellCheck={false}
                      className="h-10 min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 text-[12px] text-ink focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/15"
                    />
                    <IconButton title="Random title" onClick={randomTitle}>
                      <Shuffle className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-ink">Branch</label>
                  <div className="relative">
                    <GitBranch className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                    <input
                      value={branch}
                      onChange={(event) => setBranch(event.target.value)}
                      className="h-10 w-full rounded-lg border border-line bg-canvas pl-9 pr-3 font-mono text-[11px] text-ink focus:border-accent/60 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-medium text-ink">Release mode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: "latest", label: "Latest" },
                      { value: "draft", label: "Draft" },
                      { value: "prerelease", label: "Pre-release" },
                    ].map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setReleaseMode(option.value as typeof releaseMode)}
                        className={`h-9 rounded-lg border text-[11px] font-medium transition-colors ${
                          releaseMode === option.value
                            ? "border-accent/40 bg-accent-soft/70 text-accent"
                            : "border-line bg-canvas text-muted hover:text-ink"
                        }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>

                {existingTags.length > 0 && (
                  <p className="truncate text-[10px] leading-relaxed text-faint">
                    Existing tags: {existingTags.join(", ")}. A new tag is created if the name is not found.
                  </p>
                )}
              </section>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-line bg-canvas/40 px-6 py-4">
              <p className="min-w-0 flex-1 truncate font-mono text-[10px] text-faint">
                {selectedRepo}/{tag || "—"}
              </p>
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={cancel}>
                  Cancel
                </Button>
                <Button variant="primary" onClick={() => start()} disabled={opening}>
                  {opening ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {opening ? "Queuing…" : "Start upload"}
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
