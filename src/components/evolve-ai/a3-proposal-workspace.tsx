"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";

type State = "awaiting_human_review" | "approved" | "rejected" | "needs_evidence";
type Proposal = { proposalId: string; status: State; version: number; executionAuthorized: false;
  rationale?: string; evidenceRefs?: string[]; selectedAgents?: string[];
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
  413:"A solicitação excedeu o tamanho permitido.",
  422:"O método precisa de mais informações. Inclua evidências ou escolha um método compatível com os dados.",
  503:"O serviço de propostas não está disponível neste ambiente."
};
const input = "mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-white focus:border-teal-400";
const button = "rounded-lg bg-teal-300 px-4 py-2 font-semibold text-slate-950 disabled:opacity-50";
const card = "rounded-2xl border border-slate-700 bg-slate-900 p-5";

export function A3ProposalWorkspace() {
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
        proposal:method==="PATCH"&&previous?.proposal.proposalId===proposal.proposalId
          ? {...previous.proposal,...proposal}:proposal}));
      setLookupId(proposal.proposalId);
    } catch { setFeedback("Falha de conexão. Verifique o estado antes de reenviar uma operação."); }
    finally { setBusy(false); }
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
