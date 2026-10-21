import Link from "next/link";
import { ArrowRight, BarChart3, BookOpen, Bot, BrainCircuit, Compass, Gauge, House, Lightbulb, Settings2, ShieldCheck, Sparkles, Workflow } from "lucide-react";

const menu=[
 {label:"Home",href:"/",icon:House},
 {label:"Metodologia EVOLVE",href:"/metodologia",icon:BookOpen},
 {label:"Assess",href:"/jornada/assess",icon:Compass},
 {label:"Execute",href:"/jornada/execute",icon:Workflow},
 {label:"Monitor",href:"/jornada/monitor",icon:BarChart3},
 {label:"Optimize",href:"/jornada/optimize",icon:Lightbulb},
 {label:"Processos",href:"/operacoes/processos",icon:Gauge},
 {label:"Iniciativas",href:"/operacoes/iniciativas",icon:BookOpen},
 {label:"Painel executivo",href:"/operacoes",icon:Sparkles},
 {label:"Biblioteca",href:"/biblioteca",icon:BookOpen},
 {label:"Agentes de IA",href:"/agentes",icon:Bot},
];
const planned=[{label:"Configurações",icon:Settings2}];
const stages=[
 {name:"Assess",subtitle:"Diagnóstico e definição de oportunidades",icon:Compass,href:"/jornada/assess",tone:"assess",ai:false},
 {name:"Execute",subtitle:"Desenho e execução de soluções",icon:Bot,href:"/jornada/execute",tone:"execute",ai:true},
 {name:"Monitor",subtitle:"Acompanhamento de resultados",icon:BarChart3,href:"/jornada/monitor",tone:"monitor",ai:false},
 {name:"Optimize",subtitle:"Melhoria contínua e captura de valor",icon:Lightbulb,href:"/jornada/optimize",tone:"optimize",ai:true},
] as const;
function Logo({large=false}:{large?:boolean}){return <span className={large?"evolve-logo evolve-logo-large":"evolve-logo"} aria-label="EVOLVE"><span>E</span><span className="evolve-v">V</span><span>OL</span><span className="evolve-v">V</span><span>E</span></span>}
export default function Home(){return <main className="evolve-shell">
 <header className="evolve-brand"><Logo large/><p>PROCESS TRANSFORMATION<br/>FOR A HIGHER TOMORROW</p></header>
 <div className="evolve-workspace">
  <aside className="evolve-sidebar" aria-label="Navegação principal"><Link href="/" className="evolve-side-logo"><Logo/></Link><nav>{menu.map((m,i)=>{const Icon=m.icon;return <Link key={m.label} href={m.href} className={i===0?"evolve-nav-link active":"evolve-nav-link"}><Icon size={18} aria-hidden="true"/><span>{m.label}</span></Link>})}<div className="mt-4 border-t border-white/10 pt-4" aria-label="Funcionalidades planejadas">{planned.map(m=>{const Icon=m.icon;return <div key={m.label} className="evolve-nav-link opacity-50 cursor-not-allowed" title="Em desenvolvimento" aria-disabled="true"><Icon size={18} aria-hidden="true"/><span>{m.label} · Em breve</span></div>})}</div></nav><p className="evolve-sidebar-note">EVOLVE · Ambiente demonstrativo</p></aside>
  <div className="evolve-content"><div className="evolve-toolbar"><Link href="/operacoes/processos" className="evolve-toolbar-search" aria-label="Abrir catálogo e pesquisar processos"><Gauge size={17}/> Pesquisar processos no catálogo <ArrowRight size={14}/></Link><span className="evolve-org" aria-label="Organização fictícia fixa">Empresa Exemplo S.A. · Demo</span><span className="evolve-avatar" aria-label="Usuário demonstrativo">EV</span></div>
  <section className="evolve-hero"><div className="evolve-hero-copy"><p className="evolve-kicker">EVOLVE · Transformação de processos</p><h1>Do diagnóstico<br/>à evolução contínua<br/>de processos.</h1><p>Uma jornada orientada pelo motor metodológico EVOLVE: diagnosticar, priorizar, transformar, aprender, validar e expandir com valor, evidência e controle.</p><Link href="/workspace" className="evolve-primary">Começar agora <ArrowRight size={19}/></Link></div><div className="evolve-steps" aria-label="Patamares de maturidade"><div className="evolve-step step-one"><Settings2/><strong>Automatizado</strong><span>Processos mais eficientes e padronizados</span></div><div className="evolve-step step-two"><BarChart3/><strong>Inteligente</strong><span>Decisões baseadas em dados e IA</span></div><div className="evolve-step step-three"><BrainCircuit/><strong>Autônomo</strong><span>Operações resilientes e evolução contínua</span></div></div></section>
  <section className="mx-6 my-8 rounded-2xl border border-teal-400/20 bg-teal-950/30 p-7 md:mx-10 md:p-9"><p className="text-xs font-semibold uppercase tracking-widest text-teal-300">O conceito por trás do EVOLVE</p><h2 className="mt-3 text-2xl font-bold">Mais que uma jornada. Um motor permanente de transformação.</h2><p className="mt-3 max-w-3xl text-slate-300">Seis capacidades metodológicas, quatro macrocapacidades operacionais e três patamares de evolução — conectados por governança e captura de valor.</p><Link href="/metodologia" className="mt-5 inline-flex items-center gap-2 font-semibold text-teal-300">Conhecer o motor metodológico <ArrowRight size={18}/></Link></section>
  <section className="evolve-stage-grid" aria-label="Etapas do EVOLVE">{stages.map(s=>{const Icon=s.icon;return <Link href={s.href} key={s.name} className={`evolve-stage-card ${s.tone}`}><div className="evolve-stage-visual"><Icon size={32} aria-hidden="true"/>{s.ai&&<span className="evolve-ai-tag">Com IA</span>}</div><div className="evolve-stage-body"><h2>{s.name}</h2><p>{s.subtitle}</p><span className="evolve-card-arrow"><ArrowRight size={20}/></span></div></Link>})}</section>
  <section className="mx-6 mb-8 rounded-2xl border border-teal-400/30 bg-teal-950/30 p-7 md:mx-10 md:p-9"><p className="text-xs font-semibold uppercase tracking-widest text-teal-300">Caso demonstrativo · ASSESS</p><h2 className="mt-3 text-2xl font-bold">Veja o EVOLVE aplicado ao cenário NextDrop.</h2><p className="mt-3 max-w-3xl text-slate-300">Explore um diagnóstico fictício de logística last-mile, os indicadores, os riscos e oito entregáveis propostos pela macrocapacidade Assess. O cenário será ampliado conforme a evolução das outras macrocapacidades.</p><Link href="/casos/nextdrop" className="mt-5 inline-flex items-center gap-2 font-semibold text-teal-300">Explorar caso NextDrop <ArrowRight size={18}/></Link></section>
  <div className="evolve-disclaimer"><ShieldCheck size={16}/> Ambiente demonstrativo com dados fictícios. Workspaces demonstrativos de IA disponíveis em Execute e Optimize; sem execução externa.</div>
  </div>
 </div>
 </main>}
