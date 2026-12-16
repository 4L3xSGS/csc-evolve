"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { PROCESS_CATALOG, type ProcessCriterionId } from "@/lib/prisma/catalog";
import type { createPrismaStore } from "@/lib/prisma/radar-postgres";
import type { Observation } from "@/lib/prisma/process-assessment";
import { PrismaCalibration, type Calibration } from "@/components/prisma-calibration";
import { PrismaAxesReference } from "@/components/prisma-axes";
import { comparePrismaHistory, PrismaTemporalTrend } from "@/components/prisma-temporal";

type Store = ReturnType<typeof createPrismaStore>;
type RadarView = Awaited<ReturnType<Store["radar"]>>;
type Comparison = Extract<Awaited<ReturnType<Store["compare"]>>, {ok:true}>;
type History = Awaited<ReturnType<Store["history"]>>["items"];
const card = "min-w-0 space-y-3 rounded-2xl border border-slate-500/30 bg-slate-100 p-4 text-slate-900 dark:bg-slate-900 dark:text-slate-100 sm:p-6";
const field = "mt-1 block w-full min-w-0 rounded-lg border border-slate-500/60 bg-white p-2 text-sm text-slate-900 dark:bg-slate-800 dark:text-slate-100";
const button = "rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500 disabled:opacity-50";
const levels = ["0","1","2","3","4","5","6","ne","pending","contradictory","na"] as const;
const labels: Record<string,string> = { ne:"NE · evidência insuficiente", pending:"Pendente", contradictory:"Evidência contraditória", na:"NA · revisão necessária",
  validated:"Homologado", no_evidence:"Sem evidências", not_applicable:"Não aplicável", partial:"Parcial", awaiting_validation:"Aguardando validação" };
const historyLabels: Record<History[number]["status"],string> = {
  draft:"Rascunho", validated:"Homologado", evidence_review_required:"Revisar evidências",
  version_not_supported:"Versão incompatível",
};
const historyLabel=(row: History[number], index:number) =>
  `Registro ${index} · ${historyLabels[row.status]} · ${row.scope} · ${row.periodStart} a ${row.periodEnd}`;
const number = (n: number,d=2) => n.toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});
const center=128, radius=87;
const vectors=[[0,-1],[1,0],[0,1],[-1,0]];
const point=(i:number,n:number)=>vectors[i].map(v=>center+v*radius*n/6) as [number,number];

