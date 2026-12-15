"use client";

import type { FormEvent } from "react";
import type { OptimizationTrace } from "@/lib/evolve-f5-f6-postgres";

const decisions = {
  proposed:"Aguardando revisão", needs_evidence:"Complementação solicitada",
  approved:"Aprovada", rejected:"Rejeitada",
};
const field="mt-2 block w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-slate-100";
const button="rounded-lg bg-teal-300 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50";

export function OptimizationReview({trace,busy,onReview,onRestart}:{
  trace:OptimizationTrace;
  busy:boolean;
  onReview:(decision:string,rationale:string)=>Promise<void>;
  onRestart:()=>void;
}) {
  const format=(value:string|null)=>value===null?"Sem referência":value.replace(".",",");
  const numeric=[
    ["Linha de base",format(trace.baseline)],["Meta",format(trace.target)],
    ["Medição",format(trace.value)],["Medição − meta",format(trace.delta)],
  ];
  const review=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const rationale=String(data.get("rationale")??"").trim();
    if(rationale) void onReview(String(data.get("decision")),rationale);
  };
  return <section aria-labelledby="trace-heading" className="min-w-0 space-y-4 break-words rounded-2xl border border-teal-400/40 bg-slate-900 p-5 text-sm sm:p-7">
    <h2 id="trace-heading" className="text-xl font-semibold">Origem da proposta</h2>
    <p className="text-teal-200">{decisions[trace.decision]} · Versão {trace.version}</p>
    <p>{trace.rationale}</p>
    <p className="text-slate-300">Diagnóstico {trace.caseId} · Indicador {trace.metricId} · Medição {trace.observationId}</p>
    <h3 className="font-semibold">{trace.name} ({trace.unit}) · {trace.direction==="increase"?"Aumentar":"Reduzir"}</h3>
    <dl className="grid grid-cols-2 gap-2">
      {numeric.map(([name,value])=><div className="min-w-0 rounded-xl bg-slate-950 p-3" key={name}>
        <dt className="text-xs text-slate-300">{name}</dt>
        <dd className="mt-1 text-lg font-semibold tabular-nums">{value}</dd>
      </div>)}
    </dl>
    <p className="font-semibold">{trace.targetMet?"Meta atingida":"Meta não atingida"}</p>
    <p className="text-slate-300">Fonte {trace.sourceRef} · {new Date(trace.measuredAt).toLocaleString("pt-BR",{timeZoneName:"short"})}</p>
    {trace.nextCases.length>0 && <p>Diagnósticos derivados (até 50) · {trace.nextCases.join(", ")}</p>}
    {trace.decision==="approved" && <button type="button" disabled={busy} onClick={onRestart} className={button}>Preparar novo diagnóstico</button>}
    {(trace.decision==="proposed"||trace.decision==="needs_evidence") &&
      <form onSubmit={review} className="space-y-4 border-t border-slate-600 pt-4">
        <label className="block">Decisão da revisão
          <select required name="decision" className={field} defaultValue="" disabled={busy}>
            <option disabled value="">Selecione uma decisão</option>
            <option value="request_evidence">Solicitar mais evidências</option>
            <option value="reject">Rejeitar</option>
            <option value="approve">Aprovar proposta</option>
          </select>
        </label>
        <label className="block">Justificativa da decisão
          <textarea name="rationale" required maxLength={256} className={field} disabled={busy}/>
        </label>
        <p>A decisão registra a fonte da medição. A criação de outro diagnóstico exige uma ação separada.</p>
        <button className={button} disabled={busy}>Registrar decisão</button>
      </form>}
  </section>;
}
