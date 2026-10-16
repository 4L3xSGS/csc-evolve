/** EVOLVE v1.8 server-only integration contract. Never import from client components. */
import "server-only";
import { isProcessInventory, type ProcessInventory, type ProcessItem } from "@/lib/process-contract";

export type ProcessApiItem = ProcessItem;
export type ProcessApiResponse = ProcessInventory;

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
  if (!/^[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$/.test(tenantId))
    throw new EvolveApiError(422, "Invalid organization identifier");
  if (!accessToken) throw new EvolveApiError(401, "Missing verified access token");
  let baseUrl: URL;
  try {
    baseUrl = new URL(base);
  } catch {
    throw new EvolveApiError(503, "Invalid EVOLVE API base URL");
  }
  if (process.env.NODE_ENV === "production" && baseUrl.protocol !== "https:")
    throw new EvolveApiError(503, "EVOLVE API must use HTTPS");
  if (!["http:", "https:"].includes(baseUrl.protocol) || baseUrl.username ||
      baseUrl.password || baseUrl.search || baseUrl.hash)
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
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new EvolveApiError(502, "Invalid EVOLVE API response");
  }
  if (!isProcessInventory(data))
    throw new EvolveApiError(502, "Invalid EVOLVE API response");
  return data;
}
