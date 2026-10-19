import "server-only";
import { EvolveApiError } from "@/lib/evolve-api";

export type OrganizationAccess = { organization_id: string; authorized: true };
const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function verifyOrganizationAccess(tenantId: string, token: string): Promise<OrganizationAccess> {
  if (!uuidPattern.test(tenantId)) throw new EvolveApiError(422, "Invalid organization identifier");
  if (!token) throw new EvolveApiError(401, "Missing access token");
  const base = process.env.EVOLVE_API_BASE_URL;
  if (!base) throw new EvolveApiError(503, "EVOLVE API not configured");
  let url: URL;
  try {
    const root = new URL(base);
    if (!["https:", "http:"].includes(root.protocol) ||
        (process.env.NODE_ENV === "production" && root.protocol !== "https:") ||
        root.username || root.password || root.search || root.hash) throw Error("Invalid base URL");
    url = new URL(`/v1/organizations/${tenantId}/access`, root);
  } catch { throw new EvolveApiError(503, "Invalid EVOLVE API base URL"); }
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
  } catch { throw new EvolveApiError(503, "EVOLVE API unavailable"); }
  if (!response.ok) throw new EvolveApiError(response.status, "Organization access verification failed");
  let data: unknown;
  try { data = await response.json(); }
  catch { throw new EvolveApiError(502, "Invalid organization access response"); }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new EvolveApiError(502, "Invalid organization access response");
  const result = data as Record<string, unknown>;
  if (result.authorized !== true || typeof result.organization_id !== "string" ||
      result.organization_id.toLowerCase() !== tenantId.toLowerCase())
    throw new EvolveApiError(502, "Invalid organization access response");
  return { organization_id: result.organization_id, authorized: true };
}
