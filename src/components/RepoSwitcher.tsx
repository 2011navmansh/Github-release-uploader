import { useState } from "react";
import { Plus, X } from "lucide-react";

import { useStore } from "../store";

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
    <div className="flex justify-center px-4 pb-3 pt-1">
      <div className="glass-pill flex max-w-full items-center gap-1 px-1.5 py-1.5">
        <span className="label hidden px-2 md:block">Repositories</span>
        <div className="scroll-thin flex max-w-[620px] items-center gap-1 overflow-x-auto">
          {pinned.map((repo) => {
            const active = repo === selected;
            return (
              <div key={repo} className="group flex shrink-0 items-center">
                <button
                  type="button"
                  title={repo}
                  onClick={() => setSelectedRepo(repo)}
                  className={`no-drag flex items-center rounded-l-full py-1.5 pl-3 text-[11px] transition-colors duration-200 ${
                    active
                      ? "bg-white/18 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
                      : "text-white/55 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="truncate">{repo.split("/").pop()}</span>
                </button>
                <button
                  type="button"
                  title={`Unpin ${repo}`}
                  onClick={() => removePinnedRepo(repo)}
                  className={`no-drag flex rounded-r-full py-1.5 pl-1 pr-2 transition-all ${
                    active ? "bg-white/18" : "bg-transparent"
                  } text-white/25 opacity-0 group-hover:opacity-100 hover:!text-white`}
                >
                  <X size={10} />
                </button>
              </div>
            );
          })}
        </div>

        {adding ? (
          <input
            autoFocus
            className="field no-drag !h-7 !w-40 !py-0 text-[11px]"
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
            aria-label="Add repository"
            onClick={() => setAdding(true)}
            className="no-drag flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#38BDF8] text-white shadow-[0_0_14px_rgba(56,189,248,0.5),inset_0_1px_0_rgba(255,255,255,0.4)] transition-transform duration-200 ease-spatial hover:scale-105"
          >
            <Plus size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
