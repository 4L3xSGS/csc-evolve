"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { prepareAssessDiagnostic } from "@/lib/assess-agent-flow";
import type { GoalKind } from "@/lib/method-intelligence";

const labels: Record<string, string> = {
  "five-whys": "5 Porquês", ishikawa: "Diagrama de Ishikawa",
  pareto: "Pareto", fmea: "FMEA", bpmn: "BPMN 2.0", pdca: "PDCA",
};
const goals: { value: GoalKind; label: string }[] = [
  { value: "causal", label: "Investigar causas" },
  { value: "prioritize", label: "Priorizar problemas" },
  { value: "risk", label: "Avaliar riscos" },
  { value: "model", label: "Modelar processo" },
  { value: "improve", label: "Estruturar melhoria" },
  { value: "simple-action", label: "Ação simples" },
];

export default function AssessAgentReviewPage() {
  const [objective, setObjective] = useState("Investigar a diferença entre o SLA atual e a meta operacional");
  const [goal, setGoal] = useState<GoalKind>("causal");
  const [evidence, setEvidence] = useState("indicador-sla-demo");
  const [quality, setQuality] = useState<"low" | "medium" | "high">("medium");
  const [quantitative, setQuantitative] = useState(false);
  const [decision, setDecision] = useState<"approved" | "rejected" | null>(null);
  const [comment, setComment] = useState("");

  const result = useMemo(() => prepareAssessDiagnostic({
    objectiveId: "assess-demo-001",
    tenantId: "demo-tenant",
    authenticatedTenantId: "demo-tenant",
    objective,
    evidenceRefs: evidence.split(",").map(x => x.trim()).filter(Boolean),
    method: { goal, complexity: "high", quantitativeDataAvailable: quantitative, context: { evidenceQuality: quality } },
  }), [objective, goal, evidence, quality, quantitative]);

  const ready = result.status === "awaiting_human_review";
  const update = (fn: () => void) => { fn(); setDecision(null); setComment(""); };

  return <main className="min-h-screen bg-slate-950 px-5 py-10 text-slate-100">
    <div className="mx-auto max-w-5xl">
      <Link href="/agentes" className="text-sm text-teal-300 hover:underline">← Agentes de IA</Link>
      <p className="mt-9 text-xs font-bold uppercase tracking-widest text-teal-300">EVOLVE · ASSESS · Revisão supervisionada</p>
      <h1 className="mt-2 text-3xl font-bold md:text-4xl">Revisão humana do diagnóstico</h1>
      <p className="mt-3 max-w-3xl text-slate-300">Demonstração local: o motor de regras prepara a recomendação e você decide se ela é adequada. Nenhuma aprovação é enviada ao servidor ou salva no banco.</p>
      <div className="mt-5 rounded-xl border border-amber-400/40 bg-amber-950/30 px-4 py-3 text-sm text-amber-100" role="note">
        Ambiente demonstrativo · Identidade e organização fictícias · Sem agente de IA conectado · Sem persistência
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1fr]">
        <section className="rounded-2xl border border-white/10 bg-slate-900 p-6" aria-labelledby="context-title">
          <h2 id="context-title" className="text-xl font-semibold">1. Contexto e evidências</h2>
          <label htmlFor="objective" className="mt-5 block text-sm text-slate-300">Objetivo do diagnóstico</label>
          <textarea id="objective" rows={3} maxLength={256} value={objective} onChange={e => update(() => setObjective(e.target.value))} className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-sm"/>
          <label htmlFor="goal" className="mt-4 block text-sm text-slate-300">Resultado desejado</label>
          <select id="goal" value={goal} onChange={e => update(() => setGoal(e.target.value as GoalKind))} className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-sm">
            {goals.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
          <label htmlFor="evidence" className="mt-4 block text-sm text-slate-300">Referências de evidências (separadas por vírgula)</label>
          <input id="evidence" value={evidence} onChange={e => update(() => setEvidence(e.target.value))} className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-sm"/>
          <label htmlFor="quality" className="mt-4 block text-sm text-slate-300">Qualidade declarada das evidências</label>
          <select id="quality" value={quality} onChange={e => update(() => setQuality(e.target.value as typeof quality))} className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-sm">
            <option value="low">Baixa</option><option value="medium">Média</option><option value="high">Alta</option>
          </select>
          <label className="mt-5 flex items-center gap-3 text-sm text-slate-300">
            <input type="checkbox" checked={quantitative} onChange={e => update(() => setQuantitative(e.target.checked))} className="h-4 w-4 accent-teal-400"/>
            Há dados quantitativos comparáveis
          </label>
        </section>
        <section className="rounded-2xl border border-white/10 bg-slate-900 p-6" aria-labelledby="review-title">
          <h2 id="review-title" className="text-xl font-semibold">2. Recomendação e revisão</h2>
          <div aria-live="polite" className="mt-5 rounded-xl border border-teal-400/20 bg-slate-950 p-4">
            <p className="text-xs uppercase tracking-wider text-slate-400">Estado da análise</p>
            <p className="mt-1 font-semibold text-teal-300">{result.status === "awaiting_human_review" ? "Pronto para revisão" : result.status === "needs_evidence" ? "Complementar informações" : "Solicitação bloqueada"}</p>
            <p className="mt-3 text-sm text-slate-300">{result.recommendation?.rationale ?? result.issues.join("; ")}</p>
          </div>
          <h3 className="mt-6 font-semibold">Métodos sugeridos</h3>
          {result.recommendation?.selectedMethods.length
            ? <ul className="mt-2 space-y-2">{result.recommendation.selectedMethods.map(m => <li key={m} className="rounded-lg bg-slate-800 px-3 py-2 text-sm">{labels[m] ?? m}</li>)}</ul>
            : <p className="mt-2 text-sm text-slate-400">{result.recommendation?.decision === "no_formal_method" ? "Nenhum método formal necessário nesta avaliação." : "Nenhuma recomendação liberada."}</p>}
          <h3 className="mt-6 font-semibold">Evidências vinculadas</h3>
          <p className="mt-2 break-words text-sm text-slate-300">{result.handoff?.evidenceRefs.join(", ") || "Nenhuma evidência vinculada"}</p>
          <h3 className="mt-6 font-semibold">Alternativas não selecionadas</h3>
          <p className="mt-2 text-sm text-slate-400">{result.recommendation?.rejectedAlternatives.map(m => labels[m.methodId] ?? m.methodId).join(" · ") || "Sem alternativas avaliadas"}</p>
          {result.issues.length > 0 && <p className="mt-4 text-sm text-amber-300" role="alert">{result.issues.join("; ")}</p>}
          <label htmlFor="review-comment" className="mt-6 block text-sm text-slate-300">Justificativa da decisão</label>
          <textarea id="review-comment" value={comment} maxLength={1000} onChange={e => { setComment(e.target.value); setDecision(null); }} rows={3} placeholder="Registre a justificativa para aprovar ou rejeitar..." className="mt-2 w-full rounded-lg border border-slate-600 bg-slate-950 p-3 text-sm"/>
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" disabled={!ready || !comment.trim()} onClick={() => setDecision("approved")} className="rounded-lg bg-teal-500 px-4 py-2 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">Aprovar proposta</button>
            <button type="button" disabled={!ready || !comment.trim()} onClick={() => setDecision("rejected")} className="rounded-lg border border-rose-400 px-4 py-2 font-semibold text-rose-200 disabled:cursor-not-allowed disabled:opacity-40">Rejeitar proposta</button>
          </div>
          {decision && <p role="status" className="mt-4 rounded-lg border border-slate-600 p-3 text-sm">
            {decision === "approved" ? "Proposta aprovada" : "Proposta rejeitada"} nesta sessão demonstrativa. A decisão não foi persistida e não autoriza execução.
          </p>}
        </section>
      </div>
    </div>
  </main>;
}
