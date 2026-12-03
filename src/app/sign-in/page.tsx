import { redirect } from "next/navigation";
import { DemoBanner } from "@/components/layout/AppShell";
import { SignInChooser } from "@/components/layout/SignInChooser";
import { BrandLogo } from "@/brand/BrandLogo";
import { getTheme } from "@/components/theme/server";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { getContainer } from "@/server/container";
import { getPageActor } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  if (await getPageActor()) redirect("/cases");
  const [employees, theme] = await Promise.all([getContainer().directory.listEmployees(), getTheme()]);
  return (
    <div className="min-h-screen bg-navy-950 dark:bg-navy-975">
      <DemoBanner />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 text-white">
          <h1><BrandLogo size="lg" /></h1>
          <ThemeToggle initialTheme={theme} />
        </div>
        <div className="rounded-xl bg-white p-6 shadow-xl dark:bg-navy-900 dark:ring-1 dark:ring-navy-800 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">Demo sign-in · simulated corporate identity</p>
          <h2 className="mt-1 text-lg font-semibold text-navy-900 dark:text-white">Choose a fictional employee to continue</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            In production this step is replaced by corporate single sign-on. You can switch demo users at any time from the header.
          </p>
          <SignInChooser employees={employees} />
        </div>
      </main>
    </div>
  );
}
