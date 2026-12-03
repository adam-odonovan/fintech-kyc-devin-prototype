"use client";

import { useState, type ReactNode } from "react";
import { cn } from "@/components/ui/cn";
import { applyTheme, type Theme } from "./theme";

const OPTIONS: { value: Theme; label: string; icon: ReactNode }[] = [
  {
    value: "light",
    label: "Light",
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
        <circle cx="10" cy="10" r="3.5" />
        <path d="M10 2v1.5M10 16.5V18M2 10h1.5M16.5 10H18M4.3 4.3l1.1 1.1M14.6 14.6l1.1 1.1M4.3 15.7l1.1-1.1M14.6 5.4l1.1-1.1" />
      </svg>
    ),
  },
  {
    value: "dark",
    label: "Dark",
    icon: (
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" className="h-4 w-4" aria-hidden="true">
        <path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7Z" />
      </svg>
    ),
  },
];

/** Light/Dark switch. Designed for the navy header surface used in both themes. */
export function ThemeToggle({ initialTheme, className }: { initialTheme: Theme; className?: string }) {
  const [theme, setTheme] = useState(initialTheme);

  function choose(next: Theme) {
    applyTheme(next);
    setTheme(next);
  }

  return (
    <div role="group" aria-label="Appearance" className={cn("flex items-center rounded-lg border border-navy-600 bg-navy-800/70 p-0.5", className)}>
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={theme === o.value}
          onClick={() => choose(o.value)}
          data-testid={`theme-${o.value}`}
          className={cn(
            "flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors",
            theme === o.value ? "bg-navy-600 text-white shadow-sm [&_svg]:text-teal-300" : "text-navy-200 hover:text-white",
          )}
        >
          {o.icon}
          <span className="sr-only sm:not-sr-only">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
