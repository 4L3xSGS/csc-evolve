/** Tenant-scoped evidence lookup. Only references supplied by the trusted caller are queried. */
export type EvidenceRecord = Readonly<{ tenantId: string; id: string; content: string; source: string }>;
export interface EvidenceRepository {
  findByIds(tenantId: string, ids: readonly string[]): Promise<readonly EvidenceRecord[]>;
}
export async function retrieveEvidence(
  repo: EvidenceRepository, tenantId: string, requestedIds: readonly string[],
): Promise<readonly EvidenceRecord[]> {
  if (!tenantId || requestedIds.length > 20 || requestedIds.some(id => !id || id.length > 200)) throw new Error("Invalid evidence request");
  const ids = [...new Set(requestedIds)];
  const records = await repo.findByIds(tenantId, ids);
  if (records.length > ids.length || records.some(record =>
    record.tenantId !== tenantId || !ids.includes(record.id) || record.content.length > 10000
  )) throw new Error("Evidence boundary violation");
  return records;
}
