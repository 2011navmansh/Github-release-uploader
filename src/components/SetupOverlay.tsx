import { Shuffle, Files, Sparkles } from "lucide-react";

import { useStore } from "../store";
import { IconButton } from "./ui";

export function SetupOverlay() {
  const files = useStore((state) => state.setupFiles);
  const tag = useStore((state) => state.setupTag);
  const title = useStore((state) => state.setupTitle);
  const existingTags = useStore((state) => state.existingTags);
  const selectedRepo = useStore((state) => state.selectedRepo);
  const setTag = useStore((state) => state.setSetupTag);
  const setTitle = useStore((state) => state.setSetupTitle);
  const randomTag = useStore((state) => state.randomTag);
  const randomTitle = useStore((state) => state.randomTitle);
  const cancel = useStore((state) => state.cancelSetup);
  const start = useStore((state) => state.startSetup);

  if (!files?.length) return null;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#06090f]/45 p-6 backdrop-blur-sm">
      <div className="glass-shell w-full max-w-[470px] p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="heading text-[16px]">Prepare upload</div>
            <div className="label mt-1 truncate">{selectedRepo || "No repository selected"}</div>
          </div>
          <IconButton title="Cancel setup" onClick={cancel}>
            <span className="text-[14px] leading-none">×</span>
          </IconButton>
        </div>

        <div className="glass-subcard mt-4 max-h-[130px] overflow-y-auto p-3">
          <div className="label mb-2 flex items-center gap-1.5">
            <Files size={11} /> {files.length} file(s) ready
          </div>
          {files.map((file) => (
            <div key={file.path} className="flex items-center justify-between gap-2 py-0.5">
              <span className="truncate text-[11px] text-white/80">{file.name}</span>
              <span className="tnum shrink-0 text-[10px] text-white/45">{file.sizeText}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2.5">
          <label className="block">
            <span className="label mb-1 block">Release tag</span>
            <div className="flex gap-2">
              <input
                className="field no-drag tnum"
                value={tag}
                onChange={(event) => setTag(event.target.value)}
                spellCheck={false}
              />
              <IconButton title="Random tag" onClick={randomTag}>
                <Shuffle size={13} />
              </IconButton>
            </div>
          </label>
          <label className="block">
            <span className="label mb-1 block">Release title</span>
            <div className="flex gap-2">
              <input
                className="field no-drag"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                spellCheck={false}
              />
              <IconButton title="Random title" onClick={randomTitle}>
                <Shuffle size={13} />
              </IconButton>
            </div>
          </label>
        </div>

        <div className="label mt-3 leading-relaxed">
          {existingTags.length > 0
            ? `Existing tags: ${existingTags.join(", ")}. A new tag is created if the name is not found.`
            : "The tag will be created if it does not exist."}
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={cancel}
            className="no-drag rounded-[12px] border border-white/14 bg-white/[0.06] px-4 py-2.5 text-[11px] text-white/70"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={start}
            className="no-drag flex flex-1 items-center justify-center gap-1.5 rounded-[12px] border border-sky-200/45 bg-gradient-to-r from-sky-500/80 to-blue-500/70 py-2.5 text-[12px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"
          >
            <Sparkles size={13} /> Start upload
          </button>
        </div>
      </div>
    </div>
  );
}
