"use client";
import Link from "next/link";
import { ArrowUpRight, Activity, CheckCircle2, CircleGauge, Layers3, TrendingUp, Workflow } from "lucide-react";
import { useDemoOperations } from "@/components/demo-operations-provider";

import { PrismaProcessRadar } from "@/components/prisma-process-radar";

export default function Operations(){
const {processes:demoProcesses,initiatives:demoInitiatives,getProcessName}=useDemoOperations();
const active=demoInitiatives.filter(i=>i.status==="Em andamento").length;
const completed=demoInitiatives.filter(i=>i.status==="Concluída").length;
const average=demoProcesses.length?demoProcesses.reduce((sum,p)=>sum+p.maturity,0)/demoProcesses.length:0;
const metrics=[
 {label:"Processos catalogados",value:String(demoProcesses.length).padStart(2,"0"),icon:Layers3,detail:"Inventário demonstrativo"},
 {label:"Iniciativas em andamento",value:String(active).padStart(2,"0"),icon:Activity,detail:"Execução ativa"},
 {label:"Iniciativas concluídas",value:String(completed).padStart(2,"0"),icon:CheckCircle2,detail:"Entregas finalizadas"},
 {label:"Maturidade média",value:average.toLocaleString("pt-BR",{maximumFractionDigits:1}),icon:CircleGauge,detail:"Escala ilustrativa de 1 a 3"}
];
const areaCounts=Object.entries(demoProcesses.reduce<Record<string,number>>((acc,p)=>{acc[p.area]=(acc[p.area]??0)+1;return acc},{})).sort((a,b)=>b[1]-a[1]);
const statusCounts=[
 {name:"Concluídas",count:completed,color:"bg-emerald-400"},
 {name:"Em andamento",count:active,color:"bg-sky-400"},
 {name:"Planejadas",count:demoInitiatives.filter(i=>i.status==="Planejada").length,color:"bg-amber-400"}
];
const processStatusColor:Record<string,string>={"Monitorado":"bg-emerald-400/15 text-emerald-200","Em transformação":"bg-sky-400/15 text-sky-200","Em diagnóstico":"bg-amber-400/15 text-amber-200","Mapeado":"bg-white/10 text-slate-200"};
return <div className="space-y-7">
 <section className="relative overflow-hidden rounded-3xl border border-cyan-300/15 bg-gradient-to-r from-[#092332] via-[#102c3d] to-[#163b47] p-7 md:p-10">
  <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full bg-teal-400/10 blur-3xl"/>
  <div className="relative flex flex-wrap items-end justify-between gap-6">
   <div className="max-w-2xl"><p className="mb-3 text-xs font-semibold uppercase tracking-[.22em] text-teal-300">Inteligência operacional · EVOLVE</p><h2 className="text-3xl font-bold tracking-tight md:text-5xl">Transformar processos.<br/><span className="text-teal-300">Impulsionar resultados.</span></h2><p className="mt-4 max-w-xl text-sm leading-7 text-slate-300">Uma visão integrada da maturidade, do portfólio de processos e das iniciativas de transformação.</p></div>
   <Link href="/jornada" className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-teal-300">Explorar jornada <ArrowUpRight size={17}/></Link>
  </div>
 </section>
 <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-semibold uppercase tracking-widest text-teal-300">Visão geral</p><h3 className="mt-1 text-xl font-bold">Indicadores executivos</h3></div><span className="rounded-full border border-teal-300/30 bg-teal-300/10 px-3 py-2 text-xs text-teal-200">Dados fictícios · ambiente demonstrativo</span></div>
 <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Indicadores executivos">{metrics.map(({label,value,icon:Icon,detail})=><article key={label} className="rounded-2xl border border-white/10 bg-[#142234] p-6 shadow-lg shadow-black/10"><div className="flex items-center justify-between"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-400/10 text-teal-300"><Icon size={23}/></span><TrendingUp size={16} className="text-slate-500"/></div><p className="mt-5 text-4xl font-bold tracking-tight">{value}</p><p className="mt-2 text-sm font-semibold">{label}</p><p className="mt-1 text-xs text-slate-400">{detail}</p></article>)}</section>
 <PrismaProcessRadar />
 <div className="grid gap-5 lg:grid-cols-3">
  <section className="rounded-2xl border border-white/10 bg-[#142234] p-6"><h3 className="text-lg font-bold">Maturidade por processo</h3><p className="mt-1 text-xs text-slate-400">Pontuação demonstrativa · escala de 1 a 3</p><div className="mt-7 space-y-5">{demoProcesses.map(p=><div key={p.id}><div className="mb-2 flex justify-between gap-3 text-xs"><span className="truncate text-slate-200">{p.name}</span><span className="font-bold text-teal-300">{p.maturity}/3</span></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-teal-300" style={{width:`${Math.min(100,p.maturity/3*100)}%`}}/></div></div>)}</div></section>
  <section className="rounded-2xl border border-white/10 bg-[#142234] p-6"><h3 className="text-lg font-bold">Status das iniciativas</h3><p className="mt-1 text-xs text-slate-400">Distribuição do portfólio demonstrativo</p><div className="mt-8 flex items-center justify-center"><div className="flex h-40 w-40 items-center justify-center rounded-full" style={{background:`conic-gradient(#34d399 0% ${completed/Math.max(1,demoInitiatives.length)*100}%,#38bdf8 ${completed/Math.max(1,demoInitiatives.length)*100}% ${(completed+active)/Math.max(1,demoInitiatives.length)*100}%,#fbbf24 ${(completed+active)/Math.max(1,demoInitiatives.length)*100}% 100%)`}}><div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-[#142234]"><strong className="text-3xl">{demoInitiatives.length}</strong><span className="text-xs text-slate-400">iniciativas</span></div></div></div><div className="mt-6 space-y-3">{statusCounts.map(s=><div key={s.name} className="flex items-center justify-between text-sm"><span className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${s.color}`}/>{s.name}</span><span className="font-semibold">{s.count}</span></div>)}</div></section>
  <section className="rounded-2xl border border-white/10 bg-[#142234] p-6"><h3 className="text-lg font-bold">Processos por área</h3><p className="mt-1 text-xs text-slate-400">Distribuição no inventário</p><div className="mt-8 space-y-6">{areaCounts.map(([area,count])=><div key={area}><div className="mb-2 flex justify-between gap-3 text-xs"><span>{area}</span><strong>{count}</strong></div><div className="h-3 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-300" style={{width:`${count/Math.max(1,demoProcesses.length)*100}%`}}/></div></div>)}</div></section>
 </div>
 <div className="grid gap-5 xl:grid-cols-2">
  <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#142234]"><div className="flex items-center justify-between gap-3 p-6"><h3 className="text-lg font-bold">Processos em destaque</h3><Link href="/operacoes/processos" className="flex items-center gap-1 text-xs text-teal-300 hover:underline">Ver todos <ArrowUpRight size={15}/></Link></div><div className="overflow-x-auto"><table className="w-full min-w-[510px] text-left text-xs"><thead className="bg-white/5 text-slate-400"><tr><th className="px-5 py-3">Processo</th><th className="px-4 py-3">Área</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Maturidade</th></tr></thead><tbody>{demoProcesses.map(p=><tr key={p.id} className="border-t border-white/5"><td className="px-5 py-4 font-medium">{p.name}</td><td className="px-4 py-4 text-slate-300">{p.area}</td><td className="px-4 py-4"><span className={`whitespace-nowrap rounded-full px-2.5 py-1 ${processStatusColor[p.status]}`}>{p.status}</span></td><td className="px-4 py-4">{p.maturity}/3</td></tr>)}</tbody></table></div></section>
  <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#142234]"><div className="flex items-center justify-between gap-3 p-6"><h3 className="text-lg font-bold">Iniciativas recentes</h3><Link href="/operacoes/iniciativas" className="flex items-center gap-1 text-xs text-teal-300 hover:underline">Ver todas <ArrowUpRight size={15}/></Link></div><div className="overflow-x-auto"><table className="w-full min-w-[540px] text-left text-xs"><thead className="bg-white/5 text-slate-400"><tr><th className="px-5 py-3">Iniciativa</th><th className="px-4 py-3">Processo</th><th className="px-4 py-3">Progresso</th><th className="px-4 py-3">Status</th></tr></thead><tbody>{demoInitiatives.map(i=><tr key={i.id} className="border-t border-white/5"><td className="px-5 py-4 font-medium">{i.title}</td><td className="px-4 py-4 text-slate-300">{getProcessName(i.processId)}</td><td className="px-4 py-4"><div className="flex items-center gap-2"><div className="h-2 w-16 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-teal-400" style={{width:`${i.progress}%`}}/></div><span>{i.progress}%</span></div></td><td className="px-4 py-4">{i.status}</td></tr>)}</tbody></table></div></section>
 </div>
 <p className="flex items-center gap-2 text-xs text-slate-400"><Workflow size={15}/> Protótipo demonstrativo: dados compartilhados durante a navegação, sem autenticação nem persistência.</p>
</div>
}