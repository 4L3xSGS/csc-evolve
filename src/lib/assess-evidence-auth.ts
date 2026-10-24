import "server-only";
import { auth0 } from "./auth0";
import { verifyOrganizationAccess } from "./organization-access";
import type { EvidenceAccessContext } from "./assess-evidence-repository";

export type EvidencePermission = EvidenceAccessContext["permissions"][number];
export interface EvidencePermissionDecision {
  organization_id: string;
  actor_id: string;
  permissions: readonly EvidencePermission[];
}
export interface EvidenceAuthorizationProvider {
  authorize(input: { tenantId: string; actorId: string; accessToken: string }): Promise<EvidencePermissionDecision>;
}
const permitted = new Set<EvidencePermission>(["evidence:read", "evidence:write", "evidence:review"]);
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

/**
 * Resolve identity from a server-verified Auth0 session, never from browser-supplied
 * actor/roles/tenant claims. Organization membership alone grants NO evidence action.
 * A trusted backend must independently return action-level permissions.
 */
export async function resolveEvidenceAccess(
  tenantId: string,
  provider: EvidenceAuthorizationProvider,
): Promise<EvidenceAccessContext> {
  if (!uuid.test(tenantId)) throw new Error("evidence access denied");
  const session = await auth0.getSession();
  const actorId = session?.user?.sub;
  if (!actorId || typeof actorId !== "string") throw new Error("evidence access denied");
  const tokenResult = await auth0.getAccessToken();
  const token = tokenResult?.token;
  if (!token) throw new Error("evidence access denied");
  await verifyOrganizationAccess(tenantId, token);
  const decision = await provider.authorize({ tenantId, actorId, accessToken: token });
  if (
    decision.organization_id.toLowerCase() !== tenantId.toLowerCase() ||
    decision.actor_id !== actorId ||
    !Array.isArray(decision.permissions) ||
    decision.permissions.some(p => !permitted.has(p))
  ) throw new Error("evidence access denied");
  return { tenantId, actorId, permissions: [...new Set(decision.permissions)] };
}
