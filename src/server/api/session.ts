import { NextResponse } from "next/server";
import { z } from "zod";
import { forbidden, validation } from "@/core/errors";
import { DEMO_SESSION_COOKIE } from "@/core/identity/demo";
import { getContainer } from "../container";
import { currentActor, handle, parseJson } from "../http";

/** Demo-only session endpoints that stand in for corporate SSO sign-in. */

export const getSession = handle(async (request: Request) => {
  const { directory, demoIdentity } = getContainer();
  return NextResponse.json({
    employee: await currentActor(request),
    demoIdentity,
    demoEmployees: demoIdentity ? await directory.listEmployees() : [],
  });
});

const body = z.object({ employeeId: z.string().min(1).max(64) });

export const startDemoSession = handle(async (request: Request) => {
  const { directory, demoIdentity } = getContainer();
  if (!demoIdentity) throw forbidden("Demo sign-in is disabled.");
  const { employeeId } = await parseJson(request, body);
  const employee = await directory.getEmployee(employeeId);
  if (!employee) throw validation("Unknown demo employee.");
  const res = NextResponse.json({ employee });
  res.cookies.set(DEMO_SESSION_COOKIE, employee.id, { httpOnly: true, sameSite: "lax", path: "/" });
  return res;
});

export const endDemoSession = handle(async () => {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(DEMO_SESSION_COOKIE);
  return res;
});
