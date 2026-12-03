import type { ReactNode } from "react";

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div aria-hidden="true" className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-navy-50 dark:bg-navy-800 text-navy-500 dark:text-navy-200">∅</div>
      <p className="font-semibold text-navy-900 dark:text-white">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
