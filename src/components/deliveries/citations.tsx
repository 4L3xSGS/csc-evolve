"use client";
import {useState} from "react";
import {api,box,btn,input,solid,submit,useTask} from "./common";
type Citation={id:string;title:string;version:number;line:number;excerpt:string;checksum:string};
type Document={id:string;title:string;current_version:number};
export function References(){
 const [list,setList]=useState<Document[]>([]),[quote,setQuote]=useState<Citation|null>(null),task=useTask();
 return <details className={box}>
  <summary className="cursor-pointer font-semibold">AI-06 · Conferir referência privada</summary>
  <p>Localize um trecho literal na versão TXT atual. A consulta é individual. O texto fica fora do modelo e do parecer compartilhado.</p>
  <fieldset disabled={task.busy} className="min-w-0 space-y-4">
   <form className="space-y-3" onSubmit={e=>{
    const f=submit(e);setQuote(null);setList([]);
    void task.run(async()=>{
     const page=await api<{items:Document[]}>({op:"library.list",query:f.get("q"),offset:0});
     if(!page.items.length)throw Error("Nenhuma fonte disponível.");
     setList(page.items);
    });
   }}>
    <label className="block">Buscar por título, descrição ou categoria<input name="q" maxLength={120} className={input}/></label>
    <button className={btn}>Listar até 20 fontes</button>
   </form>
   {list.length>0&&<form className="space-y-3" onChange={()=>setQuote(null)} onSubmit={e=>{
    const f=submit(e),d=list[Number(f.get("source"))];
    void task.run(async()=>{setQuote(null);setQuote(await api<Citation>({op:"library.cite",id:d.id,version:d.current_version,term:f.get("term")}));});
   }}>
    <label className="block">Documento autorizado<select name="source" className={input}>{list.map((d,i)=>
     <option key={d.id} value={i}>{d.title} · v{d.current_version}</option>)}</select></label>
    <label className="block">Trecho exato, incluindo maiúsculas e acentos<input className={input} name="term" required minLength={3} maxLength={120}/></label>
    <button className={solid}>Conferir trecho</button>
   </form>}
   {task.feedback}
   {quote&&<figure className="space-y-3">
    <blockquote className="whitespace-pre-wrap border-l-2 border-teal-400 px-4">{quote.excerpt}</blockquote>
    <figcaption>{quote.title} · v{quote.version} · Linha {quote.line} · {quote.id}<br/>SHA-256 · {quote.checksum}</figcaption>
   </figure>}
  </fieldset>
 </details>;
}
