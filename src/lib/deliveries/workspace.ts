import {supplemental} from "./profile-input";
import {coverage,PROFILE_VERSION} from "../prisma/framework";
import {benefits} from "./benefits";
import {handoff} from "./handoff";
import {isDeepStrictEqual} from "node:util";
import type {PgTransactionClient,PgTransactionRunner} from "../assess-review-postgres";
import {createPrismaStore} from "../prisma/radar-postgres";
import {CALCULATION_VERSION} from "../prisma/catalog";
import {library} from "../library/private-workspace";
import {check,codes,fields,lines,str,uuid,type Product,type Body} from "./contract";
import {workbook,type Version,type Packet} from "./products";
import {advise,type Measurement} from "./optimize";

type Actor={tenantId:string;reviewerId:string};
type Flags={library:boolean;radar:boolean;reviewVersion:string|undefined;optimize:boolean;model:boolean};
type Pair=Awaited<ReturnType<ReturnType<typeof createPrismaStore>["calibration"]>>;
type Round={pair:Pair;mode:"manual"|"automated";sample:string;decisions:ReturnType<typeof decisions>;prior:string|null};
const disputes=(pair:Pair)=>pair.criteria.filter(c=>c.first!==c.second||c.differentSources);
function decisions(pair:Pair,input:unknown){
 const pending=disputes(pair);
 check(Array.isArray(input)&&input.length===pending.length,"Registre a decisão para cada divergência.");
 return pending.map(c=>{
  const d=input.find(row=>row?.id===c.id);
  fields(d,"id choice rationale anchor");
  const choice=str(d.choice);
  check(["ne","na","pending","contradictory","0","1","2","3","4","5","6"].includes(choice));
  check(!/^\d$/.test(choice)||c.distance!==null||typeof c.first==="number"||typeof c.second==="number","Sem evidência para consenso numérico.");
  return {id:c.id,choice,rationale:str(d.rationale,1000),anchor:str(d.anchor,1000)};
 });
}
const sameContext=(a:Pair,b:Pair)=>a.scope===b.scope&&a.periodStart===b.periodStart&&a.periodEnd===b.periodEnd&&
 a.processId===b.processId&&a.calculationVersion===b.calculationVersion&&a.modelVersion===b.modelVersion;
