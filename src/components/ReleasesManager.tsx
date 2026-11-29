import { useEffect, useState } from "react";
import {
  Eraser,
  ExternalLink,
  Link2,
  Package,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";

import { useStore } from "../store";
import { formatSize } from "../lib/format";
import { Button, Card, IconButton, Input, SectionHeading } from "./ui";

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
    <div className="mx-auto w-full max-w-[1440px] px-7 py-6">
      <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">Releases</h1>
      <p className="mt-1 text-[12px] text-muted">Create, inspect and search releases in {selectedRepo || "your repositories"}.</p>

      <div className="mt-6 grid gap-3 lg:grid-cols-[330px_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col gap-3">
          <Card className="p-5">
            <SectionHeading
              title={editingReleaseId > 0 ? "Edit release" : "Create release"}
              subtitle={selectedRepo || "Choose a repository first"}
            />
            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-2 block text-[12px] font-medium text-ink">Tag name</label>
                <Input value={tag} onChange={(event) => setTag(event.target.value)} placeholder="v1.0.0" className="font-mono" />
              </div>
              <div>
                <label className="mb-2 block text-[12px] font-medium text-ink">Release title</label>
                <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Release title" />
              </div>
              <div className="flex gap-2">
                <Button variant="primary" className="flex-1" onClick={() => void createOrUpdateRelease(tag, name)}>
                  {editingReleaseId > 0 ? "Save changes" : "Create release"}
                </Button>
                {editingReleaseId > 0 && (
                  <Button variant="secondary" onClick={cancelReleaseEdit}>
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card className="flex min-h-[260px] flex-1 flex-col p-5">
            <SectionHeading title="Search assets" subtitle="Across all repositories and releases" />
            <div className="mt-4 flex gap-2">
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && void search(query)}
                placeholder="File name…"
              />
              <IconButton title="Search" onClick={() => void search(query)} disabled={searching}>
                <Search className="h-3.5 w-3.5" />
              </IconButton>
            </div>
            <p className="mt-2 text-[11px] text-faint">{searchStatus || "Enter a file name to search."}</p>
            <div className="scroll-thin mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto">
              {searchResults.map((result, index) => (
                <div key={index} className="rounded-lg border border-line bg-canvas p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-medium text-ink">{result.fileName}</p>
                      <p className="mt-0.5 truncate text-[10px] text-muted">
                        {result.repository} · {result.tag} · {result.sizeText}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <IconButton title="Copy direct link" onClick={() => void copyLink(result.downloadUrl)}>
                        <Link2 className="h-3.5 w-3.5" />
                      </IconButton>
                      <IconButton title="Open release" onClick={() => void openLink(result.tagLink)}>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </IconButton>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {searchResults.length > 0 && (
              <button type="button" onClick={clearSearch} className="mt-2 text-left text-[10px] text-faint hover:text-ink">
                Clear results
              </button>
            )}
          </Card>
        </div>

        <Card className="flex min-h-[420px] flex-col p-5">
          <div className="flex items-center justify-between gap-2">
            <SectionHeading title="Releases" subtitle={`${releases.length} release(s) · ${selectedRepo}`} />
            <div className="flex gap-1.5">
              <IconButton title="Refresh releases" onClick={() => void loadReleases()}>
                <RefreshCw className={`h-3.5 w-3.5 ${releasesLoading ? "animate-spin" : ""}`} />
              </IconButton>
              <IconButton title="Clear displayed list" onClick={clearReleases}>
                <Eraser className="h-3.5 w-3.5" />
              </IconButton>
            </div>
          </div>

          <div className="scroll-thin mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
            {releases.length === 0 && !releasesLoading && (
              <div className="flex h-full items-center justify-center text-[12px] text-faint">
                No releases to show. Create one or refresh.
              </div>
            )}
            {releases.map((release) => (
              <div key={release.id} className="rounded-xl border border-line bg-canvas p-4 transition-colors hover:bg-raised/60">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[13px] font-semibold text-ink">{release.tag_name}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted">{release.name || "Untitled release"}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {release.draft && (
                        <span className="rounded-full border border-warning/25 bg-warning/10 px-2 py-0.5 text-[10px] text-warning">Draft</span>
                      )}
                      {release.prerelease && (
                        <span className="rounded-full border border-accent/25 bg-accent-soft px-2 py-0.5 text-[10px] text-accent">Pre-release</span>
                      )}
                      <span className="inline-flex items-center gap-1 text-[10px] text-faint">
                        <Package className="h-3 w-3" /> {release.assets.length} asset(s)
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <IconButton title="Edit release" onClick={() => editRelease(release)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </IconButton>
                    <IconButton title="Delete release" onClick={() => void deleteReleaseById(release)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </IconButton>
                  </div>
                </div>
                {release.assets.length > 0 && (
                  <div className="mt-3 border-t border-line pt-2">
                    {release.assets.slice(0, 8).map((asset) => (
                      <div key={asset.id} className="flex items-center justify-between gap-2 py-0.5 text-[10px]">
                        <span className="truncate text-muted">{asset.name}</span>
                        <span className="tabular shrink-0 font-mono text-faint">{formatSize(asset.size)}</span>
                      </div>
                    ))}
                    {release.assets.length > 8 && (
                      <p className="mt-1 text-[10px] text-faint">+ {release.assets.length - 8} more</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
