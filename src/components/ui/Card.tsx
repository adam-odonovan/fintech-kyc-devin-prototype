import type { ReactNode } from "react";
import { cn } from "./cn";

export function Card({ children, className, as: Tag = "section", ...rest }: { children: ReactNode; className?: string; as?: "section" | "div" | "aside"; "aria-labelledby"?: string }) {
  return <Tag className={cn("rounded-lg border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 shadow-card", className)} {...rest}>{children}</Tag>;
}

export function CardHeader({ title, description, actions, id }: { title: ReactNode; description?: ReactNode; actions?: ReactNode; id?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-navy-800 px-5 py-4">
      <div>
        <h2 id={id} className="text-sm font-semibold uppercase tracking-wide text-navy-800 dark:text-slate-100">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      </div>
      {actions}
    </div>
  );
}

export function CardBody({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("px-5 py-4", className)}>{children}</div>;
}
