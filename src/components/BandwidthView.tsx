import { Gauge, Info, Wifi } from "lucide-react";

import { useStore } from "../store";
import { formatSpeed } from "../lib/format";
import { Button, Card, Input, Toggle } from "./ui";
import { useState } from "react";

export function BandwidthView() {
  const settings = useStore((state) => state.settings);
  const saveSettings = useStore((state) => state.saveSettings);
  const uploads = useStore((state) => state.uploads);
  const addToast = useStore((state) => state.addToast);
  const [speed, setSpeed] = useState(String(settings.SpeedLimitKBps));

  const live = uploads
    .filter((item) => item.status === "uploading")
    .reduce((total, item) => total + item.bytesPerSecond, 0);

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
    <div className="mx-auto w-full max-w-[1100px] px-7 py-6">
      <h1 className="text-[22px] font-semibold tracking-[-0.025em] text-ink">Bandwidth settings</h1>
      <p className="mt-1 text-[12px] text-muted">Keep your connection responsive while releases upload in the background.</p>

      <div className="mt-6 grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <Card className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
                <Gauge className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-[13px] font-semibold text-ink">Speed limiter</h2>
                <p className="mt-0.5 text-[11px] text-muted">Applied to every active upload immediately.</p>
              </div>
            </div>
            <Toggle
              on={settings.SpeedLimitEnabled}
              onChange={() => void saveSettings({ SpeedLimitEnabled: !settings.SpeedLimitEnabled })}
              label="Limit upload speed"
            />
          </div>

          <div className={`mt-6 transition-opacity ${settings.SpeedLimitEnabled ? "opacity-100" : "pointer-events-none opacity-40"}`}>
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-faint">Maximum transfer rate</p>
                <p className="mt-1 font-mono text-[28px] font-semibold leading-none tabular text-ink">
                  {(settings.SpeedLimitKBps / 1024).toFixed(1)} <span className="text-[13px] font-normal text-muted">MB/s</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-faint">Kilobytes / second</p>
                <p className="mt-1 font-mono text-[12px] tabular text-muted">{settings.SpeedLimitKBps}</p>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <Input value={speed} onChange={(event) => setSpeed(event.target.value)} inputMode="numeric" className="font-mono" />
              <Button variant="primary" onClick={applySpeed}>Apply</Button>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {[5, 10, 25].map((mb) => (
                <Button
                  key={mb}
                  variant={settings.SpeedLimitEnabled && settings.SpeedLimitKBps === mb * 1024 ? "primary" : "secondary"}
                  onClick={() => void saveSettings({ SpeedLimitEnabled: true, SpeedLimitKBps: mb * 1024 })}
                >
                  {mb} MB/s
                </Button>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2">
            <Wifi className="h-4 w-4 text-accent" />
            <h2 className="text-[13px] font-semibold text-ink">Live throughput</h2>
          </div>
          <p className="mt-5 font-mono text-[34px] font-semibold leading-none tabular text-ink">{formatSpeed(live)}</p>
          <p className="mt-2 text-[11px] text-muted">
            {uploads.some((item) => item.status === "uploading")
              ? "Across all active transfers"
              : "No transfers are currently running"}
          </p>
          <div className="mt-6 rounded-lg border border-line bg-canvas p-3">
            <div className="flex items-start gap-2">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-faint" />
              <p className="text-[11px] leading-relaxed text-muted">
                The limit is enforced by the upload worker between chunks, so changes take effect without restarting a release.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
