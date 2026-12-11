"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import type { DesignerProposal } from "@/lib/nextdrop-process-designer";

import type { QualityReport } from "@/lib/nextdrop-quality-reviewer";

import type { ImplementationPlan } from "@/lib/nextdrop-implementation-planner";

import type { AutomationArchitecture } from "@/lib/nextdrop-automation-architect";

type State = "awaiting_human_review" | "approved" | "rejected" | "needs_evidence";
type Proposal = { proposalId: string; status: State; version: number; executionAuthorized: false;
  design?: DesignerProposal; quality?: QualityReport; implementation?: ImplementationPlan; architecture?: AutomationArchitecture; rationale?: string; evidenceRefs?: string[]; selectedAgents?: string[];
  methods?: {selectedMethods?: string[]}; rejectedAlternatives?: {id:string; reason:string}[];
};
const labels: Record<State,string> = {
  awaiting_human_review:"Aguardando revisão",approved:"Proposta aprovada",rejected:"Proposta rejeitada",needs_evidence:"Novas evidências solicitadas"
};
const decisions = {approve:"Aprovar proposta",reject:"Rejeitar proposta",request_evidence:"Solicitar novas evidências"};
const errors: Record<number,string> = {
  400:"Confira o objetivo, os campos e, se estiver consultando, o identificador da proposta.",
  401:"Entre na sua conta EVOLVE para continuar.",
  403:"A sessão não tem acesso a esse objetivo ou às evidências informadas.",
  404:"Proposta não encontrada neste objetivo.",
  409:"A proposta já mudou. Consulte o identificador novamente antes de revisar.",
  429:"O modelo local já está gerando uma proposta. Aguarde para tentar novamente.",
  413:"A solicitação excedeu o tamanho permitido.",
  422:"O método precisa de mais informações. Inclua evidências ou escolha um método compatível com os dados.",
  503:"O serviço ou o modelo local está indisponível. Nenhuma resposta simulada foi salva."
};
const input = "mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-white focus:border-teal-400";
const button = "rounded-lg bg-teal-300 px-4 py-2 font-semibold text-slate-950 disabled:opacity-50";
const card = "rounded-2xl border border-slate-700 bg-slate-900 p-5";

