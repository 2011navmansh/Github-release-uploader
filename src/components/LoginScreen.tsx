import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Copy,
  ExternalLink,
  FolderGit2,
  Gauge,
  Github,
  CircleCheck,
  KeyRound,
  Loader2,
  MonitorSmartphone,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";
import { writeText } from "@tauri-apps/plugin-clipboard-manager";
import { openUrl } from "@tauri-apps/plugin-opener";

import { useStore } from "../store";
import { secureToken, secureValue } from "../lib/format";
import type { SavedAccount } from "../types";
import { BrandMark } from "./layout/Brand";
import { Button, Input } from "./ui";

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
  const cli = useStore((state) => state.cli);
  const cliInstalling = useStore((state) => state.cliInstalling);
  const installCli = useStore((state) => state.installCli);
  const privacyMode = useStore((state) => state.privacyMode);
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

  const methods: Array<{ id: Method; label: string; hint: string; icon: typeof KeyRound }> = [
    { id: "code", label: "Device code", hint: "Code on github.com", icon: MonitorSmartphone },
    { id: "token", label: "Token", hint: "Personal access token", icon: KeyRound },
  ];

  return (
    <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto bg-canvas px-8 py-8">
      <div className="grid w-full max-w-[960px] overflow-hidden rounded-2xl border border-line bg-panel shadow-pop md:grid-cols-[0.9fr_1.1fr]">
        <div className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-raised/60 p-8 md:flex">
          <div className="pointer-events-none absolute -left-20 top-10 h-64 w-64 rounded-full bg-accent/[0.07] blur-3xl" />
          <div className="relative">
            <BrandMark className="h-9 w-9 rounded-[10px]" />
            <h2 className="mt-8 max-w-[260px] text-[24px] font-semibold leading-[1.2] tracking-[-0.03em] text-ink">
              Ship releases without the busywork.
            </h2>
            <p className="mt-3 max-w-[270px] text-[12px] leading-relaxed text-muted">
              Connect once. Drop files, pick a tag, and let the upload engine handle the rest.
            </p>
          </div>
          <div className="relative mt-10 space-y-4">
            {[
              { icon: ShieldCheck, text: "Authenticate with token or device code" },
              { icon: Github, text: "Upload assets to any repository" },
              { icon: Gauge, text: "Control speed while transfers run" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-panel text-accent">
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                </div>
                <span className="text-[11px] text-muted">{text}</span>
              </div>
            ))}
          </div>
          <p className="relative mt-10 font-mono text-[10px] text-faint">RELEASE UPLOADER · v2.0.0</p>
        </div>

        <div className="p-8">
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-2 text-[11px] font-medium text-accent">
              <ShieldCheck className="h-3.5 w-3.5" />
              First-time setup
            </div>
            <h1 className="mt-2 text-[20px] font-semibold tracking-[-0.02em] text-ink">
              Connect your GitHub account
            </h1>
            <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
              Use a personal access token with <span className="font-mono text-ink">repo</span> scope, or
              sign in with a device code. Tokens are stored on this device only.
            </p>

            <div className="mt-5 flex items-center justify-between rounded-lg border border-line bg-canvas px-3 py-2.5">
              <div className="flex items-center gap-2">
                <TerminalSquare className="h-3.5 w-3.5 text-muted" />
                <div>
                  <p className="text-[11px] font-medium text-ink">GitHub CLI</p>
                  <p className="font-mono text-[10px] text-faint">
                    {cli?.installed ? cli.version ?? "Installed" : "Not installed on this PC"}
                  </p>
                </div>
              </div>
              {cli?.installed ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-success">
                  <CircleCheck className="h-3.5 w-3.5" /> Ready
                </span>
              ) : (
                <Button variant="secondary" size="sm" className="h-7 px-2.5 text-[11px]" disabled={cliInstalling} onClick={() => void installCli()}>
                  {cliInstalling ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                  {cliInstalling ? "Installing…" : "Install CLI"}
                </Button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {methods.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={signingIn}
                  onClick={() => setMethod(item.id)}
                  className={`flex flex-col items-start gap-1 rounded-xl border px-3 py-3 text-left transition-colors ${
                    method === item.id
                      ? "border-accent/40 bg-accent-soft/60"
                      : "border-line bg-canvas hover:border-accent/25"
                  }`}
                >
                  <item.icon className={`h-4 w-4 ${method === item.id ? "text-accent" : "text-muted"}`} />
                  <span className="text-[11px] font-medium text-ink">{item.label}</span>
                  <span className="text-[9px] text-faint">{item.hint}</span>
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-4">
              {method === "token" ? (
                <div>
                  <div className="mb-2 flex items-baseline justify-between">
                    <label className="text-[12px] font-medium text-ink">Personal access token</label>
                    <span className="font-mono text-[10px] text-faint">repo scope</span>
                  </div>
                  <Input
                    type="password"
                    value={token}
                    onChange={(event) => setToken(event.target.value)}
                    placeholder="ghp_…"
                    disabled={signingIn}
                    className="font-mono"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-2 block text-[12px] font-medium text-ink">OAuth client ID (optional)</label>
                  <Input
                    value={clientId}
                    onChange={(event) => setClientIdLocal(event.target.value)}
                    placeholder="Uses GitHub CLI ID when empty"
                    disabled={signingIn}
                    type={privacyMode ? "password" : "text"}
                    className="font-mono"
                  />
                </div>
              )}

              {deviceCode && method === "code" && (
                <div className="flex items-center justify-between rounded-xl border border-line bg-canvas px-3 py-3">
                  <div>
                    <p className="text-[10px] text-faint">Your device code</p>
                    <p className="mt-1 font-mono text-[18px] font-semibold tracking-wider text-ink">
                      {deviceCode.user_code}
                    </p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => void writeText(deviceCode.user_code)}>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </Button>
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-muted">{status}</p>

              {deviceCode && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => void openUrl(deviceCode.verification_uri)}
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open verification page
                </Button>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => void openUrl("https://github.com/settings/tokens")}
                className="text-[11px] text-accent hover:underline"
              >
                Create a token with repo scope
              </button>
              <div className="flex items-center gap-2">
                {signingIn && (
                  <Button variant="secondary" onClick={() => void cancelLogin()}>
                    Cancel
                  </Button>
                )}
                <Button variant="primary" size="lg" onClick={submit} disabled={signingIn} className="min-w-[140px]">
                  {signingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {signingIn ? "Signing in…" : method === "token" ? "Sign in" : "Get device code"}
                  {!signingIn && <ArrowRight className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            {accounts.length > 0 && (
              <div className="mt-6 border-t border-line pt-4">
                <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-ink">
                  <FolderGit2 className="h-3.5 w-3.5 text-muted" />
                  Saved accounts
                </div>
                <div className="scroll-thin max-h-[120px] space-y-1.5 overflow-y-auto">
                  {accounts.map((account: SavedAccount) => (
                    <button
                      key={account.Token}
                      type="button"
                      onClick={() => void switchAccount(account)}
                      className="flex w-full items-center gap-2.5 rounded-lg border border-line bg-canvas px-3 py-2 text-left transition-colors hover:bg-raised"
                    >
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft text-[10px] font-bold uppercase text-accent">
                        {privacyMode ? "••" : account.Login.slice(0, 2)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-medium text-ink">
                          {secureValue(account.Login, privacyMode)}
                        </p>
                        <p className="truncate font-mono text-[9px] text-faint">
                          {account.Method} · {secureToken(account.Token, privacyMode)}
                        </p>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-faint" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
