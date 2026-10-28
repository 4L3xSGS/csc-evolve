import { NextRequest, NextResponse } from "next/server";
import { resolveEvidenceAccess } from "@/lib/assess-evidence-auth";
import { createEvidenceAuthorizationProvider } from "@/lib/assess-evidence-permissions";
import { getPostgresEvidenceDatabase } from "@/lib/assess-evidence-postgres";
import { SqlEvidenceStore } from "@/lib/assess-evidence-sql";
import type { EvidenceRecord } from "@/lib/assess-evidence";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ tenantId: string; assessmentId: string }> };
function store(): SqlEvidenceStore {
  return new SqlEvidenceStore(getPostgresEvidenceDatabase());
}
function failure(error: unknown): NextResponse {
  const message = error instanceof Error ? error.message : "";
  if (message === "evidence access denied" || message === "evidence authorization denied")
    return NextResponse.json({ error: "access denied" }, { status: 403 });
  if (message === "invalid evidence" || message === "new evidence must await review")
    return NextResponse.json({ error: "invalid evidence" }, { status: 422 });
  return NextResponse.json({ error: "evidence service unavailable" }, { status: 503 });
}
export async function GET(_request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const { tenantId, assessmentId } = await context.params;
    const access = await resolveEvidenceAccess(tenantId, createEvidenceAuthorizationProvider());
    const records = await store().list(access, assessmentId);
    return NextResponse.json({ records }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return failure(error); }
}
export async function POST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const { tenantId, assessmentId } = await context.params;
    const access = await resolveEvidenceAccess(tenantId, createEvidenceAuthorizationProvider());
    if (!access.permissions.includes("evidence:write")) return NextResponse.json({ error: "access denied" }, { status: 403 });
    const payload: unknown = await request.json().catch(() => null);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return NextResponse.json({ error: "invalid evidence" }, { status: 422 });
    const input = payload as Record<string, unknown>;
    if (input.tenantId !== tenantId || input.assessmentId !== assessmentId ||
        typeof input.id !== "string" || typeof input.source !== "string" ||
        typeof input.capturedAt !== "string" || !Number.isFinite(Date.parse(input.capturedAt)) ||
        !input.id.trim() || !input.source.trim() || input.review !== "pending" ||
        input.reviewerId !== undefined || input.reviewedAt !== undefined ||
        !["interview","document","metric","observation"].includes(String(input.kind)))
      return NextResponse.json({ error: "invalid evidence" }, { status: 422 });
    if (input.metric !== undefined) {
      if (!input.metric || typeof input.metric !== "object" || Array.isArray(input.metric))
        return NextResponse.json({ error: "invalid evidence" }, { status: 422 });
      const metric = input.metric as Record<string, unknown>;
      if (typeof metric.value !== "number" || !Number.isFinite(metric.value) ||
          typeof metric.unit !== "string" || !metric.unit.trim() ||
          typeof metric.period !== "string" || !metric.period.trim() ||
          typeof metric.scope !== "string" || !metric.scope.trim())
        return NextResponse.json({ error: "invalid evidence" }, { status: 422 });
    }
    await store().insert(access, input as unknown as EvidenceRecord);
    return NextResponse.json({ id: input.id }, { status: 201 });
  } catch (error) { return failure(error); }
}
