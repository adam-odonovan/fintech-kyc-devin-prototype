import { NextResponse } from "next/server";
import { z } from "zod";
import { isAppError, unauthenticated, validation, type AppErrorCode } from "@/core/errors";
import type { Employee, RequestContext } from "@/core/identity/types";
import { getContainer } from "./container";

const STATUS: Record<AppErrorCode, number> = {
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 400,
  INVALID_TRANSITION: 409,
  CONFLICT: 409,
  UNAVAILABLE: 503,
};

export interface ApiErrorBody {
  error: { code: AppErrorCode | "INTERNAL"; message: string; details?: Record<string, unknown> };
}

export function errorResponse(e: unknown) {
  if (isAppError(e)) {
    return NextResponse.json<ApiErrorBody>(
      { error: { code: e.code, message: e.message, details: e.details } },
      { status: STATUS[e.code] },
    );
  }
  console.error("[api] unexpected error", e);
  return NextResponse.json<ApiErrorBody>(
    { error: { code: "INTERNAL", message: "Something went wrong. No changes were made." } },
    { status: 500 },
  );
}

export async function currentActor(ctx: RequestContext): Promise<Employee | null> {
  return getContainer().identity.getCurrentEmployee(ctx);
}

export async function requireActor(ctx: RequestContext): Promise<Employee> {
  const actor = await currentActor(ctx);
  if (!actor) throw unauthenticated();
  return actor;
}

export async function parseJson<T extends z.ZodType>(request: Request, schema: T): Promise<z.infer<T>> {
  // Cross-site HTML forms cannot send application/json without a CORS preflight.
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    throw validation("Content-Type must be application/json.");
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw validation("Request body must be valid JSON.");
  }
  const result = schema.safeParse(body);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw validation(issue ? `${issue.path.join(".") || "body"}: ${issue.message}` : "Invalid request.");
  }
  return result.data;
}

/** Wraps a handler so domain errors become consistent JSON responses. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (e) {
      return errorResponse(e);
    }
  };
}
