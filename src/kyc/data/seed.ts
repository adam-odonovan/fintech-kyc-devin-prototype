import { DEMO_EMPLOYEES } from "@/core/identity/demo";
import type { CaseProfile, CaseStatus, KycCase, NewAuditEvent, RiskLevel } from "../domain/types";
import type { SeedData } from "./types";

/**
 * Fictional KYC cases. All names, companies, identifiers and contact details
 * are invented for demonstration purposes.
 */

const SYSTEM_ACTOR = { actorId: "system-intake", actorName: "KYC Intake Service", actorRole: "SYSTEM" as const };
const ADMIN = DEMO_EMPLOYEES.find((e) => e.role === "ADMIN")!;
const PRIYA = DEMO_EMPLOYEES.find((e) => e.id === "emp-rev-01")!;
const DANIEL = DEMO_EMPLOYEES.find((e) => e.id === "emp-rev-02")!;

const HOUR = 3_600_000;
const iso = (base: string, plusHours = 0) => new Date(Date.parse(base) + plusHours * HOUR).toISOString();

type Seeded = {
  id: string;
  customerName: string;
  customerType: KycCase["customerType"];
  country: string;
  riskLevel: RiskLevel;
  riskScore: number;
  submittedAt: string;
  profile: CaseProfile;
  assignee?: typeof PRIYA;
  decision?: { status: Exclude<CaseStatus, "PENDING">; by: typeof PRIYA; reason: string | null };
};

const clear = { sanctions: "CLEAR", pep: "CLEAR", adverseMedia: "CLEAR" } as const;

