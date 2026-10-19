"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, BookOpen, ArrowUpRight } from "lucide-react";
import { libraryEntries, searchLibrary, type LibraryCategory } from "@/lib/library/catalog";
const filters: readonly {value: LibraryCategory | "all";label: string}[] = [
 {value:"all",label:"Todos"},{value:"metodologia",label:"Metodologia"},{value:"processos",label:"Processos"},
 {value:"governanca",label:"Governança"},{value:"melhoria",label:"Melhoria contínua"},
];
export function LibraryCatalog() {
 const [query,setQuery] = useState("");
 const [category,setCategory] = useState<LibraryCategory | "all">("all");
 const entries = useMemo(() => searchLibrary(libraryEntries,query,category),[query,category]);
 return <section aria-label="Catálogo da Biblioteca">
  <div className="mt-8 flex items-center gap-3 rounded-xl border border-white/20 bg-slate-900 p-4">
   <Search size={19} className="text-teal-300"/><input aria-label="Pesquisar biblioteca" placeholder="Pesquisar conteúdos e assuntos" maxLength={120}
    value={query} onChange={event=>setQuery(event.target.value)} className="w-full bg-transparent text-white outline-none placeholder:text-slate-400"/>
  </div>
  <div className="mt-5 flex flex-wrap gap-2" aria-label="Categorias">{filters.map(filter=>
   <button type="button" key={filter.value} aria-pressed={category===filter.value} onClick={()=>setCategory(filter.value)}
    className={category===filter.value?"rounded-full bg-teal-400 px-4 py-2 text-sm font-semibold text-slate-950":"rounded-full border border-white/20 px-4 py-2 text-sm text-slate-300"}>{filter.label}</button>)}</div>
  <p aria-live="polite" className="mt-7 text-sm text-slate-400">{entries.length} conteúdo(s) encontrado(s)</p>
  <div className="mt-4 grid gap-4 md:grid-cols-2">{entries.map(item=><Link key={item.id} href={item.href}
   className="rounded-2xl border border-teal-400/20 bg-slate-900 p-6 transition-colors hover:border-teal-300">
   <BookOpen className="text-teal-300"/><span className="mt-4 block text-xs uppercase tracking-wide text-teal-300">{item.category}</span>
   <h2 className="mt-2 text-xl font-semibold">{item.title}</h2><p className="mt-3 text-sm text-slate-300">{item.summary}</p>
   <span className="mt-5 inline-flex items-center gap-2 text-sm text-teal-300">Abrir conteúdo <ArrowUpRight size={16}/></span></Link>)}</div>
  {entries.length===0&&<p className="mt-6 text-slate-300">Nenhum conteúdo encontrado. Experimente outra busca ou categoria.</p>}
 </section>;
}
