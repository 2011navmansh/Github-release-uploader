import { CloudUpload, GitBranch, PencilLine, HardDrive } from "lucide-react";

import { useStore } from "../store";
import { formatSize } from "../lib/format";
import { MiniPill, SelectField } from "./ui";

export function HeroCard() {
  const selectedRepo = useStore((state) => state.selectedRepo);
  const releases = useStore((state) => state.releases);
  const uploads = useStore((state) => state.uploads);
  const setupTag = useStore((state) => state.setupTag);
  const setupTitle = useStore((state) => state.setupTitle);
  const setSetupTag = useStore((state) => state.setSetupTag);
  const setSetupTitle = useStore((state) => state.setSetupTitle);
  const branch = useStore((state) => state.branch);
  const setBranch = useStore((state) => state.setBranch);
  const releaseMode = useStore((state) => state.releaseMode);
  const setReleaseMode = useStore((state) => state.setReleaseMode);
  const dragging = useStore((state) => state.dragging);
  const openFilePicker = useStore((state) => state.openFilePicker);

  const shortRepo = selectedRepo.split("/").pop() || "No repository";
  const queued = uploads.filter((item) =>
    ["queued", "uploading", "paused"].includes(item.status),
  );
  const queuedBytes = queued.reduce((sum, item) => sum + item.fileSizeBytes, 0);
  const branches = Array.from(
    new Set([
      "main",
      "master",
      "develop",
      ...releases.map((release) => release.target_commitish).filter(Boolean),
      branch,
    ]),
  );

  return (
    <section className="glass flex h-full min-h-0 flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="label">Target repository</div>
          <div className="mt-1 flex items-center gap-2">
            <span className="heading truncate text-[18px]">{shortRepo}</span>
            <PencilLine size={12} className="shrink-0 text-white/35" />
          </div>
          <div className="label mt-0.5 truncate">{selectedRepo || "Choose a repository below"}</div>
        </div>
        <div className="glass-pill shrink-0 px-2.5 py-1 text-[10px] text-white/70">
          {releases.length} releases
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="block min-w-0">
          <span className="label mb-1 block">Release tag</span>
          <input
            className="field no-drag tnum"
            value={setupTag}
            onChange={(event) => setSetupTag(event.target.value)}
            placeholder="v1.0.0"
            spellCheck={false}
          />
        </label>
        <label className="block min-w-0">
          <span className="label mb-1 block">Release title</span>
          <input
            className="field no-drag"
            value={setupTitle}
            onChange={(event) => setSetupTitle(event.target.value)}
            placeholder="Release title"
            spellCheck={false}
          />
        </label>
      </div>

      <div className="flex gap-2.5">
        <MiniPill
          label="Queued files"
          value={queued.length.toString().padStart(2, "0")}
          icon={<CloudUpload size={11} />}
        />
        <MiniPill
          label="Total upload size"
          value={formatSize(queuedBytes)}
          icon={<HardDrive size={11} />}
        />
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="block min-w-0">
          <span className="label mb-1 block">Branch</span>
          <div className="relative">
            <GitBranch
              size={12}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-white/45"
            />
            <select
              className="field no-drag appearance-none pl-7"
              value={branch}
              onChange={(event) => setBranch(event.target.value)}
              aria-label="Branch"
            >
              {branches.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </label>
        <SelectField
          label="Release mode"
          value={releaseMode}
          onChange={(value) => setReleaseMode(value as typeof releaseMode)}
          options={[
            { value: "latest", label: "Latest" },
            { value: "draft", label: "Draft" },
            { value: "prerelease", label: "Pre-release" },
          ]}
        />
      </div>

      <button
        type="button"
        onClick={() => void openFilePicker()}
        className={`no-drag group mt-auto flex min-h-[86px] flex-1 flex-col items-center justify-center gap-1.5 rounded-[16px] border border-dashed transition-all duration-200 ease-spatial ${
          dragging
            ? "border-sky-300/70 bg-sky-400/15"
            : "border-white/20 bg-white/[0.035] hover:border-sky-300/45 hover:bg-sky-400/[0.07]"
        }`}
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-sky-200 transition-transform duration-200 ease-spatial group-hover:scale-105">
          <CloudUpload size={16} />
        </div>
        <span className="text-[12px] font-medium text-white/85">
          {dragging ? "Release to add files" : "Drop files here to upload"}
        </span>
        <span className="text-[10px] text-white/45">or click to browse · all file types</span>
      </button>
    </section>
  );
}
