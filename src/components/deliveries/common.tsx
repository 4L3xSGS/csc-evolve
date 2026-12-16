"use client";
import {useState,type FormEvent} from "react";
import type {Body} from "@/lib/deliveries/contract";
export const btn="inline-flex min-h-11 items-center justify-center rounded-xl border border-teal-400/50 px-4 py-2 text-sm font-semibold text-teal-200 hover:bg-teal-300/10 disabled:opacity-50";
export const solid="inline-flex min-h-11 items-center justify-center rounded-xl bg-teal-300 px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-50";
export const box="min-w-0 space-y-4 rounded-2xl border border-slate-700 bg-slate-900 p-4 sm:p-6 [overflow-wrap:anywhere]";
export const input="mt-2 block min-h-11 w-full min-w-0 rounded-lg border border-slate-500 bg-slate-950 px-3 py-2 text-slate-100";
export type Context={objective:string;caseId:string};
export type Data={title:string;sources:{id:string;ref:string}[];streams:{stream:string;revision:number}[];
 history:{assessmentId:string;scope:string;periodStart:string;periodEnd:string;createdAt:string;status:string}[]};
export type Session={context:Context;data:Data;reload:()=>Promise<void>};
export function submit(event:FormEvent<HTMLFormElement>){
 event.preventDefault();return new FormData(event.currentTarget);
}
export async function api<T>(body:Body):Promise<T>{
 const response=await fetch("/api/evolve/deliveries",{method:"POST",headers:{"content-type":"application/json","x-evolve-workspace":"1"},
  cache:"no-store",redirect:"error",body:JSON.stringify(body)});
 if(response.status===401||response.status===403)window.dispatchEvent(new Event("evolve-delivery-access-lost"));
 if(!response.ok)throw Error((await response.json().catch(()=>null))?.error??"Operação indisponível.");
 const file=response.headers.get("content-disposition");
 if(file){
  const url=URL.createObjectURL(await response.blob()),a=document.createElement("a");
  a.href=url;a.download=file.split('"')[1];a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  return undefined as T;
 }
 return response.json();
}
export function useTask(){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 async function run(fn:()=>Promise<unknown>,ok=""){
  if(busy)return;
  setBusy(true);setMessage("");setError("");
  try{await fn();setMessage(ok);}catch(e){setError(e instanceof Error?e.message:"Falha na solicitação.");}
  finally{setBusy(false);}
 }
 return {run,busy,feedback:<>{(busy||message)&&<p role="status" className="text-teal-200">{busy?"Consultando…":message}</p>}
  {error&&<p role="alert" className="text-rose-300">{error}</p>}</>};
}
export function Assessment({data,name,label,initial}:{data:Data;name:string;label:string;initial?:string}){
 return <label className="block min-w-0">{label}<select name={name} className={input} required defaultValue={initial??""}>
 <option value="">Selecione uma avaliação</option>
 {data.history.map(r=><option key={r.assessmentId} value={r.assessmentId}>{r.scope} · {r.periodStart} a {r.periodEnd} · {new Date(r.createdAt).toLocaleString("pt-BR")} · {r.assessmentId.slice(0,8)}</option>)}
 </select></label>;
}
