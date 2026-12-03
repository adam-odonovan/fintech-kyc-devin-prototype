"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { DECISION_LABELS, type Decision } from "@/kyc/domain/types";
import { REASON_MAX_LENGTH, REASON_REQUIRED } from "@/kyc/domain/workflow";
import { apiRequest, ApiError } from "@/components/api-client";
import { Alert, Button, Field, Textarea, type ButtonVariant } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";

const META: Record<Decision, { variant: ButtonVariant; confirm: string; past: string; help: string; icon: string }> = {
  APPROVE: { variant: "approve", confirm: "Confirm approval", past: "approved", help: "Customer passes KYC. The case is finalized.", icon: "✓" },
  REJECT: { variant: "reject", confirm: "Confirm rejection", past: "rejected", help: "Customer fails KYC. The case is finalized.", icon: "✕" },
  ESCALATE: { variant: "escalate", confirm: "Confirm escalation", past: "escalated", help: "Send to an administrator for a senior decision.", icon: "↑" },
};

export function DecisionPanel({ caseId, version, decisions }: { caseId: string; version: number; decisions: Decision[] }) {
  const router = useRouter();
  const toast = useToast();
  const [selected, setSelected] = useState<Decision | null>(null);
  const [reason, setReason] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; reload?: boolean } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (selected) reasonRef.current?.focus();
  }, [selected]);

  function choose(d: Decision) {
    setSelected(d);
    setFieldError(null);
    setError(null);
  }

  function cancel() {
    setSelected(null);
    setReason("");
    setFieldError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    if (REASON_REQUIRED[selected] && !reason.trim()) {
      setFieldError(`Enter a reason to ${selected.toLowerCase()} this case.`);
      reasonRef.current?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest(`/api/cases/${caseId}/decision`, { body: { decision: selected, reason, expectedVersion: version } });
      toast({ tone: "success", message: `Case ${caseId} ${META[selected].past}.` });
      setSelected(null);
      setReason("");
      startTransition(() => router.refresh());
    } catch (err) {
      if (err instanceof ApiError && err.details?.field === "reason") setFieldError(err.message);
      else setError({ message: err instanceof Error ? err.message : "The decision could not be saved.", reload: err instanceof ApiError && err.status === 409 });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4" data-testid="decision-panel">
      <div role="group" aria-label="Decision" className="grid grid-cols-3 gap-2">
        {decisions.map((d) => (
          <Button
            key={d}
            variant={selected === d ? META[d].variant : "secondary"}
            aria-pressed={selected === d}
            onClick={() => choose(d)}
            disabled={submitting || refreshing}
            className="flex-col !h-auto py-2"
          >
            <span aria-hidden="true" className="text-base leading-none">{META[d].icon}</span>
            {DECISION_LABELS[d]}
          </Button>
        ))}
      </div>

      {error && (
        <Alert tone="error" title="Decision not saved">
          {error.message}
          {error.reload && (
            <button type="button" className="ml-1 font-semibold underline" onClick={() => startTransition(() => router.refresh())}>
              Reload case
            </button>
          )}
        </Alert>
      )}

      {selected && (
        <form onSubmit={submit} onKeyDown={(e) => e.key === "Escape" && cancel()} className="space-y-3 rounded-md border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950/40 p-4" noValidate>
          <p className="text-sm text-slate-700 dark:text-slate-300">{META[selected].help}</p>
          <Field
            htmlFor="decision-reason"
            label={REASON_REQUIRED[selected] ? "Reason" : "Note (optional)"}
            required={REASON_REQUIRED[selected]}
            error={fieldError}
            hint={REASON_REQUIRED[selected] ? "Recorded in the audit history." : "Optional note for the audit history."}
          >
            <Textarea
              id="decision-reason"
              ref={reasonRef}
              value={reason}
              maxLength={REASON_MAX_LENGTH}
              aria-invalid={!!fieldError}
              aria-describedby={fieldError ? "decision-reason-error" : "decision-reason-hint"}
              aria-required={REASON_REQUIRED[selected]}
              onChange={(e) => {
                setReason(e.target.value);
                if (fieldError) setFieldError(null);
              }}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant={META[selected].variant} loading={submitting || refreshing}>
              {META[selected].confirm}
            </Button>
            <Button variant="ghost" onClick={cancel} disabled={submitting}>Cancel</Button>
          </div>
        </form>
      )}
    </div>
  );
}