const SEEDS: Seeded[] = [
  {
    id: "KYC-1001", customerName: "Elena Varga", customerType: "INDIVIDUAL", country: "Hungary",
    riskLevel: "MEDIUM", riskScore: 52, submittedAt: "2026-11-18T09:15:00Z", assignee: PRIYA,
    profile: {
      email: "elena.varga@example.net", phone: "+36 1 555 0142", address: "12 Andrássy út, Budapest, HU",
      dateOfBirth: "1986-04-22", nationality: "Hungarian", occupation: "Freelance architect",
      accountPurpose: "Personal savings and client invoicing", sourceOfFunds: "Self-employment income",
      expectedMonthlyVolume: "€8,000–€15,000",
      riskFactors: ["Irregular income pattern", "Frequent cross-border transfers"],
      screening: { ...clear, adverseMedia: "POTENTIAL_MATCH" },
      documents: [{ name: "Passport", status: "VERIFIED" }, { name: "Proof of address", status: "VERIFIED" }, { name: "Tax return 2025", status: "PENDING" }],
    },
  },
  {
    id: "KYC-1002", customerName: "Northwind Freight Ltd", customerType: "BUSINESS", country: "United Kingdom",
    riskLevel: "HIGH", riskScore: 81, submittedAt: "2026-11-17T14:40:00Z", assignee: DANIEL,
    profile: {
      email: "compliance@northwind-freight.example", phone: "+44 20 5550 1188", address: "Unit 4, Dockside Park, Felixstowe, UK",
      registrationNumber: "UK-09876543", industry: "Freight forwarding", incorporationDate: "2014-06-02",
      accountPurpose: "Supplier payments and customs duties", sourceOfFunds: "Trading revenue",
      expectedMonthlyVolume: "£1.2M–£2.0M",
      riskFactors: ["Shipments to high-risk jurisdictions", "Complex ownership structure", "High cash-equivalent volume"],
      screening: { ...clear, sanctions: "POTENTIAL_MATCH" },
      documents: [{ name: "Certificate of incorporation", status: "VERIFIED" }, { name: "Register of beneficial owners", status: "PENDING" }, { name: "Audited accounts 2025", status: "VERIFIED" }],
    },
  },
  {
    id: "KYC-1003", customerName: "Marcus Chen", customerType: "INDIVIDUAL", country: "Singapore",
    riskLevel: "LOW", riskScore: 18, submittedAt: "2026-11-19T03:05:00Z", assignee: PRIYA,
    profile: {
      email: "marcus.chen@example.org", phone: "+65 5550 3321", address: "88 Tanjong Pagar Rd, Singapore",
      dateOfBirth: "1991-09-10", nationality: "Singaporean", occupation: "Software engineer",
      accountPurpose: "Salary deposits and investments", sourceOfFunds: "Employment income",
      expectedMonthlyVolume: "S$6,000–S$9,000", riskFactors: [], screening: clear,
      documents: [{ name: "National ID", status: "VERIFIED" }, { name: "Employment letter", status: "VERIFIED" }],
    },
  },
  {
    id: "KYC-1004", customerName: "Aurora Solar Holdings", customerType: "BUSINESS", country: "Cayman Islands",
    riskLevel: "HIGH", riskScore: 88, submittedAt: "2026-11-20T11:30:00Z",
    profile: {
      email: "admin@aurora-solar.example", phone: "+1 345 555 0190", address: "PO Box 1201, George Town, Grand Cayman",
      registrationNumber: "KY-HC-554210", industry: "Renewable energy holding company", incorporationDate: "2022-01-14",
      accountPurpose: "Intercompany treasury", sourceOfFunds: "Investor capital contributions",
      expectedMonthlyVolume: "$5M–$10M",
      riskFactors: ["Offshore jurisdiction", "Recently incorporated", "Nominee directors"],
      screening: { ...clear, pep: "POTENTIAL_MATCH" },
      documents: [{ name: "Certificate of incorporation", status: "VERIFIED" }, { name: "Ownership chart", status: "MISSING" }, { name: "Director IDs", status: "PENDING" }],
    },
  },
  {
    id: "KYC-1005", customerName: "Sofia Ramirez", customerType: "INDIVIDUAL", country: "Mexico",
    riskLevel: "MEDIUM", riskScore: 47, submittedAt: "2026-11-21T16:20:00Z",
    profile: {
      email: "sofia.ramirez@example.com", phone: "+52 55 5550 7712", address: "Av. Reforma 222, Ciudad de México, MX",
      dateOfBirth: "1979-12-03", nationality: "Mexican", occupation: "Restaurant owner",
      accountPurpose: "Business-related personal account", sourceOfFunds: "Business profits",
      expectedMonthlyVolume: "MX$250,000–MX$400,000", riskFactors: ["Cash-intensive business"], screening: clear,
      documents: [{ name: "Passport", status: "VERIFIED" }, { name: "Proof of address", status: "EXPIRED" }],
    },
  },
  {
    id: "KYC-1006", customerName: "Bluegate Capital Partners LLP", customerType: "BUSINESS", country: "United Arab Emirates",
    riskLevel: "HIGH", riskScore: 76, submittedAt: "2026-11-12T08:00:00Z", assignee: DANIEL,
    decision: { status: "ESCALATED", by: DANIEL, reason: "Beneficial owner appears on a regional PEP list; requires senior sign-off." },
    profile: {
      email: "ops@bluegate-capital.example", phone: "+971 4 555 0101", address: "Gate Village 3, DIFC, Dubai, AE",
      registrationNumber: "AE-DIFC-7781", industry: "Private investment advisory", incorporationDate: "2017-03-30",
      accountPurpose: "Client fund settlement", sourceOfFunds: "Management fees",
      expectedMonthlyVolume: "$3M–$6M", riskFactors: ["Politically exposed beneficial owner", "High transaction volume"],
      screening: { ...clear, pep: "CONFIRMED_MATCH" },
      documents: [{ name: "Trade license", status: "VERIFIED" }, { name: "UBO declaration", status: "VERIFIED" }, { name: "Source of wealth statement", status: "PENDING" }],
    },
  },
  {
    id: "KYC-1007", customerName: "Tomasz Nowak", customerType: "INDIVIDUAL", country: "Poland",
    riskLevel: "LOW", riskScore: 12, submittedAt: "2026-11-10T10:10:00Z", assignee: PRIYA,
    decision: { status: "APPROVED", by: PRIYA, reason: "Documents verified; screening clear." },
    profile: {
      email: "tomasz.nowak@example.pl", phone: "+48 22 555 0177", address: "ul. Marszałkowska 10, Warszawa, PL",
      dateOfBirth: "1994-02-17", nationality: "Polish", occupation: "Pharmacist",
      accountPurpose: "Everyday banking", sourceOfFunds: "Employment income",
      expectedMonthlyVolume: "zł9,000–zł12,000", riskFactors: [], screening: clear,
      documents: [{ name: "National ID", status: "VERIFIED" }, { name: "Proof of address", status: "VERIFIED" }],
    },
  },
  {
    id: "KYC-1008", customerName: "Helix Biotech GmbH", customerType: "BUSINESS", country: "Germany",
    riskLevel: "LOW", riskScore: 22, submittedAt: "2026-11-22T07:45:00Z", assignee: DANIEL,
    profile: {
      email: "finance@helix-biotech.example", phone: "+49 30 5550 4400", address: "Invalidenstraße 50, Berlin, DE",
      registrationNumber: "DE-HRB-221903", industry: "Biotechnology research", incorporationDate: "2011-09-19",
      accountPurpose: "Payroll and research grants", sourceOfFunds: "Grant funding and product revenue",
      expectedMonthlyVolume: "€400,000–€700,000", riskFactors: [], screening: clear,
      documents: [{ name: "Commercial register extract", status: "VERIFIED" }, { name: "UBO declaration", status: "VERIFIED" }],
    },
  },
  {
    id: "KYC-1009", customerName: "Amara Nwosu", customerType: "INDIVIDUAL", country: "Nigeria",
    riskLevel: "MEDIUM", riskScore: 58, submittedAt: "2026-11-23T12:00:00Z", assignee: PRIYA,
    profile: {
      email: "amara.nwosu@example.ng", phone: "+234 1 555 0199", address: "14 Admiralty Way, Lekki, Lagos, NG",
      dateOfBirth: "1988-07-29", nationality: "Nigerian", occupation: "Import/export consultant",
      accountPurpose: "International trade payments", sourceOfFunds: "Consulting fees",
      expectedMonthlyVolume: "$20,000–$45,000", riskFactors: ["High-value international wires"], screening: clear,
      documents: [{ name: "Passport", status: "VERIFIED" }, { name: "Utility bill", status: "VERIFIED" }, { name: "Client contracts", status: "PENDING" }],
    },
  },
  {
    id: "KYC-1010", customerName: "Silverline Remittance Co.", customerType: "BUSINESS", country: "Malta",
    riskLevel: "HIGH", riskScore: 84, submittedAt: "2026-11-08T13:25:00Z", assignee: DANIEL,
    decision: { status: "REJECTED", by: DANIEL, reason: "Unable to verify money-transmitter license; ownership documents inconsistent." },
    profile: {
      email: "contact@silverline-remit.example", phone: "+356 2155 0123", address: "Triq il-Kbira 45, Sliema, MT",
      registrationNumber: "MT-C-90112", industry: "Money remittance", incorporationDate: "2023-05-08",
      accountPurpose: "Settlement of remittance flows", sourceOfFunds: "Customer remittances",
      expectedMonthlyVolume: "€8M–€12M", riskFactors: ["Money service business", "Unverified license", "Recently incorporated"],
      screening: { ...clear, adverseMedia: "CONFIRMED_MATCH" },
      documents: [{ name: "License certificate", status: "MISSING" }, { name: "Shareholder register", status: "EXPIRED" }],
    },
  },
  {
    id: "KYC-1011", customerName: "Liam O'Connell", customerType: "INDIVIDUAL", country: "Ireland",
    riskLevel: "LOW", riskScore: 9, submittedAt: "2026-11-24T09:50:00Z",
    profile: {
      email: "liam.oconnell@example.ie", phone: "+353 1 555 0133", address: "7 Merrion Square, Dublin, IE",
      dateOfBirth: "2000-05-14", nationality: "Irish", occupation: "Graduate student",
      accountPurpose: "Student account", sourceOfFunds: "Scholarship and part-time work",
      expectedMonthlyVolume: "€1,000–€2,000", riskFactors: [], screening: clear,
      documents: [{ name: "Passport", status: "VERIFIED" }, { name: "Enrollment letter", status: "VERIFIED" }],
    },
  },
  {
    id: "KYC-1012", customerName: "Kestrel Logistics Pty Ltd", customerType: "BUSINESS", country: "Australia",
    riskLevel: "MEDIUM", riskScore: 44, submittedAt: "2026-11-24T22:10:00Z", assignee: DANIEL,
    profile: {
      email: "accounts@kestrel-logistics.example", phone: "+61 2 5550 8890", address: "220 Botany Rd, Alexandria NSW, AU",
      registrationNumber: "AU-ACN-614220981", industry: "Warehousing and distribution", incorporationDate: "2016-11-01",
      accountPurpose: "Operating account", sourceOfFunds: "Trading revenue",
      expectedMonthlyVolume: "A$900,000–A$1.4M", riskFactors: ["Regional subsidiaries in multiple jurisdictions"], screening: clear,
      documents: [{ name: "ASIC company extract", status: "VERIFIED" }, { name: "UBO declaration", status: "PENDING" }],
    },
  },
  {
    id: "KYC-1013", customerName: "Yuki Tanaka", customerType: "INDIVIDUAL", country: "Japan",
    riskLevel: "LOW", riskScore: 15, submittedAt: "2026-11-09T01:30:00Z", assignee: DANIEL,
    decision: { status: "APPROVED", by: DANIEL, reason: null },
    profile: {
      email: "yuki.tanaka@example.jp", phone: "+81 3 5550 2244", address: "3-1 Marunouchi, Chiyoda-ku, Tokyo, JP",
      dateOfBirth: "1983-11-05", nationality: "Japanese", occupation: "Product designer",
      accountPurpose: "Salary and savings", sourceOfFunds: "Employment income",
      expectedMonthlyVolume: "¥700,000–¥900,000", riskFactors: [], screening: clear,
      documents: [{ name: "My Number card", status: "VERIFIED" }, { name: "Proof of address", status: "VERIFIED" }],
    },
  },
  {
    id: "KYC-1014", customerName: "Orchid Trading FZE", customerType: "BUSINESS", country: "United Arab Emirates",
    riskLevel: "HIGH", riskScore: 79, submittedAt: "2026-11-25T06:35:00Z", assignee: PRIYA,
    profile: {
      email: "info@orchid-trading.example", phone: "+971 6 555 0166", address: "SAIF Zone, Sharjah, AE",
      registrationNumber: "AE-SAIF-33019", industry: "Electronics re-export", incorporationDate: "2021-08-23",
      accountPurpose: "Trade finance and supplier payments", sourceOfFunds: "Trading revenue",
      expectedMonthlyVolume: "$2M–$4M", riskFactors: ["Free-zone entity", "Dual-use goods exposure"],
      screening: { ...clear, sanctions: "POTENTIAL_MATCH" },
      documents: [{ name: "Free-zone license", status: "VERIFIED" }, { name: "End-user certificates", status: "PENDING" }],
    },
  },
];

