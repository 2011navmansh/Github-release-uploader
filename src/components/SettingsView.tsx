import { EyeOff, LogOut, Moon, ShieldAlert, Sun } from "lucide-react";

import { useStore } from "../store";
import { errorMessage, secureToken, secureValue } from "../lib/format";
import { Button, Card, SectionHeading, Toggle } from "./ui";

export function SettingsView() {
  const settings = useStore((state) => state.settings);
  const saveSettings = useStore((state) => state.saveSettings);
  const theme = useStore((state) => state.theme);
  const setTheme = useStore((state) => state.setTheme);
  const session = useStore((state) => state.session);
  const accounts = useStore((state) => state.accounts);
  const switchAccount = useStore((state) => state.switchAccount);
  const removeSavedAccount = useStore((state) => state.removeSavedAccount);
  const logout = useStore((state) => state.logout);
  const privacyMode = useStore((state) => state.privacyMode);
  const togglePrivacy = useStore((state) => state.togglePrivacy);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-7 py-6">
      <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">Account &amp; settings</h1>
      <p className="mt-1 text-[12px] text-muted">Manage appearance, startup and saved GitHub sign-ins.</p>

      <div className="mt-6 grid gap-3 lg:grid-cols-2">
        <div className="flex min-h-0 flex-col gap-3">
          <Card className="p-5">
            <SectionHeading title="Appearance" subtitle="Crisp light and dark modes" />
            <div className="mt-4 flex items-center justify-between rounded-lg border border-line bg-canvas px-3 py-2.5">
              <div className="flex items-center gap-2 text-[11px] text-ink">
                {theme === "dark" ? <Moon className="h-3.5 w-3.5 text-muted" /> : <Sun className="h-3.5 w-3.5 text-muted" />}
                {theme === "dark" ? "Dark appearance" : "Light appearance"}
              </div>
              <Toggle on={theme === "dark"} onChange={() => setTheme(theme === "dark" ? "light" : "dark")} label="Dark appearance" />
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg border border-line bg-canvas px-3 py-2.5">
              <div className="flex items-center gap-2 text-[11px] text-ink">
                <EyeOff className="h-3.5 w-3.5 text-muted" />
                Privacy mode <span className="text-faint">(hide tokens, IDs and accounts)</span>
              </div>
              <Toggle on={privacyMode} onChange={togglePrivacy} label="Privacy mode" />
            </div>
          </Card>

          <Card className="p-5">
            <SectionHeading title="Startup & uploads" subtitle="Applied to the desktop app" />
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-line bg-canvas px-3 py-2.5">
                <span className="text-[11px] text-ink">Run at Windows startup</span>
                <Toggle
                  on={settings.RunAtStartup}
                  onChange={() => void saveSettings({ RunAtStartup: !settings.RunAtStartup })}
                  label="Run at startup"
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-line bg-canvas px-3 py-2.5">
                <span className="text-[11px] text-ink">Minimize to tray</span>
                <Toggle
                  on={settings.MinimizeToTray}
                  onChange={() => void saveSettings({ MinimizeToTray: !settings.MinimizeToTray })}
                  label="Minimize to tray"
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-line bg-canvas px-3 py-2.5">
                <span className="text-[11px] text-ink">Close to tray</span>
                <Toggle
                  on={settings.CloseToTray}
                  onChange={() => void saveSettings({ CloseToTray: !settings.CloseToTray })}
                  label="Close to tray"
                />
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <SectionHeading title="Current token" subtitle={session?.method ?? "Not signed in"} />
            <p className="mt-4 rounded-lg border border-line bg-canvas px-3 py-2.5 font-mono text-[12px] text-ink">
              {secureToken(session?.token ?? "", privacyMode)}
            </p>
          </Card>
        </div>

        <Card className="flex min-h-[420px] flex-col p-5">
          <SectionHeading title="Accounts" subtitle="Switch or remove saved sign-ins" />
          <div className="scroll-thin mt-4 min-h-0 flex-1 space-y-1.5 overflow-y-auto">
            {accounts.map((account) => (
              <div key={account.Token} className="flex items-center gap-2.5 rounded-lg border border-line bg-canvas p-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-[10px] font-bold uppercase text-accent">
                  {account.Login.slice(0, 2)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium text-ink">
                    {secureValue(account.Login, privacyMode)}
                  </p>
                  <p className="truncate text-[10px] text-faint">
                    {secureValue(account.Method, privacyMode)} · {secureToken(account.Token, privacyMode)}
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => void switchAccount(account)}>Use</Button>
                <button
                  type="button"
                  onClick={() => void removeSavedAccount(account.Token).catch((e) => void errorMessage(e))}
                  className="text-[10px] text-faint hover:text-danger"
                >
                  Remove
                </button>
              </div>
            ))}
            {accounts.length === 0 && <p className="pt-6 text-center text-[11px] text-faint">No saved accounts.</p>}
          </div>
          <div className="mt-4 flex gap-2 border-t border-line pt-4">
            <Button
              variant="secondary"
              onClick={() => {
                const current = accounts.find((account) => account.Token === session?.token);
                if (current) void removeSavedAccount(current.Token);
                logout();
              }}
              className="border-danger/25 text-danger hover:bg-danger/10"
            >
              <ShieldAlert className="h-3.5 w-3.5" /> Remove this account
            </Button>
            <Button variant="secondary" className="ml-auto" onClick={logout}>
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
