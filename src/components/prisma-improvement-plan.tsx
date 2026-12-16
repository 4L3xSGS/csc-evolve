"use client";

import {useEffect,useRef,useState,type FormEvent} from "react";
import {fronts,type PlanInput,type PlanItem} from "@/lib/prisma/improvement-contract";
import type {PlanContext} from "@/lib/prisma/improvement-xlsx";
type View={context:PlanContext;items:PlanItem[];sources:{criterionId:string;evidenceRef:string}[]};
const control="mt-1 block w-full rounded-lg border border-slate-500/60 bg-white p-2 text-sm text-slate-900 dark:bg-slate-800 dark:text-slate-100";
const card="min-w-0 space-y-3 rounded-2xl border border-slate-500/30 bg-slate-100 p-4 text-slate-900 dark:bg-slate-900 dark:text-slate-100";
const button="rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50";
const statuses={not_requested:"Não encaminhada",ready:"Parecer disponível",awaiting_report:"Aguardando parecer",stale:"Vínculo indisponível"};
const errors:Record<string,string>={
 calibration_required:"O plano depende do aceite metodológico.",
 validated_assessment_required:"A avaliação precisa estar homologada e sustentada por evidências ativas.",
 criterion_evidence_mismatch:"A evidência selecionada não pertence ao critério e ao caso avaliados.",
 ai02_scope_or_step_mismatch:"Confirme a versão aprovada, a etapa e a fonte principal da proposta NextDrop.",
 ai02_handoff_not_eligible:"O vínculo não está apto a gerar um novo parecer. Atualize o plano.",
 plan_evidence_no_longer_available:"Uma evidência vinculada ao plano não está mais ativa.",
};

