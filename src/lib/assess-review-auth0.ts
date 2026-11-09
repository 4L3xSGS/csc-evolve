import "server-only";
import { auth0 } from "./auth0";
import type { AuthenticatedReviewPrincipal } from "./assess-review-service";

/** Server-verified Auth0 session identity, mapped to F1 membership by trusted DB adapter.
 * Never use unverified client headers or unvalidated user_metadata for permissions.
 */
export interface ReviewMembershipResolver {
  resolveReviewMembership(auth0Subject: string): Promise<AuthenticatedReviewPrincipal | null>;
}
export async function authenticateAssessReviewSession(
  membership: ReviewMembershipResolver,
): Promise<AuthenticatedReviewPrincipal | null> {
  if (!membership || typeof membership.resolveReviewMembership !== "function") return null;
  if (!(process.env.AUTH0_DOMAIN && process.env.AUTH0_CLIENT_ID &&
        process.env.AUTH0_CLIENT_SECRET && process.env.AUTH0_SECRET && process.env.APP_BASE_URL))
    return null;
  const session = await auth0.getSession();
  const subject = session?.user?.sub;
  if (typeof subject !== "string" || !subject.trim() || subject.length > 256) return null;
  const principal = await membership.resolveReviewMembership(subject);
  if (!principal || !principal.permissions?.includes("assess:review") ||
      !principal.tenantId || !principal.reviewerId) return null;
  return principal;
}
