import type { Feedback } from "./feedback";
export type FeedbackSummary = Readonly<{ total: number; useful: number; notUseful: number; usefulRate: number }>;
/** Aggregates a tenant's authorized feedback records; no model retraining occurs. */
export function summarizeFeedback(records: readonly Feedback[], tenantId: string): FeedbackSummary {
 if (!tenantId || records.some(item => item.tenantId !== tenantId)) throw new Error("Feedback scope violation");
 const useful = records.filter(item => item.rating === "useful").length;
 const notUseful = records.filter(item => item.rating === "not_useful").length;
 const total = useful + notUseful;
 return { total, useful, notUseful, usefulRate: total ? useful / total : 0 };
}
