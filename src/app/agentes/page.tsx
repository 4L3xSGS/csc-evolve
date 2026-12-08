import Link from "next/link";
import { BrainCircuit, Workflow, ArrowRight } from "lucide-react";
const agents = [
 { name: "Propostas · Revisão humana", href: "/agentes/propostas", icon: Workflow, detail: "Registrar, consultar e revisar propostas metodológicas com auditoria, quando o ambiente isolado estiver habilitado." },
 { name: "Assess · Revisão humana", href: "/agentes/revisao-assess", icon: BrainCircuit, detail: "Revisar recomendações metodológicas com evidências e aprovação supervisionada (demo)" },
 { name: "Execute", href: "/agentes/execute", icon: Workflow, detail: "Planejamento assistido de execução" },
 { name: "Optimize", href: "/agentes/optimize", icon: BrainCircuit, detail: "Análise assistida de oportunidades" },
];
export default function AgentsPage() {
 return <main className="min-h-screen bg-slate-950 px-6 py-12 text-white"><div className="mx-auto max-w-5xl">
 <Link href="/" className="text-sm text-teal-300">← Voltar ao portal EVOLVE</Link>
 <p className="mt-10 text-xs font-bold uppercase tracking-widest text-teal-300">EVOLVE AI · v1.9</p>
 <h1 className="mt-3 text-4xl font-bold">Agentes de transformação</h1>
 <p className="mt-4 max-w-2xl text-slate-300">Ambientes de demonstração e propostas supervisionadas. Nenhuma decisão nesta área executa ações externas.</p>
 <div className="mt-10 grid gap-5 md:grid-cols-2">{agents.map(agent => { const Icon=agent.icon;return <Link key={agent.name} href={agent.href} className="rounded-2xl border border-teal-400/20 bg-slate-900 p-7 hover:border-teal-300">
 <Icon size={30} className="text-teal-300"/><h2 className="mt-5 text-2xl font-bold">{agent.name}</h2>
 <p className="mt-2 text-slate-300">{agent.detail}</p><span className="mt-6 inline-flex items-center gap-2 text-teal-300">Abrir workspace <ArrowRight size={18}/></span></Link>;})}</div>
 <p className="mt-8 text-sm text-slate-400">Sem integração Pipefy. O novo fluxo Assess é uma simulação supervisionada, sem modelo de IA conectado ou autenticação real.</p>
 </div></main>;
}
