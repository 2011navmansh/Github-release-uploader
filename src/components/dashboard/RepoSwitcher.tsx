import { useState } from "react";
import { FolderGit2, Plus, X } from "lucide-react";

import { useStore } from "../../store";
import { cn } from "../../lib/cn";
import { Card } from "../ui";

export function RepoSwitcher() {
  const pinned = useStore((state) => state.pinnedRepos);
  const selected = useStore((state) => state.selectedRepo);
  const setSelectedRepo = useStore((state) => state.setSelectedRepo);
  const addPinnedRepo = useStore((state) => state.addPinnedRepo);
  const removePinnedRepo = useStore((state) => state.removePinnedRepo);
  const [adding, setAdding] = useState(false);
  const [value, setValue] = useState("");

  const submit = () => {
    if (!value.trim()) return;
    void addPinnedRepo(value);
    setValue("");
    setAdding(false);
  };

  return (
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

      {adding ? (
        <input
          autoFocus
          aria-label="New repository"
          className="h-8 w-44 rounded-lg border border-line bg-canvas px-2.5 text-[11px] text-ink focus:border-accent/60 focus:outline-none"
          placeholder="owner/repo"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") submit();
            if (event.key === "Escape") setAdding(false);
          }}
          onBlur={submit}
        />
      ) : (
        <button
          type="button"
          title="Add repository"
          onClick={() => setAdding(true)}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent text-white transition-transform hover:scale-105"
        >
          <Plus className="h-4 w-4" />
        </button>
      )}
    </Card>
  );
}