export async function workspace(client:PgTransactionClient,actor:Actor,flags:Flags,input:unknown){
 check(input&&typeof input==="object"&&!Array.isArray(input));
 const p=input as Body,op=str(p.op),{tenantId:t,reviewerId:a}=actor;
 if(op.startsWith("library.")){
  check(flags.library,"Biblioteca indisponível.",404);return library(client,t,a,p);
 }
 const objective=str(p.objective),caseId=str(p.caseId),scope=[t,objective,caseId];
 const keys=(extra="")=>fields(p,"op objective caseId "+extra);
 const access=await client.query("SELECT 1 FROM public.f1_assess_objective_reviewers WHERE tenant_id=$1 AND objective_id=$2 AND reviewer_id=$3 AND active",[t,objective,a]);
 check(access.rows.length===1,"Objetivo indisponível.",403);
 await client.query("SELECT set_config('app.objective_id',$1,true)",[objective]);
 const currentCase=(await client.query<{title:string}>("SELECT title FROM public.evolve_cases WHERE tenant_id=$1 AND objective_id=$2 AND id=$3 AND phase='assess'",scope)).rows[0];
 check(currentCase,"Caso de Assess indisponível.",404);
 const scoped:PgTransactionRunner={transaction:async(tenant,actorId,work)=>{
  check(tenant===t&&actorId===a,"Acesso negado.",403);return work(client);
 }};
 const radar=createPrismaStore(scoped,actor,objective,flags.reviewVersion===CALCULATION_VERSION);
 const lock=()=>client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[JSON.stringify(scope)]);
 const audit=async(id:string,event:string,extra:object={})=>{
  await client.query(`INSERT INTO public.evolve_audit(tenant_id,objective_id,entity_id,actor_id,event_type,payload)
    VALUES($1,$2,$3,$4,$5,$6::jsonb)`,[t,objective,id,a,"delivery."+event,JSON.stringify({caseId,...extra})]);
 };
 const record=async(stream:string,revision:number,payload:object)=>{
  const {rows}=await client.query<{id:string}>(`INSERT INTO public.evolve_deliveries(tenant_id,objective_id,case_id,stream,revision,author,payload)
    VALUES($1,$2,$3,$4,$5,$6,$7::jsonb) RETURNING id`,[...scope,stream,revision,a,JSON.stringify(payload)]);
  const {id}=rows[0];await audit(id,"recorded",{stream,revision});return {id,revision};
 };
 const versions=async(code:Product,limit=1)=>(await client.query<Version>(`SELECT d.id,d.author,d.revision,d.payload,d.recorded_at,
  r.author AS reviewer,r.outcome,r.rationale,r.reviewed_at FROM public.evolve_deliveries d
  LEFT JOIN public.evolve_delivery_reviews r USING(tenant_id,objective_id,id)
  WHERE d.tenant_id=$1 AND d.objective_id=$2 AND d.case_id=$3 AND d.stream=$4 ORDER BY d.revision DESC LIMIT $5`,[...scope,code,limit])).rows;
 const sources=async()=>(await client.query<{id:string;ref:string}>(`SELECT e.id,e.source_ref AS ref FROM public.evolve_evidence e
  JOIN public.f1_assess_objective_evidence f ON f.tenant_id=e.tenant_id AND f.objective_id=e.objective_id AND f.evidence_ref=e.source_ref AND f.active
  WHERE e.tenant_id=$1 AND e.objective_id=$2 AND e.case_id=$3 ORDER BY e.source_ref,e.id`,scope)).rows;
 const active=async(packet:Packet,available:Packet["refs"])=>{
  if(!packet.refs.length||packet.refs.some(x=>!available.some(y=>x.id===y.id&&x.ref===y.ref)))return false;
  if(packet.profile&&packet.profile.version!==PROFILE_VERSION)return false;
  if(packet.code!=="A03")return true;
  if(!flags.radar||!packet.radar)return false;
  const fresh=await radar.radar(packet.radar.assessmentId);
  return fresh.processId===caseId&&isDeepStrictEqual(fresh,packet.radar);
 };
 if(op==="profile.read"){
  keys("assessment");
  check(flags.radar,"Radar indisponível.",404);
  const id=uuid(p.assessment);
  const {rows}=await client.query<Version>(`SELECT d.id,d.author,d.revision,d.payload,d.recorded_at,r.outcome
    FROM public.evolve_deliveries d LEFT JOIN public.evolve_delivery_reviews r USING(tenant_id,objective_id,id)
    WHERE d.tenant_id=$1 AND d.objective_id=$2 AND d.case_id=$3 AND d.stream='A03'
      AND d.payload->'radar'->>'assessmentId'=$4 ORDER BY d.revision DESC LIMIT 1`,[...scope,id]);
  const v=rows[0];
  if(!v||!v.payload.profile||v.outcome==="returned"||v.outcome==="rejected")return {reading:null};
  check(await active(v.payload,await sources()),"Fontes, metas ou revisão alteradas. Atualize o A03.",409);
  await audit(v.id,"profile.read",{assessment:id,revision:v.revision});
  return {reading:{revision:v.revision,profile:v.payload.profile,raci:v.payload.raci??[],reviewed:v.outcome==="approved"}};
 }
 if(op==="open"){
  keys();
  const {rows}=await client.query(`SELECT DISTINCT ON (stream) stream,revision FROM public.evolve_deliveries
    WHERE tenant_id=$1 AND objective_id=$2 AND case_id=$3 ORDER BY stream,revision DESC`,scope);
  return {title:currentCase.title,sources:await sources(),streams:rows,history:flags.radar?(await radar.history(caseId)).items:[]};
 }
 if(op.startsWith("benefit.")){
  check(flags.optimize,"Monitor indisponível.",404);await lock();
  const latest=(await versions("A07"))[0];
  const plan=latest?.outcome==="approved"&&await active(latest.payload,await sources())?latest:undefined;
  return benefits(client,scope,a,p,plan,audit);
 }
 if(op.startsWith("handoff.")){
  check(flags.optimize,"Fluxo de Monitor indisponível.",404);
  await lock();
  const available=await sources();
  const result=await handoff(client,scope,a,p,(await versions("A05"))[0],available,record,audit);
  if(op!=="handoff.list")return result;
  const plan=(await versions("A06"))[0];
  const responsibilities=plan?.outcome==="approved"&&plan.payload.raci&&await active(plan.payload,available)
    ?{revision:plan.revision,rows:plan.payload.raci}:null;
  return {...result,responsibilities};
 }
 if(op.startsWith("product.")){
  keys("code expected entries refs assessment id rationale outcome profile raci approvedNA");
  if(op==="product.export"){
   keys("code expected");await lock();const available=await sources(),pack:Version[]=[];
   const requested=p.code==="all"?codes:[str(p.code) as Product];fields(p.expected,codes.join(" "));
   for(const code of requested){
    check(codes.includes(code));const v=(await versions(code))[0];
    check(v&&v.revision===p.expected[code]&&v.outcome==="approved"&&await active(v.payload,available)&&
      (code!=="A03"||v.payload.radar?.status==="validated"),code+" requer versão aprovada e evidências vigentes.",409);
    pack.push(v);await audit(v.id,"exported",{code,revision:v.revision});
   }
   return workbook(objective,caseId,pack);
  }
  const code=str(p.code) as Product;check(codes.includes(code));
  if(op==="product.history"){
   keys("code");const available=await sources(),items=[];
   for(const v of await versions(code,15)){
    const ok=await active(v.payload,available);
    items.push({id:v.id,revision:v.revision,date:v.recorded_at,outcome:v.outcome,own:v.author===a,
     rationale:ok?v.rationale:null,payload:ok?v.payload:null});
   }
   return {items};
  }
  await lock();const last=(await versions(code))[0],available=await sources();
  check((last?.revision??0)===p.expected,"Versão alterada. Reabra o histórico.",409);
  if(op==="product.save"){
   keys("code expected entries refs assessment profile raci");const entries=lines(code,p.entries);
   check(Array.isArray(p.refs)&&p.refs.length>0&&p.refs.length<=100&&new Set(p.refs).size===p.refs.length,"Selecione as evidências.");
   const refs=p.refs.map(id=>{
    const source=available.find(s=>s.id===id);check(source,"Fonte indisponível.",409);return source;
   });
   let snapshot=null;
   if(code==="A03"){
    check(flags.radar,"Radar indisponível.",409);
    snapshot=await radar.radar(uuid(p.assessment));check(snapshot.processId===caseId,"Avaliação incompatível.",409);
    check(Object.values(snapshot.evidenceByCriterion).flat().every(ref=>refs.some(s=>s.ref===ref)),"Inclua as fontes da avaliação.",409);
   }else check(!p.assessment);
   const supplement=supplemental(code,{profile:p.profile,raci:p.raci},refs);
   return record(code,(last?.revision??0)+1,{code,entries,refs,radar:snapshot,...supplement});
  }
  check(op==="product.review");keys("code expected id outcome rationale approvedNA");
  check(last&&last.id===p.id&&!last.outcome&&last.author!==a,"É necessária uma versão pendente de outro autor.",409);
  const outcome=str(p.outcome),rationale=str(p.rationale,1500);
  check(["approved","returned","rejected"].includes(outcome));
  check(await active(last.payload,available),"Fonte ou avaliação alterada. Crie outra versão.",409);
  if(code==="A03"&&outcome==="approved")check(last.payload.radar?.status==="validated","A03 exige PRISMA validado.",409);
  const profile=last.payload.profile;
  if(profile&&outcome==="approved"){
   const na=profile.criteria.filter(x=>x.value==="NA").map(x=>x.id).sort();
   const approved=p.approvedNA??[];
   check(Array.isArray(approved)&&isDeepStrictEqual([...approved].sort(),na),"Confira explicitamente cada NA do perfil.",409);
   const result=coverage(profile.criteria.map(x=>({...x,approvedNA:true})));
   check(!result.missing.length,"Resolva os critérios obrigatórios sem evidência antes da aprovação.",409);
   check(profile.minimum===null||(result.coverage!==null&&result.scored*100>=profile.minimum*result.applicable),
     "Cobertura complementar abaixo da meta declarada ou sem critérios aplicáveis.",409);
   await audit(last.id,"profile.reviewed",{approvedNA:na,profileVersion:profile.version});
  }
  await client.query(`INSERT INTO public.evolve_delivery_reviews(tenant_id,objective_id,id,author,outcome,rationale)
   VALUES($1,$2,$3,$4,$5,$6)`,[t,objective,last.id,a,outcome,rationale]);await audit(last.id,outcome,{code});return {outcome};
 }
 if(op.startsWith("calibration.")){
  check(flags.radar,"Radar indisponível.",404);
  const compare=async(first:string,second:string)=>{
   const pair=await radar.calibration(first,second);check(pair.processId===caseId,"Caso incompatível.",409);return pair;
  };
  if(op==="calibration.compare"){
   keys("first second");return compare(uuid(p.first),uuid(p.second));
  }
  if(op==="calibration.save")await lock();
  const rounds=(await client.query<{id:string;payload:Round;revision:number;recorded_at:Date}>(`SELECT id,payload,revision,recorded_at
   FROM public.evolve_deliveries WHERE tenant_id=$1 AND objective_id=$2 AND case_id=$3 AND stream='calibration' ORDER BY revision DESC LIMIT 20`,scope)).rows;
  if(op==="calibration.history"){
   keys();const items=[];
   for(const row of rounds){
    const {first,second}=row.payload.pair;
    try{
     const verified=await compare(first,second);
     check(isDeepStrictEqual(verified,row.payload.pair),"Bases divergentes.",409);
     items.push(row);
    }catch(error){
     if(!(error instanceof Error&&"status" in error&&error.status===409))throw error;
     items.push({id:row.id,revision:row.revision,payload:null});
    }
   }
   return {items};
  }
  check(op==="calibration.save");keys("first second mode sample decisions prior");
  const pair=await compare(uuid(p.first),uuid(p.second)),last=rounds[0];
  check(pair.paired>0,"Inclua ao menos um critério com evidência nas duas avaliações.");
  check(p.mode==="manual"||p.mode==="automated");
  const sample=str(p.sample,1000);
  check((last?.id??null)===p.prior,"Confira a rodada anterior.",409);
  if(last){
   check(sameContext(pair,last.payload.pair)&&last.payload.mode===p.mode&&last.payload.sample===sample,"Repita o mesmo caso, período, amostra e recorte.",409);
   const prior=await compare(last.payload.pair.first,last.payload.pair.second);
   check(isDeepStrictEqual(prior,last.payload.pair),"Fontes anteriores divergentes.",409);
   const fresh=await client.query(`SELECT 1 FROM public.prisma_radar_assessments WHERE tenant_id=$1 AND objective_id=$2 AND case_id=$3
    AND id=ANY($4::uuid[]) AND created_at>(SELECT recorded_at FROM public.evolve_deliveries WHERE tenant_id=$1 AND objective_id=$2 AND id=$5)`,
    [...scope,[pair.first,pair.second],last.id]);
   check(fresh.rows.length===2,"Use duas novas avaliações feitas após o consenso.",409);
  }
  return record("calibration",(last?.revision??0)+1,{pair,mode:p.mode,sample,prior:p.prior,decisions:decisions(pair,p.decisions)});
 }
 check(flags.optimize,"Optimize indisponível.",404);
 if(op==="optimize.read"){
  keys("report");const id=uuid(p.report);
  const {rows}=await client.query<{payload:Awaited<ReturnType<typeof advise>>;decision:string}>(`SELECT d.payload,o.decision
   FROM public.evolve_deliveries d JOIN public.evolve_optimizations o ON o.tenant_id=d.tenant_id
    AND o.objective_id=d.objective_id AND o.case_id=d.case_id AND o.report_id=d.id
   WHERE d.tenant_id=$1 AND d.objective_id=$2 AND d.case_id=$3 AND d.stream='optimize' AND d.id=$4`,[...scope,id]);
  check(rows.length,"Parecer ou fontes indisponíveis.",404);
  await audit(id,"optimization.read");return {...rows[0].payload,id,decision:rows[0].decision};
 }
 if(op==="optimize.list"){
  keys();const {rows}=await client.query(`SELECT DISTINCT metric_id,name,unit FROM public.evolve_active_measurements
    WHERE tenant_id=$1 AND objective_id=$2 AND case_id=$3 ORDER BY name,metric_id LIMIT 200`,scope);return {items:rows};
 }
 check(op==="optimize.analyze"||op==="optimize.propose");keys("metric scenario assumption model report");
 const metric=str(p.metric);
 const getSeries=async()=>(await client.query<Measurement>(`SELECT * FROM public.evolve_active_measurements
  WHERE tenant_id=$1 AND objective_id=$2 AND case_id=$3 AND metric_id=$4 ORDER BY measured_at DESC,observation_id DESC LIMIT 24`,[...scope,metric])).rows;
 const series=await getSeries();
 check(!p.model||flags.model,"Modelo local indisponível.",409);
 const result=await advise(series,p.scenario,p.assumption,p.model===true&&op==="optimize.analyze");
 await lock();
 check(isDeepStrictEqual(series,await getSeries()),"A série mudou. Refaça a análise.",409);
 const latest=(await client.query<{revision:number;id:string;payload:typeof result}>(`SELECT revision,id,payload FROM public.evolve_deliveries
  WHERE tenant_id=$1 AND objective_id=$2 AND case_id=$3 AND stream='optimize' ORDER BY revision DESC LIMIT 1`,scope)).rows[0];
 if(op==="optimize.analyze")return {...await record("optimize",(latest?.revision??0)+1,result),...result};
 check(latest&&latest.id===uuid(p.report)&&latest.payload.metric===metric&&
  isDeepStrictEqual(result.sources,latest.payload.sources)&&result.scenario===latest.payload.scenario&&result.assumption===latest.payload.assumption,
  "Parecer substituído ou fontes alteradas. Refaça a análise.",409);
 check(result.reference,"Colete outra medição antes de propor.",409);
 const receipt=(await client.query("SELECT 1 FROM public.evolve_current_handoffs WHERE tenant_id=$1 AND objective_id=$2 AND case_id=$3 AND metric_id=$4",[...scope,metric])).rows;
 check(receipt.length===1,"Vincule a iniciativa e obtenha o aceite da entrega antes de propor.",409);
 const rationale="Parecer "+latest.id+" · "+latest.payload.steps.at(-1)!.result;
 await client.query(`INSERT INTO public.evolve_optimizations(id,tenant_id,objective_id,case_id,observation_id,rationale,decision,created_by,report_id)
   VALUES($1,$2,$3,$4,$5,$6,'proposed',$7,$8)`,[latest.id,...scope,result.measurement,rationale,a,latest.id]);
 await audit(latest.id,"optimization.proposed",{metric,observation:result.measurement});return {id:latest.id};
}
