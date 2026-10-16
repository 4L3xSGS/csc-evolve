/** EVOLVE v1.8 server-only integration contract. Never import from client components. */
import "server-only";

export type ProcessApiItem = {
  id: string;
  code: string;
  name: string;
  kind: "macroprocess" | "process" | "subprocess";
  status: string;
};
export type ProcessApiResponse = { items: ProcessApiItem[] };

export class EvolveApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "EvolveApiError";
  }
}

/** Requires a verified OIDC access token from a trusted server-side session.
 * Never accept an arbitrary tenant or token from public query parameters.
 */
export async function fetchOrganizationProcesses(
  tenantId: string,
  accessToken: string,
): Promise<ProcessApiResponse> {
  const base = process.env.EVOLVE_API_BASE_URL;
  if (!base) throw new EvolveApiError(503, "EVOLVE API is not configured");
  if (!/^https:\/\//.test(base) && process.env.NODE_ENV === "production")
    throw new EvolveApiError(503, "EVOLVE API must use HTTPS");
  if (!/^[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$/.test(tenantId))
    throw new EvolveApiError(422, "Invalid organization identifier");
  if (!accessToken) throw new EvolveApiError(401, "Missing verified access token");
  const baseUrl = new URL(base);
  if (baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash)
    throw new EvolveApiError(503, "Invalid EVOLVE API base URL");
  const url = new URL(`/v1/organizations/${tenantId}/processes`, baseUrl);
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
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || !("items" in data) || !Array.isArray(data.items))
    throw new EvolveApiError(502, "Invalid EVOLVE API response");
  const items = data.items as unknown[];
  if (!items.every(item => item && typeof item === "object" &&
    typeof (item as ProcessApiItem).id === "string" &&
    typeof (item as ProcessApiItem).code === "string" &&
    typeof (item as ProcessApiItem).name === "string" &&
    ["macroprocess", "process", "subprocess"].includes((item as ProcessApiItem).kind) &&
    typeof (item as ProcessApiItem).status === "string"))
    throw new EvolveApiError(502, "Invalid process inventory item");
  return { items: items as ProcessApiItem[] };
}
