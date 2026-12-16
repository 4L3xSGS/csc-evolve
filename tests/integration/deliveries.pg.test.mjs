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
const admin=new pg.Pool({connectionString:process.env.PG_ADMIN_URL});
const runtime=new pg.Pool({connectionString:process.env.PG_RUNTIME_URL});
const runner=createScopedPgTransactionRunner(runtime);
const a={tenantId:"f1-tenant-a",reviewerId:"f1-reviewer-a"};
const b={tenantId:"f1-tenant-b",reviewerId:"f1-reviewer-b"};
const reviewer={...a,reviewerId:"prisma-independent-reviewer"};
const draft=(ref,processId="prisma-nextdrop-a",rationale="Amostra examinada na janela do processo")=>({processId,scope:"Turno teste",
 periodStart:"2026-12-01",periodEnd:"2026-12-09",
 observations:Array.from({length:12},(_,i)=>({id:"P"+String(i+1).padStart(2,"0"),status:"scored",score:3,evidenceIds:[ref],rationale}))});

const {workspace}=load(new URL("deliveries/workspace.ts",lib));
const {codes,products}=load(new URL("deliveries/contract.ts",lib));
const {classify,advise}=load(new URL("deliveries/optimize.ts",lib));
const {decodeFile}=load(new URL("library/private-workspace.ts",lib));
const xlsx=require("xlsx");
const flags={library:true,radar:true,reviewVersion:"1.0-draft",optimize:true,model:false};
const objective="f1-obj-a",caseId="delivery-case";
const run=(who,p,config=flags)=>runner.transaction(who.tenantId,who.reviewerId,c=>workspace(c,who,config,p));
const send=(p,who=a,config)=>run(who,{objective,caseId,...p},config);
const store=who=>createPrismaStore(runner,who,objective,true);
const assessment=async(who,processId,score=3)=>{
 const d=draft("delivery-ref",processId);d.observations[0].score=score;
 return (await store(who).createDraft(randomUUID(),d)).id;
};
const save=(code,opts={})=>send({op:"product.save",code,expected:0,refs:[caseId+"-ref"],
 entries:[products[code].slice(1).map((v,i)=>code==="A06"&&[1,2].includes(i)?String(i):
  code==="A07"&&[1,2].includes(i)?["","10,32","19,34"][i]:"=texto "+v)],...opts});
