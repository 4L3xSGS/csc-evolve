import type { ReviewRecord, ApprovalDecision } from "./approval";
import { reviewProposal } from "./approval";
export type StoredReview = Readonly<{ id: string; tenantId: string; proposerId: string; record: ReviewRecord }>;
/** In-memory test adapter only. Not durable or safe for production deployments. */
export class InMemoryReviewStore {
  private readonly items = new Map<string, StoredReview>();
  create(input: StoredReview): void {
    if (!input.id || !input.tenantId || !input.proposerId || this.items.has(input.id)) throw new Error("Invalid or duplicate review");
    this.items.set(input.id, input);
  }
  get(id: string, tenantId: string): StoredReview | undefined {
    const item = this.items.get(id);
    return item?.tenantId === tenantId ? item : undefined;
  }
  decide(id: string, tenantId: string, decision: ApprovalDecision): StoredReview {
    const item = this.get(id, tenantId);
    if (!item) throw new Error("Review not found");
    const updated = { ...item, record: reviewProposal(item.record, decision, item.proposerId) };
    this.items.set(id, updated);
    return updated;
  }
}
