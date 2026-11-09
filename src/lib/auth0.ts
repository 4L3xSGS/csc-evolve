import "server-only";
import { Auth0Client } from "@auth0/nextjs-auth0/server";

/** CI-only deterministic Auth0 session. Never enabled by a public request. */
const isolatedCiMock = process.env.CI === "true" &&
  process.env.EVOLVE_CI_AUTH0_MOCK === "true" &&
  process.env.EVOLVE_CI_ISOLATED_PG16 === "true";
export const auth0 = isolatedCiMock
  ? ({ getSession: async () => ({user:{sub:"auth0|evolve-a"}}) } as unknown as Auth0Client)
  : new Auth0Client({signInReturnToPath:"/workspace"});
