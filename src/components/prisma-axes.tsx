"use client";
import {useState} from "react";
import {management,operational,pillars,position,reading,coverage,guidance,type Profile,type RaciRow} from "@/lib/prisma/framework";
import {api,btn,useTask} from "./deliveries/common";

type Pair={a:string;b:string};
export function AxisMatrix({a,b,choose}:{a:string;b:string;choose?:(p:Pair)=>void}){
 const pair=position(a,b);
 return <figure className="min-w-0 space-y-3">
  <table className="w-full table-fixed border-separate border-spacing-0.5 text-center font-mono text-[10px] sm:border-spacing-1 sm:text-sm">
   <caption className="pb-3 text-left font-sans text-sm">Matriz A × B · 30 posições possíveis · {pair??"sem classificação"}</caption>
   <thead><tr><th scope="col">B / A</th>{management.map(([x,name])=><th scope="col" key={x} title={name} className="py-2 text-teal-200">{x}</th>)}</tr></thead>
   <tbody>{[...operational].reverse().map(([y,label])=><tr key={y}>
    <th scope="row" title={label} className="text-violet-200">{y}</th>
    {management.map(([x])=>{
     const active=a===x&&b===y;
     const name=x+" / "+y+": "+(active?"posição selecionada":pair?"outra posição":"sem classificação");
     const content=<span aria-hidden="true">{x}<span className="hidden sm:inline"> · </span><br className="sm:hidden"/>{y}</span>;
     return <td key={x} aria-label={name} className={"h-11 rounded-md border "+(active?"border-teal-200 bg-teal-200 font-bold text-slate-950":"border-slate-700 bg-slate-800 text-slate-300")}>
       {choose?<button type="button" aria-label={"Simular "+x+" e "+y} aria-pressed={active} onClick={()=>choose({a:x,b:y})}
        className="min-h-11 w-full rounded-md hover:ring-1 hover:ring-teal-300 focus-visible:ring-2 focus-visible:ring-white">{content}</button>:content}
     </td>;
    })}
   </tr>)}</tbody>
  </table>
  <figcaption className="rounded-xl bg-slate-950 p-4 text-sm" aria-live="polite">
   <strong className="mb-1 block text-teal-200">{pair??"Sem posição"}</strong>{reading(a,b)}
  </figcaption>
 </figure>;
}
export function FrameworkGuide(){
 return <div className="space-y-4">
  <div className="flex items-center gap-3">
   <svg aria-hidden="true" viewBox="0 0 40 40" className="h-10 w-10 shrink-0" fill="none" strokeWidth="2.2">
    <path d="M20 3 2 35h36z" stroke="#e2e8f0"/><path d="M2 35l18-10V3" stroke="#5eead4"/><path d="M20 25l18 10" stroke="#c4b5fd"/>
   </svg><h3 className="text-lg font-bold">PRISMA EVOLVE · Cinco pilares, dois eixos</h3>
  </div>
  <p>O radar mantém as quatro dimensões de Processos e governança. O perfil do A03 complementa a análise com os demais pilares. Consulte os critérios e suas referências de evidência.</p>
  <div className="grid gap-4 md:grid-cols-2">
   {[management,operational].map((scale,index)=><div key={index} className="space-y-2">
    <h4 className={index?"font-semibold text-violet-200":"font-semibold text-teal-200"}>{index?"B · Evolução da inteligência operacional":"A · Maturidade de gestão de processos"}</h4>
    {scale.map(([id,name,description])=><details key={id} className="rounded-lg bg-slate-950 p-2">
     <summary className="cursor-pointer">{id} · {name}</summary><p className="pt-2">{description}</p>
    </details>)}
   </div>)}
  </div>
  <p>Réguas em calibração. Valor, risco e alçada orientam o estágio desejado. Autonomia é opcional.</p>
  <div className="divide-y divide-slate-700">{pillars.map((p,i)=><details key={p.name} className="py-3">
   <summary className="cursor-pointer font-semibold"><span className="mr-2 font-mono text-teal-200">0{i+1}</span>{p.name}</summary>
   <p className="my-2 text-slate-300">{p.focus}</p>
   {p.dimensions.map(d=><div key={d.id} className="mt-3">
    <h4 className="font-semibold text-violet-200">{d.id} · {d.name}</h4>
    {d.criteria.map(c=><details key={c.id} className="my-2 rounded-lg bg-slate-950 p-3">
     <summary className="cursor-pointer">{c.id} · {c.name}</summary><p className="mt-2 text-teal-200">{c.evidence}</p>
     <ol start={0} className="mt-2 list-inside list-decimal space-y-1">{c.anchors.map((v,k)=><li key={k}>{v}</li>)}</ol>
    </details>)}
   </div>)}
  </details>)}</div>
 </div>;
}
export function RaciView({rows}:{rows:RaciRow[]}){
 return <section className="space-y-3">
  <h4 className="font-semibold text-teal-200">Matriz RACI</h4>
  {rows.map(row=><div key={row.activity} className="rounded-xl border border-slate-700 p-3">
   <strong>{row.activity}</strong>
   <dl className="mt-2 grid gap-2 sm:grid-cols-2">
    {Object.entries({"R · Executa":row.r.join(", "),"A · Responde e aprova":row.a,"C · Consultado":row.c.join(", "),"I · Informado":row.i.join(", ")}).map(([label,value])=>
     <div key={label}><dt className="text-slate-400">{label}</dt><dd>{value||"Dispensado"}</dd></div>)}
   </dl>
   <p className="mt-2 text-xs text-slate-300">Fonte · {row.source}</p>
   {row.r.some(role=>role.toLocaleLowerCase("pt-BR")===row.a.toLocaleLowerCase("pt-BR"))&&<p className="text-amber-200">R e A coincidem. Confira se a atividade exige segregação.</p>}
  </div>)}
 </section>;
}
export function ProfileView({profile:p,raci,reviewed}:{profile:Profile;raci:RaciRow[];reviewed:boolean}){
 const summary=coverage(p.criteria.map(c=>({...c,approvedNA:reviewed})));
 return <section className="min-w-0 space-y-4 rounded-xl bg-slate-900 p-3 text-sm text-slate-100 [overflow-wrap:anywhere] sm:p-5">
  <h4 className="font-semibold text-teal-200">Perfil complementar · {p.version} · {reviewed?"Entrega revisada":"Em revisão"}</h4>
  <p>Universo · {p.universe} / Amostra · {p.sample}</p>
  <p>Leitura humana em calibração. Os eixos permanecem independentes do IMP e da autorização de ações.</p>
  <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
   <AxisMatrix a={p.a.level} b={p.b.level}/>
   <div className="min-w-0 space-y-3">
    {[p.a,p.b].map((axis,i)=><div key={i}><strong>{i?"Operação":"Gestão"} · {axis.level}</strong>
     <p>{axis.reason||"Evidência insuficiente."}</p>{axis.source&&<p>Fonte · {axis.source}</p>}</div>)}
    {p.target&&<div><strong>Alvo · {p.target.level}</strong><p>Valor · {p.target.value}</p><p>Risco · {p.target.risk}</p><p>Alçada · {p.target.mandate}</p></div>}
    {p.supervision&&<p>Supervisão · {p.supervision}</p>}
    <ul className="space-y-2 text-teal-100">{guidance(p,raci,reviewed).map(x=><li key={x}>{x}</li>)}</ul>
   </div>
  </div>
  <p>Cobertura dos critérios complementares · {summary.coverage===null?"Sem aplicáveis":summary.scored+" de "+summary.applicable+" ("+(100*summary.coverage).toLocaleString("pt-BR",{maximumFractionDigits:1})+"%)"}{p.minimum!==null?" · Mínimo declarado de "+p.minimum+"%":""}</p>
  {pillars.slice(1).map(pillar=><div key={pillar.name}><h5 className="font-semibold text-violet-200">{pillar.name}</h5>
   {pillar.dimensions.map(d=>d.criteria.map(c=>{
    const row=p.criteria.find(item=>item.id===c.id)!;
    return <details key={c.id} className="border-b border-slate-700 py-2">
     <summary className="cursor-pointer">{c.id} · {c.name} · {row.value}{row.required?" · Obrigatório":""}{row.value==="NA"&&!reviewed?" · A confirmar":""}</summary>
     {typeof row.value==="number"&&<p>{c.anchors[row.value]}</p>}
     <p>{row.reason||"Sem evidência suficiente."} {row.source&&"· "+row.source}</p>
     {row.measure&&<p>Medida · {row.measure.numerator} / {row.measure.denominator} {row.measure.unit}</p>}
     {row.limit&&<p>Limitação · {row.limit}</p>}{row.gap&&<p>Lacuna · {row.gap}</p>}
     {row.action&&<p>Encaminhamento · {row.action} · {row.owner} · {row.due}</p>}
    </details>;
   }))}
  </div>)}
  {raci.length>0&&<RaciView rows={raci}/>}
 </section>;
}
type Saved={revision:number;profile:Profile;raci:RaciRow[];reviewed:boolean};
export function PrismaAxesReference({context}:{context?:{caseId:string;objective:string;assessment:string}}){
 const [example,setExample]=useState<Pair>({a:"NE",b:"NE"});
 const [saved,setSaved]=useState<Saved|null>(null);
 const task=useTask();
 return <details className="min-w-0 space-y-5 rounded-2xl border border-slate-600 bg-slate-900 p-3 text-sm text-slate-100 [overflow-wrap:anywhere] sm:p-6">
  <summary className="cursor-pointer text-base font-bold">Réguas independentes e matriz A × B</summary>
  <FrameworkGuide/>
  <div className="grid gap-4 lg:grid-cols-2">
   {[management,operational].map((levels,i)=><div key={i}><h3 className={"mb-2 font-semibold "+(i?"text-violet-200":"text-teal-200")}>
    {i?"B · Evolução da inteligência operacional":"A · Maturidade de gestão de processos"}</h3>
    <dl className="space-y-2">{levels.map(([code,name,explanation])=><div key={code}>
     <dt className="font-semibold">{code} · {name}</dt><dd className="text-slate-300">{explanation}</dd>
    </div>)}</dl>
   </div>)}
  </div>
  <h3 className="text-lg font-semibold">Explore a matriz</h3>
  <p>Gestão na horizontal e operação na vertical. Toque numa posição para simular um par. A simulação não altera o processo. A0 exige ausência comprovada e B0 indica execução manual.</p>
  <div className="flex flex-wrap gap-2">
   <button type="button" className={btn} onClick={()=>setExample({a:"A5",b:"B0"})}>Exemplo A5 · B0</button>
   <button type="button" className={btn} onClick={()=>setExample({a:"A1",b:"B3"})}>Exemplo A1 · B3</button>
   <button type="button" className={btn} onClick={()=>setExample({a:"NE",b:"NE"})}>Limpar exemplo</button>
  </div>
  <AxisMatrix {...example} choose={setExample}/>
  {context&&<>
   <p>Para documentar a leitura deste processo com suas fontes, use Entregas e revisão → Assess → A03.</p>
   <button type="button" className={btn} disabled={task.busy} onClick={()=>task.run(async()=>{
    setSaved(null);const result=await api<{reading:Saved|null}>({...context,op:"profile.read"});
    if(!result.reading)throw Error("Ainda não há perfil A03 vigente para esta avaliação.");
    setSaved(result.reading);
   })}>Consultar perfil A03 da avaliação</button>
   {task.feedback}
   {saved&&<><h3 className="font-semibold">A03 · Versão {saved.revision}</h3><ProfileView {...saved}/></>}
  </>}
 </details>;
}
