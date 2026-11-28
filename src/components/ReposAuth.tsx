import { useState } from "react";
import { FolderGit2, KeyRound, LogOut, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";

import { useStore } from "../store";
import { errorMessage, maskedToken } from "../lib/format";
import { IconButton, SectionHeading, Toggle } from "./ui";

export function ReposAuth() {
  const session = useStore((state) => state.session);
  const repos = useStore((state) => state.repos);
  const reposLoading = useStore((state) => state.reposLoading);
  const accounts = useStore((state) => state.accounts);
  const clientId = useStore((state) => state.clientId);
  const setClientId = useStore((state) => state.setClientId);
  const loadRepos = useStore((state) => state.loadRepos);
  const addPinnedRepo = useStore((state) => state.addPinnedRepo);
  const switchAccount = useStore((state) => state.switchAccount);
  const removeSavedAccount = useStore((state) => state.removeSavedAccount);
  const logout = useStore((state) => state.logout);
  const settings = useStore((state) => state.settings);
  const saveSettings = useStore((state) => state.saveSettings);

  const [newRepo, setNewRepo] = useState("");
  const [newClientId, setNewClientId] = useState(clientId);

  return (
    <div className="grid h-full min-h-0 grid-cols-2 gap-3">
      <div className="flex min-h-0 flex-col gap-3">
        <section className="glass p-4">
          <SectionHeading
            title="Session"
            subtitle={session ? `${session.login} · ${session.method}` : "Not signed in"}
            action={
              <IconButton title="Sign out" onClick={logout}>
                <LogOut size={13} />
              </IconButton>
            }
          />
          <div className="mt-3 space-y-2">
            <div className="glass-subcard px-3 py-2">
              <div className="label">Token</div>
              <div className="tnum mt-1 text-[12px] text-white/80">
                {session ? maskedToken(session.token) : "—"}
              </div>
            </div>
            <label className="block">
              <span className="label mb-1 block">OAuth client ID</span>
              <div className="flex gap-2">
                <input
                  className="field no-drag tnum"
                  value={newClientId}
                  onChange={(event) => setNewClientId(event.target.value)}
                  placeholder="GitHub OAuth App client ID"
                />
                <button
                  type="button"
                  onClick={() => void setClientId(newClientId).catch((e) => void errorMessage(e))}
                  className="no-drag shrink-0 rounded-[11px] border border-white/14 bg-white/[0.08] px-3 text-[11px] text-white/80 hover:text-white"
                >
                  Save
                </button>
              </div>
              <div className="label mt-1.5">
                Environment variable, oauth.json, or the GitHub CLI public ID
              </div>
            </label>
          </div>
        </section>

        <section className="glass flex min-h-0 flex-1 flex-col p-4">
          <SectionHeading
            title="Saved accounts"
            subtitle={`${accounts.length} account(s) on this device`}
          />
          <div className="scroll-thin mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto">
            {accounts.map((account) => (
              <div key={account.Token} className="glass-subcard flex items-center gap-2 p-2.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.07]">
                  <KeyRound size={12} className="text-white/70" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-medium text-white">{account.Login}</div>
                  <div className="label truncate">{account.Method}</div>
                </div>
                <button
                  type="button"
                  onClick={() => void switchAccount(account)}
                  className="no-drag rounded-full border border-sky-200/35 bg-sky-400/20 px-2.5 py-1 text-[10px] text-white"
                >
                  Use
                </button>
                <IconButton title="Remove account" onClick={() => void removeSavedAccount(account.Token)}>
                  <Trash2 size={12} />
                </IconButton>
              </div>
            ))}
            {accounts.length === 0 && (
              <div className="label pt-6 text-center">No saved accounts yet.</div>
            )}
          </div>
        </section>
      </div>

      <section className="glass flex min-h-0 flex-col p-4">
        <SectionHeading
          title="Repositories"
          subtitle="Loaded for the signed-in account"
          action={
            <IconButton title="Reload repositories" onClick={() => void loadRepos()}>
              <RefreshCw size={13} className={reposLoading ? "animate-spin" : ""} />
            </IconButton>
          }
        />
        <div className="mt-3 flex gap-2">
          <input
            className="field no-drag"
            placeholder="owner/repo"
            value={newRepo}
            onChange={(event) => setNewRepo(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && newRepo.trim()) {
                void addPinnedRepo(newRepo);
                setNewRepo("");
              }
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (!newRepo.trim()) return;
              void addPinnedRepo(newRepo);
              setNewRepo("");
            }}
            className="no-drag shrink-0 rounded-[11px] border border-sky-200/35 bg-sky-400/20 px-3 text-[11px] text-white"
          >
            Add
          </button>
        </div>

        <div className="scroll-thin mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
          {repos.map((repo) => (
            <div key={repo.full_name} className="glass-subcard flex items-center gap-2.5 px-3 py-2">
              <FolderGit2 size={13} className="shrink-0 text-white/45" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[11px] font-medium text-white">{repo.name}</div>
                <div className="label truncate">{repo.full_name}</div>
              </div>
              <button
                type="button"
                onClick={() => void addPinnedRepo(repo.full_name)}
                className="no-drag text-[10px] text-sky-200/80 hover:text-white"
              >
                Pin
              </button>
            </div>
          ))}
          {repos.length === 0 && !reposLoading && (
            <div className="label pt-6 text-center">Sign in to load repositories.</div>
          )}
        </div>

        <div className="glass-subcard mt-3 flex items-center justify-between px-3 py-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck size={13} className="text-white/55" />
            <span className="text-[11px] text-white/75">Run at Windows startup</span>
          </div>
          <Toggle
            on={settings.RunAtStartup}
            onChange={() => void saveSettings({ RunAtStartup: !settings.RunAtStartup })}
            label="Run at startup"
          />
        </div>
      </section>
    </div>
  );
}
