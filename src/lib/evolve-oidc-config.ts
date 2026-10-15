import "server-only";

/** Fail-closed OIDC configuration preflight. Not a login implementation. */
export type OidcReadiness =
  | { ready: true; issuer: string; audience: string; clientId: string }
  | { ready: false; missing: string[] };

export function oidcReadiness(env: NodeJS.ProcessEnv = process.env): OidcReadiness {
  const required = ["EVOLVE_OIDC_ISSUER", "EVOLVE_OIDC_AUDIENCE", "EVOLVE_OIDC_CLIENT_ID", "EVOLVE_OIDC_CLIENT_SECRET", "EVOLVE_SESSION_SECRET"] as const;
  const missing = required.filter(key => !env[key]?.trim());
  const issuer = env.EVOLVE_OIDC_ISSUER ?? "";
  if (issuer) {
    try {
      const parsed = new URL(issuer);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password)
        missing.push("EVOLVE_OIDC_ISSUER (valid HTTPS required)");
    } catch {
      missing.push("EVOLVE_OIDC_ISSUER (valid HTTPS required)");
    }
  }
  if (env.EVOLVE_SESSION_SECRET && env.EVOLVE_SESSION_SECRET.length < 32)
    missing.push("EVOLVE_SESSION_SECRET (minimum 32 characters)");
  if (missing.length) return { ready: false, missing };
  return { ready: true, issuer, audience: env.EVOLVE_OIDC_AUDIENCE!, clientId: env.EVOLVE_OIDC_CLIENT_ID! };
}
