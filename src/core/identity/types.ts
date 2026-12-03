/**
 * Identity interface shared by internal applications.
 *
 * In production this is backed by corporate SSO (e.g. OIDC claims forwarded by
 * an identity-aware proxy) and the employee directory (e.g. Entra ID / LDAP).
 * The prototype uses a local demo implementation with fictional employees.
 */
export type Role = "ADMIN" | "REVIEWER" | "VIEWER";

export interface Employee {
  id: string;
  name: string;
  email: string;
  title: string;
  role: Role;
}

/** Minimal request context so providers stay framework-agnostic. */
export interface RequestContext {
  headers: { get(name: string): string | null };
}

export interface IdentityProvider {
  /** Resolve the signed-in employee for a request, or null when anonymous. */
  getCurrentEmployee(ctx: RequestContext): Promise<Employee | null>;
}

export interface EmployeeDirectory {
  getEmployee(id: string): Promise<Employee | null>;
  listEmployees(filter?: { role?: Role }): Promise<Employee[]>;
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrator",
  REVIEWER: "Reviewer",
  VIEWER: "View-only",
};
