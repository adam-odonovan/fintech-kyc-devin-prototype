import { Badge, DescriptionList, type BadgeTone } from "@/components/ui";
import { formatDate, humanize } from "@/components/format";
import type { DocumentStatus, KycCase, ScreeningResult } from "@/kyc/domain/types";

const SCREEN_TONE: Record<ScreeningResult, BadgeTone> = { CLEAR: "teal", POTENTIAL_MATCH: "warning", CONFIRMED_MATCH: "danger" };
const DOC_TONE: Record<DocumentStatus, BadgeTone> = { VERIFIED: "teal", PENDING: "neutral", EXPIRED: "warning", MISSING: "danger" };

export function CustomerProfile({ c }: { c: KycCase }) {
  const p = c.profile;
  const items =
    c.customerType === "INDIVIDUAL"
      ? [
          { label: "Date of birth", value: p.dateOfBirth && formatDate(p.dateOfBirth) },
          { label: "Nationality", value: p.nationality },
          { label: "Occupation", value: p.occupation },
        ]
      : [
          { label: "Registration no.", value: p.registrationNumber },
          { label: "Industry", value: p.industry },
          { label: "Incorporated", value: p.incorporationDate && formatDate(p.incorporationDate) },
        ];
  return (
    <DescriptionList
      items={[
        { label: "Customer type", value: c.customerType === "BUSINESS" ? "Business" : "Individual" },
        { label: "Country", value: c.country },
        ...items,
        { label: "Email", value: p.email },
        { label: "Phone", value: p.phone },
        { label: "Address", value: p.address },
        { label: "Account purpose", value: p.accountPurpose },
        { label: "Source of funds", value: p.sourceOfFunds },
        { label: "Expected monthly volume", value: p.expectedMonthlyVolume },
      ]}
    />
  );
}

export function RiskAndScreening({ c }: { c: KycCase }) {
  const s = c.profile.screening;
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-slate-100 dark:divide-navy-800 rounded-md border border-slate-200 dark:border-navy-700">
        {([["Sanctions", s.sanctions], ["PEP", s.pep], ["Adverse media", s.adverseMedia]] as const).map(([label, r]) => (
          <li key={label} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="text-slate-700 dark:text-slate-300">{label} screening</span>
            <Badge tone={SCREEN_TONE[r]}>{humanize(r)}</Badge>
          </li>
        ))}
      </ul>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Risk factors</p>
        {c.profile.riskFactors.length ? (
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-800 dark:text-slate-200">
            {c.profile.riskFactors.map((f) => <li key={f}>{f}</li>)}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">No risk factors identified.</p>
        )}
      </div>
    </div>
  );
}

export function Documents({ c }: { c: KycCase }) {
  return (
    <ul className="divide-y divide-slate-100 dark:divide-navy-800">
      {c.profile.documents.map((d) => (
        <li key={d.name} className="flex items-center justify-between py-2 text-sm">
          <span className="text-slate-800 dark:text-slate-200">{d.name}</span>
          <Badge tone={DOC_TONE[d.status]}>{humanize(d.status)}</Badge>
        </li>
      ))}
    </ul>
  );
}
