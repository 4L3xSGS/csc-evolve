import "server-only";
import { Pool } from "pg";
import type { PgScopedPool } from "@/lib/assess-review-pg-runner";
import { createScopedPgTransactionRunner } from "@/lib/assess-review-pg-runner";
import { createPgAssessReviewAuditStore } from "@/lib/assess-review-postgres";
import { createF1AssessAuthorizationAdapters } from "@/lib/assess-review-f1-postgres";
import { authenticateAssessReviewSession } from "@/lib/assess-review-auth0";
import { handleAssessReviewPost } from "@/lib/assess-review-http";

/** Explicitly disabled by default. No request may reach the database unless
 * deployment owners separately enable and configure the integration. */
export async function POST(request: Request): Promise<Response> {
  if (process.env.ASSESS_REVIEW_HTTP_ENABLED !== "true") {
    return new Response(JSON.stringify({ error: "Review endpoint disabled" }), {
      status: 503, headers: { "content-type": "application/json", "cache-control": "no-store" }
    });
  }
  const url = process.env.ASSESS_REVIEW_DATABASE_URL;
  const origin = process.env.ASSESS_REVIEW_ALLOWED_ORIGIN;
  if (!url || !origin || !origin.startsWith("https://")) {
    return new Response(JSON.stringify({ error: "Review endpoint unavailable" }), {
      status: 503, headers: { "content-type": "application/json", "cache-control": "no-store" }
    });
  }
  const pool = new Pool({ connectionString: url, max: 5, connectionTimeoutMillis: 3000 });
  try {
    const runner = createScopedPgTransactionRunner(pool as unknown as PgScopedPool);
    const f1 = createF1AssessAuthorizationAdapters(runner);
    return await handleAssessReviewPost(request, {
      authenticate: () => authenticateAssessReviewSession(f1.membership),
      objectives: f1.objectives,
      evidence: f1.evidence,
      audit: createPgAssessReviewAuditStore(runner),
      allowedOrigins: [origin],
    });
  } catch {
    return new Response(JSON.stringify({ error: "Review service unavailable" }), {
      status: 503, headers: { "content-type": "application/json", "cache-control": "no-store" }
    });
  } finally { await pool.end(); }
}
