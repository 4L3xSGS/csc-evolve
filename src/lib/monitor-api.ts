/** Server-only Monitor adapter. Requires a trusted server-side OIDC access token. */
import "server-only";
import { EvolveApiError } from "@/lib/evolve-api";
import { isInitiativeSummary, type InitiativeSummary } from "@/lib/monitor-contract";

export async function fetchInitiativeSummary(tenantId: string, accessToken: string): Promise<InitiativeSummary> {
  const base = process.env.EVOLVE_API_BASE_URL;
  if (!base) throw new EvolveApiError(503, "EVOLVE API is not configured");
  if (!/^[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$/.test(tenantId))
    throw new EvolveApiError(422, "Invalid organization identifier");
  if (!accessToken) throw new EvolveApiError(401, "Missing verified access token");
  let url: URL;
  try {
    const baseUrl = new URL(base);
    if (!["http:", "https:"].includes(baseUrl.protocol) ||
        (process.env.NODE_ENV === "production" && baseUrl.protocol !== "https:") ||
        baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash)
      throw new Error("Unsafe base URL");
    url = new URL(`/v1/organizations/${tenantId}/monitor/initiatives/summary`, baseUrl);
  } catch {
    throw new EvolveApiError(503, "Invalid EVOLVE API base URL");
  }
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new EvolveApiError(503, "EVOLVE API unavailable");
  }
  if (!response.ok) throw new EvolveApiError(response.status, "EVOLVE API request failed");
  let data: unknown;
  try { data = await response.json(); }
  catch { throw new EvolveApiError(502, "Invalid EVOLVE API response"); }
  if (!isInitiativeSummary(data)) throw new EvolveApiError(502, "Invalid EVOLVE API response");
  return data;
}
