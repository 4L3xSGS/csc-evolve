import Link from "next/link";
import { A3ProposalWorkspace } from "@/components/evolve-ai/a3-proposal-workspace";

export const dynamic = "force-dynamic";

export default function A3ProposalsPage() {
  const enabled = process.env.EVOLVE_AGENT_DECISION_HTTP_ENABLED === "true";
  return (
    <main className="min-h-screen bg-slate-950 px-5 py-10 text-slate-100 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/agentes" className="text-sm font-medium text-teal-300 underline-offset-4 hover:underline">Voltar para Agentes</Link>
        <p className="mt-8 text-xs font-bold uppercase tracking-widest text-teal-300">EVOLVE AI · Revisão humana</p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Propostas de orquestração</h1>
        <p className="mt-4 max-w-2xl text-slate-300">Registre e revise propostas ligadas a um objetivo e suas evidências. Aprovar uma proposta não dispara agentes nem autoriza execução.</p>
        {enabled ? (
          <A3ProposalWorkspace designerEnabled={process.env.EVOLVE_PROCESS_DESIGNER_PILOT_ENABLED === "true"}
            qualityEnabled={process.env.EVOLVE_QUALITY_REVIEWER_PILOT_ENABLED === "true"}
            architectureEnabled={process.env.EVOLVE_AUTOMATION_ARCHITECT_PILOT_ENABLED === "true"}
            plannerEnabled={process.env.EVOLVE_IMPLEMENTATION_PLANNER_PILOT_ENABLED === "true"} />
        ) : (
          <p className="mt-8 rounded-2xl border border-amber-400/30 bg-slate-900 p-5 text-amber-100">
            A revisão de propostas está desativada neste ambiente. Nenhum dado foi enviado.
          </p>
        )}
      </div>
    </main>
  );
}
