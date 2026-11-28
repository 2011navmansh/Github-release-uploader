import { useEffect, useState } from "react";
import {
  RefreshCw,
  Trash2,
  Pencil,
  Search,
  Eraser,
  Package,
  ExternalLink,
  Link2,
} from "lucide-react";

import { useStore } from "../store";
import { formatSize } from "../lib/format";
import { IconButton, SectionHeading } from "./ui";

export function ReleasesManager() {
  const releases = useStore((state) => state.releases);
  const releasesLoading = useStore((state) => state.releasesLoading);
  const selectedRepo = useStore((state) => state.selectedRepo);
  const editingReleaseId = useStore((state) => state.editingReleaseId);
  const editRelease = useStore((state) => state.editRelease);
  const cancelReleaseEdit = useStore((state) => state.cancelReleaseEdit);
  const createOrUpdateRelease = useStore((state) => state.createOrUpdateRelease);
  const deleteReleaseById = useStore((state) => state.deleteReleaseById);
  const clearReleases = useStore((state) => state.clearReleases);
  const loadReleases = useStore((state) => state.loadReleases);
  const search = useStore((state) => state.search);
  const clearSearch = useStore((state) => state.clearSearch);
  const searchResults = useStore((state) => state.searchResults);
  const searchStatus = useStore((state) => state.searchStatus);
  const searching = useStore((state) => state.searching);
  const copyLink = useStore((state) => state.copyLink);
  const openLink = useStore((state) => state.openLink);

  const [tag, setTag] = useState("");
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (editingReleaseId > 0) {
      const release = releases.find((item) => item.id === editingReleaseId);
      if (release) {
        setTag(release.tag_name);
        setName(release.name);
      }
    } else {
      setTag("");
      setName("");
    }
  }, [editingReleaseId, releases]);

  return (
    <div className="grid h-full min-h-0 grid-cols-[330px_minmax(0,1fr)] gap-3">
      <div className="flex min-h-0 flex-col gap-3">
        <section className="glass p-4">
          <SectionHeading
            title={editingReleaseId > 0 ? "Edit release" : "Create release"}
            subtitle={selectedRepo || "Choose a repository first"}
          />
          <div className="mt-4 space-y-2.5">
            <label className="block">
              <span className="label mb-1 block">Tag name</span>
              <input
                className="field no-drag tnum"
                placeholder="v1.0.0"
                value={tag}
                onChange={(event) => setTag(event.target.value)}
              />
            </label>
            <label className="block">
              <span className="label mb-1 block">Release title</span>
              <input
                className="field no-drag"
                placeholder="Release title"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => void createOrUpdateRelease(tag, name)}
                className="no-drag flex-1 rounded-[11px] border border-sky-200/40 bg-sky-400/25 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-sky-400/35"
              >
                {editingReleaseId > 0 ? "Save changes" : "Create release"}
              </button>
              {editingReleaseId > 0 && (
                <button
                  type="button"
                  onClick={cancelReleaseEdit}
                  className="no-drag rounded-[11px] border border-white/12 bg-white/[0.06] px-3 text-[11px] text-white/65 hover:text-white"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="glass flex min-h-0 flex-1 flex-col p-4">
          <SectionHeading title="Search assets" subtitle="Across all repositories and releases" />
          <div className="mt-3 flex gap-2">
            <input
              className="field no-drag"
              placeholder="File name…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && void search(query)}
            />
            <IconButton title="Search" onClick={() => void search(query)} disabled={searching}>
              <Search size={14} />
            </IconButton>
          </div>
          <div className="label mt-2">{searchStatus || "Enter a file name to search."}</div>
          <div className="scroll-thin mt-2 min-h-0 flex-1 space-y-1.5 overflow-y-auto">
            {searchResults.map((result, index) => (
              <div key={index} className="glass-subcard p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-medium text-white">{result.fileName}</div>
                    <div className="label mt-0.5 truncate">
                      {result.repository} · {result.tag} · {result.sizeText}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <IconButton title="Copy direct link" onClick={() => void copyLink(result.downloadUrl)}>
                      <Link2 size={12} />
                    </IconButton>
                    <IconButton title="Open release" onClick={() => void openLink(result.tagLink)}>
                      <ExternalLink size={12} />
                    </IconButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
          {searchResults.length > 0 && (
            <button
              type="button"
              onClick={clearSearch}
              className="no-drag mt-2 text-[10px] text-white/45 hover:text-white"
            >
              Clear results
            </button>
          )}
        </section>
      </div>

      <section className="glass flex min-h-0 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <SectionHeading
            title="Releases"
            subtitle={`${releases.length} release(s) · ${selectedRepo}`}
          />
          <div className="flex items-center gap-1.5">
            <IconButton title="Refresh releases" onClick={() => void loadReleases()}>
              <RefreshCw size={13} className={releasesLoading ? "animate-spin" : ""} />
            </IconButton>
            <IconButton title="Clear displayed list" onClick={clearReleases}>
              <Eraser size={13} />
            </IconButton>
          </div>
        </div>

        <div className="scroll-thin mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
          {releases.length === 0 && !releasesLoading && (
            <div className="flex h-full items-center justify-center text-[12px] text-white/40">
              No releases to show. Create one or refresh.
            </div>
          )}
          {releases.map((release) => (
            <div key={release.id} className="glass-subcard hover-card p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="tnum truncate text-[13px] font-semibold text-white">
                    {release.tag_name}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-white/55">
                    {release.name || "Untitled release"}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    {release.draft && <span className="glass-pill px-2 py-0.5 text-[9px]">Draft</span>}
                    {release.prerelease && (
                      <span className="glass-pill px-2 py-0.5 text-[9px]">Pre-release</span>
                    )}
                    <span className="label flex items-center gap-1">
                      <Package size={10} /> {release.assets.length} asset(s)
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <IconButton title="Edit release" onClick={() => editRelease(release)}>
                    <Pencil size={12} />
                  </IconButton>
                  <IconButton
                    title="Delete release"
                    onClick={() => void deleteReleaseById(release)}
                  >
                    <Trash2 size={12} />
                  </IconButton>
                </div>
              </div>
              {release.assets.length > 0 && (
                <div className="mt-2.5 border-t border-white/8 pt-2">
                  {release.assets.slice(0, 8).map((asset) => (
                    <div
                      key={asset.id}
                      className="flex items-center justify-between gap-2 py-0.5 text-[10px]"
                    >
                      <span className="truncate text-white/65">{asset.name}</span>
                      <span className="tnum shrink-0 text-white/40">{formatSize(asset.size)}</span>
                    </div>
                  ))}
                  {release.assets.length > 8 && (
                    <div className="label mt-1">+ {release.assets.length - 8} more</div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
