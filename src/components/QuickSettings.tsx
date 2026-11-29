import { Fingerprint, Link2, Repeat2, Rocket } from "lucide-react";
import type { ReactNode } from "react";

import { useStore } from "../store";
import { cn } from "../lib/cn";
import { Card, Toggle } from "./ui";

const TILES: Array<{
  key: keyof ReturnType<typeof useStore.getState>["quick"];
  title: string;
  subtitle: string;
  icon: ReactNode;
}> = [
  { key: "autoPublish", title: "Auto-publish", subtitle: "Publish now · Draft", icon: <Rocket size={17} /> },
  { key: "overwriteAssets", title: "Overwrite assets", subtitle: "Replace same-name files", icon: <Repeat2 size={17} /> },
  { key: "sha256", title: "SHA-256 checksum", subtitle: "Generate hash files", icon: <Fingerprint size={17} /> },
  { key: "autoCopyLink", title: "Auto-copy link", subtitle: "Direct CDN download URL", icon: <Link2 size={17} /> },
];

export function QuickSettings() {
  const quick = useStore((state) => state.quick);
  const toggleQuick = useStore((state) => state.toggleQuick);

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {TILES.map((tile) => (
        <Card
          key={tile.key}
          role="button"
          tabIndex={0}
          onClick={() => toggleQuick(tile.key)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") toggleQuick(tile.key);
          }}
          className="flex min-h-[88px] cursor-pointer flex-col justify-between p-4 transition-transform hover:-translate-y-0.5"
        >
          <div className="flex items-start justify-between">
            <div
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-lg border",
                quick[tile.key]
                  ? "border-accent/30 bg-accent-soft/70 text-accent"
                  : "border-line bg-raised text-muted",
              )}
            >
              {tile.icon}
            </div>
            <Toggle on={quick[tile.key]} onChange={() => toggleQuick(tile.key)} label={tile.title} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[12px] font-semibold text-ink">{tile.title}</p>
            <p className="mt-0.5 truncate text-[10px] text-muted">{tile.subtitle}</p>
          </div>
        </Card>
      ))}
    </div>
  );
}
