/** Server-only initiative inventory. Never accept tenant or token from browser input. */
import "server-only";
import { EvolveApiError } from "@/lib/evolve-api";
import { isInitiativeInventory, type InitiativeInventory } from "@/lib/initiatives-contract";

export async function fetchOrganizationInitiatives(tenantId: string, accessToken: string): Promise<InitiativeInventory> {
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(tenantId))
    throw new EvolveApiError(422, "Invalid organization identifier");
  if (!accessToken) throw new EvolveApiError(401, "Missing verified access token");
  const base = process.env.EVOLVE_API_BASE_URL;
  if (!base) throw new EvolveApiError(503, "EVOLVE API is not configured");
  let url: URL;
  try {
    const parsed = new URL(base);
    if (!["http:", "https:"].includes(parsed.protocol) ||
        (process.env.NODE_ENV === "production" && parsed.protocol !== "https:") ||
        parsed.username || parsed.password || parsed.search || parsed.hash)
      throw new Error("Invalid base URL");
    url = new URL(`/v1/organizations/${tenantId}/initiatives`, parsed);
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
  if (!isInitiativeInventory(data)) throw new EvolveApiError(502, "Invalid EVOLVE API response");
  return data;
}
