"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Building2, CheckCircle2, ClipboardList, LockKeyhole, Plus, RotateCcw, Trash2, Users } from "lucide-react";

type Area = { id: string; name: string; manager: string };
type Setup = { organization: string; sector: string; objective: string; areas: Area[]; pilotProcess: string; sponsor: string; processOffice: string };
const KEY = "evolve-onboarding-demo-v1";
const initial: Setup = {
  organization: "Empresa Exemplo S.A.", sector: "Indústria",
  objective: "Reduzir custos operacionais e melhorar a eficiência dos processos",
  sponsor: "Diretoria Executiva", processOffice: "Escritório de Processos",
  pilotProcess: "Reposição de Materiais",
  areas: [
    { id: "operacoes", name: "Produção e Operações", manager: "" },
    { id: "suprimentos", name: "Suprimentos e Logística", manager: "" },
    { id: "financas", name: "Finanças e Controladoria", manager: "" },
    { id: "qualidade", name: "Qualidade e Compliance", manager: "" },
    { id: "tecnologia", name: "Tecnologia e Dados", manager: "" },
    { id: "rh", name: "Recursos Humanos", manager: "" },
    { id: "comercial", name: "Comercial e Atendimento", manager: "" }
  ]
};
const roles = [
  { role: "Administrador", responsibility: "Configura ambiente e acessos" },
  { role: "Gestor de Processos", responsibility: "Valida dados e resultados dos processos sob gestão" },
  { role: "Analista", responsibility: "Cadastra, diagnostica e prepara propostas" },
  { role: "Aprovador", responsibility: "Autoriza decisões conforme alçada" },
  { role: "Executor", responsibility: "Atualiza tarefas e evidências de implementação" },
  { role: "Leitor Executivo", responsibility: "Consulta painéis e resultados autorizados" }
];
const cls = "mt-2 w-full rounded-xl border border-white/15 bg-slate-950/60 px-4 py-3 text-sm text-white outline-none focus:border-teal-400";
export default function Configuracao() {
  const [setup, setSetup] = useState<Setup>(initial);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState(false);
  const [newArea, setNewArea] = useState("");
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(KEY);
      if (stored) {
        const value: unknown = JSON.parse(stored);
        if (value && typeof value === "object" && "organization" in value && "areas" in value && Array.isArray(value.areas)) {
          setSetup(value as Setup);
        }
      }
    } catch { /* Invalid local demo data: use defaults */ }
    setReady(true);
  }, []);
  function update<K extends keyof Setup>(key: K, value: Setup[K]) {
    setSaved(false); setSetup(s => ({ ...s, [key]: value }));
  }
  function save() {
    if (!setup.organization.trim() || !setup.objective.trim() || !setup.sector.trim()) return;
    try { window.localStorage.setItem(KEY, JSON.stringify(setup)); setSaved(true); }
    catch { setSaved(false); window.alert("Não foi possível salvar os dados neste navegador."); }
  }
  function reset() {
    if (!window.confirm("Restaurar os dados demonstrativos desta página?")) return;
    try { window.localStorage.removeItem(KEY); } catch { /* Reset UI even when storage blocked */ }
    setSetup(initial); setSaved(false);
  }
  function addArea() {
    const name = newArea.trim();
    if (!name || setup.areas.some(a => a.name.toLocaleLowerCase("pt-BR") === name.toLocaleLowerCase("pt-BR"))) return;
    update("areas", [...setup.areas, { id: crypto.randomUUID(), name, manager: "" }]);
    setNewArea("");
  }
  const completeness = [setup.organization, setup.sector, setup.objective, setup.sponsor, setup.processOffice, setup.pilotProcess].filter(x => x.trim()).length;
  return <div className="space-y-7">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="eyebrow">EVOLVE · Onboarding</p><h1 className="mt-2 text-3xl font-bold">Configuração inicial da organização</h1><p className="muted mt-2 max-w-3xl">Prepare a estrutura, os responsáveis e o processo piloto antes de iniciar o Assess.</p></div>
      <Link href="/operacoes/processos" className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm hover:border-teal-400">Ver processos <ArrowRight size={16}/></Link>
    </div>
    <div role="status" className="flex gap-3 rounded-xl border border-amber-300/30 bg-amber-300/10 p-4 text-sm text-amber-100"><LockKeyhole className="shrink-0" size={19}/><div><strong>Ambiente demonstrativo.</strong> Os dados são armazenados somente neste navegador, sem servidor, autenticação ou isolamento corporativo. Não insira informações confidenciais ou dados pessoais reais. Esta configuração ainda não alimenta o inventário de processos.</div></div>
    <div className="grid gap-5 lg:grid-cols-3">
      <section className="glass space-y-5 rounded-2xl p-6 lg:col-span-2">
        <h2 className="flex items-center gap-2 text-xl font-bold"><Building2 className="text-teal-300"/> 1. Organização e estratégia</h2>
        <label className="block text-sm">Nome da organização<input maxLength={140} className={cls} value={setup.organization} onChange={e => update("organization", e.target.value)}/></label>
        <label className="block text-sm">Setor de atuação<select className={cls} value={setup.sector} onChange={e => update("sector", e.target.value)}>{["Indústria", "Energia", "Serviços", "Varejo", "Outro"].map(x => <option key={x}>{x}</option>)}</select></label>
        <label className="block text-sm">Objetivo estratégico<textarea maxLength={600} rows={3} className={cls} value={setup.objective} onChange={e => update("objective", e.target.value)}/></label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block text-sm">Patrocinador executivo<input maxLength={120} className={cls} value={setup.sponsor} onChange={e => update("sponsor", e.target.value)}/></label>
          <label className="block text-sm">Responsável pela governança EVOLVE<input maxLength={120} className={cls} value={setup.processOffice} onChange={e => update("processOffice", e.target.value)}/></label>
        </div>
      </section>
      <aside className="glass space-y-4 rounded-2xl p-6">
        <h2 className="flex items-center gap-2 font-bold"><ClipboardList className="text-teal-300"/> Preparação</h2>
        <div className="text-4xl font-bold text-teal-300">{Math.round(completeness / 6 * 100)}%</div>
        <div className="h-2 rounded-full bg-white/10"><div className="h-2 rounded-full bg-teal-400" style={{width: `${completeness / 6 * 100}%`}}/></div>
        <p className="text-xs text-slate-400">Campos essenciais preenchidos. A aprovação formal da estrutura e das permissões é uma etapa posterior.</p>
        <div className="space-y-2 text-sm">{["Organização", "Setor", "Objetivo", "Patrocinador", "Governança", "Processo piloto"].map((x,i)=><p key={x} className="flex items-center gap-2"><CheckCircle2 size={15} className={i < completeness ? "text-teal-300" : "text-slate-500"}/>{x}</p>)}</div>
      </aside>
    </div>
    <section className="glass space-y-5 rounded-2xl p-6">
      <h2 className="flex items-center gap-2 text-xl font-bold"><Building2 className="text-teal-300"/> 2. Áreas organizacionais</h2>
      <p className="text-sm text-slate-400">Atribua um responsável a cada área. Não utilize nomes reais ou dados sensíveis nesta demonstração.</p>
      <div className="grid gap-3 md:grid-cols-2">{setup.areas.map(a=><div key={a.id} className="rounded-xl border border-white/10 bg-white/5 p-4"><div className="flex items-start justify-between gap-2"><strong className="text-sm">{a.name}</strong><button aria-label={`Excluir área ${a.name}`} onClick={()=>update("areas",setup.areas.filter(x=>x.id!==a.id))} className="text-slate-400 hover:text-rose-300"><Trash2 size={16}/></button></div><label className="mt-3 block text-xs text-slate-400">Responsável (cargo)<input className={cls} maxLength={100} value={a.manager} placeholder="Ex.: Gerente de Suprimentos" onChange={e=>update("areas",setup.areas.map(x=>x.id===a.id?{...x,manager:e.target.value}:x))}/></label></div>)}</div>
      <div className="flex flex-wrap gap-3"><input aria-label="Nova área" className={cls+" !mt-0 max-w-sm flex-1"} maxLength={100} value={newArea} onChange={e=>setNewArea(e.target.value)} placeholder="Adicionar outra área"/><button type="button" onClick={addArea} className="inline-flex items-center gap-2 rounded-xl bg-teal-400 px-4 py-3 text-sm font-bold text-slate-950"><Plus size={16}/> Adicionar</button></div>
    </section>
    <section className="glass space-y-4 rounded-2xl p-6"><h2 className="flex items-center gap-2 text-xl font-bold"><Users className="text-teal-300"/> 3. Perfis e responsabilidades</h2><p className="text-sm text-slate-400">Matriz de referência para validação com o cliente. Esta tela não concede permissões efetivas.</p><div className="grid gap-3 md:grid-cols-2">{roles.map(r=><div key={r.role} className="rounded-xl border border-white/10 p-4"><strong className="text-sm">{r.role}</strong><p className="mt-1 text-xs text-slate-400">{r.responsibility}</p></div>)}</div></section>
    <section className="glass space-y-4 rounded-2xl p-6"><h2 className="text-xl font-bold">4. Processo piloto</h2><label className="block text-sm">Processo prioritário<input className={cls} maxLength={140} value={setup.pilotProcess} onChange={e=>update("pilotProcess",e.target.value)}/></label><p className="text-xs text-slate-400">Sugestão para demonstração industrial: Reposição de Materiais. O vínculo com o cadastro de processos será implementado posteriormente.</p></section>
    <div className="flex flex-wrap items-center gap-3"><button disabled={!ready||!setup.organization.trim()||!setup.objective.trim()} onClick={save} className="rounded-xl bg-teal-400 px-6 py-3 font-bold text-slate-950 disabled:opacity-40">Salvar rascunho local</button><button onClick={reset} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm"><RotateCcw size={16}/> Restaurar exemplo</button>{saved&&<span role="status" className="flex items-center gap-2 text-sm text-teal-300"><CheckCircle2 size={16}/> Salvo somente neste navegador</span>}</div>
  </div>;
}
