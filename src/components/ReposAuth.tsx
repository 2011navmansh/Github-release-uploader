import { useState } from "react";
import { FolderGit2, KeyRound, LogOut, RefreshCw, ShieldCheck, Trash2 } from "lucide-react";

import { useStore } from "../store";
import { secureToken, secureValue } from "../lib/format";
import { Button, Card, IconButton, Input, SectionHeading, Toggle } from "./ui";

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
  const privacyMode = useStore((state) => state.privacyMode);

  const [newRepo, setNewRepo] = useState("");
  const [newClientId, setNewClientId] = useState(clientId);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-7 py-6">
      <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">Repositories &amp; auth</h1>
      <p className="mt-1 text-[12px] text-muted">Manage sign-ins, repositories and startup behaviour.</p>

      <div className="mt-6 grid gap-3 lg:grid-cols-2">
        <div className="flex min-h-0 flex-col gap-3">
          <Card className="p-5">
            <SectionHeading
              title="Session"
              subtitle={session ? `${secureValue(session.login, privacyMode)} · ${session.method}` : "Not signed in"}
              action={
                <IconButton title="Sign out" onClick={logout}>
                  <LogOut className="h-3.5 w-3.5" />
                </IconButton>
              }
            />
            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-line bg-canvas px-3 py-2.5">
                <div className="flex items-center gap-2 text-[11px] text-muted">
                  <KeyRound className="h-3.5 w-3.5" /> Token
                </div>
                <span className="font-mono text-[11px] text-ink">{secureToken(session?.token ?? "", privacyMode)}</span>
              </div>
              <div>
                <label className="mb-2 block text-[12px] font-medium text-ink">OAuth client ID</label>
                <div className="flex gap-2">
                  <Input
                    value={newClientId}
                    onChange={(event) => setNewClientId(event.target.value)}
                    placeholder="GitHub OAuth App client ID"
                    type={privacyMode ? "password" : "text"}
                    className="font-mono"
                  />
                  <Button variant="secondary" onClick={() => void setClientId(newClientId)}>
                    Save
                  </Button>
                </div>
                <p className="mt-1.5 text-[10px] text-faint">Environment variable, oauth.json, or the GitHub CLI public ID</p>
              </div>
            </div>
          </Card>

          <Card className="flex min-h-[260px] flex-1 flex-col p-5">
            <SectionHeading title="Saved accounts" subtitle={`${accounts.length} account(s) on this device`} />
            <div className="scroll-thin mt-4 min-h-0 flex-1 space-y-1.5 overflow-y-auto">
              {accounts.map((account) => (
                <div key={account.Token} className="flex items-center gap-2.5 rounded-lg border border-line bg-canvas p-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-raised text-muted">
                    <KeyRound className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-medium text-ink">
                      {secureValue(account.Login, privacyMode)}
                    </p>
                    <p className="truncate text-[10px] text-faint">
                      {secureValue(account.Method, privacyMode)} · {secureToken(account.Token, privacyMode)}
                    </p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => void switchAccount(account)}>
                    Use
                  </Button>
                  <IconButton title="Remove account" onClick={() => void removeSavedAccount(account.Token)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </IconButton>
                </div>
              ))}
              {accounts.length === 0 && <p className="pt-6 text-center text-[11px] text-faint">No saved accounts yet.</p>}
            </div>
          </Card>
        </div>

        <Card className="flex min-h-[420px] flex-col p-5">
          <SectionHeading
            title="Repositories"
            subtitle="Loaded for the signed-in account"
            action={
              <IconButton title="Reload repositories" onClick={() => void loadRepos()}>
                <RefreshCw className={`h-3.5 w-3.5 ${reposLoading ? "animate-spin" : ""}`} />
              </IconButton>
            }
          />
          <div className="mt-4 flex gap-2">
            <Input
              value={newRepo}
              onChange={(event) => setNewRepo(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && newRepo.trim()) {
                  void addPinnedRepo(newRepo);
                  setNewRepo("");
                }
              }}
              placeholder="owner/repo"
              className="font-mono"
            />
            <Button variant="primary" onClick={() => { if (newRepo.trim()) { void addPinnedRepo(newRepo); setNewRepo(""); } }}>
              Add
            </Button>
          </div>

          <div className="scroll-thin mt-4 min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-1">
            {repos.map((repo) => (
              <div key={repo.full_name} className="flex items-center gap-2.5 rounded-lg border border-line bg-canvas px-3 py-2.5">
                <FolderGit2 className="h-3.5 w-3.5 shrink-0 text-muted" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-ink">{repo.name}</p>
                  <p className="truncate font-mono text-[10px] text-faint">{repo.full_name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void addPinnedRepo(repo.full_name)}
                  className="text-[10px] text-accent hover:underline"
                >
                  Pin
                </button>
              </div>
            ))}
            {repos.length === 0 && !reposLoading && (
              <p className="pt-6 text-center text-[11px] text-faint">Sign in to load repositories.</p>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-lg border border-line bg-canvas px-3 py-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-3.5 w-3.5 text-muted" />
              <span className="text-[11px] text-ink">Run at Windows startup</span>
            </div>
            <Toggle
              on={settings.RunAtStartup}
              onChange={() => void saveSettings({ RunAtStartup: !settings.RunAtStartup })}
              label="Run at startup"
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
