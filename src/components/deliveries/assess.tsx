"use client";
import {Supplement,fromForm} from "./profile-editor";
import {ProfileView,RaciView} from "../prisma-axes";
import {useState} from "react";
import {products,codes,cents,type Product} from "@/lib/deliveries/contract";
import type {Packet} from "@/lib/deliveries/products";
import {api,box,btn,input,solid,submit,useTask,Assessment,type Session} from "./common";
type Item={id:string;revision:number;date:string;outcome:"approved"|"returned"|"rejected"|null;own:boolean;rationale:string|null;payload:Packet|null};
const states={approved:"Aprovada",returned:"Devolvida",rejected:"Rejeitada"};
export function Assess(session:Session){
 const [code,setCode]=useState<Product>("A01");
 const {data,context}=session,task=useTask();
 const expected=Object.fromEntries(data.streams.filter(x=>codes.includes(x.stream as Product)).map(x=>[x.stream,x.revision]));
 return <section className="space-y-4">
  <div className="flex flex-wrap items-center justify-between gap-3">
   <h2 className="text-xl font-bold">Produtos do Assess</h2>
   <button className={btn} disabled={task.busy} onClick={()=>task.run(()=>api({...context,op:"product.export",code:"all",expected}),"Arquivo preparado.")}>Exportar oito aprovados</button>
  </div>
  {task.feedback}
  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{codes.map(c=>
   <button key={c} className={(c===code?"border-teal-300 bg-teal-300/10":"border-slate-600")+" rounded-xl border p-3 text-left"} aria-pressed={code===c} onClick={()=>setCode(c)}>
    <span className="block font-semibold text-teal-200">{c} · {expected[c]?"v"+expected[c]:"Sem versão"}</span>{products[c][0]}</button>)}</div>
  <Editor key={code} {...session} code={code} expected={expected[code]??0}/>
 </section>;
}
function Editor({context,data,reload,code,expected}:Session&{code:Product;expected:number}){
 const [count,setCount]=useState(1),[versions,setVersions]=useState<Item[]>([]),[seed,setSeed]=useState<Item|null>(null);
 const task=useTask(),labels=products[code].slice(1);
 const history=async()=>{
  setVersions([]);const result=await api<{items:Item[]}>({...context,op:"product.history",code});setVersions(result.items);
 };
 const refresh=async()=>{await reload();await history();};
 return <fieldset disabled={task.busy} className="min-w-0 space-y-4">
  <div className="flex flex-wrap items-center justify-between gap-3">
   <h3 className="text-lg font-semibold">{code} · {products[code][0]}</h3>
   <button type="button" className={btn} onClick={()=>task.run(refresh)}>Consultar versões</button>
  </div>
  {task.feedback}
  {versions.map(v=><details key={v.id} className={box} open={v.revision===expected}>
   <summary className="cursor-pointer font-semibold">Versão {v.revision} · {v.outcome?states[v.outcome]:"Aguardando revisão"} · {new Date(v.date).toLocaleDateString("pt-BR")}</summary>
   {v.payload?<>
    {v.payload.entries.map((row,i)=><dl key={i} className="grid gap-2 border-t border-slate-700 pt-3 sm:grid-cols-2">
     {row.map((cell,j)=><div key={j}><dt className="text-teal-200">{labels[j]}</dt><dd className="whitespace-pre-line">{cell}</dd></div>)}
     {code==="A07"&&<div><dt>Saldo potencial</dt><dd>{((cents(row[2])-cents(row[1]))/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"})}</dd></div>}
    </dl>)}
    <p>Fontes · {v.payload.refs.map(r=>r.ref).join(", ")}</p>
    {v.payload.radar&&<div className="space-y-2"><p>PRISMA · {v.payload.radar.scope} · IMP {v.payload.radar.maturityIndex??"pendente"}</p>
     {v.payload.radar.dimensions.map(d=><details key={d.id}>
      <summary>{d.name} · {d.score??"sem nota"} · Gap {d.gap??"sem referência"}</summary>
      {d.criteria.map(c=><p key={c.id}>{c.id} · {c.score??c.status} · {v.payload?.radar?.rationaleByCriterion[c.id]} · {v.payload?.radar?.evidenceByCriterion[c.id]?.join(", ")}</p>)}
     </details>)}</div>}
    {v.payload.profile?<ProfileView profile={v.payload.profile} raci={v.payload.raci??[]} reviewed={v.outcome==="approved"}/>:v.payload.raci&&<RaciView rows={v.payload.raci}/>}
    {v.rationale&&<p>Parecer · {v.rationale}</p>}
    {v.revision===expected&&<>
     <button className={btn} onClick={()=>{setSeed(v);setCount(v.payload!.entries.length);}}>Usar como base</button>
     {v.outcome==="approved"&&<button className={solid} onClick={()=>task.run(()=>api({...context,op:"product.export",code,expected:{[code]:expected}}),"Arquivo preparado.")}>Baixar Excel</button>}
     {!v.outcome&&(v.own?<p>A revisão exige outro avaliador autorizado.</p>:<form className="space-y-3" onSubmit={e=>{
      const f=submit(e);void task.run(async()=>{
       await api({...context,op:"product.review",code,id:v.id,expected,outcome:f.get("outcome"),rationale:f.get("rationale"),approvedNA:f.getAll("approvedNA")});await refresh();
      },"Parecer registrado.");
     }}>
      {v.payload.profile?.criteria.filter(x=>x.value==="NA").map(x=><label key={x.id} className="block"><input type="checkbox" name="approvedNA" value={x.id}/> Confirmar NA de {x.id} · {x.reason}</label>)}
      <label>Decisão<select className={input} name="outcome" required defaultValue=""><option value="">Escolha</option><option value="approved">Aprovar</option><option value="returned">Solicitar ajustes</option><option value="rejected">Rejeitar</option></select></label>
      <label className="block">Justificativa<textarea name="rationale" className={input} required maxLength={1500}/></label>
      <button className={btn}>Registrar parecer</button></form>)}
    </>}
   </>:<p>Fontes, avaliação ou metas mudaram. Gere outra versão com os dados vigentes.</p>}
  </details>)}
  <form key={String(expected)+seed?.id} className={box} onSubmit={e=>{
   const form=submit(e);
   void task.run(async()=>{
    const entries=Array.from({length:count},(_,i)=>labels.map((_,j)=>form.get(i+"-"+j)));
    await api({...context,op:"product.save",code,expected,entries,assessment:form.get("assessment"),...fromForm(form)});
    setCount(1);setSeed(null);await refresh();
   },"Versão registrada para revisão.");
  }}>
   <h4 className="font-semibold">Preparar versão {expected+1}</h4>
   {code==="A03"&&<><Assessment name="assessment" label="Avaliação PRISMA" data={data} initial={seed?.payload?.radar?.assessmentId}/><p>O radar fornece as notas. Uma avaliação preliminar permite somente preparar a versão.</p></>}
   {code==="A06"&&<p>Use os dias 1 a 90 do plano.</p>}
   {code==="A07"&&<p>Use o mesmo período e valores em reais, sem separador de milhar. O saldo é uma hipótese.</p>}
   {Array.from({length:count},(_,i)=><fieldset key={i} className="grid min-w-0 gap-3 sm:grid-cols-2">
    <legend className="mb-3 text-teal-200">Registro {i+1}</legend>
    {labels.map((label,j)=><label key={label}>{label}<textarea required name={i+"-"+j} defaultValue={seed?.payload?.entries[i]?.[j]} className={input} maxLength={1500}/></label>)}
   </fieldset>)}
   {code!=="A03"&&<div className="flex flex-wrap gap-2">
    <button className={btn} disabled={count===30} type="button" onClick={()=>setCount(count+1)}>Adicionar registro</button>
    {count>1&&<button className={btn} type="button" onClick={()=>setCount(count-1)}>Remover último</button>}</div>}
   <Supplement code={code} sources={data.sources} seed={seed?.payload??undefined}/>
   <fieldset><legend>Fontes do caso</legend>{["A02","A03","A06"].includes(code)&&<p>As fontes escolhidas no perfil e na RACI já estão incluídas. Selecione também as demais fontes usadas, inclusive as do radar.</p>}{data.sources.map(s=><label key={s.id} className="block py-2">
    <input type="checkbox" name="refs" value={s.id} defaultChecked={seed?.payload?.refs.some(r=>r.id===s.id)}/> {s.ref} · {s.id}</label>)}
    {!data.sources.length&&<p>O caso precisa de uma evidência ativa.</p>}</fieldset>
   <button className={solid} disabled={!data.sources.length}>Gerar versão</button>
  </form>
 </fieldset>;
}
