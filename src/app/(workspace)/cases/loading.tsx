import { Card, Skeleton, Spinner } from "@/components/ui";

export default function Loading() {
  return (
    <div>
      <Skeleton className="mb-2 h-7 w-48" />
      <Skeleton className="mb-6 h-4 w-80" />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20" />)}
      </div>
      <Card className="p-5">
        <Spinner label="Loading cases…" className="h-4 w-4 text-teal-600" />
        <div className="mt-4 space-y-3">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>
      </Card>
    </div>
  );
}
