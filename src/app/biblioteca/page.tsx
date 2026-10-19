import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { LibraryCatalog } from "@/components/library/library-catalog";
export default function BibliotecaPage() {
 return <main className="min-h-screen bg-slate-950 px-6 py-12 text-white"><div className="mx-auto max-w-5xl">
  <Link href="/" className="text-sm text-teal-300">← Voltar ao portal EVOLVE</Link>
  <p className="mt-10 text-xs font-bold uppercase tracking-widest text-teal-300">EVOLVE · Biblioteca</p>
  <h1 className="mt-3 text-4xl font-bold">Biblioteca de conhecimento</h1>
  <p className="mt-4 max-w-3xl text-slate-300">Explore metodologias, processos, iniciativas e governança em um catálogo organizado. O repositório documental e o upload permanecem em desenvolvimento.</p>
  <LibraryCatalog/>
  <p className="mt-10 flex items-start gap-2 text-sm text-slate-400"><ShieldCheck size={18}/> Catálogo público demonstrativo. Nenhum documento privado é disponibilizado.</p>
 </div></main>;
}
