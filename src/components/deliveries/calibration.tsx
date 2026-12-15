"use client";
import {useState} from "react";
import type {createPrismaStore} from "@/lib/prisma/radar-postgres";
import {PROCESS_CATALOG} from "@/lib/prisma/catalog";
import {api,box,btn,input,solid,submit,useTask,Assessment,type Session} from "./common";
type Pair=Awaited<ReturnType<ReturnType<typeof createPrismaStore>["calibration"]>>;
type Item={id:string;revision:number;payload:{pair:Pair;mode:string;sample:string;decisions:{id:string;choice:string;rationale:string;anchor:string}[]}|null};
const metric=(p:Pair)=>p.agreement===null?"Sem notas pareadas":p.exact+" de "+p.paired+" coincidem · "+(p.agreement*100).toLocaleString("pt-BR",{maximumFractionDigits:1})+"%";
function Summary({pair:p}:{pair:Pair}){
 return <div><p className="font-semibold text-teal-200">{metric(p)}</p>
  <p>{p.large} com diferença de 2 ou mais · {p.differentStates} com estados distintos · {p.neNa} envolvendo NE ou NA</p></div>;
}
export function Calibration({context,data,reload}:Session){
 const [items,setItems]=useState<Item[]>([]),[pair,setPair]=useState<Pair|null>(null),task=useTask();
 const refresh=async()=>{
  setPair(null);setItems([]);await reload();
  setItems((await api<{items:Item[]}>({...context,op:"calibration.history"})).items);
 };
 const rows=pair?.criteria.filter(c=>c.first!==c.second||c.differentSources)??[],last=items[0];
 return <fieldset disabled={task.busy} className="min-w-0 space-y-4">
  <h2 className="text-xl font-semibold">Calibração metodológica</h2>
  <p>Use duas avaliações independentes no mesmo recorte. Registre um caso manual e um automatizado separadamente. O consenso preserva as avaliações originais e mantém a rubrica vigente.</p>
  <button className={btn} onClick={()=>task.run(refresh,"Histórico atualizado.")}>Consultar rodadas</button>
  {task.feedback}
  {items.map(item=><details key={item.id} className={box}>
   <summary className="cursor-pointer">Rodada {item.revision} · {item.payload?metric(item.payload.pair):"Fontes indisponíveis"}</summary>
   {item.payload&&<>
    <p>{item.payload.mode==="manual"?"Manual":"Automatizado"} · {item.payload.sample}</p>
    <Summary pair={item.payload.pair}/>
    {item.payload.decisions.map(d=><p key={d.id}>{d.id} · Consenso {d.choice} · {d.rationale} · Âncora proposta — {d.anchor}</p>)}
   </>}
  </details>)}
  <form className={box} onChange={()=>setPair(null)} onSubmit={e=>{
   const f=submit(e);void task.run(async()=>{
    await refresh();setPair(await api<Pair>({...context,op:"calibration.compare",first:f.get("first"),second:f.get("second")}));
   });
  }}>
   <div className="grid gap-4 sm:grid-cols-2">
    <Assessment name="first" label="Primeira avaliação" data={data}/><Assessment name="second" label="Segunda avaliação" data={data}/>
   </div>
   <button className={solid}>Comparar avaliadores</button>
  </form>
  {pair&&<form className={box} onSubmit={e=>{
   const f=submit(e);void task.run(async()=>{
    const decisions=rows.map(({id})=>({id,choice:f.get("choice"+id),rationale:f.get("why"+id),anchor:f.get("anchor"+id)}));
    await api({...context,op:"calibration.save",first:pair.first,second:pair.second,mode:last?.payload?.mode??f.get("mode"),
     sample:last?.payload?.sample??f.get("sample"),prior:last?.id??null,decisions});await refresh();
   },"Consenso registrado. Repita a avaliação de forma independente.");
  }}>
   <h3 className="text-lg font-semibold">Rodada {(last?.revision??0)+1} · {pair.scope}</h3>
   <Summary pair={pair}/>
   {last?.payload?<p>Reavaliação da amostra {last.payload.sample}. Use duas pontuações posteriores ao último consenso.</p>:<>
    <label className="block">Tipo de processo<select name="mode" className={input} defaultValue="" required><option value="">Selecione</option><option value="manual">Manual</option><option value="automated">Automatizado</option></select></label>
    <label className="block">Amostra e universo avaliados<textarea name="sample" className={input} required maxLength={1000}/></label>
   </>}
   {rows.map(c=><fieldset className="min-w-0 space-y-3 rounded-xl bg-slate-950 p-4" key={c.id}>
    <legend className="text-teal-200">{c.id} · {c.name}</legend>
    <p>Primeira · {c.first} / Segunda · {c.second}{c.differentSources?" · Fontes diferentes":""}</p>
    <details><summary>Âncoras atuais</summary>{PROCESS_CATALOG.flatMap(d=>[...d.criteria]).find(x=>x.id===c.id)?.anchors.map((x,i)=><p key={i}>{i} · {x}</p>)}</details>
    <label className="block">Consenso de {c.id}<select className={input} name={"choice"+c.id} defaultValue="" required>
     <option value="">Selecione</option>{(typeof c.first==="number"||typeof c.second==="number")&&[0,1,2,3,4,5,6].map(i=><option key={i}>{i}</option>)}
     <option value="ne">NE</option><option value="na">NA</option><option value="pending">Pendente</option><option value="contradictory">Contraditório</option>
    </select></label>
    <label className="block">Fundamento e evidência de {c.id}<textarea className={input} name={"why"+c.id} required maxLength={1000}/></label>
    <label className="block">Ajuste sugerido ou motivo para manter a âncora de {c.id}<textarea className={input} name={"anchor"+c.id} required maxLength={1000}/></label>
   </fieldset>)}
   <button className={solid} disabled={!pair.paired}>Registrar consenso</button>
  </form>}
 </fieldset>;
}
