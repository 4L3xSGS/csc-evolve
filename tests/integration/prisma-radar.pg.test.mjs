import assert from "node:assert/strict";
import test from "node:test";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import pg from "pg";
import ts from "typescript";
const files = new Map();
function load(path) {
  if (files.has(path.href)) return files.get(path.href);
  const code = readFileSync(path,"utf8");
  const {outputText} = ts.transpileModule(code,{ compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  const exp = {};
  new Function("exports","require",outputText)(exp, name => name === "node:crypto"
    ? {createHash: createHashImpl, randomUUID} : load(new URL(name+".ts",path)));
  files.set(path.href,exp);
  return exp;
}
import { createHash as createHashImpl } from "node:crypto";
const root = new URL("../../src/lib/",import.meta.url);
const { createScopedPgTransactionRunner } = load(new URL("assess-review-pg-runner.ts",root));
const { createPrismaStore } = load(new URL("prisma/radar-postgres.ts",root));
const runtime = new pg.Pool({connectionString:process.env.PG_RUNTIME_URL});
const admin = new pg.Pool({connectionString:process.env.PG_ADMIN_URL});
const runner = createScopedPgTransactionRunner(runtime);
const a = {tenantId:"f1-tenant-a",reviewerId:"f1-reviewer-a"};
const b = {tenantId:"f1-tenant-b",reviewerId:"f1-reviewer-b"};
const store = createPrismaStore(runner,a,"f1-obj-a");
const foreign = createPrismaStore(runner,b,"f1-obj-a");
const draft = { processId:"prisma-alpha",scope:"Turno A",periodStart:"2026-11-01",periodEnd:"2026-11-30",
  observations:[{id:"P01",status:"scored",score:0,evidenceIds:["f1-ev-1"]}] };
test.after(async()=>{ await runtime.end();await admin.end(); });

test("PostgreSQL 16: isolamento de registros, replay concorrente, histórico, revogação e auditoria", async () => {
  const key = randomUUID();
  const [a,b] = await Promise.all([store.createDraft(key,draft),store.createDraft(key,draft)]);
  assert.equal(a.id,b.id);
  assert.deepEqual([a.replayed,b.replayed].sort(),[false,true]);
  assert.equal((await store.radar(a.id)).dimensions[0].score,0);
  assert.equal((await store.radar(a.id)).maturityIndex,null);
  assert.equal((await store.radar(a.id)).dimensions[0].coverage,1/3);
  const targetKey=randomUUID();
  const target = await store.setTargets(a.id,targetKey,{D01:3,D02:4});
  assert.equal((await store.setTargets(a.id,targetKey,{D01:3,D02:4})).version,target.version);
  await assert.rejects(()=>store.setTargets(a.id,targetKey,{D01:4}),{status:409});
  await assert.rejects(()=>foreign.setTargets(a.id,randomUUID(),{D01:4}),{status:404});
  assert.equal((await store.radar(a.id)).dimensions[0].gap,3);
  assert.equal((await store.radar(a.id)).dimensions[1].gap,null);
  await store.setTargets(a.id,randomUUID(),{D01:0});
  assert.equal((await store.radar(a.id)).dimensions[0].target,0);
  assert.equal((await admin.query("SELECT count(*)::int as n FROM prisma_radar_target_versions WHERE assessment_id=$1",[a.id])).rows[0].n,2);
  await assert.rejects(()=>store.createDraft(key,{ ...draft,scope:"Escopo alterado" }),{status:409});
  await assert.rejects(()=>foreign.radar(a.id),{status:404});
  await assert.rejects(()=>foreign.compare([a.id,a.id]),{status:404});
  assert.deepEqual((await foreign.history(draft.processId)).items,[]);
  await assert.rejects(()=>foreign.createDraft(randomUUID(),draft),{status:404});
  await assert.rejects(()=>store.createDraft(randomUUID(), {...draft,observations:[{...draft.observations[0],evidenceIds:["f1-ev-b"]}]}),{status:403});
  const newer = await store.createDraft(randomUUID(),{...draft,scope:"Turno B",periodStart:"2026-12-01",periodEnd:"2026-12-09"});
  assert.notEqual(newer.id,a.id);
  const history = await store.history(draft.processId);
  assert.deepEqual(new Set(history.items.map(x=>x.assessmentId)),new Set([a.id,newer.id]));
  assert.equal(history.items[0].scope,"Turno B");
  const audit = await admin.query("SELECT count(*)::int AS n FROM evolve_audit WHERE entity_id=$1 AND event_type='prisma.draft.recorded'",[a.id]);
  assert.equal(audit.rows[0].n,1);
  await assert.rejects(()=>runtime.query("UPDATE prisma_radar_assessments SET scope='outra'"),{code:"42501"});
  assert.equal((await runtime.query("SELECT count(*)::int AS n FROM prisma_radar_assessments")).rows[0].n,0);
  const reviewer = createPrismaStore(runner,{tenantId:"f1-tenant-a",reviewerId:"prisma-independent-reviewer"},"f1-obj-a",true);
  const calibratedAuthor = createPrismaStore(runner,{tenantId:"f1-tenant-a",reviewerId:"f1-reviewer-a"},"f1-obj-a",true);
  const complete = { ...draft, observations:Array.from({length:12},(_,i)=>({
    id:"P"+String(i+1).padStart(2,"0"),status:"scored",score:3,evidenceIds:["f1-ev-1"],rationale:"Amostra examinada"
  })) };
  const completeA = await store.createDraft(randomUUID(),complete);
  const completeB = await store.createDraft(randomUUID(),{...complete,processId:"prisma-alpha-other"});
  const reviewInput={rationale:"Amostras e critérios conferidos no ensaio",approvedNA:[]};
  await assert.rejects(()=>store.validate(completeA.id,randomUUID(),reviewInput),{status:409});
  await assert.rejects(()=>calibratedAuthor.validate(completeA.id,randomUUID(),reviewInput),{status:403});
  await assert.rejects(()=>reviewer.validate(a.id,randomUUID(),reviewInput),{status:422});
  const historyEntry = async (reader,id) => (await reader.history(draft.processId)).items.find(r=>r.assessmentId===id);
  assert.equal((await historyEntry(reviewer,completeA.id)).status,"draft");
  const reviewKey=randomUUID();
  assert.equal((await reviewer.validate(completeA.id,reviewKey,reviewInput)).replayed,false);
  assert.equal((await reviewer.validate(completeA.id,reviewKey,reviewInput)).replayed,true);
  await assert.rejects(()=>reviewer.validate(completeA.id,randomUUID(),reviewInput),{status:409});
  await reviewer.validate(completeB.id,randomUUID(),reviewInput);
  assert.equal((await reviewer.radar(completeA.id)).maturityIndex,3);
  assert.equal((await reviewer.compare([completeA.id,completeB.id])).ok,true);
  assert.equal((await store.radar(completeA.id)).maturityIndex,null);
  const pair=await reviewer.createDraft(randomUUID(),{...complete,observations:[
    {...complete.observations[0],score:1},...complete.observations.slice(1),
  ]});
  const report=await store.calibration(completeA.id,pair.id);
  assert.equal(report.exact,11);
  assert.equal(report.large,1);
  assert.equal(report.agreement,11/12);
  assert.equal(report.criteria[0].first,3);
  assert.equal(report.criteria[0].second,1);
  assert.equal((await store.calibration(pair.id,completeA.id)).criteria[0].first,1);
  assert.equal(JSON.stringify(report).includes("reviewer"),false);
  assert.equal(JSON.stringify(report).includes("f1-ev-1"),false);
  await assert.rejects(()=>store.calibration(completeA.id,a.id),{code:"distinct_assessors_required"});
  await assert.rejects(()=>store.calibration(completeB.id,pair.id),{code:"calibration_context_mismatch"});
  await assert.rejects(()=>store.calibration(newer.id,pair.id),{code:"calibration_context_mismatch"});
  await assert.rejects(()=>foreign.calibration(completeA.id,pair.id),{status:404});
  const reviewed = await historyEntry(calibratedAuthor,completeA.id);
  assert.equal(reviewed.status,"validated");
  assert.deepEqual(Object.keys(reviewed).sort(),["assessmentId","processId","scope","periodStart","periodEnd",
    "modelVersion","calculationVersion","createdAt","status"].sort());
  assert.equal((await historyEntry(store,completeA.id)).status,"draft");
  assert.equal((await historyEntry(reviewer,a.id)).status,"draft");
  assert.deepEqual((await foreign.history(draft.processId)).items,[]);
  const withNA = await store.createDraft(randomUUID(),{...complete,observations:[
    {id:"P01",status:"na",score:null,rationale:"Não se aplica ao recorte de teste"},...complete.observations.slice(1),
  ]});
  await reviewer.validate(withNA.id,randomUUID(),{...reviewInput,approvedNA:["P01"]});
  assert.equal((await historyEntry(reviewer,withNA.id)).status,"validated");
  const obsolete = randomUUID();
  await admin.query(`INSERT INTO prisma_radar_assessments
    (id,tenant_id,objective_id,case_id,scope,period_start,period_end,model_version,calculation_version,
     created_by,idempotency_key,content_hash,observations)
    SELECT $1,tenant_id,objective_id,case_id,scope,period_start,period_end,'legacy',calculation_version,
     created_by,$2,content_hash,observations FROM prisma_radar_assessments WHERE id=$3`,[obsolete,randomUUID(),a.id]);
  assert.equal((await historyEntry(reviewer,obsolete)).status,"version_not_supported");
  await assert.rejects(()=>reviewer.radar(obsolete),{status:409,code:"version_not_supported"});
  await admin.query("UPDATE f1_assess_objective_evidence SET active=false WHERE tenant_id='f1-tenant-a' AND evidence_ref='f1-ev-1'");
  await assert.rejects(()=>store.calibration(completeA.id,pair.id),{code:"calibration_evidence_required"});
  const revoked = await store.radar(a.id);
  assert.equal(revoked.dimensions[0].score,null);
  const recheck = await reviewer.radar(completeA.id);
  assert.equal(recheck.status,"evidence_review_required");
  assert.equal(recheck.maturityIndex,null);
  assert.deepEqual(recheck.evidenceByCriterion,{});
  assert.deepEqual(recheck.rationaleByCriterion,{});
  assert.equal((await historyEntry(reviewer,completeA.id)).status,recheck.status);
  assert.equal((await historyEntry(reviewer,withNA.id)).status,"evidence_review_required");
  assert.equal((await historyEntry(reviewer,a.id)).status,"draft");
  assert.equal((await reviewer.compare([completeA.id,completeB.id])).reason,"validation_required");
  assert.equal(revoked.dimensions[0].criteria[0].status,"ne");
  await admin.query("UPDATE f1_assess_objective_reviewers SET active=false WHERE tenant_id='f1-tenant-a' AND objective_id='f1-obj-a'");
  await assert.rejects(()=>store.radar(a.id),{status:403});
  await assert.rejects(()=>reviewer.history(draft.processId),{status:403});
});
