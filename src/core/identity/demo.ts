import type { Employee, EmployeeDirectory, IdentityProvider, RequestContext, Role } from "./types";

/** Fictional employees used only by the demo identity provider. */
export const DEMO_EMPLOYEES: readonly Employee[] = [
  { id: "emp-admin-01", name: "Alex Morgan", email: "alex.morgan@demo.example", title: "Compliance Operations Lead", role: "ADMIN" },
  { id: "emp-rev-01", name: "Priya Shah", email: "priya.shah@demo.example", title: "KYC Analyst", role: "REVIEWER" },
  { id: "emp-rev-02", name: "Daniel Okafor", email: "daniel.okafor@demo.example", title: "Senior KYC Analyst", role: "REVIEWER" },
  { id: "emp-view-01", name: "Jordan Lee", email: "jordan.lee@demo.example", title: "Internal Auditor", role: "VIEWER" },
];

export const DEMO_SESSION_COOKIE = "demo_employee_id";

export class InMemoryEmployeeDirectory implements EmployeeDirectory {
  constructor(private readonly employees: readonly Employee[] = DEMO_EMPLOYEES) {}

  async getEmployee(id: string) {
    return this.employees.find((e) => e.id === id) ?? null;
  }

  async listEmployees(filter?: { role?: Role }) {
    return this.employees.filter((e) => !filter?.role || e.role === filter.role);
  }
}

export function readCookie(ctx: RequestContext, name: string): string | null {
  const header = ctx.headers.get("cookie");
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

/**
 * Demo identity: the employee id is chosen in the clearly labeled demo-user
 * selector and stored in a cookie. NOT a security boundary for production —
 * replace with a provider that validates corporate SSO tokens/headers.
 */
export class DemoCookieIdentityProvider implements IdentityProvider {
  constructor(private readonly directory: EmployeeDirectory) {}

  async getCurrentEmployee(ctx: RequestContext) {
    const id = readCookie(ctx, DEMO_SESSION_COOKIE);
    return id ? this.directory.getEmployee(id) : null;
  }
}

/** Fixed identity, useful for tests and scripts. */
export class StaticIdentityProvider implements IdentityProvider {
  constructor(private readonly employee: Employee | null) {}
  async getCurrentEmployee() {
    return this.employee;
  }
}
