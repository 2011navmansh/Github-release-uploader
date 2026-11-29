import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Link2, X } from "lucide-react";

import { useStore } from "../store";

export function ToastStack() {
  const toasts = useStore((state) => state.toasts);
  const removeToast = useStore((state) => state.removeToast);
  const copyLink = useStore((state) => state.copyLink);

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[120] flex w-[340px] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-line bg-panel/95 px-3.5 py-3 shadow-pop backdrop-blur-xl"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-semibold text-ink">{toast.title}</p>
              {toast.message && <p className="mt-0.5 break-all text-[11px] leading-relaxed text-muted">{toast.message}</p>}
              {toast.link && (
                <button
                  type="button"
                  onClick={() => void copyLink(toast.link!)}
                  className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-accent hover:underline"
                >
                  <Link2 className="h-3 w-3" /> Copy direct link
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="rounded p-0.5 text-faint transition-colors hover:text-ink"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
