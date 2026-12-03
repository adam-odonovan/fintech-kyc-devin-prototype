import Link from "next/link";
import type { ReactNode } from "react";
import type { Employee } from "@/core/identity/types";
import { DemoIdentitySwitcher } from "./DemoIdentitySwitcher";

export function DemoBanner() {
  return (
    <div className="bg-amber-100 px-4 py-1.5 text-center text-xs font-medium text-amber-950">
      <span className="mr-2 rounded bg-amber-300 px-1.5 py-0.5 font-bold uppercase tracking-wider">Demo</span>
      Fictional customer data · Simulated corporate identity and data services
    </div>
  );
}

export function AppShell({ actor, employees, children }: { actor: Employee; employees: Employee[]; children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <DemoBanner />
      <header className="bg-navy-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/cases" className="flex items-center gap-3 rounded">
              <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-md bg-teal-500 text-sm font-bold text-navy-950">K</span>
              <span>
                <span className="block text-sm font-semibold leading-tight">KYC Review</span>
                <span className="block text-xs leading-tight text-navy-300">Compliance workspace</span>
              </span>
            </Link>
            <nav aria-label="Primary">
              <Link href="/cases" className="rounded px-2 py-1 text-sm font-medium text-navy-100 hover:bg-navy-800 hover:text-white">
                Case queue
              </Link>
            </nav>
          </div>
          <DemoIdentitySwitcher actor={actor} employees={employees} />
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        KYC Review prototype · All customers, employees and records are fictional.
      </footer>
    </div>
  );
}
