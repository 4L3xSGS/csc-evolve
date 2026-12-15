"use client";
import {useState} from "react";
import {api,btn,solid,box,input,submit,useTask,type Context} from "./common";
type Ledger={canValidate:boolean;measurements:{observation_id:string;source_ref:string;metric_id:string;value:string;unit:string;measured_at:string}[];
 business:{id:string;scenarios:{name:string;expected:number}[]}|null;
 items:{id:string;event_key:string;scenario:string;expected_cents:string;actual_cents:string;observation_id:string;own:boolean;validated:boolean;rationale:string|null}[]};
const money=(cents:string|number)=>(Number(cents)/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
export function Benefits({context}:{context:Context}){
 const [ledger,setLedger]=useState<Ledger|null>(null),task=useTask();
 const refresh=async()=>{setLedger(null);setLedger(await api<Ledger>({...context,op:"benefit.list"}));};
 return <fieldset disabled={task.busy} className="min-w-0 space-y-4">
  <h2 className="text-xl font-semibold">Benefícios financeiros</h2>
  <p>Confira se a medição corresponde ao período e às premissas do cenário. Mantenha o benefício previsto e o realizado em colunas separadas. Use o identificador original do lançamento.</p>
  <button className={btn} onClick={()=>task.run(refresh)}>Consultar benefícios</button>
  {task.feedback}
  {ledger&&<>
   {ledger.business&&ledger.measurements.length?<form className={box} onSubmit={e=>{
    const f=submit(e);void task.run(async()=>{
     await api({...context,op:"benefit.record",position:Number(f.get("position")),business:ledger.business?.id,observation:f.get("observation"),
      event:f.get("event"),actual:f.get("actual")});await refresh();
    },"Valor realizado registrado para validação.");
   }}>
    <label className="block">Cenário aprovado em A07<select className={input} name="position" required defaultValue=""><option value="">Selecione</option>
     {ledger.business.scenarios.map((s,i)=><option key={i} value={i}>{s.name} · Estimativa de {money(s.expected)}</option>)}</select></label>
    <label className="block">Medição da iniciativa aceita<select className={input} name="observation" required defaultValue=""><option value="">Selecione</option>
     {ledger.measurements.map(m=><option key={m.observation_id} value={m.observation_id}>{m.metric_id} · {m.value} {m.unit} · {m.source_ref} · {m.measured_at}</option>)}</select></label>
    <label className="block">Identificador contábil<input className={input} required maxLength={100} name="event"/></label>
    <label className="block">Realizado em reais<input className={input} required name="actual" inputMode="decimal"/></label>
    <button className={solid}>Registrar valor realizado</button>
   </form>:<p>Para registrar um valor, aprove A07 e vincule uma medição à entrega aceita.</p>}
   {ledger.items.map(row=><article className={box} key={row.id}>
    <h3 className="font-semibold text-teal-200">{row.event_key} · {row.scenario}</h3>
    <p>Medição {row.observation_id}</p>
    <div className="grid gap-3 sm:grid-cols-3">
     <p>Estimativa · {money(row.expected_cents)}</p><p>Realizado · {money(row.actual_cents)}</p>
     <p>Validado · {row.validated?money(row.actual_cents):"Pendente"}</p>
    </div>
    {row.rationale&&<p>{row.rationale}</p>}
    {ledger.canValidate&&!row.own&&!row.validated&&<form className="space-y-3" onSubmit={e=>{
     const f=submit(e);void task.run(async()=>{await api({...context,op:"benefit.validate",id:row.id,rationale:f.get("rationale")});await refresh();},"Validação registrada.");
    }}>
     <label className="block">Fundamento da validação financeira<textarea name="rationale" className={input} maxLength={1000} required/></label>
     <button className={solid}>Validar valor realizado</button>
    </form>}
   </article>)}
  </>}
 </fieldset>;
}