export function buildSeedData(): SeedData {
  const cases: KycCase[] = [];
  const events: SeedData["events"] = [];

  for (const s of SEEDS) {
    const caseEvents: NewAuditEvent[] = [
      { ...SYSTEM_ACTOR, action: "CASE_CREATED", occurredAt: s.submittedAt, reason: null, fromStatus: null, toStatus: "PENDING", details: {} },
    ];
    if (s.assignee) {
      caseEvents.push({
        actorId: ADMIN.id, actorName: ADMIN.name, actorRole: ADMIN.role, action: "ASSIGNED",
        occurredAt: iso(s.submittedAt, 2), reason: null, fromStatus: "PENDING", toStatus: "PENDING",
        details: { fromAssigneeId: null, fromAssigneeName: null, toAssigneeId: s.assignee.id, toAssigneeName: s.assignee.name },
      });
    }
    if (s.decision) {
      caseEvents.push({
        actorId: s.decision.by.id, actorName: s.decision.by.name, actorRole: s.decision.by.role,
        action: s.decision.status, occurredAt: iso(s.submittedAt, 26), reason: s.decision.reason,
        fromStatus: "PENDING", toStatus: s.decision.status, details: {},
      });
    }
    cases.push({
      id: s.id,
      customerName: s.customerName,
      customerType: s.customerType,
      country: s.country,
      riskLevel: s.riskLevel,
      riskScore: s.riskScore,
      status: s.decision?.status ?? "PENDING",
      assigneeId: s.assignee?.id ?? null,
      submittedAt: s.submittedAt,
      updatedAt: caseEvents[caseEvents.length - 1].occurredAt,
      version: caseEvents.length,
      profile: s.profile,
    });
    events.push(...caseEvents.map((e) => ({ ...e, caseId: s.id })));
  }
  return { cases, events };
}
