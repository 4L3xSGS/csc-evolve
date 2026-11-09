/**
 * F1-compatible tenant-scoped PostgreSQL transaction runner.
 * Caller must provide a pool connected as a non-owner, NOBYPASSRLS runtime role.
 * This module never creates a database connection or trusts browser identity.
 */
import type { PgTransactionRunner, PgTransactionClient, PgQueryResult } from "./assess-review-postgres";

export interface PgScopedConnection extends PgTransactionClient {
  release(): void;
}
export interface PgScopedPool {
  connect(): Promise<PgScopedConnection>;
}

const validIdentity = (v: unknown) => typeof v === "string" && v.trim().length > 0 && v.length <= 256;

export function createScopedPgTransactionRunner(pool: PgScopedPool): PgTransactionRunner {
  return {
    async transaction<T>(tenantId: string, actorId: string, fn: (client: PgTransactionClient) => Promise<T>): Promise<T> {
      if (!validIdentity(tenantId) || !validIdentity(actorId)) throw Error("Verified tenant and actor required");
      if (!pool || typeof pool.connect !== "function") throw Error("PostgreSQL pool unavailable");
      const client = await pool.connect();
      let began = false;
      try {
        await client.query("BEGIN");
        began = true;
        // Parameterized, transaction-local settings; cannot leak to pooled sessions.
        await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);
        await client.query("SELECT set_config('app.actor_id', $1, true)", [actorId]);
        const value = await fn(client);
        await client.query("COMMIT");
        return value;
      } catch (error) {
        if (began) {
          try { await client.query("ROLLBACK"); } catch { /* retain original error */ }
        }
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
