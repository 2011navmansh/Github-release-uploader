import { useEffect, useState } from "react";
import { Check, FolderGit2, Loader2, Plus, RefreshCw, Search, X } from "lucide-react";

import { useStore } from "../../store";
import { cn } from "../../lib/cn";
import { Button, Card, IconButton, Input } from "../ui";

export function RepoSwitcher() {
  const pinned = useStore((state) => state.pinnedRepos);
  const selected = useStore((state) => state.selectedRepo);
  const repos = useStore((state) => state.repos);
  const session = useStore((state) => state.session);
  const reposLoading = useStore((state) => state.reposLoading);
  const creatingRepo = useStore((state) => state.creatingRepo);
  const setSelectedRepo = useStore((state) => state.setSelectedRepo);
  const addPinnedRepo = useStore((state) => state.addPinnedRepo);
  const pinRepos = useStore((state) => state.pinRepos);
  const createRepository = useStore((state) => state.createRepository);
  const removePinnedRepo = useStore((state) => state.removePinnedRepo);
  const loadRepos = useStore((state) => state.loadRepos);

  const [pickerOpen, setPickerOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [manual, setManual] = useState("");
  const [newName, setNewName] = useState("");

  useEffect(() => {
    if (!pickerOpen && !createOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (createOpen) setCreateOpen(false);
      else setPickerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pickerOpen, createOpen]);

  const visibleRepos = repos.filter((repo) =>
    `${repo.full_name} ${repo.name}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const addSelected = async () => {
    await pinRepos(checked);
    setChecked([]);
    setPickerOpen(false);
  };

  const addManual = async () => {
    if (!manual.trim()) return;
    await addPinnedRepo(manual);
    setManual("");
    setPickerOpen(false);
  };

  const submitCreate = async () => {
    if (!newName.trim()) return;
    await createRepository(newName);
    setNewName("");
    setCreateOpen(false);
    setPickerOpen(false);
  };

  return (
    <>
      <Card className="flex items-center gap-2 px-3 py-2">
        <span className="hidden shrink-0 items-center gap-1.5 text-[11px] font-medium text-muted md:flex">
          <FolderGit2 className="h-3.5 w-3.5" /> Repositories
        </span>
        <div className="scroll-thin flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
          {pinned.map((repo) => {
            const active = repo === selected;
            return (
              <div key={repo} className={cn("group flex shrink-0 items-center rounded-lg border", active ? "border-accent/30 bg-accent-soft/60" : "border-line bg-canvas")}>
                <button
                  type="button"
                  title={repo}
                  onClick={() => setSelectedRepo(repo)}
                  className={cn(
                    "flex items-center rounded-l-lg py-1.5 pl-2.5 pr-1 text-[11px] transition-colors",
                    active ? "text-accent" : "text-muted hover:text-ink",
                  )}
                >
                  <span className="max-w-[130px] truncate">{repo.split("/").pop()}</span>
                </button>
                <button
                  type="button"
                  title={`Unpin ${repo}`}
                  onClick={() => removePinnedRepo(repo)}
                  className={cn(
                    "rounded-r-lg py-1.5 pl-1 pr-2 opacity-0 transition-opacity group-hover:opacity-100",
                    active ? "text-accent" : "text-faint hover:text-danger",
                  )}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
          {pinned.length === 0 && (
            <span className="text-[11px] text-faint">No pinned repositories. Add one to get started.</span>
          )}
        </div>

        <button
          type="button"
          title="Add repository"
          onClick={() => setPickerOpen(true)}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-white transition-transform hover:scale-105"
        >
          <Plus className="h-4 w-4" />
        </button>
      </Card>

      {pickerOpen && (
        <div
          className="fixed inset-0 z-[115] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onMouseDown={() => setPickerOpen(false)}
        >
          <div
            className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-pop"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="text-[15px] font-semibold text-ink">Add repositories</h2>
                <p className="mt-0.5 text-[11px] text-muted">
                  Select repositories from {session?.login ?? "your account"}.
                </p>
              </div>
              <IconButton title="Close" onClick={() => setPickerOpen(false)}>
                <X className="h-3.5 w-3.5" />
              </IconButton>
            </div>

            <div className="border-b border-line px-5 py-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search repositories"
                  className="!h-9 !pl-9 text-[12px]"
                />
              </div>
            </div>

            <div className="scroll-thin min-h-[180px] flex-1 overflow-y-auto px-3 py-2">
              {reposLoading && (
                <div className="flex items-center justify-center gap-2 py-12 text-[11px] text-muted">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading repositories...
                </div>
              )}
              {!reposLoading && visibleRepos.map((repo) => {
                const active = checked.includes(repo.full_name);
                return (
                  <button
                    key={repo.full_name}
                    type="button"
                    onClick={() =>
                      setChecked((current) =>
                        active ? current.filter((name) => name !== repo.full_name) : [...current, repo.full_name],
                      )
                    }
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-canvas"
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                        active ? "border-accent bg-accent text-white" : "border-line bg-canvas",
                      )}
                    >
                      {active && <Check className="h-3 w-3" />}
                    </span>
                    <FolderGit2 className="h-3.5 w-3.5 shrink-0 text-muted" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-medium text-ink">{repo.name}</span>
                      <span className="block truncate font-mono text-[10px] text-faint">{repo.full_name}</span>
                    </span>
                  </button>
                );
              })}
              {!reposLoading && visibleRepos.length === 0 && (
                <div className="flex flex-col items-center gap-2 py-12 text-center">
                  <p className="text-[11px] text-muted">
                    {session ? "No repositories found in this account." : "Sign in to load repositories."}
                  </p>
                  {session && (
                    <Button variant="secondary" size="sm" onClick={() => void loadRepos()}>
                      <RefreshCw className="h-3 w-3" /> Reload
                    </Button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3">
              <Button variant="secondary" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Create repo
              </Button>
              <div className="flex items-center gap-2">
                <Input
                  value={manual}
                  onChange={(event) => setManual(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") void addManual();
                  }}
                  placeholder="owner/repo"
                  className="!h-8 w-40 font-mono text-[11px]"
                />
                <Button
                  variant="primary"
                  size="sm"
                  disabled={checked.length === 0}
                  onClick={() => void addSelected()}
                >
                  Add selected{checked.length > 0 ? ` (${checked.length})` : ""}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {createOpen && (
        <div
          className="fixed inset-0 z-[116] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onMouseDown={() => setCreateOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-line bg-panel p-5 shadow-pop"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-ink">Create repository</h2>
                <p className="mt-0.5 text-[11px] text-muted">The new repository will be public.</p>
              </div>
              <IconButton title="Close" onClick={() => setCreateOpen(false)}>
                <X className="h-3.5 w-3.5" />
              </IconButton>
            </div>
            <div className="mt-5">
              <label htmlFor="new-repo-name" className="mb-2 block text-[12px] font-medium text-ink">
                Repository name
              </label>
              <Input
                id="new-repo-name"
                autoFocus
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void submitCreate();
                }}
                placeholder="my-new-repo"
                className="font-mono"
              />
            </div>
            <div className="mt-5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-muted">
                <FolderGit2 className="h-3.5 w-3.5" /> Public
              </span>
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!newName.trim() || creatingRepo}
                  onClick={() => void submitCreate()}
                >
                  {creatingRepo && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Create
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
