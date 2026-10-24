import { NextRequest, NextResponse } from "next/server";
import { resolveEvidenceAccess } from "@/lib/assess-evidence-auth";
import { createEvidenceAuthorizationProvider } from "@/lib/assess-evidence-permissions";
import { createPostgresEvidenceDatabase } from "@/lib/assess-evidence-postgres";
import { SqlEvidenceStore } from "@/lib/assess-evidence-sql";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type RouteContext = { params: Promise<{ tenantId: string; assessmentId: string; evidenceId: string }> };
export async function POST(request: NextRequest, context: RouteContext): Promise<NextResponse> {
  try {
    const { tenantId, assessmentId, evidenceId } = await context.params;
    const access = await resolveEvidenceAccess(tenantId, createEvidenceAuthorizationProvider());
    if (!access.permissions.includes("evidence:review")) return NextResponse.json({ error: "access denied" }, { status: 403 });
    const payload: unknown = await request.json();
    if (!payload || typeof payload !== "object" || Array.isArray(payload))
      return NextResponse.json({ error: "invalid review" }, { status: 422 });
    const input = payload as Record<string, unknown>;
    if (input.review !== "accepted" && input.review !== "rejected")
      return NextResponse.json({ error: "invalid review" }, { status: 422 });
    const url = process.env.EVOLVE_EVIDENCE_DATABASE_URL;
    if (!url) return NextResponse.json({ error: "evidence service unavailable" }, { status: 503 });
    const store = new SqlEvidenceStore(createPostgresEvidenceDatabase(url));
    await store.updateReview(access, assessmentId, evidenceId, input.review, new Date().toISOString());
    return NextResponse.json({ reviewed: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "evidence access denied" || message === "evidence authorization denied")
      return NextResponse.json({ error: "access denied" }, { status: 403 });
    if (message === "evidence not found or already reviewed")
      return NextResponse.json({ error: "review conflict" }, { status: 409 });
    return NextResponse.json({ error: "evidence service unavailable" }, { status: 503 });
  }
}