const toggle=(ref,active)=>admin.query("UPDATE f1_assess_objective_evidence SET active=$2 WHERE evidence_ref=$1",[ref,active]);
test.after(async()=>{await runtime.end();await admin.end();});
test("eight Assess products, independent review, version, revocation, numeric XLSX and text cells",async()=>{
 await assert.rejects(()=>send({op:"open",actorId:"fake"}));
 await assert.rejects(()=>send({op:"open"},b));
 await assert.rejects(()=>save("A01",{refs:["prisma-e1"]}));
 await assert.rejects(()=>save("A06",{entries:[["a","20","10","x","x","x","x"]]}));
 const id=await assessment(a,caseId);
 const first=await save("A03",{assessment:id});
 const review={op:"product.review",code:"A03",expected:1,id:first.id,outcome:"approved",rationale:"Verificadas as evidências"};
 await assert.rejects(()=>send(review,reviewer),{status:409});
 await store(reviewer).validate(id,randomUUID(),{approvedNA:[],rationale:"Revisão independente de ensaio"});
 const expected={};
 for(const code of codes){
  const item=await save(code,code==="A03"?{expected:1,assessment:id}:{});
  expected[code]=item.revision;
  const command={...review,code,id:item.id,expected:item.revision};
  await assert.rejects(()=>send(command),{status:409});
  await send(command,reviewer);await assert.rejects(()=>send(command,reviewer),{status:409});
 }
 const all={op:"product.export",code:"all",expected};
 const file=await send(all),book=xlsx.read(file.bytes,{type:"array"});
 assert.deepEqual(book.SheetNames,codes);assert.ok(book.Sheets.A03["!ref"]);
 assert.ok(Object.values(book.Sheets.A07).some(cell=>cell.v===9.02));
 assert.ok(!Object.values(book.Sheets.A01).some(cell=>cell.f));
 await assert.rejects(()=>send(all,a,{...flags,reviewVersion:""}),{status:409});
 await toggle("delivery-ref",false);
 try{
  await assert.rejects(()=>send(all),{status:409});
  assert.equal((await send({op:"product.history",code:"A01"})).items[0].payload,null);
 }finally{await toggle("delivery-ref",true);}
 const race=await Promise.allSettled([save("A01",{expected:1}),save("A01",{expected:1})]);
 assert.equal(race.filter(r=>r.status==="fulfilled").length,1);
 await assert.rejects(()=>send(all),{status:409});
});
for(const mode of ["manual","automated"])test("independent consensus and subsequent reassessment / "+mode,async()=>{
 const processId=mode==="manual"?"delivery-manual":"delivery-auto";
 const first=await assessment(a,processId,0),second=await assessment(reviewer,processId,2);
 const pair={caseId:processId,first,second};
 const comparison=await send({...pair,op:"calibration.compare"});
 assert.equal(comparison.large,1);assert.equal(comparison.paired,12);
 const consensus={...pair,op:"calibration.save",sample:"Amostra sintética 1",mode,decisions:[],prior:null};
 await assert.rejects(()=>send(consensus));
 consensus.decisions=[{id:"P01",choice:"2",rationale:"Leitura conjunta da evidência",anchor:"Proposta de esclarecimento"}];
 const one=await send(consensus);
 await assert.rejects(()=>send({...consensus,prior:one.id}),{status:409});
 const repeat={...consensus,first:await assessment(a,processId,2),second:await assessment(reviewer,processId,2),prior:one.id,decisions:[]};
 await assert.rejects(()=>send({...repeat,sample:"Outra amostra"}),{status:409});
 await send(repeat);
 const {items}=await send({op:"calibration.history",caseId:processId});
 assert.equal(items[0].payload.pair.exact,12);assert.equal(items[1].payload.pair.exact,11);
 assert.equal(items[1].payload.pair.criteria[0].first,0);
});
test("library authorization, immutable versions, content integrity, audit, rollback",async()=>{
 const file={name:"teste.txt",mimeType:"text/plain",base64:"YWJj"};
 const create={op:"library.new",title:"Teste reservado",description:"",category:"processos",classification:"confidential",file};
 const list={op:"library.list",query:"reservado",offset:0};
 await assert.rejects(()=>run(reviewer,create));
 await assert.rejects(()=>run(a,{...create,file:{...file,base64:"AP8="}}));
 const {id}=await run(a,create);
 const read={op:"library.download",id,version:1};
 for(const user of [b,reviewer]){
  assert.equal((await run(user,list)).items.length,0);
  await assert.rejects(()=>run(user,read),{status:404});
  await runner.transaction(user.tenantId,user.reviewerId,async c=>{
   assert.equal((await c.query("SELECT * FROM evolve_library_content")).rows.length,0);
  });
 }
 const cite={...read,op:"library.cite",term:"abc"};
 await assert.rejects(()=>run(reviewer,cite),{status:404});
 const citation=await run(a,cite);
 assert.equal(citation.line,1);assert.equal(citation.excerpt,"abc");assert.match(citation.checksum,/^[0-9a-f]{64}$/);
 const add={op:"library.version",id,expected:1,file:{...file,base64:"ZGVm"}};
 await run(a,add);await assert.rejects(()=>run(a,add),{status:409});
 assert.equal((await run(a,read)).bytes.toString(),"abc");
 assert.equal((await run(a,{...read,version:2})).bytes.toString(),"def");
 assert.equal((await admin.query("SELECT * FROM evolve_library_audit WHERE document_id=$1",[id])).rows.length,5);
 await admin.query("UPDATE evolve_library_content SET content='xyz' WHERE storage_key IN (SELECT storage_key FROM evolve_library_versions WHERE document_id=$1 AND version=1)",[id]);
 await assert.rejects(()=>run(a,read),/integrity/);
 await assert.rejects(()=>runner.transaction(a.tenantId,a.reviewerId,async c=>{await workspace(c,a,flags,create);throw Error("rollback");}),/rollback/);
 assert.equal((await run(a,list)).items.length,1);
 const pdf={name:"a.pdf",mimeType:"application/pdf",base64:Buffer.from("%PDF-1.7\n%%EOF").toString("base64")};
 await assert.rejects(()=>decodeFile(pdf,async()=>false),{status:409});
});
test("Optimize traces five roles, drops invalid references and requires review",async()=>{
 const args={metric:"kpi-tests",scenario:4,assumption:"Reduzir fila em piloto",model:false};
 const result=await send({...args,op:"optimize.analyze"});
 assert.deepEqual(result.steps.map(x=>x.id),["AI-05","AI-06","AI-07","AI-08","AI-09"]);
 assert.equal(result.measurement,"new-test");assert.equal(result.reference,"old-test");
 const propose={...args,op:"optimize.propose",report:result.id};
 await toggle("delivery-prior",false);
 try{await assert.rejects(()=>send(propose),{status:409});}finally{await toggle("delivery-prior",true);}
 await assert.rejects(()=>send(propose),{status:409});
 const {opportunity}=await send({op:"handoff.list"});
 const details=Object.fromEntries(Object.keys(load(new URL("deliveries/contract.ts",lib)).handoffLabels).map(k=>[k,"Ensaio de "+k]));
 const handoff={op:"handoff.submit",action:"action-test",metric:"kpi-tests",opportunity:opportunity.id,position:0,delivery:"delivery-case-ref",details};
 await assert.rejects(()=>send({...handoff,position:1}),{status:409});
 await assert.rejects(()=>send({...handoff,delivery:"prisma-e1"}),{status:409});
 const receipt=await send(handoff);
 const review={op:"handoff.review",id:receipt.id,outcome:"approved",rationale:"Entrega e evidência verificadas."};
 await assert.rejects(()=>send(review),{status:409});
 await send(review,reviewer);
 assert.equal((await send({op:"handoff.list"})).metrics[0].linked,true);
 await assert.rejects(()=>send(handoff),{status:409});
 await send(propose);
 assert.equal((await admin.query("SELECT decision FROM evolve_optimizations WHERE id=$1",[result.id])).rows[0].decision,"proposed");
 await assert.rejects(()=>send(propose));
 const visible=(who,sql)=>runner.transaction(who.tenantId,who.reviewerId,async c=>{
  await c.query("SELECT set_config('app.objective_id',$1,true)",[objective]);
  return (await c.query(sql,[result.id])).rows.length;
 });
 const approve="UPDATE evolve_optimizations SET decision='approved' WHERE id=$1 RETURNING id";
 const inspect={op:"optimize.read",report:result.id};
 assert.deepEqual((await send(inspect,reviewer)).steps,result.steps);
 await assert.rejects(()=>visible(a,approve),/row-level security/);
 await toggle("delivery-prior",false);
 try{
  await assert.rejects(()=>send(inspect,reviewer),{status:404});
  assert.equal(await visible(reviewer,"SELECT id FROM evolve_optimizations WHERE id=$1"),0);
  assert.equal(await visible(reviewer,approve),0);
 }finally{await toggle("delivery-prior",true);}
 assert.equal(await visible(reviewer,approve),1);
 const only=(await admin.query("SELECT * FROM evolve_observations WHERE id='new-test'")).rows[0];
 const single=await advise([{...only,target:"5",direction:"decrease",unit:"dias",target_met:false}],null,null);
 assert.equal(single.strategy,"measure");assert.equal(single.steps.length,2);
 process.env.EVOLVE_OPTIMIZE_LOCAL_PORT="8100";process.env.EVOLVE_OPTIMIZE_LOCAL_MODEL="test";
 const reply=strategy=>async()=>Response.json({choices:[{finish_reason:"stop",message:{content:JSON.stringify({strategy})}}]});
 const state={met:false,history:false,improves:false,tested:false};
 assert.equal((await classify(state,["measure"],reply("measure"))).strategy,"measure");
 await assert.rejects(()=>classify(state,["measure"],reply("pilot")));
});
test("estimated, realized and independently verified benefits remain separate",async()=>{
 const {business,measurements}=await send({op:"benefit.list"});
 assert.equal(measurements.length,2);
 const claim={op:"benefit.record",observation:"new-test",event:"EV-001",actual:"18,25",business:business.id,position:0};
 const {id}=await send(claim);
 await assert.rejects(()=>send({...claim,event:"ev-001",observation:"old-test"}),{code:"23505"});
 await assert.rejects(()=>send({...claim,event:"EV-002"}),{code:"23505"});
 const validate={op:"benefit.validate",id,rationale:"Conferido com o registro de ensaio"};
 await assert.rejects(()=>send(validate),{status:403});
 await send(validate,reviewer);await assert.rejects(()=>send(validate,reviewer),{status:409});
 const {items}=await send({op:"benefit.list"});
 assert.equal(items[0].expected_cents,"1934");assert.equal(items[0].actual_cents,"1825");assert.equal(items[0].validated,true);
 await toggle("delivery-ref",false);
 try{assert.equal((await send({op:"benefit.list"})).items.length,0);}finally{await toggle("delivery-ref",true);}
});