export function PrismaImprovementPlan({objectiveId,assessmentId}:{objectiveId:string;assessmentId:string}){
 const base=`/api/prisma/assessments/${encodeURIComponent(assessmentId)}/improvements`, qs=`?objectiveId=${encodeURIComponent(objectiveId)}`;
 const [view,setView]=useState<View|null>(null),[status,setStatus]=useState("Carregando plano…"),[busy,setBusy]=useState(false);
 const [front,setFront]=useState<keyof typeof fronts>("processos"),[link,setLink]=useState(false);
 const pending=useRef<{key:string;payload:string}|null>(null);
 async function requireOk(response:Response){
  if(response.ok)return response;
  const result=await response.json().catch(()=>({}));
  throw new Error(errors[result.error]??(response.status===403?"Acesso não autorizado.":"Não foi possível concluir. Confira o acesso, o parecer e os dados informados."));
 }
 useEffect(()=>{
  const ctrl=new AbortController();
  void fetch(base+qs,{signal:ctrl.signal}).then(requireOk).then(r=>r.json()).then(v=>{setView(v);setStatus("");})
   .catch(e=>{if(!ctrl.signal.aborted){setView(null);setStatus(e.message);}});
  return ()=>ctrl.abort();
 },[base,qs]);
 async function reload(){
  const r=await requireOk(await fetch(base+qs));
  setView(await r.json());
 }
 async function run(action:()=>Promise<void>){
  setBusy(true);setStatus("");
  try{await action();}catch(e){setStatus(e instanceof Error?e.message:"Falha.");}finally{setBusy(false);}
 }
 function save(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form), selected=view?.sources[Number(data.get("source"))];
  if(!selected){setStatus("Selecione uma evidência.");return;}
  const input:PlanInput={...selected,front,pain:String(data.get("pain")??""),action:String(data.get("action")??""),
   benefit:String(data.get("benefit")??""),additionalBenefit:String(data.get("additional")??""),
   ai02:front==="tecnologia"&&link?{proposalId:String(data.get("proposalId")??""),proposalVersion:Number(data.get("version")),
    step:Number(data.get("step"))}:null};
  const payload=JSON.stringify(input);
  if(pending.current?.payload!==payload)pending.current={payload,key:crypto.randomUUID()};
  const key=pending.current.key;
  void run(async()=>{
   await requireOk(await fetch(base+qs,{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":key},body:payload}));
   await reload();form.reset();setFront("processos");setLink(false);pending.current=null;setStatus("Proposta registrada.");
  });
 }
 function consult(item:PlanItem){
  if(!item.ai02)return;
  const body=JSON.stringify({pilot:"nextdrop-automation-architect",proposalId:item.ai02.proposalId,expectedVersion:item.ai02.proposalVersion,
    prismaAssessmentId:assessmentId,prismaOpportunityId:item.id});
  void run(async()=>{
   await requireOk(await fetch(`/api/evolve/agent-decision${qs}`,{method:"POST",headers:{"Content-Type":"application/json"},body}));
   await reload();setStatus("Parecer consultivo disponível.");
  });
 }
 return <div className="space-y-5" aria-busy={busy}>
  {status&&<p role="status" className="text-sm">{status}</p>}
  {view&&<>
   <section className={card}>
    <h2 className="font-bold">Avaliação de origem</h2>
    <p className="break-words text-sm">{view.context.processId} · {view.context.scope} · {view.context.periodStart} a {view.context.periodEnd}</p>
    {view.items.length>0&&<a className={button+" inline-block"} href={base+"/xlsx"+qs}>Baixar plano de melhorias (.xlsx)</a>}
   </section>
   <section className={card}>
    <h2 className="font-bold">Nova proposta</h2>
    {!view.sources.length?<p>Não há evidência ativa vinculada ao caso para propor uma ação.</p>:<form onSubmit={save} className="space-y-3">
     <label className="block text-sm">Critério e evidência<select required name="source" className={control}>
      {view.sources.map((source,i)=><option key={source.criterionId+"|"+source.evidenceRef} value={i}>{source.criterionId} · {source.evidenceRef}</option>)}
     </select></label>
     {([["pain","Dor tratada",true],["action","Ação proposta",true],["benefit","Benefício esperado",true],["additional","Benefício adicional",false]] as const)
      .map(([name,label,required])=><label key={name} className="block text-sm">{label}<textarea name={name} className={control} required={required} maxLength={500} rows={2}/></label>)}
     <label className="block text-sm">Frente<select className={control} value={front} onChange={e=>{setFront(e.target.value as keyof typeof fronts);setLink(false);}}>
      {Object.entries(fronts).map(([x,y])=><option key={x} value={x}>{y}</option>)}
     </select></label>
     {front==="tecnologia"&&objectiveId==="nextdrop-process-designer-demo"&&<label className="block text-sm">
      <input type="checkbox" checked={link} onChange={e=>setLink(e.target.checked)}/> Vincular à proposta aprovada do NextDrop para análise consultiva do AI-02
     </label>}
     {link&&<div className="grid gap-2 sm:grid-cols-3">
      <label className="block text-sm">ID da proposta<input required maxLength={36} name="proposalId" className={control}/></label>
      <label className="block text-sm">Versão aprovada<input required type="number" min="2" step="1" name="version" className={control}/></label>
      <label className="block text-sm">Etapa da proposta<input required type="number" min="1" max="12" step="1" name="step" className={control}/></label>
     </div>}
     <button className={button} disabled={busy}>Registrar proposta</button>
    </form>}
   </section>
   <section className={card}>
    <h2 className="font-bold">Propostas registradas</h2>
    {!view.items.length&&<p>Nenhuma proposta registrada.</p>}
    {view.items.map(item=><article key={item.id} className="space-y-2 break-words rounded-lg border border-slate-500/30 p-3 text-sm">
     <h3 className="font-semibold">{fronts[item.front]} · {item.action}</h3>
     <p>Dor: {item.pain}</p><p>Benefício esperado: {item.benefit}</p>
     {item.additionalBenefit&&<p>Benefício adicional: {item.additionalBenefit}</p>}
     <p>Origem: {item.criterionId} · {item.evidenceRef} (registro {item.evidenceId})</p>
     {item.ai02&&<p>AI-02: {statuses[item.ai02State]} · Etapa {item.ai02.step} · Versão {item.ai02.proposalVersion}</p>}
     {item.advice&&<p>Orientação consultiva: {item.advice}</p>}
     {item.ai02State==="awaiting_report"&&<button className={button} type="button" onClick={()=>consult(item)} disabled={busy}>Solicitar parecer do AI-02</button>}
    </article>)}
   </section>
  </>}
 </div>;
}
