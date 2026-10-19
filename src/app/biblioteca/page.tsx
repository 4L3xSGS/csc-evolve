import Link from "next/link";
import { BookOpen, FileText, Workflow, ShieldCheck, ArrowRight } from "lucide-react";
const collections = [
 { title: "Metodologia EVOLVE", description: "Motor metodológico e jornada de transformação contínua.", href: "/metodologia", icon: BookOpen },
 { title: "Catálogo de processos", description: "Consulte os processos disponíveis no ambiente EVOLVE.", href: "/operacoes/processos", icon: Workflow },
 { title: "Iniciativas de transformação", description: "Acompanhe o portfólio de iniciativas do ambiente demonstrativo.", href: "/operacoes/iniciativas", icon: FileText },
];
export default function BibliotecaPage() {
 return <main className="min-h-screen bg-slate-950 px-6 py-12 text-white"><div className="mx-auto max-w-5xl">
  <Link href="/" className="text-sm text-teal-300">← Voltar ao portal EVOLVE</Link>
  <p className="mt-10 text-xs font-bold uppercase tracking-widest text-teal-300">EVOLVE · Biblioteca</p>
  <h1 className="mt-3 text-4xl font-bold">Biblioteca de conhecimento</h1>
  <p className="mt-4 max-w-3xl text-slate-300">Ponto de acesso aos conteúdos já disponíveis no portal. O repositório documental, a indexação e a busca avançada estão em desenvolvimento.</p>
  <div className="mt-10 grid gap-5 md:grid-cols-3">{collections.map(item=>{const Icon=item.icon;return <Link key={item.title} href={item.href} className="rounded-2xl border border-teal-400/20 bg-slate-900 p-6 hover:border-teal-300">
   <Icon size={28} className="text-teal-300"/><h2 className="mt-5 text-xl font-semibold">{item.title}</h2><p className="mt-3 text-sm text-slate-300">{item.description}</p>
   <span className="mt-6 inline-flex items-center gap-2 text-sm text-teal-300">Explorar <ArrowRight size={16}/></span></Link>;})}</div>
  <p className="mt-10 flex items-start gap-2 text-sm text-slate-400"><ShieldCheck size={18}/> Esta página não disponibiliza documentos privados nem altera permissões de acesso.</p>
 </div></main>;
}
