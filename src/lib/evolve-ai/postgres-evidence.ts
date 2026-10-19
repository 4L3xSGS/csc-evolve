import type { EvidenceRepository, EvidenceRecord } from "./knowledge";
export interface EvidenceSqlClient {
 query<T>(sql: string, params: readonly unknown[]): Promise<{ rows: T[] }>;
}
type Row = { tenant_id: string; id: string; content: string; source: string };
/** Caller must use an authenticated, transaction-local tenant context and a non-bypass RLS role. */
export class PostgresEvidenceRepository implements EvidenceRepository {
 constructor(private readonly db: EvidenceSqlClient) {}
 async findByIds(tenantId: string, ids: readonly string[]): Promise<readonly EvidenceRecord[]> {
  if (!tenantId || ids.length > 20 || ids.some(id => !id || id.length > 200)) throw new Error("Invalid evidence lookup");
  if (!ids.length) return [];
  const result = await this.db.query<Row>(
   "SELECT tenant_id,id,content,source FROM evolve_ai_evidence WHERE tenant_id=$1 AND id=ANY($2::text[])",
   [tenantId, [...ids]],
  );
  if (result.rows.some(row => row.tenant_id !== tenantId || !ids.includes(row.id))) throw new Error("Evidence scope violation");
  return result.rows.map(row => ({ tenantId: row.tenant_id, id: row.id, content: row.content, source: row.source }));
 }
}
