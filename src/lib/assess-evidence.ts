/** ASSESS evidence quality gate. In-memory, deterministic, and tenant-scoped by caller. */
export type EvidenceKind = "interview" | "document" | "metric" | "observation";
export type EvidenceReview = "pending" | "accepted" | "rejected";
export interface EvidenceRecord {
  id: string;
  tenantId: string;
  assessmentId: string;
  kind: EvidenceKind;
  source: string;
  capturedAt: string;
  review: EvidenceReview;
  reviewerId?: string;
  reviewedAt?: string;
  metric?: { value: number; unit: string; period: string; scope: string };
}
export interface QualityResult { ready: boolean; blockers: string[]; acceptedCount: number; totalCount: number }
export function evaluateEvidenceQuality(records: readonly EvidenceRecord[], tenantId: string, assessmentId: string): QualityResult {
  if (!tenantId.trim() || !assessmentId.trim()) throw new Error("tenant and assessment required");
  const blockers: string[] = [];
  if (records.some(r => r.tenantId !== tenantId || r.assessmentId !== assessmentId)) blockers.push("cross-scope-evidence");
  const scoped = records.filter(r => r.tenantId === tenantId && r.assessmentId === assessmentId);
  if (!scoped.length) blockers.push("no-evidence");
  const ids = new Set<string>();
  for (const r of scoped) {
    if (!r.id.trim() || ids.has(r.id)) blockers.push("duplicate-or-missing-id");
    ids.add(r.id);
    if (!r.source.trim() || !Number.isFinite(Date.parse(r.capturedAt))) blockers.push("missing-provenance");
    if (r.review === "accepted" && (!r.reviewerId?.trim() || !r.reviewedAt || !Number.isFinite(Date.parse(r.reviewedAt)))) blockers.push("missing-human-review");
    if (r.metric && (!Number.isFinite(r.metric.value) || !r.metric.unit.trim() || !r.metric.period.trim() || !r.metric.scope.trim())) blockers.push("incomplete-metric-definition");
  }
  if (!scoped.some(r => r.review === "accepted")) blockers.push("no-accepted-evidence");
  if (scoped.some(r => r.review === "pending")) blockers.push("pending-review");
  const unique = [...new Set(blockers)];
  return { ready: unique.length === 0, blockers: unique, acceptedCount: scoped.filter(r => r.review === "accepted").length, totalCount: scoped.length };
}
