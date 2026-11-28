import { CheckCircle2, X, Link2 } from "lucide-react";

import { useStore } from "../store";

export function ToastStack() {
  const toasts = useStore((state) => state.toasts);
  const removeToast = useStore((state) => state.removeToast);
  const copyLink = useStore((state) => state.copyLink);

  return (
    <div className="pointer-events-none absolute bottom-4 right-5 z-50 flex w-[290px] flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="glass pointer-events-auto flex items-start gap-2.5 rounded-[16px] p-3"
        >
          <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-sky-200/35 bg-sky-400/20 text-sky-100">
            <CheckCircle2 size={13} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold text-white">{toast.title}</div>
            <div className="label mt-0.5 break-words leading-snug">{toast.message}</div>
            {toast.link && (
              <button
                type="button"
                onClick={() => void copyLink(toast.link!)}
                className="no-drag mt-1.5 flex items-center gap-1 text-[10px] text-sky-200 hover:text-white"
              >
                <Link2 size={10} /> Copy direct link
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => removeToast(toast.id)}
            className="no-drag text-white/35 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
