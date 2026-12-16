"use client";
import {useState} from "react";
import {complements,management,operational,pillars,PROFILE_VERSION,raciLabels,position} from "@/lib/prisma/framework";
import type {Packet} from "@/lib/deliveries/products";
import {btn,input,type Data} from "./common";

type Sources=Data["sources"];
const detail="min-w-0 space-y-3 rounded-xl border border-slate-700 bg-slate-950/50 p-3";
const title="cursor-pointer font-semibold text-teal-200";
function Source({name,sources,value}:{name:string;sources:Sources;value?:string}){
 return <label className="block">Fonte de {name}<select required className={input} name={name+"-source"} defaultValue={value??""}>
  <option value="">Vincular evidência</option>
  {sources.map(s=><option key={s.id} value={s.id}>{s.ref} · {s.id}</option>)}
 </select></label>;
}
function Criterion({criterion:c,sources,seed}:{criterion:typeof complements[number];sources:Sources;seed?:Packet}){
 const row=seed?.profile?.criteria.find(r=>r.id===c.id);
 const [value,setValue]=useState(String(row?.value??"NE"));
 const scored=value!=="NE"&&value!=="NA";
 return <details className={detail}>
  <summary className={title}>{c.id} · {c.name} · {value}</summary>
  <p>{c.evidence}</p>
  <label className="block">Nota de {c.id}<select className={input} name={c.id} value={value} onChange={e=>setValue(e.target.value)}>
   <option value="NE">NE · Evidência insuficiente</option><option value="NA">NA · Não aplicável, sujeito a revisão</option>
   {c.anchors.map((x,i)=><option key={i} value={i}>{i} · {x}</option>)}
  </select></label>
  {scored&&<><p className="text-violet-200">{c.anchors[Number(value)]}</p><Source sources={sources} name={c.id} value={row?.source}/></>}
  <label className="block"><input type="checkbox" name={c.id+"-required"} defaultChecked={row?.required}/> Obrigatório no recorte</label>
  <label className="block">Justificativa de {c.id}<textarea name={c.id+"-reason"} className={input} required={value!=="NE"} defaultValue={row?.reason} maxLength={600}/></label>
  <details className="space-y-3"><summary className="cursor-pointer">Medição, limitações e plano de ação</summary>
   {scored&&<div className="grid gap-2 sm:grid-cols-3">
    <label>Numerador<input type="number" step="any" name={c.id+"-n"} className={input} defaultValue={row?.measure?.numerator}/></label>
    <label>Denominador<input type="number" step="any" name={c.id+"-d"} className={input} defaultValue={row?.measure?.denominator}/></label>
    <label>Unidade<input maxLength={60} name={c.id+"-unit"} className={input} defaultValue={row?.measure?.unit}/></label>
   </div>}
   {(["limit","gap","action","owner","due"] as const).map((k,i)=><label key={k} className="block">
    {["Limitação","Lacuna","Ação","Responsável","Prazo"][i]}
    <input className={input} type={k==="due"?"date":"text"} maxLength={k==="owner"?200:600} name={c.id+"-"+k} defaultValue={row?.[k]}/>
   </label>)}
  </details>
 </details>;
}
function ProfileFields({sources,seed}:{sources:Sources;seed?:Packet}){
 const p=seed?.profile;
 const [a,setA]=useState(p?.a.level??"NE"),[b,setB]=useState(p?.b.level??"NE"),[target,setTarget]=useState(p?.target?.level??"");
 return <div className={detail}>
  <h4 className="text-lg font-semibold">Cinco pilares · Duas leituras</h4>
  <p>O radar fornece Processos e governança. Os outros quatro pilares complementam o diagnóstico. O IMP mantém a escala 0–6 do primeiro pilar.</p>
  <div className="grid gap-3 sm:grid-cols-2">
   <label>Universo analisado<input required name="universe" className={input} defaultValue={p?.universe} maxLength={600}/></label>
   <label>Amostra do recorte<input required name="sample" className={input} defaultValue={p?.sample} maxLength={600}/></label>
  </div>
  <label className="block">Cobertura mínima complementar definida para o caso (%, opcional)<input type="number" step="any" min={0} max={100} name="minimum" className={input} defaultValue={p?.minimum??""}/></label>
  <p>Sem evidência, mantenha NE. A0 exige ausência comprovada e B0 exige comprovação do trabalho manual. Cada nível requer fundamento próprio.</p>
  <div className="grid min-w-0 gap-3 sm:grid-cols-2">
   {(["A","B"] as const).map(axis=>{
    const isA=axis==="A",level=isA?a:b,previous=isA?p?.a:p?.b,scale=isA?management:operational;
    return <fieldset key={axis} className={detail}>
     <legend className={isA?"text-teal-200":"text-violet-200"}>{isA?"A · Gestão":"B · Operação"}</legend>
     <label className="block">Eixo {axis} observado<select className={input} name={axis} value={level} onChange={e=>(isA?setA:setB)(e.target.value)}>
      <option value="NE">NE · Evidência insuficiente</option>
      {scale.map(([code,label])=><option key={code} value={code}>{code} · {label}</option>)}
     </select></label>
     <p>{scale.find(l=>l[0]===level)?.[2]}</p>
     {level!=="NE"&&<Source sources={sources} name={axis} value={previous?.source}/>}
     <label className="block">Fundamento de {axis}<textarea key={level} name={axis+"-reason"} className={input} required={level!=="NE"} defaultValue={previous?.level===level?previous.reason:""} maxLength={600}/></label>
    </fieldset>;
   })}
  </div>
  <p aria-live="polite" className="rounded-lg bg-slate-800 p-3">Leitura exploratória · {position(a,b)??"Fora da matriz por evidência insuficiente"}</p>
  <label className="block">Estágio operacional desejado<select className={input} name="target" value={target} onChange={e=>setTarget(e.target.value)}>
   <option value="">Sem alvo definido</option>
   {operational.map(([code,name])=><option key={code} value={code}>{code} · {name}</option>)}
  </select></label>
  {target&&<><p>É possível manter ou reduzir a delegação. Justifique a escolha.</p>
   {(["value","risk","mandate"] as const).map((k,i)=><label className="block" key={k}>{["Valor esperado","Riscos e mitigação","Alçada para decidir"][i]}
    <input className={input} required name={k} defaultValue={p?.target?.[k]} maxLength={600}/></label>)}</>}
  {(b==="B4"||target==="B4")&&<label className="block">Limites, supervisão, intervenção e reversão<textarea name="supervision" className={input} defaultValue={p?.supervision} required maxLength={800}/></label>}
  <p>Abra cada critério aplicável. A nota zero requer fonte e justificativa. Somente o NA confirmado pelo revisor sai da cobertura.</p>
  {pillars.slice(1).map(pillar=><div className="min-w-0 space-y-2" key={pillar.name}>
   <h5 className="font-semibold text-violet-200">{pillar.name}</h5>
   {pillar.dimensions.map(d=><div key={d.id} className="space-y-2"><p>{d.id} · {d.name}</p>
    {d.criteria.map(c=><Criterion key={c.id} criterion={c} sources={sources} seed={seed}/>)}
   </div>)}
  </div>)}
 </div>;
}
export function Supplement({code,sources,seed}:{code:string;sources:Sources;seed?:Packet}){
 const [profile,setProfile]=useState(Boolean(seed?.profile)),[raci,setRaci]=useState(Boolean(seed?.raci));
 const [count,setCount]=useState(seed?.raci?.length??1);
 if(!["A02","A03","A06"].includes(code))return null;
 return <div className="space-y-4">
  {code==="A03"&&<label className="block py-2"><input type="checkbox" name="profile" checked={profile} onChange={e=>setProfile(e.target.checked)}/> Incluir perfil dos cinco pilares e eixos A × B</label>}
  {profile&&<ProfileFields sources={sources} seed={seed}/>}
  <p>Use a RACI quando houver dúvida sobre responsáveis, decisões ou passagens de trabalho. Ela ajuda a conferir P04, P05 e PE03.</p>
  <label className="block py-2"><input name="raci" type="checkbox" checked={raci} onChange={e=>setRaci(e.target.checked)}/> Incluir matriz RACI</label>
  {raci&&<div className="space-y-3">
   <p>Indique pelo menos um executor e um único responsável final por atividade. Separe os nomes com vírgulas. C e I são opcionais. A matriz documenta as funções e preserva as permissões do sistema.</p>
   {Array.from({length:count},(_,j)=>{
    const row=seed?.raci?.[j],name="RACI "+(j+1);
    return <fieldset key={name} className={detail}>
     <legend>{name}</legend><label className="block">Atividade ou decisão<input className={input} required name="activity" defaultValue={row?.activity} maxLength={240}/></label>
     <div className="grid gap-3 sm:grid-cols-2">
      {(["r","a","c","i"] as const).map(k=><label key={k}>{raciLabels[k]}
       <input name={name+k} className={input} required={k==="r"||k==="a"} maxLength={k==="a"?120:600} defaultValue={k==="a"?row?.a:row?.[k].join(", ")}/>
      </label>)}
     </div>
     <Source name={name} sources={sources} value={row?.source}/>
    </fieldset>;
   })}
   <button className={btn} disabled={count>=30} type="button" onClick={()=>setCount(count+1)}>Adicionar atividade</button>
   {count>1&&<button className={btn} type="button" onClick={()=>setCount(count-1)}>Remover última atividade</button>}
  </div>}
 </div>;
}

