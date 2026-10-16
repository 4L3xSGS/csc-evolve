"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, BarChart3, BookOpen, Bot, Compass, Gauge, House, Lightbulb, Settings2, Sparkles, Workflow } from "lucide-react";
import type { ReactNode } from "react";

const links=[
 {label:"Home",href:"/",icon:House},
 {label:"Metodologia EVOLVE",href:"/metodologia",icon:BookOpen},
 {label:"Assess",href:"/jornada/assess",icon:Compass},
 {label:"Execute",href:"/jornada/execute",icon:Workflow},
 {label:"Monitor",href:"/jornada/monitor",icon:BarChart3},
 {label:"Optimize",href:"/jornada/optimize",icon:Lightbulb},
 {label:"Processos",href:"/operacoes/processos",icon:Gauge},
 {label:"Iniciativas",href:"/operacoes/iniciativas",icon:BookOpen},
 {label:"Painel executivo",href:"/operacoes",icon:Sparkles},
];
const planned=[{label:"Biblioteca",icon:BookOpen},{label:"Agentes de IA",icon:Bot},{label:"Configurações",icon:Settings2}];
function Logo(){return <span className="evolve-logo" aria-label="EVOLVE"><span>E</span><span className="evolve-v">V</span><span>OL</span><span className="evolve-v">V</span><span>E</span></span>}

/** Shared visual shell for journey and operations. Public homepage retains its full-size hero. */
export function EvolveAppShell({children}:{children:ReactNode}){
 const pathname=usePathname();
 return <main className="evolve-shell evolve-inner-shell">
   <header className="evolve-brand"><Link href="/" aria-label="Voltar à página inicial"><Logo/></Link><p>PROCESS TRANSFORMATION FOR A HIGHER TOMORROW</p></header>
   <div className="evolve-workspace">
     <aside className="evolve-sidebar" aria-label="Navegação principal">
       <Link href="/" className="evolve-side-logo"><Logo/></Link>
       <nav>{links.map(({label,href,icon:Icon})=><Link key={href} href={href} aria-current={pathname===href?"page":undefined} className={`evolve-nav-link ${pathname===href?"active":""}`}><Icon size={18} aria-hidden="true"/><span>{label}</span></Link>)}
         <div className="mt-4 border-t border-white/10 pt-4" aria-label="Funcionalidades planejadas">{planned.map(({label,icon:Icon})=><div key={label} className="evolve-nav-link opacity-50 cursor-not-allowed" aria-disabled="true"><Icon size={18} aria-hidden="true"/><span>{label} · Em breve</span></div>)}</div>
       </nav>
       <p className="evolve-sidebar-note">EVOLVE · Ambiente demonstrativo</p>
     </aside>
     <div className="evolve-content">
       <div className="evolve-toolbar"><Link href="/operacoes/processos" className="evolve-toolbar-search"><Gauge size={17}/> Pesquisar processos no catálogo <ArrowRight size={14}/></Link><span className="evolve-org">Empresa Exemplo S.A. · Demo</span><span className="evolve-avatar">EV</span></div>
       <div className="evolve-inner-content">{children}</div>
     </div>
   </div>
 </main>;
}
