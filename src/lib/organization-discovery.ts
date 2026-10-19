/** Server-only list of organizations derived from a verified API bearer token. */
import "server-only";
import { EvolveApiError } from "@/lib/evolve-api";
import { isOrganizationDiscovery, type OrganizationDiscovery } from "@/lib/organization-discovery-contract";

export async function fetchAuthorizedOrganizations(accessToken: string): Promise<OrganizationDiscovery> {
  if (!accessToken) throw new EvolveApiError(401, "Missing verified access token");
  const base = process.env.EVOLVE_API_BASE_URL;
  if (!base) throw new EvolveApiError(503, "EVOLVE API not configured");
  let url: URL;
  try {
    const root = new URL(base);
    if (!["http:", "https:"].includes(root.protocol) ||
        (process.env.NODE_ENV === "production" && root.protocol !== "https:") ||
        root.username || root.password || root.search || root.hash) throw Error("Invalid base URL");
    url = new URL("/v1/organizations", root);
  } catch { throw new EvolveApiError(503, "Invalid EVOLVE API base URL"); }
  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
  } catch { throw new EvolveApiError(503, "EVOLVE API unavailable"); }
  if (!response.ok) throw new EvolveApiError(response.status, "Organization discovery failed");
  let data: unknown;
  try { data = await response.json(); }
  catch { throw new EvolveApiError(502, "Invalid organization discovery response"); }
  if (!isOrganizationDiscovery(data)) throw new EvolveApiError(502, "Invalid organization discovery response");
  return data;
}
