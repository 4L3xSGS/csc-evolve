"use client";
import { useState } from "react";
export function AgentWorkspace({ capability }: { capability: "execute" | "optimize" }) {
 const [objective, setObjective] = useState("");
 const [preview, setPreview] = useState(false);
 const isExecute = capability === "execute";
 return <main className="min-h-screen bg-slate-950 p-8 text-white"><div className="mx-auto max-w-4xl">
  <p className="text-sm font-semibold uppercase tracking-widest text-teal-300">EVOLVE AI · {capability}</p>
  <h1 className="mt-3 text-3xl font-bold">{isExecute ? "Execute Agent" : "Optimize Agent"}</h1>
  <p className="mt-3 text-slate-300">Ambiente demonstrativo. Nenhum modelo de IA ou sistema externo é acionado.</p>
  <section className="mt-8 rounded-2xl border border-white/10 bg-slate-900 p-6">
   <label htmlFor="objective" className="block text-sm font-semibold">Objetivo</label>
   <textarea id="objective" value={objective} maxLength={2000} onChange={event => {setObjective(event.target.value);setPreview(false);}} className="mt-3 min-h-32 w-full rounded-lg bg-slate-950 p-4 text-white" />
   <button type="button" disabled={!objective.trim()} onClick={() => setPreview(true)} className="mt-4 rounded-lg bg-teal-400 px-5 py-3 font-semibold text-slate-950 disabled:opacity-40">Visualizar plano ilustrativo</button>
  </section>
  {preview && <section aria-live="polite" className="mt-6 rounded-2xl border border-teal-400/20 bg-slate-900 p-6">
   <h2 className="text-xl font-bold">Prévia demonstrativa</h2>
   <p className="mt-3 text-slate-300">Objetivo: {objective}</p>
   <ul className="mt-4 list-disc space-y-2 pl-6">
    {(isExecute ? ["Identificar responsáveis e dependências","Revisar plano de execução com gestor"] : ["Analisar indicadores e gargalos","Validar hipóteses e priorizar oportunidades"]).map(item=><li key={item}>{item}</li>)}
   </ul>
   <p className="mt-4 text-sm text-amber-200">Não há proposta registrada, aprovação ou execução. Dados não são enviados ao servidor.</p>
  </section>}
 </div></main>;
}
