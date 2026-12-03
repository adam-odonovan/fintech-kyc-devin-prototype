import { NextResponse } from "next/server";
import { z } from "zod";
import { validation } from "@/core/errors";
import { CASE_STATUSES, DECISIONS, RISK_LEVELS } from "@/kyc/domain/types";
import { REASON_MAX_LENGTH } from "@/kyc/domain/workflow";
import { getContainer } from "../container";
import { handle, parseJson, requireActor } from "../http";

type Params = { params: Promise<{ id: string }> };

const listQuery = z.object({
  q: z.string().max(100).optional(),
  status: z.enum(CASE_STATUSES).optional(),
  risk: z.enum(RISK_LEVELS).optional(),
  assignee: z.string().max(64).optional(),
});

export const listCases = handle(async (request: Request) => {
  const actor = await requireActor(request);
  const raw = Object.fromEntries(
    [...new URL(request.url).searchParams.entries()].filter(([, v]) => v !== ""),
  );
  const parsed = listQuery.safeParse(raw);
  if (!parsed.success) throw validation("Invalid filter.");
  const { q, status, risk, assignee } = parsed.data;
  const { kyc } = getContainer();
  const assigneeId = await kyc.resolveAssigneeFilter(actor, assignee);
  if (assignee && assigneeId === undefined) throw validation("Unknown assignment filter.");
  const cases = await kyc.listCases(actor, { search: q, status, risk, assigneeId });
  return NextResponse.json({ cases });
});

export const getCase = handle(async (request: Request, { params }: Params) => {
  const actor = await requireActor(request);
  const { id } = await params;
  return NextResponse.json(await getContainer().kyc.getCaseDetail(actor, id));
});

const assignBody = z.object({
  reviewerId: z.string().min(1).max(64),
  expectedVersion: z.number().int().positive(),
});

export const assignCase = handle(async (request: Request, { params }: Params) => {
  const actor = await requireActor(request);
  const { id } = await params;
  const body = await parseJson(request, assignBody);
  return NextResponse.json(await getContainer().kyc.assignCase(actor, { caseId: id, ...body }));
});

const decisionBody = z.object({
  decision: z.enum(DECISIONS),
  reason: z.string().max(REASON_MAX_LENGTH + 100).nullish(),
  expectedVersion: z.number().int().positive(),
});

export const decideCase = handle(async (request: Request, { params }: Params) => {
  const actor = await requireActor(request);
  const { id } = await params;
  const body = await parseJson(request, decisionBody);
  return NextResponse.json(await getContainer().kyc.decideCase(actor, { caseId: id, ...body }));
});

export const listReviewers = handle(async (request: Request) => {
  const actor = await requireActor(request);
  return NextResponse.json({ reviewers: await getContainer().kyc.listAssignableReviewers(actor) });
});
