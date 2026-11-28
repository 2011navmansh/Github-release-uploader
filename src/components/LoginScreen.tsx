import { useEffect, useState } from "react";
import { Github, KeyRound, MonitorSmartphone, ExternalLink, Copy } from "lucide-react";

import { useStore } from "../store";
import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { openUrl } from "@tauri-apps/plugin-opener";
import { maskedToken } from "../lib/format";
import type { SavedAccount } from "../types";

type Method = "code" | "token";

export function LoginScreen() {
  const [method, setMethod] = useState<Method>("code");
  const [token, setToken] = useState("");
  const storedClientId = useStore((state) => state.clientId);
  const [clientId, setClientIdLocal] = useState(storedClientId);
  const session = useStore((state) => state.session);
  const signingIn = useStore((state) => state.signingIn);
  const status = useStore((state) => state.loginStatus);
  const deviceCode = useStore((state) => state.deviceCode);
  const accounts = useStore((state) => state.accounts);
  const loginWithToken = useStore((state) => state.loginWithToken);
  const loginDevice = useStore((state) => state.loginDevice);
  const cancelLogin = useStore((state) => state.cancelLogin);
  const switchAccount = useStore((state) => state.switchAccount);
  const setClientId = useStore((state) => state.setClientId);

  useEffect(() => {
    if (storedClientId) setClientIdLocal(storedClientId);
  }, [storedClientId]);

  if (session) return null;

  const submit = () => {
    if (method !== "token" && clientId.trim()) void setClientId(clientId);
    if (method === "token") void loginWithToken(token);
    else void loginDevice();
  };

  const methods: { id: Method; label: string; hint: string; icon: React.ReactNode }[] = [
    { id: "code", label: "Device code", hint: "Code on github.com", icon: <MonitorSmartphone size={15} /> },
    { id: "token", label: "Token", hint: "Personal access token", icon: <KeyRound size={15} /> },
  ];

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-6">
      <div className="glass-shell w-full max-w-[420px] p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[14px] border border-white/20 bg-white/10">
            <Github size={21} />
          </div>
          <div>
            <div className="heading text-[17px]">Release Uploader</div>
            <div className="label mt-0.5">Publish files to GitHub Releases</div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          {methods.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => !signingIn && setMethod(item.id)}
              className={`no-drag flex flex-col items-center gap-1.5 rounded-[14px] border px-2 py-3 transition-all duration-200 ease-spatial ${
                method === item.id
                  ? "border-sky-200/45 bg-sky-400/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
                  : "border-white/12 bg-white/[0.04] text-white/55 hover:bg-white/[0.09]"
              }`}
            >
              {item.icon}
              <span className="text-[11px] font-medium">{item.label}</span>
              <span className="text-[9px] opacity-60">{item.hint}</span>
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-2.5">
          {method === "token" ? (
            <label className="block">
              <span className="label mb-1 block">Personal access token (repo scope)</span>
              <input
                type="password"
                className="field no-drag tnum"
                placeholder="ghp_…"
                value={token}
                onChange={(event) => setToken(event.target.value)}
                disabled={signingIn}
              />
            </label>
          ) : (
            <label className="block">
              <span className="label mb-1 block">OAuth client ID (optional)</span>
              <input
                className="field no-drag tnum"
                placeholder="Uses GitHub CLI ID when empty"
                value={clientId}
                onChange={(event) => setClientIdLocal(event.target.value)}
                disabled={signingIn}
              />
            </label>
          )}

          {deviceCode && method === "code" && (
            <div className="glass-subcard flex items-center justify-between gap-2 p-3">
              <div>
                <div className="label">Your device code</div>
                <div className="tnum mt-1 text-[18px] font-semibold tracking-wider text-white">
                  {deviceCode.user_code}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void writeText(deviceCode.user_code)}
                className="no-drag flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-1.5 text-[10px] text-white/75"
              >
                <Copy size={11} /> Copy
              </button>
            </div>
          )}

          <div className="label leading-relaxed">{status}</div>

          {deviceCode && (
            <button
              type="button"
              onClick={() => void openUrl(deviceCode.verification_uri)}
              className="no-drag flex w-full items-center justify-center gap-1.5 rounded-[11px] border border-white/14 bg-white/[0.06] py-2 text-[11px] text-white/80"
            >
              <ExternalLink size={12} /> Open verification page
            </button>
          )}
          <button
            type="button"
            onClick={() => void openUrl("https://github.com/settings/tokens")}
            className="no-drag text-[10px] text-sky-200/70 hover:text-white"
          >
            Create a token with repo scope
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={submit}
            disabled={signingIn}
            className="no-drag flex-1 rounded-[12px] border border-sky-200/45 bg-gradient-to-r from-sky-500/80 to-blue-500/70 py-2.5 text-[12px] font-semibold text-white shadow-[0_8px_24px_rgba(37,99,235,0.28),inset_0_1px_0_rgba(255,255,255,0.35)] disabled:opacity-50"
          >
            {method === "token" ? "Sign in with token" : "Get a device code"}
          </button>
          {signingIn && (
            <button
              type="button"
              onClick={() => void cancelLogin()}
              className="no-drag rounded-[12px] border border-white/14 bg-white/[0.06] px-3 text-[11px] text-white/70"
            >
              Cancel
            </button>
          )}
        </div>

        {accounts.length > 0 && (
          <div className="mt-5 border-t border-white/10 pt-4">
            <div className="label mb-2">Saved accounts</div>
            <div className="scroll-thin max-h-[110px] space-y-1.5 overflow-y-auto">
              {accounts.map((account: SavedAccount) => (
                <button
                  key={account.Token}
                  type="button"
                  onClick={() => void switchAccount(account)}
                  className="no-drag flex w-full items-center gap-2 rounded-[11px] border border-white/10 bg-white/[0.04] px-3 py-2 text-left hover:bg-white/[0.09]"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-full border border-white/15 bg-white/[0.07] text-[9px] font-semibold">
                    {account.Login.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[11px] text-white">{account.Login}</div>
                    <div className="tnum truncate text-[9px] text-white/40">
                      {maskedToken(account.Token)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
