import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";
import {randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import pg from "pg";
import ts from "typescript";
const cache=new Map(),require=createRequire(import.meta.url);
export function load(path){
 if(cache.has(path.href))return cache.get(path.href);
 const code=readFileSync(path,"utf8");
 const {outputText}=ts.transpileModule(code,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
 const exp={};new Function("exports","require",outputText)(exp,s=>s.startsWith(".")?load(new URL(s+".ts",path)):require(s));
 cache.set(path.href,exp);return exp;
}
const lib=new URL("../../src/lib/",import.meta.url);
const {createScopedPgTransactionRunner}=load(new URL("assess-review-pg-runner.ts",lib));
const {createPrismaStore}=load(new URL("prisma/radar-postgres.ts",lib));
const {createImprovementStore}=load(new URL("prisma/improvement-postgres.ts",lib));
const {NEXTDROP_OBJECTIVE_ID:objective}=load(new URL("nextdrop-process-designer.ts",lib));
const admin=new pg.Pool({connectionString:process.env.PG_ADMIN_URL});
const runtime=new pg.Pool({connectionString:process.env.PG_RUNTIME_URL});
const runner=createScopedPgTransactionRunner(runtime);
const a={tenantId:"f1-tenant-a",reviewerId:"f1-reviewer-a"};
const b={tenantId:"f1-tenant-b",reviewerId:"f1-reviewer-b"};
const reviewer={...a,reviewerId:"prisma-independent-reviewer"};
const scope=(who,calibrated=true)=>createPrismaStore(runner,who,objective,calibrated);
const plan=(who,calibrated=true)=>createImprovementStore(scope(who,calibrated),who,objective);
const draft=(ref,processId="prisma-nextdrop-a",rationale="Amostra examinada na janela do processo")=>({processId,scope:"Turno teste",
 periodStart:"2026-12-01",periodEnd:"2026-12-09",
 observations:Array.from({length:12},(_,i)=>({id:"P"+String(i+1).padStart(2,"0"),status:"scored",score:3,evidenceIds:[ref],rationale}))});
const ref="nextdrop-demo-sla";
const input={criterionId:"P09",evidenceRef:ref,pain:"Desvio de SLA",action:"Simular alertas",benefit:"Analisar desvios com antecedência",additionalBenefit:"",
 front:"tecnologia",ai02:null};
const authorize=(id)=>scope(reviewer).validate(id,randomUUID(),{approvedNA:[],rationale:"Revisão independente de ensaio"});
test.after(async()=>{await runtime.end();await admin.end();});

test("PostgreSQL: vínculo AI-02 e Excel exigem proveniência, versão, revisão e evidência ativa",async()=>{
 const id=(await scope(a).createDraft(randomUUID(),draft(ref))).id;
 await assert.rejects(()=>scope(a).createDraft(randomUUID(),draft(ref,"prisma-nextdrop-a-other")),{status:403});
 const legacy=(await scope(a).createDraft(randomUUID(),draft(ref,"prisma-nextdrop-a",""))).id;
 await assert.rejects(()=>authorize(legacy),{status:422});
 await assert.rejects(()=>plan(a).add(id,randomUUID(),input),{status:409});
 await authorize(id);
 await assert.rejects(()=>plan(a,false).plan(id),{status:409});
 await assert.rejects(()=>plan(b).plan(id),{status:404});
 assert.equal((await runtime.query("SELECT count(*)::int AS n FROM prisma_radar_improvements")).rows[0].n,0);
 await assert.rejects(()=>plan(a).add(id,randomUUID(),{...input,evidenceRef:"nextdrop-demo-piloto"}),{status:422});
 const proposal=randomUUID();
 await admin.query(`INSERT INTO evolve_agent_proposals(id,tenant_id,objective_id,proposer_id,phase,proposal,evidence_refs,status,version)
   VALUES($1,$2,$3,$4,'execute',$5::jsonb,$6::text[],'approved',2)`,[proposal,a.tenantId,objective,a.reviewerId,
    JSON.stringify({design:{agent:"process-designer",caseLabel:"NextDrop (fictício)"}}),[ref]]);
 await admin.query(`INSERT INTO evolve_agent_quality_reports(tenant_id,objective_id,proposal_id,actor_id,proposal_version,report)
   VALUES($1,$2,$3,$4,1,$5::jsonb)`,[a.tenantId,objective,proposal,a.reviewerId,
    JSON.stringify({agent:"quality-reviewer",reviewedVersion:1,executionAuthorized:false,steps:[{step:1,primarySource:{ref}}]})]);
 const linked={...input,ai02:{proposalId:proposal,proposalVersion:2,step:1}};
 await assert.rejects(()=>plan(a).add(id,randomUUID(),{...linked,ai02:{...linked.ai02,step:2}}),{status:409});
 const key=randomUUID(), saved=await plan(a).add(id,key,linked);
 assert.deepEqual(await plan(a).add(id,key,linked),{id:saved.id,replayed:true});
 await assert.rejects(()=>plan(a).add(id,key,{...linked,pain:"Alterada"}),{status:409});
 await plan(a).assertHandoff(id,saved.id,proposal,2);
 assert.equal((await plan(a).plan(id)).items[0].ai02State,"awaiting_report");
 await admin.query(`INSERT INTO evolve_agent_automation_architectures(tenant_id,objective_id,proposal_id,actor_id,proposal_version,report)
   VALUES($1,$2,$3,$4,2,$5::jsonb)`,[a.tenantId,objective,proposal,a.reviewerId,
    JSON.stringify({agent:"automation-architect",status:"draft_for_human_review",approvedVersion:2,qualityVersion:1,
      executionAuthorized:false,steps:[{step:1,evidenceRef:ref,recommendation:"Verificar em modo sombra"}]})]);
 assert.equal((await plan(a).plan(id)).items[0].advice,"Verificar em modo sombra");
 await assert.rejects(()=>plan(a).assertHandoff(id,saved.id,proposal,2),{status:409});
 assert.equal((await admin.query("SELECT count(*)::int AS n FROM evolve_audit WHERE entity_id=$1 AND event_type='prisma.improvement.proposed'",[saved.id])).rows[0].n,1);
 await admin.query("UPDATE f1_assess_objective_evidence SET active=false WHERE tenant_id=$1 AND objective_id=$2 AND evidence_ref=$3",[a.tenantId,objective,ref]);
 await assert.rejects(()=>plan(a).plan(id),{status:409});
});
