"use client";
import {useState} from "react";
import {api,box,btn,input,solid,submit,useTask} from "./common";
type DocumentItem={id:string;title:string;description:string;category:string;classification:string;current_version:number;owned:boolean};
type Page={items:DocumentItem[];more:boolean;canWrite:boolean};
async function encode(value:FormDataEntryValue|null){
 if(!(value instanceof File)||!value.size||value.size>2097152)throw Error("Escolha um arquivo de até 2 MiB.");
 const base64=await new Promise<string>((resolve,reject)=>{
  const r=new FileReader();r.onerror=()=>reject(Error("Erro de leitura."));
  r.onload=()=>resolve(String(r.result).split(",")[1]);r.readAsDataURL(value);
 });
 return {name:value.name,mimeType:value.type,base64};
}
const upload=<label className="block">Arquivo TXT ou PDF de até 2 MiB<input className={input} type="file" name="file" required accept=".txt,.pdf"/></label>;
export function Library(){
 const [page,setPage]=useState<Page|null>(null),[query,setQuery]=useState(""),[offset,setOffset]=useState(0);
 const task=useTask();
 async function search(q:string,n:number){
  setPage(null);
  const result=await api<Page>({op:"library.list",query:q,offset:n});
  setQuery(q);setOffset(n);setPage(result);
 }
 return <fieldset disabled={task.busy} className="min-w-0 space-y-4">
  <h2 className="text-xl font-semibold">Biblioteca privada</h2>
  <p>O acesso é definido por organização. Apenas o proprietário pode adicionar versões. PDFs passam pelo verificador local antes do armazenamento.</p>
  <form className={box} onSubmit={e=>{
   const form=submit(e);void task.run(()=>search(String(form.get("q")),0));
  }}>
   <label className="block">Título, descrição ou categoria<input className={input} name="q" maxLength={120}/></label>
   <button className={solid}>Pesquisar documentos</button>
  </form>
  {task.feedback}
  {page?.canWrite&&<details className={box}>
   <summary className="cursor-pointer font-semibold text-teal-200">Novo documento</summary>
   <form className="space-y-4" onSubmit={e=>{
    const form=e.currentTarget,f=submit(e);
    void task.run(async()=>{
     await api({op:"library.new",title:f.get("title"),category:f.get("category"),description:f.get("description"),
      classification:f.get("classification"),file:await encode(f.get("file"))});
     form.reset();await search(query,0);
    },"Documento registrado.");
   }}>
    <label className="block">Título do documento<input className={input} required maxLength={240} name="title"/></label>
    <label className="block">Descrição<textarea className={input} maxLength={4000} name="description"/></label>
    <div className="grid gap-4 sm:grid-cols-2">
     <label>Categoria<select className={input} name="category"><option value="metodologia">Metodologia</option><option value="processos">Processos</option><option value="governanca">Governança</option><option value="melhoria">Melhoria</option></select></label>
     <label>Classificação<select className={input} name="classification"><option value="confidential">Confidencial</option><option value="internal">Interno</option></select></label>
    </div>
    {upload}<button className={solid}>Salvar documento</button>
   </form>
  </details>}
  {page&&!page.items.length&&<p>Nenhum documento encontrado.</p>}
  {page?.items.map(d=><article key={d.id+"-"+d.current_version} className={box}>
   <h3 className="text-lg font-semibold">{d.title}</h3>
   <p className="text-teal-200">{d.classification==="confidential"?"Confidencial":"Interno"} · {d.category} · Versão {d.current_version}</p>
   <p>{d.description}</p>
   <form className="flex flex-wrap items-end gap-3" onSubmit={e=>{
    const f=submit(e);void task.run(()=>api({op:"library.download",id:d.id,version:Number(f.get("version"))}));
   }}>
    <label>Versão para baixar<input className={input} type="number" name="version" required min={1} max={d.current_version} defaultValue={d.current_version}/></label>
    <button className={btn}>Baixar arquivo</button>
   </form>
   {page.canWrite&&d.owned&&<details><summary className="cursor-pointer">Adicionar versão</summary>
    <form className="mt-3 space-y-4" onSubmit={e=>{
     const f=submit(e);void task.run(async()=>{
      await api({op:"library.version",id:d.id,expected:d.current_version,file:await encode(f.get("file"))});
      await search(query,0);
     },"Nova versão registrada.");
    }}>{upload}<button className={solid}>Enviar versão</button></form>
   </details>}
  </article>)}
  <div className="flex gap-3">
   {offset>0&&<button className={btn} onClick={()=>task.run(()=>search(query,offset-20))}>Anterior</button>}
   {page?.more&&<button className={btn} onClick={()=>task.run(()=>search(query,offset+20))}>Próxima</button>}
  </div>
 </fieldset>;
}