export function A3ProposalWorkspace({designerEnabled = false, qualityEnabled = false, plannerEnabled=false, architectureEnabled=false}: {designerEnabled?:boolean; qualityEnabled?:boolean; plannerEnabled?:boolean; architectureEnabled?:boolean}) {
  const [objectiveId,setObjectiveId] = useState("");
  const [lookupId,setLookupId] = useState("");
  const [selected,setSelected] = useState<{objectiveId:string; proposal:Proposal} | null>(null);
  const [busy,setBusy] = useState(false);
  const [feedback,setFeedback] = useState("");
  const [needLogin,setNeedLogin] = useState(false);

  async function send(method: "POST"|"GET"|"PATCH", objective: string, body?: object, id?: string) {
    if (busy) return;
    setBusy(true);setFeedback("");setNeedLogin(false);
    try {
      const query = new URLSearchParams({objectiveId:objective});
      if (id) query.set("proposalId",id);
      const response = await fetch("/api/evolve/agent-decision?" + query, {
        method,headers:body?{"content-type":"application/json"}:undefined,
        body:body?JSON.stringify(body):undefined,cache:"no-store"
      });
      const result = await response.json();
      if (!response.ok) {
        setFeedback(errors[response.status] ?? "Não foi possível concluir a solicitação.");
        setNeedLogin(response.status === 401);
        return;
      }
      const proposal = result as Proposal;
      setSelected(previous=>({objectiveId:objective,
        proposal:method!=="GET"&&previous?.proposal.proposalId===proposal.proposalId&&previous.objectiveId===objective
          ? {...previous.proposal,...proposal}:proposal}));
      setLookupId(proposal.proposalId);
    } catch { setFeedback("Falha de conexão. Verifique o estado antes de reenviar uma operação."); }
    finally { setBusy(false); }
  }

  async function downloadImprovementPlan() {
    if(busy||!selected?.proposal.architecture)return;
    setBusy(true);setFeedback("");setNeedLogin(false);
    try{
      const query=new URLSearchParams({objectiveId:selected.objectiveId,proposalId:selected.proposal.proposalId,format:"improvement-xls"});
      const response=await fetch("/api/evolve/agent-decision?"+query,{cache:"no-store"});
      if(!response.ok || !response.headers.get("content-type")?.startsWith("application/vnd.ms-excel")){
        setFeedback(response.status===409?"Gere um parecer válido do AI-02 antes de exportar.":errors[response.status]??"Não foi possível baixar o plano.");
        setNeedLogin(response.status===401);
        return;
      }
      const url=URL.createObjectURL(await response.blob());
      const link=document.createElement("a");
      link.href=url;link.download="EVOLVE-Plano-de-Melhorias.xls";
      document.body.appendChild(link);link.click();link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),30000);
      setFeedback("Plano de melhorias baixado.");
    }catch{setFeedback("Não foi possível baixar o plano. Tente novamente.");}
    finally{setBusy(false);}
  }

  function propose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const evidenceRefs = String(data.get("evidenceRefs")).split(/[\n,]+/).map(ref=>ref.trim()).filter(Boolean);
    void send("POST",objectiveId.trim(),{
      objective:String(data.get("objective")).trim(),phase:data.get("phase"),evidenceRefs,
      method:{goal:data.get("goal"),complexity:data.get("complexity"),quantitativeDataAvailable:data.get("quantitative")==="on"}
    });
  }

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const data = new FormData(event.currentTarget);
    const {objectiveId,proposal} = selected;
    void send("PATCH",objectiveId,{proposalId:proposal.proposalId,
      expectedVersion:proposal.version,decision:data.get("decision"),rationale:String(data.get("rationale")).trim()});
  }

  return <div className="mt-8 space-y-5">
    {designerEnabled && <section className="rounded-2xl border border-teal-600/70 bg-slate-900 p-5">
      <p className="text-sm font-semibold text-teal-300">Execute · piloto com modelo local</p>
      <h2 className="mt-2 text-xl font-bold">Process Designer · NextDrop</h2>
      <p className="mt-2 max-w-2xl text-slate-300">Gere um desenho de processo com base em três evidências fictícias do caso. A proposta cita as fontes por etapa e só segue para revisão humana.</p>
      <button type="button" className={`mt-4 ${button}`} disabled={busy} onClick={()=>{
        const id="nextdrop-process-designer-demo";
        setObjectiveId(id);setSelected(null);
        void send("POST",id,{pilot:"nextdrop-process-designer"});
      }}>Gerar proposta NextDrop</button>
    </section>}

    <section className={card}>
      <label className="block font-semibold" htmlFor="a3-objective-id">Identificador do objetivo</label>
      <input id="a3-objective-id" className={input} maxLength={256} value={objectiveId} onChange={e=>{setObjectiveId(e.target.value);setSelected(null);setFeedback("");}} disabled={busy}/>
    </section>
    <div className="grid gap-5 md:grid-cols-2">
      <form onSubmit={propose} className={card}>
        <fieldset disabled={busy} className="space-y-4">
          <legend className="mb-5 text-lg font-bold">Registrar proposta</legend>
          <label className="block">Descrição do objetivo<input className={input} name="objective" required maxLength={256}/></label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>Etapa<select className={input} name="phase" defaultValue="execute"><option value="assess">Assess</option><option value="execute">Execute</option><option value="monitor">Monitor</option><option value="optimize">Optimize</option></select></label>
            <label>Complexidade<select className={input} name="complexity"><option value="low">Baixa</option><option value="medium">Média</option><option value="high">Alta</option></select></label>
          </div>
          <label className="block">Finalidade<select className={input} name="goal">{[
            ["causal","Investigar causa"],["prioritize","Priorizar"],["risk","Avaliar riscos"],
            ["model","Modelar"],["improve","Melhorar"],["simple-action","Ação simples"]
          ].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
          <label className="block">Referências de evidência <span className="text-sm text-slate-400">(uma por linha)</span><textarea className={input} name="evidenceRefs" rows={3} maxLength={6000} required /></label>
          <label className="flex items-center gap-2 text-sm"><input name="quantitative" type="checkbox"/> Dados quantitativos disponíveis</label>
          <button className={button} disabled={!objectiveId.trim()}>Registrar para revisão</button>
        </fieldset>
      </form>
      <form className={card} onSubmit={e=>{e.preventDefault();void send("GET",objectiveId.trim(),undefined,lookupId.trim());}}>
        <h2 className="text-lg font-bold">Consultar proposta</h2>
        <label className="mt-4 block">Identificador da proposta
          <input className={input} value={lookupId} onChange={e=>setLookupId(e.target.value)} maxLength={36} required disabled={busy}/>
        </label>
        <button className={`mt-4 ${button}`} disabled={busy || !objectiveId.trim() || !lookupId.trim()}>Consultar</button>
      </form>
    </div>
    <div aria-live="polite" aria-atomic="true">{busy && <p>Consultando o EVOLVE…</p>}{feedback &&
      <p className="rounded-lg bg-amber-950 p-3 text-amber-100">{feedback} {needLogin && <Link className="underline" href="/auth/login">Entrar</Link>}</p>}</div>
    {selected && <section className={card} aria-live="polite">
      <h2 className="text-xl font-bold">{labels[selected.proposal.status]}</h2>
      <p className="mt-2 break-all text-sm text-slate-300">Proposta {selected.proposal.proposalId} · versão {selected.proposal.version}</p>
      <p className="mt-3 text-slate-200">{selected.proposal.rationale}</p>
      <dl className="mt-3 space-y-2 text-sm">
        <div><dt className="font-semibold">Métodos</dt><dd>{selected.proposal.methods?.selectedMethods?.join(", ") || "Nenhum método formal selecionado."}</dd></div>
        <div><dt className="font-semibold">Agentes propostos</dt><dd>{selected.proposal.selectedAgents?.join(", ") || "Nenhum agente operacional nesta etapa."}</dd></div>
        <div><dt className="font-semibold">Evidências</dt><dd className="break-words">{selected.proposal.evidenceRefs?.join(", ")}</dd></div>
      </dl>
      {selected.proposal.design && <section className="mt-5 rounded-xl border border-teal-700 bg-slate-950 p-4">
        <p className="text-sm text-teal-300">Process Designer · {selected.proposal.design.caseLabel}</p>
        <h3 className="mt-2 break-words text-lg font-bold">{selected.proposal.design.title}</h3>
        <p className="text-xs text-slate-400">Modelo local: {selected.proposal.design.model}</p>
        <ol className="mt-4 list-decimal space-y-4 ps-5">
          {selected.proposal.design.steps.map((step,i)=><li key={i} className="break-words">
            <p className="font-semibold">{step.action}</p>
            <p className="mt-1 text-sm">Como verificar: {step.check}</p>
            <details className="mt-2 text-sm text-slate-300">
              <summary>Ver fontes desta etapa</summary>
              <ul className="mt-2 list-disc space-y-2 ps-5">{step.sources.map(source=><li key={source.ref}>
                <span className="font-semibold">{source.title}:</span> {source.excerpt}
              </li>)}</ul>
            </details>
          </li>)}
        </ol>
        <p className="mt-4 break-words text-sm text-amber-100"><strong>Limitação a validar:</strong> {selected.proposal.design.limitation}</p>
      </section>}
      {selected.proposal.design && (qualityEnabled || selected.proposal.quality) && <section className="mt-5 rounded-xl border border-slate-600 bg-slate-950 p-4">
        <h3 className="text-lg font-bold">Quality Reviewer</h3>
        <p className="mt-2 text-sm text-slate-300">O parecer da IA indica a fonte principal e o que falta confirmar. A decisão continua sendo humana.</p>
        {!selected.proposal.quality && selected.proposal.status==="awaiting_human_review" && <button type="button"
          className={`mt-4 ${button}`} disabled={busy}
          onClick={()=>void send("POST",selected.objectiveId,{pilot:"nextdrop-quality-reviewer",
            proposalId:selected.proposal.proposalId,expectedVersion:selected.proposal.version})}>Conferir evidências com IA</button>}
        {selected.proposal.quality && <>
          <p className="mt-2 text-xs text-slate-400">Parecer sobre a versão {selected.proposal.quality.reviewedVersion} · modelo {selected.proposal.quality.model}</p>
          <ol className="mt-4 space-y-3">
            {selected.proposal.quality.steps.map(row=><li className="break-words rounded-lg border border-slate-700 p-3 text-sm" key={row.step}>
              <h4 className="font-semibold">Etapa {row.step}: {row.assessment==="insufficient" ? "sem fonte suficiente" : "fonte sugerida, a confirmar"}</h4>
              {row.primarySource && <p className="mt-2"><strong>{row.primarySource.title}:</strong> {row.primarySource.excerpt}</p>}
              <p className="mt-2"><strong>O que falta conferir:</strong> {row.missingCheck}</p>
            </li>)}
          </ol>
        </>}
      </section>}
      {selected.proposal.design && selected.proposal.quality && selected.proposal.status==="approved" && architectureEnabled &&
        <section className="mt-5 rounded-xl border border-teal-700 bg-slate-950 p-4">
          <h3 className="text-lg font-bold">AI-02 · Automation Architect</h3>
          <p className="mt-2 text-sm text-slate-300">Recomendações para revisão humana. Nenhuma alteração será executada.</p>
          {!selected.proposal.architecture && <button type="button" className={`mt-4 ${button}`} disabled={busy}
            onClick={()=>void send("POST",selected.objectiveId,{pilot:"nextdrop-automation-architect",
              proposalId:selected.proposal.proposalId,expectedVersion:selected.proposal.version})}>Avaliar automação</button>}
          {selected.proposal.architecture && <>
            <p className="mt-2 text-xs text-slate-400">Rascunho para revisão · proposta v{selected.proposal.architecture.approvedVersion}.</p>
            <button type="button" className={`mt-4 ${button}`} onClick={()=>void downloadImprovementPlan()}
              disabled={busy}>Baixar plano de melhorias (.xls)</button>
            <ol className="mt-4 space-y-3">{selected.proposal.architecture.steps.map(step=><li key={step.step}
              className="break-words rounded-lg border border-slate-700 p-3 text-sm">
              <h4 className="font-semibold">Etapa {step.step} · {step.label}</h4>
              <p>{step.recommendation}</p>
              <p>Risco: {step.risk}</p>
              <p>Pré-requisito: {step.prerequisite}</p>
              <p>Como verificar: {step.verification}</p>
              <p>Contingência: {step.fallback}</p>
              <p>Fonte: {step.evidenceRef ?? "não confirmada"}</p>
              <p>Pendência: {step.reviewCheck}</p>
            </li>)}</ol>
          </>}
        </section>}
      {selected.proposal.design && selected.proposal.quality && selected.proposal.status==="approved" && plannerEnabled &&
        <section className="mt-5 rounded-xl border border-teal-700 bg-slate-950 p-4">
          <h3 className="text-lg font-bold">Implementation Planner</h3>
          <p className="mt-2 text-sm text-slate-300">Plano para revisão humana. Os papéis são sugestões, não atribuições. Nada será executado.</p>
          {!selected.proposal.implementation && <button type="button" className={`mt-4 ${button}`} disabled={busy}
            onClick={()=>void send("POST",selected.objectiveId,{pilot:"nextdrop-implementation-planner",
              proposalId:selected.proposal.proposalId,expectedVersion:selected.proposal.version})}>Gerar plano de implantação</button>}
          {selected.proposal.implementation && <>
            <p className="mt-2 text-xs text-slate-400">Rascunho vinculado à proposta aprovada v{selected.proposal.implementation.approvedVersion}.</p>
            <ol className="mt-4 space-y-3">{selected.proposal.implementation.steps.map(step=><li key={step.id}
              className="break-words rounded-lg border border-slate-700 p-3 text-sm">
              <h4 className="font-semibold">{step.id} · {step.task}</h4>
              <p>Papel sugerido: {step.ownerRole}</p>
              <p>Dependência: {step.dependsOn.join(", ")||"nenhuma etapa anterior"}</p>
              <p>Critério de aceite: {step.acceptance}</p>
              <p>Verificação pendente: {step.priorCheck}</p>
              {step.mustResolveEvidenceGap && <p className="text-amber-200">Obter evidência antes de avançar.</p>}
            </li>)}</ol>
          </>}
        </section>}
      {Boolean(selected.proposal.rejectedAlternatives?.length) && <details className="mt-4 text-sm">
        <summary>Alternativas não escolhidas</summary>
        <ul className="mt-2 list-disc space-y-1 ps-5">{selected.proposal.rejectedAlternatives?.map(item=><li key={item.id}>{item.id}: {item.reason}</li>)}</ul>
      </details>}
      <p className="mt-4 text-sm text-amber-200">Execução não autorizada.</p>
      {selected.proposal.status === "awaiting_human_review" && <form className="mt-5 space-y-4 border-t border-slate-700 pt-5" onSubmit={review}>
        <label className="block">Decisão humana<select name="decision" className={input}>{Object.entries(decisions).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
        <label className="block">Justificativa<textarea className={input} name="rationale" rows={3} required maxLength={256}/></label>
        <button className={button} disabled={busy}>Registrar decisão</button>
      </form>}
      {selected.proposal.status==="needs_evidence"&&<p className="mt-3 text-sm">Registre uma nova proposta assim que as evidências forem atualizadas.</p>}
    </section>}
  </div>;
}
