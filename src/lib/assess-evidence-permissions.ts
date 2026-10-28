import "server-only";
import type { EvidenceAuthorizationProvider, EvidencePermissionDecision } from "./assess-evidence-auth";

/** Trusted backend permission endpoint. No permission is inferred from membership or client claims. */
export function createEvidenceAuthorizationProvider(): EvidenceAuthorizationProvider {
  return {
    async authorize({ tenantId, actorId, accessToken }): Promise<EvidencePermissionDecision> {
      const base = process.env.EVOLVE_API_BASE_URL;
      if (!base || !accessToken) throw new Error("evidence authorization unavailable");
      const root = new URL(base);
      if (!["http:", "https:"].includes(root.protocol) ||
          (process.env.NODE_ENV === "production" && root.protocol !== "https:") ||
          root.username || root.password || root.search || root.hash)
        throw new Error("invalid authorization endpoint");
      const url = new URL("/v1/evidence/permissions", root);
      url.searchParams.set("organization_id", tenantId);
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error("evidence authorization denied");
      const data: unknown = await response.json();
      if (!data || typeof data !== "object" || Array.isArray(data))
        throw new Error("invalid evidence authorization response");
      const record = data as Record<string, unknown>;
      if (record.organization_id !== tenantId || record.actor_id !== actorId ||
          !Array.isArray(record.permissions) ||
          record.permissions.some(p => typeof p !== "string" ||
            !["evidence:read", "evidence:write", "evidence:review"].includes(p)))
        throw new Error("invalid evidence authorization response");
      return {
        organization_id: tenantId,
        actor_id: actorId,
        permissions: record.permissions as EvidencePermissionDecision["permissions"],
      };
    },
  };
}
/** Requires a deployed, authenticated backend endpoint; absent endpoint denies access. */
