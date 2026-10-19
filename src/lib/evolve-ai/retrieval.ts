import { retrieveEvidence, type EvidenceRepository } from "./knowledge";
export type RetrievedExcerpt = Readonly<{ id: string; source: string; excerpt: string; score: number }>;
/** Bounded lexical retrieval over explicitly authorized IDs; not embedding-based RAG. */
export async function searchAuthorizedEvidence(
 repo: EvidenceRepository, tenantId: string, ids: readonly string[], query: string,
): Promise<readonly RetrievedExcerpt[]> {
 if (!query.trim() || query.length > 500) throw new Error("Invalid query");
 const terms = [...new Set(query.toLocaleLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])].slice(0, 20);
 if (!terms.length) return [];
 const records = await retrieveEvidence(repo, tenantId, ids);
 return records.map(item => {
  const content = item.content.toLocaleLowerCase();
  const score = terms.reduce((total, term) => total + (content.includes(term) ? 1 : 0), 0);
  return { id: item.id, source: item.source, excerpt: item.content.slice(0, 1500), score };
 }).filter(item => item.score > 0).sort((a,b) => b.score-a.score).slice(0, 8);
}