const model=load(new URL("prisma/framework.ts",lib));
test("PRISMA · 24 rubricas, leituras independentes e cobertura com NA revisado",()=>{
 const dimensions=model.pillars.flatMap(p=>p.dimensions),criteria=dimensions.flatMap(d=>d.criteria);
 assert.equal(model.pillars.length,5);assert.equal(dimensions.length,12);
 assert.equal(criteria.length,24);assert.equal(new Set(criteria.map(c=>c.id)).size,24);
 assert.ok(criteria.every(c=>c.anchors.length===7&&c.anchors.every(Boolean)&&c.evidence));
 const pairs=model.management.flatMap(([x])=>model.operational.map(([y])=>model.position(x,y)));
 assert.equal(new Set(pairs).size,30);assert.ok(pairs.includes("A0 · B0"));
 for(const [x,y] of [["NE","B3"],["A4","NE"],["A6","B0"],["A1","B5"]])assert.equal(model.position(x,y),null);
 const rows=[{id:"PE01",value:0,required:true},{id:"PE02",value:"NA",required:true}];
 assert.deepEqual(model.coverage(rows),{scored:1,applicable:2,coverage:0.5,missing:["PE02"]});
 assert.equal(model.coverage(rows.map(r=>({...r,approvedNA:true}))).coverage,1);
});
test("A03 · fontes, perfis, revisão, RACI, planilha, isolamento e revogação",async()=>{
 const processId="delivery-browser",source=processId+"-ref",id=await assessment(a,processId);
 await store(reviewer).validate(id,randomUUID(),{approvedNA:[],rationale:"Revisão independente do ensaio"});
 const blank={level:"NE",source:"",reason:""};
 const criteria=model.complements.map(c=>({id:c.id,value:"NE",reason:"",source:"",required:false}));
 Object.assign(criteria[0],{value:0,source,reason:"Ausência comprovada no ensaio",required:true});
 Object.assign(criteria[1],{value:"NA",reason:"Atividade fora do recorte",required:true});
 const profile={version:model.PROFILE_VERSION,universe:"Solicitações",sample:"Um turno",minimum:9,criteria,
  a:{level:"A5",source,reason:"Ganho medido e incorporado"},b:{level:"B0",source,reason:"Trabalho manual observado"},target:null};
 const raci=[{activity:"Conferir entrega",r:["Equipe"],a:"Gerência",c:[],i:["Solicitante"],source}];
 const item={caseId:processId,refs:[source],assessment:id,profile,raci};
 const read={op:"profile.read",caseId:processId,assessment:id};
 assert.equal((await send(read)).reading,null);
 const invalid=[{a:{...profile.a,level:"A6"}},{a:{...profile.a,level:"A0",source:""}},{b:{...profile.b,level:"B4"}},
  {target:{level:"B3",risk:"Exceção",value:"Agilidade",mandate:""}},
  {criteria:[{...criteria[0],source:""},...criteria.slice(1)]},
  {criteria:[{...criteria[0],measure:{numerator:1,denominator:0,unit:"casos"}},...criteria.slice(1)]},
  {criteria:[criteria[1],...criteria.slice(1)]}];
 for(const patch of invalid)await assert.rejects(()=>save("A03",{...item,profile:{...profile,...patch}}));
 for(const patch of [{r:[]},{a:"A, B"},{source:caseId+"-ref"}])
  await assert.rejects(()=>save("A03",{...item,raci:[{...raci[0],...patch}]}));
 const review={op:"product.review",caseId:processId,code:"A03",outcome:"approved",rationale:"Amostra revisada",approvedNA:[criteria[1].id]};
 const first=await save("A03",{...item,profile:{...profile,b:blank,minimum:15}});
 assert.equal((await send(read)).reading.profile.b.level,"NE");
 await assert.rejects(()=>send({...review,expected:1,id:first.id},reviewer),{status:409});
 const result=await save("A03",{...item,expected:1});
 const command={...review,expected:2,id:result.id};
 await assert.rejects(()=>send({...command,approvedNA:[]},reviewer),{status:409});
 await assert.rejects(()=>send(command),{status:409});
 await send(command,reviewer);
 await assert.rejects(()=>send(read,b));
 const saved=(await send(read)).reading;
 assert.equal(saved.reviewed,true);assert.deepEqual(saved.raci,raci);
 assert.equal((await send({...read,caseId})).reading,null);
 const file={caseId:processId,op:"product.export",code:"A03",expected:{A03:2}};
 const sheet=xlsx.read((await send(file)).bytes,{type:"array"}).Sheets.A03;
 const cells=Object.values(sheet).map(c=>c.v);
 for(const token of ["A5 · B0","Matriz RACI","Conferir entrega","PE01","Pessoas e controles","IA03"])assert.ok(cells.includes(token),token);
 const plan=await save("A06",{caseId:processId,refs:[source],raci});
 const list={caseId:processId,op:"handoff.list"};
 assert.equal((await send(list)).responsibilities,null);
 await send({...review,code:"A06",expected:1,id:plan.id,approvedNA:[]},reviewer);
 assert.deepEqual((await send(list)).responsibilities,{revision:1,rows:raci});
 await toggle("delivery-ref",false);
 try{
  await assert.rejects(()=>send(read),{status:409});
  await assert.rejects(()=>send(file),{status:409});
  assert.equal((await send(list)).responsibilities,null);
  assert.equal((await send({caseId:processId,op:"product.history",code:"A03"})).items[0].payload,null);
 }finally{await toggle("delivery-ref",true);}
});
