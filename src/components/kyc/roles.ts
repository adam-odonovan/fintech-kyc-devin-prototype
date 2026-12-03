import type { Role } from "@/core/identity/types";

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  ADMIN: "Assigns pending cases to reviewers and decides escalated cases.",
  REVIEWER: "Approves, rejects, or escalates pending cases assigned to them.",
  VIEWER: "Read-only access to the queue, case details, and history.",
};
