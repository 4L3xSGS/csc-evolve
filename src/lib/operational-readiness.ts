/** Explicit server-side gate for EVOLVE operational API integration.
 * Authentication alone never authorizes real data access.
 */
import "server-only";
import { EvolveApiError } from "@/lib/evolve-api";

export function requireOperationalApiReadiness(): void {
  if (process.env.EVOLVE_WORKSPACE_REAL_DATA_ENABLED !== "true") {
    throw new EvolveApiError(503, "Operational workspace is not enabled");
  }
  if (!process.env.EVOLVE_API_BASE_URL ||
      !process.env.EVOLVE_OIDC_AUDIENCE ||
      !process.env.AUTH0_DOMAIN ||
      !process.env.AUTH0_CLIENT_ID ||
      !process.env.AUTH0_CLIENT_SECRET ||
      !process.env.AUTH0_SECRET ||
      !process.env.APP_BASE_URL) {
    throw new EvolveApiError(503, "Operational workspace configuration is incomplete");
  }
}

/** Access tokens must be minted by the configured OIDC provider for the API audience.
 * Do not substitute ID tokens, session cookies or client-provided bearer strings.
 */
export function requireApiAudienceToken(token: unknown): string {
  if (typeof token !== "string" || token.trim().length === 0) {
    throw new EvolveApiError(401, "Missing API access token");
  }
  return token;
}