function Radar({value}: {value:RadarView}) {
  const title = useId();
  const {dimensions} = value;
  const reviewLabel=value.status==="validated" ? "homologado" : value.status==="evidence_review_required" ? "revisão de evidências necessária" : "rascunho";
  const positions = dimensions.map(({score},i)=>score === null ? null : point(i,score));
  const targets = dimensions.map(({target},i)=>target === null ? null : point(i,target));
  const ratedCount = dimensions.filter(d=>d.score!==null).length;
  const closed = positions.every(p=>p!==null);
  const official = value.status==="validated" && value.maturityIndex!==null;
  const readable = dimensions.map(d=>`${d.name}: ${d.score === null ? labels[d.status] : number(d.score,1)}`).join("; ");
  return <article className={card} aria-label="Resultado do radar">
    <h2 className="text-xl font-bold">Perfil de maturidade · {reviewLabel}</h2>
    <p className="break-words text-sm">{value.scope} · {value.periodStart} a {value.periodEnd}</p>
    <p className="text-sm">Rubrica {value.modelVersion} · Cálculo {value.calculationVersion}</p>
    <dl className="grid gap-2 sm:grid-cols-3">
      <div className="rounded border border-slate-500/30 p-2.5">
        <dt className="text-xs font-semibold">Índice do pilar Processos</dt>
        <dd className="mt-1 text-sm font-bold">{official ? `IMP ${number(value.maturityIndex!)}/6` : "IMP indisponível até homologação"}</dd>
        {official && value.normalizedIndex!==null && <dd className="mt-1 text-xs"><strong>IMP normalizado:</strong> {number(value.normalizedIndex,1)}% da escala 0–6. Não mede automação.</dd>}
      </div>
      <div className="rounded border border-slate-500/30 p-2.5">
        <dt className="text-xs font-semibold">Dimensões com nota</dt>
        <dd className="mt-1 text-sm font-bold">{ratedCount} de {dimensions.length}</dd>
      </div>
      <div className="rounded border border-slate-500/30 p-2.5">
        <dt className="text-xs font-semibold">Cobertura do pilar</dt>
        <dd className="mt-1 text-sm font-bold">{value.coverage===null ? "Sem critérios aplicáveis" : `${number(value.coverage*100,1)}%`}</dd>
      </div>
    </dl>
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
      <figure className="mx-auto w-full max-w-80">
        <svg viewBox="0 0 256 256" role="img" aria-labelledby={title} className="w-full text-slate-800 dark:text-slate-100">
          <title id={title}>{readable}</title>
          {[1,2,3,4,5,6].map(level=><polygon key={level} points={vectors.map((_,i)=>point(i,level).join(",")).join(" ")} fill="none" stroke="currentColor" strokeOpacity=".35"/>)}
          {vectors.map((_,i)=>{const [x,y]=point(i,6), [u,v]=point(i,7.3);return <g key={i}>
            <line x1={center} y1={center} x2={x} y2={y} stroke="currentColor" strokeOpacity=".45"/>
            <text x={u} y={v} textAnchor="middle" dominantBaseline="middle" fontSize="12" fill="currentColor">{dimensions[i].id}</text>
          </g>})}
          {closed ? <polygon points={positions.map(p=>p!.join(",")).join(" ")} stroke="#159AAB" strokeWidth="2" fill="#159AAB" fillOpacity=".20"/> :
            positions.map((from,i)=>{const to=positions[(i+1)%positions.length];
              return from&&to&&<line key={i} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke="#159AAB" strokeWidth="2"/>;
            })}
          {targets.every(p=>p!==null) && <polygon points={targets.map(p=>p!.join(",")).join(" ")} stroke="#b67e16" strokeWidth="2" strokeDasharray="6 5" fill="none"/>}
          {targets.map((p,i)=>p && <rect key={i} x={p[0]-3} y={p[1]-3} width="6" height="6" fill="none" stroke="#b67e16" strokeWidth="2"/>)}
          {[0,1,2,3,4,5,6].map(n=><text key={n} x={center+6} y={point(0,n)[1]+3} fontSize="9" fill="currentColor">{n}</text>)}
          {positions.map((p,i)=>p && <circle key={i} cx={p[0]} cy={p[1]} r="4.5" fill="#159AAB"><title>{dimensions[i].name}: {number(dimensions[i].score!,1)}/6</title></circle>)}
        </svg>
        <figcaption className="text-center text-xs">{targets.some(Boolean) && <span className="block">Círculos: resultado · Quadrados e traço pontilhado: metas</span>}Escala 0 a 6 · {positions.some(p=>p===null) ? "Perfil sem eixos suficientes para fechar a área" : value.status==="validated" ? "Perfil homologado" : "Perfil preliminar"}</figcaption>
      </figure>
      <div className="space-y-2">
        {dimensions.map((d,i)=><details key={d.id} className="rounded-xl border border-slate-500/30 p-3">
          <summary className="cursor-pointer break-words text-sm font-semibold">{d.id} · {d.name}: {d.score===null ? labels[d.status] : `${number(d.score,1)}/6 · ${labels[d.status]}`}</summary>
          <p className="my-2 text-xs">Cobertura: {d.coverage===null ? "sem critérios aplicáveis" : `${d.evaluated}/${d.applicable} (${number(d.coverage*100,1)}%)`}</p>
          {d.target!==null && <p className="my-2 text-xs">Meta: {number(d.target)} · Diferença para a meta: {d.gap===null ? "sem nota atual" : number(d.gap)}</p>}
          <ul className="space-y-2 text-sm">
            {d.criteria.map((criterion,j)=><li className="break-words" key={criterion.id}>
              <b>{criterion.id} · {PROCESS_CATALOG[i].criteria[j].name}</b>: {criterion.status==="scored" ? criterion.score : criterion.status==="na" && criterion.approved ? "NA · aprovado" : labels[criterion.status]}
              {(criterion.status==="na" || criterion.status==="scored") && value.rationaleByCriterion[criterion.id] && <div className="text-xs">Justificativa: {value.rationaleByCriterion[criterion.id]}</div>}
              {value.evidenceByCriterion[criterion.id]?.length>0 && <div className="text-xs">Referências ativas: {value.evidenceByCriterion[criterion.id].join(", ")}</div>}
            </li>)}
          </ul>
        </details>)}
      </div>
    </div>
  </article>;
}

