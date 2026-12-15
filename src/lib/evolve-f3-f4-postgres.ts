/** F3/F4 persistence adapter. Only accepts server-resolved F1 principal and a non-owner NOBYPASSRLS pool. */
import type { PgScopedPool } from "./assess-review-pg-runner";
import type { EvolveScope } from "./evolve-lifecycle";
const valid = (x: unknown): x is string => typeof x === "string" && x.trim().length > 0 && x.length <= 256;
export interface F1EvolvePrincipal extends EvolveScope { auth0Subject: string; }
export interface CaseDraft { id: string; title: string; sourceOptimizationId?:string; evidenceRefs?: readonly string[]; }
export interface ActionDraft { id: string; caseId: string; description: string; ownerId: string; dueAt?: string | null; }
export function createEvolveF3F4Postgres(pool: PgScopedPool) {
  async function scoped<T>(p: F1EvolvePrincipal, fn: (client: Awaited<ReturnType<PgScopedPool["connect"]>>) => Promise<T>): Promise<T> {
    if (!p || ![p.tenantId,p.objectiveId,p.actorId,p.auth0Subject].every(valid)) throw Error("Verified F1 principal required");
    const client = await pool.connect();
    let began = false;
    try {
      await client.query("BEGIN"); began = true;
      await client.query("SELECT set_config('app.tenant_id', $1, true)",[p.tenantId]);
      await client.query("SELECT set_config('app.actor_id', $1, true)",[p.actorId]);
      await client.query("SELECT set_config('app.objective_id', $1, true)",[p.objectiveId]);
      const membership = await client.query<{allowed:boolean}>(`SELECT EXISTS (
        SELECT 1 FROM f1_assess_objective_reviewers o
        WHERE o.tenant_id=$1 AND o.reviewer_id=$2 AND o.objective_id=$3 AND o.active=true
      ) AS allowed`,[p.tenantId,p.actorId,p.objectiveId]);
      // Membership must be resolved from Auth0 subject by the trusted F1 resolver before calling this adapter.
      // Objective access is rechecked in the transaction under F1 RLS.
      if (membership.rows[0]?.allowed !== true) throw Error("F1 authorization denied");
      const result = await fn(client);
      await client.query("COMMIT");
      return result;
    } catch(e) {
      if (began) { try { await client.query("ROLLBACK"); } catch { /* retain original */ } }
      throw e;
    } finally { client.release(); }
  }
  return {
    async createAssessCase(p: F1EvolvePrincipal, draft: CaseDraft) {
      if (!draft || !valid(draft.id) || !valid(draft.title) || (draft.evidenceRefs !== undefined && (!Array.isArray(draft.evidenceRefs) || draft.evidenceRefs.length > 50 || !draft.evidenceRefs.every(valid) || new Set(draft.evidenceRefs).size !== draft.evidenceRefs.length))) throw Error("Invalid case");
      return scoped(p, async c => {
        const evidenceRefs = [...(draft.evidenceRefs ?? [])];
        if (draft.sourceOptimizationId !== undefined) {
          if(!valid(draft.sourceOptimizationId))throw Error("Invalid origin");
          const source=await c.query<{source_ref:string}>(`SELECT m.source_ref
            FROM public.evolve_optimizations o JOIN public.evolve_active_measurements m
              ON m.tenant_id=o.tenant_id AND m.objective_id=o.objective_id
              AND m.case_id=o.case_id AND m.observation_id=o.observation_id
            WHERE o.tenant_id=$1 AND o.objective_id=$2 AND o.id=$3 AND o.decision='approved'`,
            [p.tenantId,p.objectiveId,draft.sourceOptimizationId]);
          if(source.rows.length!==1)throw Error("Approved optimization with active evidence required");
          const ref=source.rows[0].source_ref;
          if(!evidenceRefs.includes(ref))evidenceRefs.push(ref);
          if(evidenceRefs.length>50)throw Error("Too many evidence references");
        }
        if (evidenceRefs.length) {
          const verified = await c.query<{matches:number}>(`SELECT count(DISTINCT evidence_ref)::int AS matches FROM f1_assess_objective_evidence WHERE tenant_id=$1 AND objective_id=$2 AND evidence_ref=ANY($3::text[]) AND active=true`,[p.tenantId,p.objectiveId,evidenceRefs]);
          if (verified.rows[0]?.matches !== evidenceRefs.length) throw Error("Evidence not authorized");
        }
        const r=await c.query<{id:string}>(`INSERT INTO evolve_cases
          (id,tenant_id,objective_id,title,phase,status,created_by,source_optimization_id)
          VALUES ($1,$2,$3,$4,'assess','draft',$5,$6) RETURNING id`,
          [draft.id,p.tenantId,p.objectiveId,draft.title,p.actorId,draft.sourceOptimizationId??null]);
        for (const ref of evidenceRefs) {
          await c.query(`INSERT INTO evolve_evidence(id,tenant_id,objective_id,case_id,source_ref,captured_at,created_by) VALUES($1,$2,$3,$4,$5,now(),$6)`,[`${draft.id}:${ref}`,p.tenantId,p.objectiveId,draft.id,ref,p.actorId]);
        }
        await c.query(`INSERT INTO evolve_audit (tenant_id,objective_id,entity_id,actor_id,event_type,payload)
          VALUES ($1,$2,$3,$4,'assess.case.created',$5::jsonb)`,[p.tenantId,p.objectiveId,draft.id,p.actorId,
            JSON.stringify({sourceOptimizationId:draft.sourceOptimizationId})]);
        return r.rows[0]?.id ?? null;
      });
    },
    async createExecuteAction(p: F1EvolvePrincipal, draft: ActionDraft) {
      if (!draft || ![draft.id,draft.caseId,draft.description,draft.ownerId].every(valid) ||
          (draft.dueAt != null && Number.isNaN(Date.parse(draft.dueAt)))) throw Error("Invalid action");
      return scoped(p, async c => {
        const r=await c.query<{id:string}>(`INSERT INTO evolve_actions
          (id,tenant_id,objective_id,case_id,description,owner_id,due_at,created_by)
          SELECT $1,$2,$3,id,$5,$6,$7,$8 FROM evolve_cases
          WHERE id=$4 AND tenant_id=$2 AND objective_id=$3 AND status='approved'
          RETURNING id`,[draft.id,p.tenantId,p.objectiveId,draft.caseId,draft.description,draft.ownerId,draft.dueAt??null,p.actorId]);
        if (r.rows.length !== 1) throw Error("Approved ASSESS case required");
        await c.query(`INSERT INTO evolve_audit (tenant_id,objective_id,entity_id,actor_id,event_type)
          VALUES ($1,$2,$3,$4,'execute.action.created')`,[p.tenantId,p.objectiveId,draft.id,p.actorId]);
        return r.rows[0].id;
      });
    }
  };
}
