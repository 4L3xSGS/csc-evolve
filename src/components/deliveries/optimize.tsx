"use client";
import {useState} from "react";
import Link from "next/link";
import type {advise} from "@/lib/deliveries/optimize";
import {api,box,btn,input,solid,submit,useTask,type Session} from "./common";
type Metric={metric_id:string;name:string;unit:string};
type Report=Awaited<ReturnType<typeof advise>>&{id:string};
export function Optimize({context,model}:Session&{model:boolean}){
 const [metrics,setMetrics]=useState<Metric[]|null>(null),[report,setReport]=useState<Report|null>(null);
 const [read,setRead]=useState(false);
 const [proposal,setProposal]=useState(""),task=useTask();
 function clear(){setRead(false);setReport(null);setProposal("");}
 return <fieldset disabled={task.busy} className="min-w-0 space-y-4">
  <h2 className="text-xl font-semibold">Optimize · Análise e proposta</h2>
  <p>Até 24 medições recentes do caso aprovado. A referência interna usa registros anteriores do mesmo indicador.</p>
  <details className={box}>
   <summary className="cursor-pointer">Consultar parecer encaminhado</summary>
   <form className="space-y-3" onSubmit={e=>{
    const f=submit(e);void task.run(async()=>{
     clear();setMetrics(null);
     const saved=await api<Report>({...context,op:"optimize.read",report:f.get("report")});
     setReport(saved);setProposal(saved.id);setRead(true);
    });
   }}>
    <label className="block">Identificador da proposta<input name="report" required className={input}/></label>
    <button className={btn}>Abrir parecer</button>
   </form>
  </details>
  <button className={btn} onClick={()=>task.run(async()=>{
   clear();setMetrics(null);setMetrics((await api<{items:Metric[]}>({...context,op:"optimize.list"})).items);
  })}>Buscar indicadores</button>
  {task.feedback}
  {metrics&&(metrics.length===0?<p>Nenhuma medição ativa de caso aprovado.</p>:<form className={box} onChange={clear} onSubmit={e=>{
   const f=submit(e),s=String(f.get("scenario"));void task.run(async()=>{
    clear();setReport(await api<Report>({...context,op:"optimize.analyze",metric:f.get("metric"),
     scenario:s?Number(s):null,assumption:f.get("assumption"),model:f.has("model")}));
   });
  }}>
   <label className="block">Indicador<select name="metric" className={input}>{metrics.map(m=>
    <option key={m.metric_id} value={m.metric_id}>{m.name} · {m.unit} · {m.metric_id}</option>)}</select></label>
   <label className="block">Valor hipotético na mesma unidade (opcional)<input type="number" step="any" name="scenario" className={input}/></label>
   <label className="block">Premissa da simulação<textarea className={input} name="assumption" maxLength={800}/></label>
   {model&&<label className="block"><input name="model" type="checkbox"/> Solicitar ao modelo local a seleção de uma estratégia permitida</label>}
   <button className={solid}>Analisar desempenho</button>
  </form>)}
  {report&&<section className={box}>
   <h3 className="text-lg font-semibold">Parecer para revisão</h3>
   <p>{report.model?"Seleção pelo modelo local "+report.model:"Análise por regras"} · {report.id}</p>
   {report.steps.map(s=><div key={s.id}><h4 className="font-semibold text-teal-200">{s.id} · {s.name}</h4><p>{s.result}</p></div>)}
   <details><summary>Fontes usadas</summary>{report.sources.map(s=><p key={s.id}>{s.date} · {s.value} · {s.ref}</p>)}</details>
   {proposal?<p>Proposta {proposal} {read?"":"aguardando revisão"}. <Link href="/workspace/ciclo" className="text-teal-200 underline">Consultar e revisar no ciclo</Link></p>:
    report.reference&&<button className={btn} onClick={()=>task.run(async()=>{
     setProposal((await api<{id:string}>({...context,op:"optimize.propose",metric:report.metric,report:report.id,
      scenario:report.scenario,assumption:report.assumption})).id);
    })}>Enviar para revisão humana</button>}
  </section>}
 </fieldset>;
}
