import { Rocket, Repeat2, Fingerprint, Link2 } from "lucide-react";
import type { ReactNode } from "react";

import { useStore } from "../store";
import { Toggle } from "./ui";

const TILES: {
  key: keyof ReturnType<typeof useStore.getState>["quick"];
  title: string;
  subtitle: string;
  icon: ReactNode;
}[] = [
  {
    key: "autoPublish",
    title: "Auto-Publish",
    subtitle: "Publish now · Draft",
    icon: <Rocket size={17} />,
  },
  {
    key: "overwriteAssets",
    title: "Overwrite Assets",
    subtitle: "Replace same-name files",
    icon: <Repeat2 size={17} />,
  },
  {
    key: "sha256",
    title: "SHA-256 Checksum",
    subtitle: "Generate hash files",
    icon: <Fingerprint size={17} />,
  },
  {
    key: "autoCopyLink",
    title: "Auto-Copy Link",
    subtitle: "Direct CDN download URL",
    icon: <Link2 size={17} />,
  },
];

export function QuickSettings() {
  const quick = useStore((state) => state.quick);
  const toggleQuick = useStore((state) => state.toggleQuick);

  return (
    <div className="grid grid-cols-4 gap-3">
      {TILES.map((tile) => (
        <div
          key={tile.key}
          role="button"
          tabIndex={0}
          onClick={() => toggleQuick(tile.key)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") toggleQuick(tile.key);
          }}
          className="glass hover-card no-drag flex aspect-[1.35/1] min-h-[92px] cursor-pointer flex-col justify-between p-3 text-left"
        >
          <div className="flex items-start justify-between">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-[11px] border transition-colors duration-200 ${
                quick[tile.key]
                  ? "border-sky-200/40 bg-sky-400/20 text-sky-100"
                  : "border-white/12 bg-white/[0.06] text-white/50"
              }`}
            >
              {tile.icon}
            </div>
            <Toggle
              on={quick[tile.key]}
              onChange={() => toggleQuick(tile.key)}
              label={tile.title}
            />
          </div>
          <div className="min-w-0">
            <div className="heading truncate text-[12px]">{tile.title}</div>
            <div className="label mt-0.5 truncate">{tile.subtitle}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
