import { redirect } from "next/navigation";
import { DemoBanner } from "@/components/layout/AppShell";
import { SignInChooser } from "@/components/layout/SignInChooser";
import { getContainer } from "@/server/container";
import { getPageActor } from "@/server/session";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  if (await getPageActor()) redirect("/cases");
  const employees = await getContainer().directory.listEmployees();
  return (
    <div className="min-h-screen bg-navy-950">
      <DemoBanner />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <div className="mb-8 flex items-center gap-3 text-white">
          <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-500 font-bold text-navy-950">K</span>
          <div>
            <h1 className="text-xl font-semibold">KYC Review</h1>
            <p className="text-sm text-navy-300">Compliance workspace</p>
          </div>
        </div>
        <div className="rounded-xl bg-white p-6 shadow-xl sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Demo sign-in · simulated corporate identity</p>
          <h2 className="mt-1 text-lg font-semibold text-navy-900">Choose a fictional employee to continue</h2>
          <p className="mt-1 text-sm text-slate-600">
            In production this step is replaced by corporate single sign-on. You can switch demo users at any time from the header.
          </p>
          <SignInChooser employees={employees} />
        </div>
      </main>
    </div>
  );
}
