import "server-only";
import { Auth0Client } from "@auth0/nextjs-auth0/server";

/** Auth0 SDK v4 owns PKCE, state, nonce and encrypted HttpOnly session cookies. */
export const auth0 = new Auth0Client({
  signInReturnToPath: "/workspace",
});
