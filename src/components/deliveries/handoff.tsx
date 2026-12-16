"use client";
import {useState} from "react";
import {handoffLabels} from "@/lib/deliveries/contract";
import type {Handoff} from "@/lib/deliveries/handoff";
import {api,box,btn,input,solid,submit,useTask,type Session} from "./common";
import type {RaciRow} from "@/lib/prisma/framework";
import {RaciView} from "../prisma-axes";
type Chain={responsibilities:{revision:number;rows:RaciRow[]}|null;actions:{id:string;description:string;owner_id:string}[];metrics:{id:string;name:string;unit:string;baseline:string;target:string;linked:boolean}[];
 opportunity:{id:string;entries:string[][]}|null;
 items:{id:string;own:boolean;outcome:string|null;revision:number;rationale:string|null;payload:(Handoff&{intervention:string})|null}[]};
export function Receipt({context,data}:Session){
 const [chain,setChain]=useState<Chain|null>(null),task=useTask();
 const refresh=async()=>{setChain(null);setChain(await api<Chain>({...context,op:"handoff.list"}));};
 const metrics=chain?.metrics.filter(x=>!x.linked);
 return <fieldset disabled={task.busy} className="min-w-0 space-y-4">
  <h2 className="text-xl font-bold">Aceite da entrega · Execute e Monitor</h2>
  <p>Associe uma oportunidade de A05 a uma iniciativa do caso aprovado e a um indicador com linha de base. Outro revisor deve confirmar os testes e a evidência antes de concluir a iniciativa.</p>
  <button className={btn} onClick={()=>task.run(refresh)}>Consultar iniciativas e indicadores</button>
  {task.feedback}
  {chain&&<>
   {chain.responsibilities&&<details className={box}><summary className="cursor-pointer">RACI do A06 · versão {chain.responsibilities.revision}</summary><RaciView rows={chain.responsibilities.rows}/></details>}
   {chain.items.map(item=>{
    const h=item.payload;
    return <article className={box} key={item.id}>
     <h3 className="text-lg font-semibold">Entrega {item.revision} · {item.outcome==="approved"?"Aceita":item.outcome==="rejected"?"Rejeitada":item.outcome==="returned"?"Devolvida":"Em revisão"}</h3>
     {!h?<p>Fonte indisponível.</p>:<>
      <p>A05 · {h.opportunity} · Linha {h.position+1} · {h.intervention}</p>
      <p>Iniciativa {h.action} · {h.description} · Responsável {h.owner}</p>
      <p>Indicador {h.metric} · Base {h.baseline} · Meta {h.target} {h.unit} · {h.direction==="increase"?"Aumentar":"Reduzir"}</p>
      <p>Fontes · {[...new Set(h.refs.map(x=>x.ref))].join(", ")} · Comprovante {h.delivery}</p>
      <dl className="grid gap-3 sm:grid-cols-2">{Object.entries(handoffLabels).map(([key,label])=>
       <div key={key}><dt className="text-teal-200">{label}</dt><dd>{h.details[key as keyof typeof handoffLabels]}</dd></div>)}</dl>
      {item.rationale&&<p>Parecer · {item.rationale}</p>}
      {!item.outcome&&!item.own&&<form className="space-y-3" onSubmit={e=>{
       const f=submit(e);void task.run(async()=>{
        await api({...context,op:"handoff.review",id:item.id,outcome:f.get("outcome"),rationale:f.get("rationale")});await refresh();
       },"Parecer registrado.");
      }}>
       <label className="block">Decisão de entrega<select className={input} required name="outcome" defaultValue="">
        <option value="">Escolha</option><option value="approved">Aceitar, concluir iniciativa e vincular indicador</option>
        <option value="returned">Pedir ajustes</option><option value="rejected">Rejeitar</option></select></label>
       <label className="block">Justificativa da revisão<textarea className={input} name="rationale" maxLength={1500} required/></label>
       <button className={solid}>Registrar decisão</button></form>}
     </>}
    </article>;
   })}
   {!chain.opportunity?<p>É necessária uma versão aprovada de A05 com fontes vigentes.</p>:!metrics?.length||!chain.actions.length?
    <p>Cadastre no ciclo uma iniciativa e um indicador disponível com linha de base no mesmo caso aprovado.</p>:
    <form className={box} onSubmit={e=>{
     const f=submit(e);void task.run(async()=>{
      await api({...context,op:"handoff.submit",opportunity:chain.opportunity?.id,position:Number(f.get("position")),action:f.get("action"),
       metric:f.get("metric"),delivery:f.get("delivery"),details:Object.fromEntries(Object.keys(handoffLabels).map(k=>[k,f.get(k)]))});await refresh();
     },"Entrega encaminhada para revisão.");
    }}>
     <label className="block">Oportunidade de A05<select className={input} required defaultValue="" name="position">
      <option value="">Selecione</option>{chain.opportunity.entries.map((row,i)=><option key={i} value={i}>{i+1} · {row[0]} · {row[1]}</option>)}</select></label>
     <label className="block">Iniciativa<select className={input} name="action" required defaultValue="">
      <option value="">Selecione</option>{chain.actions.map(x=><option key={x.id} value={x.id}>{x.id} · {x.description} · {x.owner_id}</option>)}</select></label>
     <label className="block">Indicador com linha de base<select className={input} name="metric" required defaultValue="">
      <option value="">Selecione</option>{metrics.map(x=><option key={x.id} value={x.id}>{x.id} · {x.name} · {x.baseline} → {x.target} {x.unit}</option>)}</select></label>
     <div className="grid gap-4 sm:grid-cols-2">{Object.entries(handoffLabels).map(([k,label])=>
      <label key={k}>{label}<textarea className={input} name={k} maxLength={1000} required/></label>)}</div>
     <label className="block">Evidência da entrega<select className={input} name="delivery" required defaultValue="">
      <option value="">Selecione</option>{data.sources.map(x=><option key={x.id} value={x.id}>{x.ref} · {x.id}</option>)}</select></label>
     <button className={solid}>Encaminhar entrega para revisão</button>
    </form>}
  </>}
 </fieldset>;
}
