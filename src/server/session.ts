import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Employee } from "@/core/identity/types";
import { getContainer } from "./container";

/** Resolves the current employee for server components via the identity interface. */
export async function getPageActor(): Promise<Employee | null> {
  return getContainer().identity.getCurrentEmployee({ headers: await headers() });
}

export async function requirePageActor(): Promise<Employee> {
  const actor = await getPageActor();
  if (!actor) redirect("/sign-in");
  return actor;
}
