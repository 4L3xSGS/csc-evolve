import type {PgTransactionClient} from "../assess-review-postgres";
import {check,fields,str,uuid,type Body} from "./contract";
import type {Packet,Version} from "./products";
import {handoffLabels} from "./contract";
export type Handoff={action:string;metric:string;actionVersion:number;opportunity:string;position:number;description:string;
 owner:string;baseline:string;unit:string;target:string;direction:string;delivery:string;refs:Packet["refs"];details:Record<keyof typeof handoffLabels,string>};
type Row={id:string;revision:number;payload:Handoff;author:string;outcome:string|null;rationale:string|null};
type Action={id:string;description:string;owner_id:string;version:number;status:string};
type Metric={id:string;name:string;unit:string;baseline:string;target:string;direction:string;linked:boolean};
export async function handoff(c:PgTransactionClient,scope:string[],actor:string,p:Body,approved:Version|undefined,sources:Packet["refs"],
 record:(stream:string,revision:number,payload:object)=>Promise<{id:string;revision:number}>,audit:(id:string,event:string,info:object)=>Promise<void>){
 const [t,o]=scope;
 const keys=(extra="")=>fields(p,"op objective caseId "+extra);
 const verified=(refs:Packet["refs"])=>refs.length>0&&refs.every(x=>sources.some(y=>x.id===y.id&&x.ref===y.ref));
 const opportunity=approved?.outcome==="approved"&&verified(approved.payload.refs)?approved:null;
 const {rows:actions}=await c.query<Action>(`SELECT a.id,a.description,a.owner_id,a.version,a.status FROM public.evolve_actions a
  JOIN public.evolve_cases b ON b.tenant_id=a.tenant_id AND b.objective_id=a.objective_id AND b.id=a.case_id
  WHERE a.tenant_id=$1 AND a.objective_id=$2 AND a.case_id=$3 AND b.status='approved'
   AND a.status IN ('draft','approved','in_progress','completed') ORDER BY a.id LIMIT 250`,scope);
 const {rows:metrics}=await c.query<Metric>(`SELECT m.id,m.name,m.unit,m.baseline,m.target,m.direction,h.metric_id IS NOT NULL AS linked
  FROM public.evolve_metrics m LEFT JOIN public.evolve_metric_acceptances h ON h.tenant_id=m.tenant_id AND h.objective_id=m.objective_id AND h.case_id=m.case_id AND h.metric_id=m.id
  WHERE m.tenant_id=$1 AND m.objective_id=$2 AND m.case_id=$3 AND m.baseline IS NOT NULL ORDER BY m.id LIMIT 250`,scope);
 const {rows}=await c.query<Row>(`SELECT d.id,d.revision,d.author,d.payload,r.outcome,r.rationale FROM public.evolve_deliveries d
  LEFT JOIN public.evolve_delivery_reviews r USING(tenant_id,objective_id,id) WHERE d.tenant_id=$1 AND d.objective_id=$2 AND d.case_id=$3
   AND d.stream='handoff' ORDER BY d.revision DESC LIMIT 100`,scope);
 if(p.op==="handoff.list"){
  keys();return {actions,metrics,opportunity:opportunity?{id:opportunity.id,entries:opportunity.payload.entries}:null,
   items:rows.map(r=>({id:r.id,own:r.author===actor,outcome:r.outcome,revision:r.revision,
    rationale:verified(r.payload.refs)?r.rationale:null,payload:verified(r.payload.refs)?r.payload:null}))};
 }
 if(p.op==="handoff.submit"){
  keys("opportunity position action metric delivery details");
  const action=actions.find(x=>x.id===p.action),metric=metrics.find(x=>x.id===p.metric),proof=sources.find(x=>x.id===p.delivery);
  check(opportunity&&opportunity.id===p.opportunity&&typeof p.position==="number"&&Number.isSafeInteger(p.position)&&
   opportunity.payload.entries[p.position],"Selecione uma oportunidade aprovada da versão atual de A05.",409);
  check(action&&metric&&!metric.linked&&proof,"Confira iniciativa, evidência da entrega e indicador com linha de base.",409);
  fields(p.details,Object.keys(handoffLabels).join(" "));const input=p.details;
  const details=Object.fromEntries(Object.keys(handoffLabels).map(k=>[k,str(input[k],1000)])) as Handoff["details"];
  const latest=rows.find(x=>x.payload.metric===metric.id);
  check(!latest||latest.outcome||latest.payload.opportunity!==opportunity.id||!verified(latest.payload.refs),
   "Já existe uma entrega pendente para este indicador.",409);
  return record("handoff",(rows[0]?.revision??0)+1,{action:action.id,actionVersion:action.version,metric:metric.id,
   opportunity:opportunity.id,position:p.position,description:action.description,owner:action.owner_id,baseline:metric.baseline,
   unit:metric.unit,target:metric.target,direction:metric.direction,delivery:proof.id,refs:[...opportunity.payload.refs,proof],details,
   intervention:opportunity.payload.entries[p.position][1]} satisfies Handoff&{intervention:string});
 }
 check(p.op==="handoff.review");keys("id outcome rationale");
 const id=uuid(p.id),row=rows.find(r=>r.id===id),outcome=str(p.outcome),rationale=str(p.rationale,1500);
 check(row&&row.author!==actor&&!row.outcome&&verified(row.payload.refs)&&["approved","returned","rejected"].includes(outcome),
  "Entrega indisponível ou sem revisão independente.",409);
 const h=row.payload;
 await c.query(`INSERT INTO public.evolve_delivery_reviews(tenant_id,objective_id,id,author,outcome,rationale) VALUES($1,$2,$3,$4,$5,$6)`,[t,o,id,actor,outcome,rationale]);
 if(outcome==="approved"){
  const action=actions.find(x=>x.id===h.action),metric=metrics.find(x=>x.id===h.metric);
  check(opportunity?.id===h.opportunity&&action&&metric&&!metric.linked&&action.owner_id===h.owner&&action.description===h.description&&
    metric.baseline===h.baseline&&metric.target===h.target&&metric.direction===h.direction&&metric.unit===h.unit,
    "Origem alterada. Solicite nova entrega.",409);
  if(action.status!=="completed"){
   const result=await c.query(`UPDATE public.evolve_actions SET status='completed',version=version+1
    WHERE tenant_id=$1 AND objective_id=$2 AND case_id=$3 AND id=$4 AND version=$5 AND status IN ('draft','approved','in_progress') RETURNING id`,
    [...scope,h.action,h.actionVersion]);
   check(result.rows.length,"Iniciativa alterada. Reabra a consulta.",409);
  }
  await c.query(`INSERT INTO public.evolve_metric_acceptances(tenant_id,objective_id,case_id,metric_id,action_id,delivery_id,accepted_by)
    VALUES($1,$2,$3,$4,$5,$6,$7)`,[...scope,h.metric,h.action,id,actor]);
 }
 await audit(id,"handoff."+outcome,{metric:h.metric,action:h.action,opportunity:h.opportunity});return {id,outcome};
}
