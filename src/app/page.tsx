import Link from "next/link";
import { ArrowRight, BarChart3, BookOpen, Bot, BrainCircuit, Compass, Gauge, House, Lightbulb, Search, Settings2, ShieldCheck, Sparkles, Workflow } from "lucide-react";

const menu=[{label:"Home",href:"/",icon:House},{label:"Assess",href:"/jornada",icon:Compass},{label:"Execute",href:"/jornada",icon:Workflow},{label:"Monitor",href:"/operacoes",icon:BarChart3},{label:"Optimize",href:"/jornada",icon:Lightbulb},{label:"Processos",href:"/operacoes/processos",icon:Gauge},{label:"Biblioteca",href:"/jornada",icon:BookOpen},{label:"Agentes de IA",href:"/jornada",icon:Bot},{label:"Insights",href:"/operacoes",icon:Sparkles},{label:"Configurações",href:"/operacoes",icon:Settings2}];
const stages=[
 {name:"Assess",subtitle:"Diagnóstico e definição de oportunidades",icon:Compass,href:"/jornada",tone:"assess",ai:false},
 {name:"Execute",subtitle:"Desenho e execução de soluções",icon:Bot,href:"/jornada",tone:"execute",ai:true},
 {name:"Monitor",subtitle:"Acompanhamento de resultados",icon:BarChart3,href:"/operacoes",tone:"monitor",ai:false},
 {name:"Optimize",subtitle:"Melhoria contínua e captura de valor",icon:Lightbulb,href:"/jornada",tone:"optimize",ai:true},
] as const;
function Logo({large=false}:{large?:boolean}){return <span className={large?"evolve-logo evolve-logo-large":"evolve-logo"} aria-label="EVOLVE"><span>E</span><span className="evolve-v">V</span><span>OL</span><span className="evolve-v">V</span><span>E</span></span>}
export default function Home(){return <main className="evolve-shell">
 <header className="evolve-brand"><Logo large/><p>PROCESS TRANSFORMATION<br/>FOR A HIGHER TOMORROW</p></header>
 <div className="evolve-workspace">
  <aside className="evolve-sidebar" aria-label="Navegação principal"><Link href="/" className="evolve-side-logo"><Logo/></Link><nav>{menu.map((m,i)=>{const Icon=m.icon;return <Link key={m.label} href={m.href} className={i===0?"evolve-nav-link active":"evolve-nav-link"}><Icon size={18} aria-hidden="true"/><span>{m.label}</span></Link>})}</nav><p className="evolve-sidebar-note">EVOLVE · Ambiente demonstrativo</p></aside>
  <div className="evolve-content"><div className="evolve-toolbar"><span className="evolve-toolbar-search"><Search size={17}/> Buscar processos, projetos e documentos</span><span className="evolve-org">Empresa Exemplo S.A. <span aria-label="Organização demonstrativa">▾</span></span><span className="evolve-avatar" aria-label="Usuário demonstrativo">EV</span></div>
  <section className="evolve-hero"><div className="evolve-hero-copy"><p className="evolve-kicker">EVOLVE · Transformação de processos</p><h1>Do diagnóstico<br/>à evolução contínua<br/>de processos.</h1><p>Estruture, execute e otimize processos com tecnologia, dados e inteligência para gerar valor real e sustentável.</p><Link href="/operacoes" className="evolve-primary">Começar agora <ArrowRight size={19}/></Link></div><div className="evolve-steps" aria-label="Patamares de maturidade"><div className="evolve-step step-one"><Settings2/><strong>Automatizado</strong><span>Processos mais eficientes e padronizados</span></div><div className="evolve-step step-two"><BarChart3/><strong>Inteligente</strong><span>Decisões baseadas em dados e IA</span></div><div className="evolve-step step-three"><BrainCircuit/><strong>Autônomo</strong><span>Operações resilientes e evolução contínua</span></div></div></section>
  <section className="evolve-stage-grid" aria-label="Etapas do EVOLVE">{stages.map(s=>{const Icon=s.icon;return <Link href={s.href} key={s.name} className={`evolve-stage-card ${s.tone}`}><div className="evolve-stage-visual"><Icon size={32} aria-hidden="true"/>{s.ai&&<span className="evolve-ai-tag">Com IA</span>}</div><div className="evolve-stage-body"><h2>{s.name}</h2><p>{s.subtitle}</p><span className="evolve-card-arrow"><ArrowRight size={20}/></span></div></Link>})}</section>
  <div className="evolve-disclaimer"><ShieldCheck size={16}/> Ambiente demonstrativo com dados fictícios. Agentes de IA previstos somente em Execute e Optimize.</div>
  </div>
 </div>
 </main>}
