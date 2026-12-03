import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <p className="text-sm font-semibold text-teal-700 dark:text-teal-300">404</p>
      <h1 className="mt-2 text-2xl font-semibold text-navy-900 dark:text-white">Page not found</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-300">The case or page you requested does not exist.</p>
      <Link href="/cases" className="mt-6 inline-block rounded-md bg-navy-800 px-4 py-2 text-sm font-medium text-white hover:bg-navy-700">
        Back to case queue
      </Link>
    </div>
  );
}
