import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";
import type { SqlStatement } from "./assess-evidence-sql";

/** A dedicated non-owner, NOBYPASSRLS runtime database role is required. */
export function createPostgresEvidenceDatabase(connectionString: string): SqlStatement {
  if (!connectionString || !/^postgres(ql)?:\/\//.test(connectionString))
    throw new Error("PostgreSQL connection required");
  const pool = new Pool({ connectionString, max: 5 });
  const run = async <T extends Record<string, unknown>>(client: PoolClient, sql: string, params: readonly unknown[]): Promise<readonly T[]> => {
    const result = await client.query<T & QueryResultRow>(sql, [...params]);
    return result.rows;
  };
  return {
    async run<T extends Record<string, unknown>>(sql: string, params: readonly unknown[]): Promise<readonly T[]> {
      const client = await pool.connect();
      try { return await run<T>(client, sql, params); }
      finally { client.release(); }
    },
    async transaction<T>(fn: (tx: Pick<SqlStatement, "run">) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const value = await fn({ run: <R extends Record<string, unknown>>(sql: string, params: readonly unknown[]) => run<R>(client, sql, params) });
        await client.query("COMMIT");
        return value;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
