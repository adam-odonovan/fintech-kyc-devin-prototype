"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Employee } from "@/core/identity/types";
import { apiRequest, ApiError } from "@/components/api-client";
import { Alert, Button, Field, Select } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";

export function AssignPanel({ caseId, version, assigneeId, reviewers }: { caseId: string; version: number; assigneeId: string | null; reviewers: Employee[] }) {
  const router = useRouter();
  const toast = useToast();
  const [reviewerId, setReviewerId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, startTransition] = useTransition();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewerId) return setError("Select a reviewer.");
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest(`/api/cases/${caseId}/assign`, { body: { reviewerId, expectedVersion: version } });
      toast({ tone: "success", message: `Case ${caseId} assigned to ${reviewers.find((r) => r.id === reviewerId)?.name}.` });
      setReviewerId("");
      startTransition(() => router.refresh());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "The assignment could not be saved.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3" data-testid="assign-panel">
      <Field htmlFor="assign-reviewer" label={assigneeId ? "Reassign to" : "Assign to reviewer"}>
        <Select id="assign-reviewer" value={reviewerId} onChange={(e) => { setReviewerId(e.target.value); setError(null); }}>
          <option value="">Select a reviewer…</option>
          {reviewers.map((r) => (
            <option key={r.id} value={r.id} disabled={r.id === assigneeId}>
              {r.name} — {r.title}{r.id === assigneeId ? " (current)" : ""}
            </option>
          ))}
        </Select>
      </Field>
      {error && <Alert tone="error">{error}</Alert>}
      <Button type="submit" variant="primary" loading={submitting || refreshing} className="w-full">
        {assigneeId ? "Reassign case" : "Assign case"}
      </Button>
    </form>
  );
}
