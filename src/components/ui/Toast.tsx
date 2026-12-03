"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { cn } from "./cn";

type Toast = { id: number; tone: "success" | "error" | "info"; message: string };
const ToastContext = createContext<(t: Omit<Toast, "id">) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { ...t, id }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 5000);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto rounded-md border px-4 py-3 text-sm font-medium shadow-lg",
              t.tone === "success" && "border-teal-200 bg-white text-teal-900 dark:border-teal-400/30 dark:bg-navy-800 dark:text-teal-100",
              t.tone === "error" && "border-red-200 bg-white text-red-800 dark:border-red-400/35 dark:bg-navy-800 dark:text-red-200",
              t.tone === "info" && "border-navy-200 bg-white text-navy-900 dark:border-navy-600 dark:bg-navy-800 dark:text-slate-100",
            )}
          >
            <span className={cn("mr-2 inline-block h-2 w-2 rounded-full", t.tone === "success" ? "bg-teal-500" : t.tone === "error" ? "bg-red-600" : "bg-navy-500")} />
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
