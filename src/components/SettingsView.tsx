import { useState } from "react";
import { Moon, Sun, LogOut, ShieldAlert } from "lucide-react";

import { useStore } from "../store";
import { errorMessage, maskedToken } from "../lib/format";
import { SectionHeading, Toggle } from "./ui";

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
  const addToast = useStore((state) => state.addToast);

  const [speed, setSpeed] = useState(String(settings.SpeedLimitKBps));

  const applySpeed = () => {
    const value = Number.parseFloat(speed.trim());
    if (!Number.isFinite(value) || value <= 0) {
      addToast("Invalid speed limit", "Enter a positive number in KB/s.");
      return;
    }
    void saveSettings({ SpeedLimitKBps: value, SpeedLimitEnabled: true }).then(() =>
      addToast("Speed limit applied", `${value} KB/s per upload`),
    );
  };

  return (
    <div className="grid h-full min-h-0 grid-cols-2 gap-3">
      <div className="flex min-h-0 flex-col gap-3">
        <section className="glass p-4">
          <SectionHeading title="Appearance" subtitle="Liquid glass stays readable in both modes" />
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[12px] text-white/75">
              {theme === "dark" ? <Moon size={14} /> : <Sun size={14} />}
              {theme === "dark" ? "Dark appearance" : "Light appearance"}
            </div>
            <Toggle
              on={theme === "dark"}
              onChange={() => setTheme(theme === "dark" ? "light" : "dark")}
              label="Dark appearance"
            />
          </div>
        </section>

        <section className="glass p-4">
          <SectionHeading title="Startup & uploads" subtitle="Applied to the desktop app" />
          <div className="mt-3 space-y-2.5">
            <div className="glass-subcard flex items-center justify-between px-3 py-2.5">
              <span className="text-[12px] text-white/80">Run at Windows startup</span>
              <Toggle
                on={settings.RunAtStartup}
                onChange={() => void saveSettings({ RunAtStartup: !settings.RunAtStartup })}
                label="Run at startup"
              />
            </div>
            <div className="glass-subcard px-3 py-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[12px] text-white/80">Limit upload speed</span>
                <Toggle
                  on={settings.SpeedLimitEnabled}
                  onChange={() =>
                    void saveSettings({ SpeedLimitEnabled: !settings.SpeedLimitEnabled })
                  }
                  label="Limit upload speed"
                />
              </div>
              <div className="mt-2.5 flex gap-2">
                <input
                  className="field no-drag tnum"
                  value={speed}
                  onChange={(event) => setSpeed(event.target.value)}
                  inputMode="numeric"
                  aria-label="Speed limit in KB/s"
                />
                <button
                  type="button"
                  onClick={applySpeed}
                  className="no-drag shrink-0 rounded-[11px] border border-sky-200/35 bg-sky-400/20 px-3 text-[11px] text-white"
                >
                  Apply
                </button>
              </div>
              <div className="label mt-1.5">Kilobytes per second, per upload</div>
            </div>
          </div>
        </section>

        <section className="glass p-4">
          <SectionHeading title="Current token" subtitle={session?.method ?? "Not signed in"} />
          <div className="tnum mt-3 rounded-[11px] border border-white/10 bg-white/[0.05] px-3 py-2 text-[12px] text-white/75">
            {session ? maskedToken(session.token) : "—"}
          </div>
        </section>
      </div>

      <section className="glass flex min-h-0 flex-col p-4">
        <SectionHeading title="Accounts" subtitle="Switch or remove saved sign-ins" />
        <div className="scroll-thin mt-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto">
          {accounts.map((account) => (
            <div key={account.Token} className="glass-subcard flex items-center gap-2.5 p-2.5">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12px] font-medium text-white">{account.Login}</div>
                <div className="label truncate">{account.Method}</div>
              </div>
              <button
                type="button"
                onClick={() => void switchAccount(account)}
                className="no-drag rounded-full border border-sky-200/35 bg-sky-400/20 px-3 py-1 text-[10px] text-white"
              >
                Use
              </button>
              <button
                type="button"
                onClick={() => void removeSavedAccount(account.Token).catch((e) => void errorMessage(e))}
                className="no-drag text-[10px] text-white/45 hover:text-rose-200"
              >
                Remove
              </button>
            </div>
          ))}
          {accounts.length === 0 && <div className="label pt-6 text-center">No saved accounts.</div>}
        </div>
        <div className="mt-3 flex gap-2 border-t border-white/8 pt-3">
          <button
            type="button"
            onClick={() => {
              const current = accounts.find((account) => account.Token === session?.token);
              if (current) void removeSavedAccount(current.Token);
              logout();
            }}
            className="no-drag flex items-center gap-1.5 rounded-[11px] border border-rose-200/20 bg-rose-400/10 px-3 py-2 text-[11px] text-rose-100/85"
          >
            <ShieldAlert size={12} /> Remove this account
          </button>
          <button
            type="button"
            onClick={logout}
            className="no-drag ml-auto flex items-center gap-1.5 rounded-[11px] border border-white/12 bg-white/[0.06] px-3 py-2 text-[11px] text-white/70"
          >
            <LogOut size={12} /> Sign out
          </button>
        </div>
      </section>
    </div>
  );
}
