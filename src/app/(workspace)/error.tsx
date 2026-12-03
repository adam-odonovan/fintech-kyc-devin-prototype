"use client";

import { Alert, Button } from "@/components/ui";

export default function WorkspaceError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl py-12">
      <Alert tone="error" title="Something went wrong">
        {error.message || "The page could not be loaded."}
      </Alert>
      <Button className="mt-4" variant="secondary" onClick={reset}>Try again</Button>
    </div>
  );
}
