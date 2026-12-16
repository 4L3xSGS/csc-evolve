"use client";
import {useState,useEffect} from "react";
import Link from "next/link";
import {api,box,btn,input,solid,submit,useTask,type Context,type Data} from "./common";
import {Assess} from "./assess";
import {Calibration} from "./calibration";
import {Optimize} from "./optimize";
import {Receipt} from "./handoff";
import {Benefits} from "./benefits";
import {References} from "./citations";
import {Library} from "./library";
type Features={library:boolean;radar:boolean;optimize:boolean;model:boolean};
export function DeliveryWorkspace(flags:Features){
 const [tab,setTab]=useState("Assess"),[context,setContext]=useState<Context|null>(null),[data,setData]=useState<Data|null>(null);
 const task=useTask();
 const [authorizationLost,setAuthorizationLost]=useState(false);
 useEffect(()=>{
  const reset=()=>{setContext(null);setData(null);setTab("Assess");setAuthorizationLost(true);};
  window.addEventListener("evolve-delivery-access-lost",reset);
  return ()=>window.removeEventListener("evolve-delivery-access-lost",reset);
 },[]);
 const tabs=["Assess",...(flags.radar?["Calibração"]:[]),...(flags.optimize?["Execute e Monitor","Benefícios","Optimize"]:[]),...(flags.library?["Biblioteca privada"]:[])];
 const session=data&&context?{context,data,reload:async()=>{const current=await api<Data>({...context,op:"open"});setData(prev=>prev===data?current:prev);}}:null;
 return <div className="space-y-5 text-sm text-slate-100">
  {authorizationLost&&<p role="alert" className="text-rose-200">Acesso indisponível. Os dados anteriores foram removidos da tela.</p>}
  <nav className="flex flex-wrap gap-2" aria-label="Áreas de revisão">{tabs.map(t=>
   <button key={t} disabled={task.busy} className={t===tab?solid:btn} aria-pressed={t===tab} onClick={()=>{setAuthorizationLost(false);setTab(t);}}>{t}</button>)}</nav>
  {tab==="Biblioteca privada"?<Library/>:<>
   {session?<div className={box}>
    <h2 className="text-lg font-semibold">{session.data.title}</h2>
    <p>{session.context.objective} · {session.context.caseId} · {session.data.sources.length} fonte(s) disponível(is)</p>
    <div className="flex flex-wrap items-center gap-4">
     <button className={btn} onClick={()=>{setContext(null);setData(null);}}>Trocar caso</button>
     {flags.radar&&<Link className="text-teal-200 underline" href="/workspace/prisma">Abrir PRISMA</Link>}
     <Link href="/workspace/ciclo" className="text-teal-200 underline">Abrir ciclo EVOLVE</Link>
    </div>
   </div>:<form className={box} onSubmit={e=>{
    const f=submit(e),ctx={objective:String(f.get("objective")).trim(),caseId:String(f.get("caseId")).trim()};
    void task.run(async()=>{const current=await api<Data>({...ctx,op:"open"});setAuthorizationLost(false);setContext(ctx);setData(current);});
   }}>
    <div className="grid gap-4 sm:grid-cols-2"><label>Objetivo de Assess<input className={input} required name="objective"/></label>
     <label>Caso de Assess<input className={input} required name="caseId"/></label></div>
    <button disabled={task.busy} className={solid}>Abrir caso</button>{task.feedback}
   </form>}
   {session&&(tab==="Assess"?<Assess {...session}/>:tab==="Calibração"?<Calibration {...session}/>:tab==="Execute e Monitor"?<Receipt {...session}/>:tab==="Benefícios"?<Benefits context={session.context}/>:<><Optimize {...session} model={flags.model}/>{flags.library&&<References/>}</>)}
  </>}
 </div>;
}
