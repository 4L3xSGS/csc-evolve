export type Feedback = Readonly<{
 tenantId: string; proposalId: string; reviewerId: string; rating: "useful" | "not_useful";
 comment: string; createdAt: string;
}>;
export interface FeedbackRepository { append(item: Feedback): Promise<void> }
/** Reviewer identity and permission are verified by the calling server boundary. */
export async function recordFeedback(repo: FeedbackRepository, item: Feedback): Promise<void> {
 if (!item.tenantId || !item.proposalId || !item.reviewerId ||
     !["useful","not_useful"].includes(item.rating) || item.comment.length > 1000 ||
     !Number.isFinite(Date.parse(item.createdAt))) throw new Error("Invalid feedback");
 await repo.append(item);
}