function ComparisonRadar({value}: {value:Comparison}) {
  const label=useId();
  const styles=[{color:"#159AAB",dash:undefined},{color:"#8B80DD",dash:"7 4"},{color:"#b67e16",dash:"2 4"}];
  return <section className={card}>
    <h3 className="text-lg font-bold">Comparação de processos homologados</h3>
    <svg viewBox="0 0 256 256" role="img" aria-labelledby={label} className="mx-auto w-full max-w-80">
      <title id={label}>Comparação na escala de 0 a 6. Pontuações na legenda abaixo.</title>
      {[1,2,3,4,5,6].map(level=><polygon key={level} points={vectors.map((_,i)=>point(i,level).join(",")).join(" ")} fill="none" stroke="currentColor" strokeOpacity=".30"/>)}
      {vectors.map((_,i)=>{const [x,y]=point(i,7.3);return <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="12" fill="currentColor">{PROCESS_CATALOG[i].id}</text>})}
      {value.series.map((series,i)=><polygon key={series.assessmentId} points={series.dimensions.map((d,j)=>point(j,d.score!).join(",")).join(" ")}
        stroke={styles[i].color} strokeDasharray={styles[i].dash} fill="none" strokeWidth="2.5"/>)}
    </svg>
    <ol className="space-y-2 text-sm">
      {value.series.map((series,i)=><li key={series.assessmentId} className="break-words">
        <b>{i+1}. {series.processId}</b> ({["contínuo","tracejado","pontilhado"][i]}):
        {" "}{series.dimensions.map(d=>`${d.id} ${number(d.score!,1)}`).join(" · ")}
      </li>)}
    </ol>
  </section>;
}
export function PrismaRadarWorkspace({reviewEnabled,linksEnabled=false,profilesEnabled=false}: {reviewEnabled:boolean;linksEnabled?:boolean;profilesEnabled?:boolean}) {
  const [objective,setObjective]=useState("");
  const [process,setProcess]=useState("");
  const [loadedKey,setLoadedKey]=useState("");
  const [history,setHistory]=useState<History>([]);
  const [radar,setRadar]=useState<RadarView|null>(null);
  const [calibration,setCalibration]=useState<Calibration|null>(null);
  const [comparison,setComparison]=useState<Comparison|null>(null);
  const [temporal,setTemporal]=useState<ReturnType<typeof comparePrismaHistory>|null>(null);
  const pendingReview=useRef<{payload:string;id:string;key:string}|null>(null);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [observations,setObservations]=useState<Partial<Record<ProcessCriterionId,{level:string;ref:string;rationale:string}>>>({});
  const pendingTarget=useRef<{assessmentId:string;payload:string;key:string}|null>(null);
  const pendingWrite=useRef<{payload:string;key:string}|null>(null);

  function clearResults() {
    setCalibration(null);setHistory([]);setRadar(null);setComparison(null);setTemporal(null);setLoadedKey("");
  }
  function changeContext() {
    clearResults();setNotice("");setObservations({});
    pendingWrite.current=null;pendingReview.current=null;pendingTarget.current=null;
  }
  async function query(path:string, init?:RequestInit) {
    const response = await fetch(`${path}?objectiveId=${encodeURIComponent(objective)}`,init);
    if(response.status===401 || response.status===403) {
      changeContext();
      throw Error("Acesso ou evidência não autorizada para o objetivo.");
    }
    if(response.status===409) {
      const failure=await response.json();
      if(failure.error==="distinct_assessors_required")throw Error("Os registros precisam ser de dois avaliadores diferentes.");
      if(failure.error==="calibration_context_mismatch")throw Error("Selecione o mesmo processo, recorte, período e versões para calibrar.");
      if(failure.error==="calibration_evidence_required")throw Error("Confira as justificativas e as fontes ativas antes de calibrar.");
      throw Error(failure.reason==="validation_required" ? "Compare somente avaliações homologadas e com evidências ativas." :
        failure.reason==="incompatible_context" ? "Recorte, período, critérios e versões precisam ser compatíveis." :
        "A operação não está disponível para esta avaliação.");
    }
    if (!response.ok) throw Error(response.status===503 ? "Piloto indisponível." :
      response.status===404 ? "Processo ou avaliação não encontrado neste objetivo." : "Confira os dados informados.");
    return response.json();
  }
  async function run(action:()=>Promise<void>) {
    setBusy(true);setNotice("");
    try { await action(); } catch(e) { setNotice(e instanceof Error ? e.message : "Não foi possível concluir."); }
    finally { setBusy(false); }
  }
  async function loadHistory() {
    const result: {items:History} = await query(`/api/prisma/processes/${encodeURIComponent(process)}/history`);
    setHistory(result.items);setLoadedKey(JSON.stringify([objective,process]));return result.items;
  }
  function refreshStatuses(results: RadarView[]) {
    setHistory(rows => rows.map(row => {
      const result = results.find(r => r.assessmentId === row.assessmentId);
      return result ? {...row, status:result.status} : row;
    }));
  }
  async function loadRadar(id: string) {
    setCalibration(null);setTemporal(null);setComparison(null);
    if (id!==radar?.assessmentId) setRadar(null);
    try {
      const result: RadarView = await query(`/api/prisma/assessments/${encodeURIComponent(id)}/radar`);
      setRadar(result);refreshStatuses([result]);
    } catch (error) {
      setRadar(null);
      throw error;
    }
  }
  function search(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();clearResults();
    void run(async()=>{
      const items=await loadHistory();
      const latest=items.find(item=>item.status!=="version_not_supported");
      if(latest) await loadRadar(latest.assessmentId);
      if(items.some(item=>item.status==="version_not_supported"))
        setNotice("O histórico inclui versões incompatíveis. Apenas avaliações da versão atual podem ser abertas.");
    });
  }
  function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const entries = Object.entries(observations).flatMap(([id,row]): Observation[] => {
      const {level,ref,rationale}=row;if(!level)return [];
      if(level==="na")return [{id,status:"na",score:null,rationale:ref}];
      if(level==="ne"||level==="pending"||level==="contradictory")return [{id,status:level,score:null}];
      return [{id,status:"scored",score:Number(level),rationale:rationale.trim(),evidenceIds:ref.split(",").map(s=>s.trim()).filter(Boolean)}];
    });
    const payload=JSON.stringify({processId:process,scope:fields.get("scope"),periodStart:fields.get("start"),periodEnd:fields.get("end"),observations:entries});
    if(pendingWrite.current?.payload!==payload)pendingWrite.current={payload,key:crypto.randomUUID()};
    const key=pendingWrite.current.key;
    void run(async()=>{
      const {assessmentId}=await query("/api/prisma/assessments",{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":key},body:payload});
      await loadHistory();await loadRadar(assessmentId);
      setNotice("Rascunho registrado e disponível no histórico.");
    });
  }
  function saveTargets(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!radar)return;
    const id=radar.assessmentId;
    const data=new FormData(event.currentTarget);
    const targets=Object.fromEntries(PROCESS_CATALOG.flatMap(d=>{
      const value=data.get(d.id);return value==="" ? [] : [[d.id,Number(value)]];
    }));
    const payload=JSON.stringify({targets});
    if(pendingTarget.current?.payload!==payload||pendingTarget.current.assessmentId!==id)
      pendingTarget.current={assessmentId:id,payload,key:crypto.randomUUID()};
    const key=pendingTarget.current.key;
    void run(async()=>{
      await query(`/api/prisma/assessments/${id}/targets`,{method:"PUT",headers:{"Content-Type":"application/json","Idempotency-Key":key},body:payload});
      await loadRadar(id);
      setNotice("Metas de planejamento registradas sem alterar a avaliação.");
      pendingTarget.current=null;
    });
  }
  function compare(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const ids=["first","second","third"].map(k=>String(data.get(k)??"").trim()).filter(Boolean);
    setComparison(null);
    void run(async()=>setComparison(await query("/api/prisma/compare",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(ids)})));
  }
  function calibrate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    setCalibration(null);
    void run(async()=>{
      const ids=[data.get("assessor1"),data.get("assessor2")];
      if(!ids[0]||!ids[1]||ids[0]===ids[1])throw Error("Selecione duas avaliações distintas.");
      const result:Calibration=await query("/api/prisma/calibration",{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(ids),
      });
      if(result.processId!==process)throw Error("Processo incompatível com o histórico.");
      setCalibration(result);
    });
  }
  function compareHistory(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTemporal(null);
    const data=new FormData(event.currentTarget);
    const first=history.find(item=>item.assessmentId===data.get("historyFirst"));
    const second=history.find(item=>item.assessmentId===data.get("historySecond"));
    void run(async()=>{
      if(!first||!second||first.assessmentId===second.assessmentId) throw Error("Selecione duas avaliações distintas do mesmo processo.");
      // Load both results from the same authenticated objective, including current evidence status.
      const path=(id:string)=>`/api/prisma/assessments/${encodeURIComponent(id)}/radar`;
      const [before,after]:RadarView[] = await Promise.all([query(path(first.assessmentId)),query(path(second.assessmentId))]);
      if(before.processId!==process||after.processId!==process) throw Error("Selecione duas avaliações distintas do mesmo processo.");
      refreshStatuses([before,after]);
      const selected = [before,after].find(item=>item.assessmentId===radar?.assessmentId);
      if(selected) setRadar(selected);
      setComparison(null);
      setTemporal(comparePrismaHistory(before,after));
    });
  }
  function validate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!radar)return;
    const id=radar.assessmentId;
    const data=new FormData(event.currentTarget);
    const payload=JSON.stringify({rationale:data.get("rationale"),approvedNA:data.getAll("na")});
    if(pendingReview.current?.payload!==payload||pendingReview.current.id!==id)
      pendingReview.current={payload,id,key:crypto.randomUUID()};
    const key=pendingReview.current.key;
    void run(async()=>{
      await query(`/api/prisma/assessments/${id}/validate`,{method:"POST",headers:{"Content-Type":"application/json","Idempotency-Key":key},body:payload});
      await loadRadar(id);
      setNotice("Revisão humana registrada.");
      pendingReview.current=null;
    });
  }
  const scoped=loadedKey===JSON.stringify([objective,process]);
  return <div className="space-y-4" aria-busy={busy}>
    <form className={card} onSubmit={search}>
      <h2 className="text-xl font-bold">Processo e histórico</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">ID do objetivo de Assess<input required maxLength={128} disabled={busy} className={field} value={objective} onChange={e=>{changeContext();setObjective(e.target.value);}}/></label>
        <label className="text-sm">ID do processo (caso Assess)<input required maxLength={128} disabled={busy} className={field} value={process} onChange={e=>{changeContext();setProcess(e.target.value);}}/></label>
      </div>
      <button disabled={busy} className={button}>Consultar histórico</button>
    </form>
    {notice && <p role="status" className="rounded-lg border border-teal-400/30 p-3 text-sm">{notice}</p>}
    {scoped && <section className={card}>
      {history.length ? <label className="block text-sm">Avaliação no histórico
        <select className={field} disabled={busy} value={radar?.assessmentId??""} onChange={e=>void run(()=>loadRadar(e.target.value))}>
          <option value="" disabled>Selecione uma avaliação</option>
          {history.map((row,i)=><option key={row.assessmentId} value={row.assessmentId} disabled={row.status==="version_not_supported"}>{historyLabel(row,history.length-i)}</option>)}
        </select></label> : <p>Nenhuma avaliação registrada neste processo.</p>}
    </section>}
    {scoped && history.length>=2 && <details className={card}>
      <summary className="cursor-pointer font-bold">Comparar períodos deste processo</summary>
      <form onSubmit={compareHistory} className="mt-4 space-y-3">
        <p className="text-sm">Selecione dois períodos distintos com o mesmo recorte. A comparação só é calculada quando as duas avaliações estão homologadas.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {([["historyFirst","Primeiro período"],["historySecond","Segundo período"]] as const).map(([name,label])=><label key={name} className="block min-w-0 text-sm">{label}
            <select required name={name} className={field} defaultValue="" disabled={busy} onChange={()=>setTemporal(null)}>
              <option value="" disabled>Selecione uma avaliação</option>
              {history.map((row,i)=><option key={row.assessmentId} value={row.assessmentId} disabled={row.status==="version_not_supported"}>{historyLabel(row,history.length-i)}</option>)}
            </select>
          </label>)}
        </div>
        <button className={button} disabled={busy}>Comparar períodos</button>
      </form>
    </details>}
    {scoped && history.length>=2 && <details className={card}>
      <summary className="cursor-pointer font-bold">Calibração entre avaliadores</summary>
      <form onSubmit={calibrate} className="mt-4 space-y-3">
        <p className="text-sm">Escolha dois registros de autores diferentes para o mesmo processo, recorte e período. Esta conferência mantém o cálculo e as aprovações originais.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {[1,2].map(n=><label key={n} className="block min-w-0 text-sm">Registro do {n}º avaliador
            <select name={`assessor${n}`} required disabled={busy} defaultValue="" className={field} onChange={()=>setCalibration(null)}>
              <option value="" disabled>Selecione uma avaliação</option>
              {history.map((row,i)=><option key={row.assessmentId} value={row.assessmentId} disabled={row.status==="version_not_supported"}>{historyLabel(row,history.length-i)}</option>)}
            </select>
          </label>)}
        </div>
        <button className={button} disabled={busy}>Conferir concordância</button>
      </form>
      {calibration && <PrismaCalibration result={calibration}/>}
    </details>}
    {scoped && temporal && <PrismaTemporalTrend value={temporal}/>}
    {scoped && radar && <>
      <Radar value={radar}/>
      <p className="break-all text-xs">ID da avaliação: {radar.assessmentId}</p>
      <PrismaAxesReference key={"axes-"+radar.assessmentId+":"+radar.targetVersion+":"+radar.status} context={profilesEnabled?{objective:objective.trim(),caseId:process.trim(),assessment:radar.assessmentId}:undefined}/>
      {linksEnabled && radar.status==="validated" && <Link className={button}
        href={`/workspace/prisma/melhorias?objectiveId=${encodeURIComponent(objective)}&assessmentId=${encodeURIComponent(radar.assessmentId)}`}>Abrir plano de ação de melhorias</Link>}

      {reviewEnabled && radar.status==="draft" && <details className={card} key={radar.assessmentId}>
        <summary className="cursor-pointer font-bold">Revisão independente</summary>
        <form onSubmit={validate} className="mt-4 space-y-3">
          <p className="text-sm">Conferir as evidências dos critérios antes de homologar. Quem registrou a avaliação não pode homologá-la.</p>
          {radar.dimensions.flatMap(d=>d.criteria.filter(c=>c.status==="na")).map(c=><label key={c.id} className="block text-sm">
            <input type="checkbox" name="na" value={c.id}/> Aprovar NA de {c.id}: {radar.rationaleByCriterion[c.id]}
          </label>)}
          <label className="block text-sm">Justificativa da revisão<textarea required maxLength={1000} name="rationale" className={field}/></label>
          <button className={button} disabled={busy}>Homologar avaliação</button>
        </form>
      </details>}
      <details className={card} key={radar.assessmentId+":"+radar.targetVersion}>
        <summary className="cursor-pointer font-bold">Metas de planejamento</summary>
        <form onSubmit={saveTargets} className="mt-4 space-y-4">
          <p className="text-sm">Cada registro cria uma nova versão das metas. Deixe em branco onde ainda não há meta.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {radar.dimensions.map(d=><label key={d.id} className="min-w-0 text-sm">Meta de {d.name}<input name={d.id} type="number" min="0" max="6" step="0.01" className={field} defaultValue={d.target??""}/></label>)}
          </div>
          <button className={button} disabled={busy}>Registrar metas</button>
        </form>
      </details>
      {reviewEnabled ? <details className={card}>
        <summary className="cursor-pointer font-bold">Comparar processos</summary>
        <form key={radar.assessmentId} onChange={()=>setComparison(null)} onSubmit={compare} className="mt-4 space-y-3">
          <label className="block text-sm">ID da primeira avaliação<input name="first" defaultValue={radar.assessmentId} required className={field}/></label>
          <label className="block text-sm">ID da segunda avaliação<input name="second" required className={field}/></label>
          <label className="block text-sm">ID da terceira avaliação (opcional)<input name="third" className={field}/></label>
          <button className={button} disabled={busy}>Comparar avaliações</button>
        </form>
      </details> : <p className={card}>Comparação oficial depende de calibração e de avaliações homologadas com recortes compatíveis.</p>}
      {comparison && <ComparisonRadar value={comparison}/>}
    </>}
    {scoped && <details className={card} key={loadedKey}>
      <summary className="cursor-pointer font-bold">Nova avaliação</summary>
      <form className="mt-4 space-y-5" onSubmit={save}>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">Recorte<input className={field} name="scope" maxLength={160} required/></label>
          <label className="text-sm">Início do período<input className={field} name="start" type="date" required/></label>
          <label className="text-sm">Fim do período<input className={field} name="end" type="date" required/></label>
        </div>
        <p className="text-sm">Notas inteiras de 0 a 6 exigem referências de evidência ativas e justificativa da âncora. Critério sem resposta aparece como NE. Justificar NA não equivale a aprová-lo.</p>
        {PROCESS_CATALOG.map(d=><fieldset key={d.id} className="min-w-0 space-y-4 rounded-xl border border-slate-500/40 p-3">
          <legend className="px-2 text-sm font-bold">{d.id} · {d.name}</legend>
          {d.criteria.map(c=>{const item=observations[c.id];const level=item?.level??"";const showRef=level==="na"||/^[0-6]$/.test(level);return <div key={c.id} className="min-w-0 space-y-2">
            <label className="block text-sm">{c.id} · {c.name}<select className={field} value={level} onChange={e=>setObservations(old=>({...old,[c.id]:{level:e.target.value,ref:"",rationale:""}}))}>
              <option value="">Sem resposta</option>{levels.map(s=><option key={s} value={s}>{labels[s]??s}</option>)}
            </select></label>
            {showRef && <label className="block text-sm">{level==="na" ? `Justificativa de ${c.id}` : `Referências de ${c.id} (separe por vírgula)`}
              <input className={field} maxLength={500} required value={item?.ref??""} onChange={e=>setObservations(old=>({...old,[c.id]:{level,ref:e.target.value,rationale:item?.rationale??""}}))}/>
            </label>}
            {/^[0-6]$/.test(level) && <label className="block text-sm">Justificativa da nota de {c.id}
              <textarea className={field} minLength={3} maxLength={500} required value={item?.rationale??""}
                onChange={e=>setObservations(old=>({...old,[c.id]:{level,ref:item?.ref??"",rationale:e.target.value}}))}/>
            </label>}
            <details className="text-xs">
              <summary className="cursor-pointer">Rubrica e evidência de referência de {c.id}</summary>
              <p className="my-2">{c.evidence}</p>
              <ol start={0} className="ml-5 list-decimal space-y-1">{c.anchors.map(anchor=><li key={anchor}>{anchor}</li>)}</ol>
            </details>
          </div>})}
        </fieldset>)}
        <button className={button} disabled={busy}>Registrar rascunho e abrir radar</button>
      </form>
    </details>}
  </div>;
}
