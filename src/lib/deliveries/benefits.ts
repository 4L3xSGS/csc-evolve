import type {PgTransactionClient} from "../assess-review-postgres";
import type {Version} from "./products";
import {check,fields,str,uuid,cents,type Body} from "./contract";

// One accounting event and one observed result per claim. No sum across expected and realized amounts.
export async function benefits(c:PgTransactionClient,scope:string[],actor:string,p:Body,latest:Version|undefined,
 audit:(id:string,event:string,info:object)=>Promise<void>){
 const [tenant,objective]=scope;
 const keys=(extra="")=>fields(p,"op objective caseId "+extra);
 const canValidate=(await c.query("SELECT 1 FROM public.evolve_benefit_reviewers WHERE tenant_id=$1 AND objective_id=$2 AND actor_id=$3",
  [tenant,objective,actor])).rows.length===1;
 const measurements=(await c.query<{observation_id:string;source_ref:string;metric_id:string;value:string;unit:string;measured_at:Date}>(
  `SELECT m.observation_id,m.source_ref,m.metric_id,m.value,m.unit,m.measured_at FROM public.evolve_active_measurements m
   JOIN public.evolve_current_handoffs h USING(tenant_id,objective_id,case_id,metric_id)
   WHERE m.tenant_id=$1 AND m.objective_id=$2 AND m.case_id=$3 AND m.measured_at<=now()
   ORDER BY m.measured_at DESC,m.observation_id LIMIT 200`,scope)).rows;
 if(p.op==="benefit.list"){
  keys();
  const items=(await c.query(`SELECT id,event_key,expected_cents,actual_cents,observation_id,scenario,rationale,
    validator IS NOT NULL AS validated,author=$4 AS own FROM public.evolve_benefits
    WHERE tenant_id=$1 AND objective_id=$2 AND case_id=$3 ORDER BY created_at DESC LIMIT 100`,[...scope,actor])).rows;
  return {canValidate,items,measurements,business:latest?{id:latest.id,scenarios:latest.payload.entries.map(r=>({name:r[0],expected:cents(r[2])}))}:null};
 }
 if(p.op==="benefit.record"){
  keys("observation event actual business position");
  const event=str(p.event,100).toUpperCase(),actual=str(p.actual,16);
  check(/^[A-Z0-9._/-]+$/.test(event)&&/^-?\d{1,11}([.,]\d{1,2})?$/.test(actual),"Confira o identificador contábil e o valor em reais.");
  const observation=measurements.find(x=>x.observation_id===p.observation);
  check(observation&&latest&&latest.id===p.business&&typeof p.position==="number"&&Number.isSafeInteger(p.position),"Confira a medição e a versão aprovada de A07.",409);
  const row=latest.payload.entries[p.position];check(row);
  const {rows}=await c.query<{id:string}>(`INSERT INTO public.evolve_benefits
   (tenant_id,objective_id,case_id,observation_id,business_id,scenario,event_key,expected_cents,actual_cents,author)
   VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,[...scope,observation.observation_id,latest.id,row[0],event,cents(row[2]),cents(actual),actor]);
  await audit(rows[0].id,"benefit.recorded",{observation:observation.observation_id,business:latest.id});return {id:rows[0].id};
 }
 check(p.op==="benefit.validate");keys("id rationale");check(canValidate,"Validação restrita à função financeira.",403);
 const id=uuid(p.id),rationale=str(p.rationale,1000);
 const {rows}=await c.query(`UPDATE public.evolve_benefits SET validator=$4,rationale=$5,validated_at=clock_timestamp()
   WHERE tenant_id=$1 AND objective_id=$2 AND case_id=$3 AND author<>$4 AND validator IS NULL AND id=$6 RETURNING id`,[...scope,actor,rationale,id]);
 check(rows.length===1,"Registro indisponível ou sem independência para validar.",409);
 await audit(id,"benefit.validated",{});return {id};
}
