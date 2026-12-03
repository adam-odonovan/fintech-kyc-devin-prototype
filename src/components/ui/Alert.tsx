import type { ReactNode } from "react";
import { cn } from "./cn";

type Tone = "info" | "success" | "warning" | "error";

const TONES: Record<Tone, string> = {
  info: "border-navy-200 bg-navy-50 text-navy-900 dark:border-navy-600 dark:bg-navy-800/60 dark:text-slate-100",
  success: "border-teal-200 bg-teal-50 text-teal-900 dark:border-teal-400/30 dark:bg-teal-400/10 dark:text-teal-100",
  warning: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-100",
  error: "border-red-200 bg-red-50 text-red-900 dark:border-red-400/35 dark:bg-red-500/10 dark:text-red-100",
};

const ICONS: Record<Tone, string> = { info: "i", success: "✓", warning: "!", error: "!" };

export function Alert({ tone = "info", title, children, className }: { tone?: Tone; title?: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-md border px-4 py-3 text-sm", TONES[tone], className)}>
      <span aria-hidden="true" className="mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-full text-xs font-bold ring-1 ring-current">
        {ICONS[tone]}
      </span>
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && "mt-0.5")}>{children}</div>}
      </div>
    </div>
  );
}
