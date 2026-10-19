import { submitForReview, type ApprovalDecision } from "./approval";
import type { AdvisoryProposal } from "./recommendations";
import type { StoredReview } from "./review-store";

export type VerifiedPrincipal = Readonly<{ tenantId: string; userId: string; permissions: readonly string[] }>;
export interface ReviewRepository {
  create(record: StoredReview): Promise<void>;
  find(id: string, tenantId: string): Promise<StoredReview | undefined>;
  /** Must atomically reject changes if expected state is not pending_review. */
  decidePending(id: string, tenantId: string, decision: ApprovalDecision, proposerId: string): Promise<StoredReview>;
}
function requirePermission(principal: VerifiedPrincipal, permission: string): void {
  if (!principal.tenantId || !principal.userId || !principal.permissions.includes(permission)) throw new Error("Access denied");
}
/** Principal must be resolved by authenticated server middleware, never from a request body. */
export async function submitReview(repo: ReviewRepository, principal: VerifiedPrincipal, id: string, proposal: AdvisoryProposal): Promise<StoredReview> {
  requirePermission(principal, "ai:proposal:create");
  if (!id || !proposal.requiresApproval || proposal.executed !== false) throw new Error("Invalid proposal");
  const item: StoredReview = { id, tenantId: principal.tenantId, proposerId: principal.userId, record: submitForReview(proposal) };
  await repo.create(item);
  return item;
}
export async function decideReview(repo: ReviewRepository, principal: VerifiedPrincipal, id: string, decision: Omit<ApprovalDecision, "reviewerId" | "reviewedAt">): Promise<StoredReview> {
  requirePermission(principal, "ai:proposal:review");
  if (decision.decision !== "approved" && decision.decision !== "rejected") throw new Error("Invalid decision");
  if (!decision.rationale.trim()) throw new Error("Rationale required");
  return repo.decidePending(id, principal.tenantId, { ...decision, reviewerId: principal.userId, reviewedAt: new Date().toISOString() }, principal.userId);
}
