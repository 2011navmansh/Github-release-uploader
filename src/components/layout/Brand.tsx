import { ArrowUp, Github } from "lucide-react";
import { cn } from "../../lib/cn";

/** Blue tile with a white GitHub glyph and upload badge — sibling to the Kaggle app mark. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-accent text-white shadow-sm",
        className,
      )}
    >
      <Github className="h-[17px] w-[17px]" strokeWidth={2} />
      <span className="absolute -bottom-1 -right-1 flex h-3 w-3 items-center justify-center rounded-full bg-white text-accent shadow-sm">
        <ArrowUp className="h-2 w-2" strokeWidth={3.2} />
      </span>
    </div>
  );
}
