"use client";

import { TriangleExclamation, Xmark } from "@gravity-ui/icons";
import { AnimatePresence, motion } from "framer-motion";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { SuccessCheck } from "@/components/HighCraftMotion";

type ToastKind = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  showToast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

/**
 * #17 Toast open/close — spring-animated floating toast stack with self-drawing SuccessCheck.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seqRef = useRef(0);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, kind: ToastKind = "success") => {
      seqRef.current += 1;
      const id = seqRef.current;
      setToasts((prev) => [...prev.slice(-2), { id, message, kind }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-5 left-1/2 z-50 flex w-full max-w-sm -translate-x-1/2 flex-col items-center gap-2 px-4"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.9, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: 14, scale: 0.92, filter: "blur(4px)" }}
              transition={{ type: "spring", stiffness: 460, damping: 28 }}
              className={`pointer-events-auto flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium shadow-2xl shadow-black/60 backdrop-blur-xl ${
                toast.kind === "error"
                  ? "border-rose-500/40 bg-[#1f1219]/95 text-rose-100"
                  : toast.kind === "info"
                    ? "border-violet-500/40 bg-[#151524]/95 text-zinc-100"
                    : "border-emerald-500/40 bg-[#111c19]/95 text-emerald-100"
              }`}
            >
              <span className="flex items-center gap-2.5">
                {toast.kind === "error" ? (
                  <TriangleExclamation className="h-4 w-4 shrink-0 text-rose-400" />
                ) : (
                  <SuccessCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                )}
                <span>{toast.message}</span>
              </span>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white"
              >
                <Xmark className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
