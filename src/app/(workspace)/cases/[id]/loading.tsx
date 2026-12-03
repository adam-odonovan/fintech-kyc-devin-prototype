import { Card, Skeleton, Spinner } from "@/components/ui";

export default function Loading() {
  return (
    <div>
      <Skeleton className="mb-4 h-4 w-24" />
      <Skeleton className="mb-2 h-7 w-64" />
      <Skeleton className="mb-6 h-5 w-80" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5"><Spinner label="Loading case…" className="h-4 w-4 text-teal-600" /><Skeleton className="mt-4 h-40" /></Card>
          <Skeleton className="h-48" />
        </div>
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