export function fromForm(f:FormData){
 const read=(name:string)=>String(f.get(name)??"").trim();
 const list=(name:string)=>read(name).split(/[,;\n]/).map(x=>x.trim()).filter(Boolean);
 const axis=(id:string)=>({level:read(id),reason:read(id+"-reason"),source:read(id+"-source")});
 const profile=f.has("profile")?{
  version:PROFILE_VERSION,universe:read("universe"),sample:read("sample"),minimum:read("minimum")?Number(read("minimum")):null,
  a:axis("A"),b:axis("B"),target:read("target")?{level:read("target"),value:read("value"),risk:read("risk"),mandate:read("mandate")}:null,
  supervision:read("supervision"),criteria:complements.map(({id})=>{
   const field=(k:string)=>read(id+"-"+k),value=read(id);
   const measure=field("n")||field("d")||field("unit")?{numerator:field("n")?Number(field("n")):null,denominator:field("d")?Number(field("d")):null,unit:field("unit")}:undefined;
   return {id,value:/^[0-6]$/.test(value)?Number(value):value,required:f.has(id+"-required"),reason:field("reason"),source:field("source"),measure,
    limit:field("limit"),gap:field("gap"),action:field("action"),owner:field("owner"),due:field("due")};
  })
 }:undefined;
 const raci=f.has("raci")?f.getAll("activity").map((activity,i)=>{
  const k="RACI "+(i+1);
  return {activity,r:list(k+"r"),a:read(k+"a"),c:list(k+"c"),i:list(k+"i"),source:read(k+"-source")};
 }):undefined;
 const refs=new Set(f.getAll("refs").map(String));
 for(const [key,value] of f.entries())if(key.endsWith("-source")&&value)refs.add(String(value));
 return {profile,raci,refs:[...refs]};
}
