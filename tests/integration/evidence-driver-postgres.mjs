import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { transpileModule, ModuleKind, ScriptTarget } from "typescript";
const nodeRequire = createRequire(import.meta.url);
const load = (file, deps = {}) => {
  const source = readFileSync(file, "utf8");
  const js = transpileModule(source, { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 } }).outputText;
  const loadedModule = { exports: {} };
  new Function("module", "exports", "require", js)(loadedModule, loadedModule.exports, id => {
    if (id === "server-only") return {};
    if (Object.hasOwn(deps, id)) return deps[id];
    if (id === "pg") return nodeRequire("pg");
    throw new Error("Unexpected module: " + id);
  });
  return loadedModule.exports;
};
const access = load("src/lib/assess-evidence-repository.ts");
const { SqlEvidenceStore } = load("src/lib/assess-evidence-sql.ts", { "./assess-evidence-repository": access });
const { createPostgresEvidenceDatabase } = load("src/lib/assess-evidence-postgres.ts");
const connection = process.env.EVOLVE_EVIDENCE_DATABASE_URL;
if (!connection) throw new Error("Test-only database URL required");
const db = createPostgresEvidenceDatabase(connection);
const store = new SqlEvidenceStore(db);
const ctx = { tenantId: "tenant-A", actorId: "driver-reviewer", permissions: ["evidence:read", "evidence:write", "evidence:review"] };
const other = { ...ctx, tenantId: "tenant-B" };
const id = "ev-driver-integration";
const record = { id, tenantId: "tenant-A", assessmentId: "assessment-driver", kind: "interview", source: "test fixture", capturedAt: "2026-10-24T12:00:00Z", review: "pending" };
await store.insert(ctx, record);
assert.equal((await store.get(ctx, record.assessmentId, id))?.review, "pending");
assert.equal((await store.list(ctx, record.assessmentId)).length, 1);
assert.equal(await store.get(other, record.assessmentId, id), null);
await store.updateReview(ctx, record.assessmentId, id, "accepted", "2026-10-24T12:30:00Z");
assert.equal((await store.get(ctx, record.assessmentId, id))?.review, "accepted");
await assert.rejects(store.updateReview(ctx, record.assessmentId, id, "rejected", "2026-10-24T13:00:00Z"), /already reviewed/);
const audits = await db.transaction(async tx => {
  await tx.run("SELECT set_config('app.tenant_id', $1, true)", [ctx.tenantId]);
  return tx.run("SELECT actor_id FROM assess_evidence_review_audit WHERE evidence_id=$1", [id]);
});
assert.equal(audits.length, 1);
assert.equal(audits[0].actor_id, ctx.actorId);
console.log("Real PostgreSQL driver CRUD, tenant isolation, review conflict and audit passed");


const rollbackId = "ev-driver-rollback";
await assert.rejects(db.transaction(async tx => {
  await tx.run("SELECT set_config('app.tenant_id', $1, true)", [ctx.tenantId]);
  await tx.run("SELECT set_config('app.actor_id', $1, true)", [ctx.actorId]);
  await tx.run(
    "INSERT INTO assess_evidence (tenant_id, assessment_id, evidence_id, payload) VALUES ($1,$2,$3,$4::jsonb)",
    [ctx.tenantId, record.assessmentId, rollbackId, JSON.stringify({ ...record, id: rollbackId })],
  );
  throw new Error("intentional rollback");
}), /intentional rollback/);
assert.equal(await store.get(ctx, record.assessmentId, rollbackId), null);
const otherAudits = await db.transaction(async tx => {
  await tx.run("SELECT set_config('app.tenant_id', $1, true)", [other.tenantId]);
  return tx.run("SELECT actor_id FROM assess_evidence_review_audit WHERE evidence_id=$1", [id]);
});
assert.equal(otherAudits.length, 0);
console.log("Real PostgreSQL rollback and cross-tenant audit isolation passed");


const creationAudits = await db.transaction(async tx => {
  await tx.run("SELECT set_config('app.tenant_id', $1, true)", [ctx.tenantId]);
  return tx.run("SELECT actor_id FROM assess_evidence_creation_audit WHERE evidence_id=$1", [id]);
});
assert.equal(creationAudits.length, 1);
assert.equal(creationAudits[0].actor_id, ctx.actorId);
const otherCreationAudits = await db.transaction(async tx => {
  await tx.run("SELECT set_config('app.tenant_id', $1, true)", [other.tenantId]);
  return tx.run("SELECT actor_id FROM assess_evidence_creation_audit WHERE evidence_id=$1", [id]);
});
assert.equal(otherCreationAudits.length, 0);
console.log("Creation audit attribution and tenant isolation passed");
