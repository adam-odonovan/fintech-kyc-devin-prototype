import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/brand/BrandLogo";
import { brand } from "@/brand/config";
import type { Employee } from "@/core/identity/types";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import type { Theme } from "@/components/theme/theme";
import { DemoIdentitySwitcher } from "./DemoIdentitySwitcher";

export function DemoBanner() {
  return (
    <div className="bg-amber-100 px-4 py-1.5 text-center text-xs font-medium text-amber-950 dark:bg-amber-400/15 dark:text-amber-100">
      <span className="mr-2 rounded bg-amber-300 px-1.5 py-0.5 font-bold uppercase tracking-wider dark:bg-amber-400 dark:text-amber-950">Demo</span>
      Fictional customer data · Simulated corporate identity and data services
    </div>
  );
}

export function AppShell({ actor, employees, theme, children }: { actor: Employee; employees: Employee[]; theme: Theme; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 dark:focus:bg-navy-900">
        Skip to content
      </a>
      <DemoBanner />
      <header className="bg-navy-900 text-white dark:border-b dark:border-navy-800 dark:bg-navy-975">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/cases" className="rounded" aria-label={`${brand.companyName} ${brand.productName} home`}>
              <BrandLogo />
            </Link>
            <nav aria-label="Primary">
              <Link href="/cases" className="rounded px-2 py-1 text-sm font-medium text-navy-100 hover:bg-navy-800 hover:text-white">
                Case queue
              </Link>
            </nav>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ThemeToggle initialTheme={theme} />
            <DemoIdentitySwitcher actor={actor} employees={employees} />
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-500 dark:border-navy-800 dark:text-slate-400">
        {brand.companyName} {brand.productName} prototype · {brand.disclaimer} All customers, employees and records are fictional.
      </footer>
    </div>
  );
}
