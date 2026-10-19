/** Token acquisition boundary. Only an Auth0 SDK server-side audience token may cross it. */
import "server-only";
import { auth0 } from "@/lib/auth0";
import { EvolveApiError } from "@/lib/evolve-api";
import { requireOperationalApiReadiness, requireApiAudienceToken } from "@/lib/operational-readiness";

export async function getEvolveApiAccessToken(): Promise<string> {
  requireOperationalApiReadiness();
  const session = await auth0.getSession();
  if (!session?.user?.sub) throw new EvolveApiError(401, "Authentication required");

  // This boundary intentionally does not assume that an ID token or session
  // token is a valid API-audience access token. Configure Auth0 audience first.
  const result = await auth0.getAccessToken();
  const token = requireApiAudienceToken(result.token);
  return token;
}
