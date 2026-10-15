import Link from "next/link";
import { requireStagingAccess } from "@/lib/evolve-session";
import { LockKeyhole, ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function RealOperations() {
  const allowed = await requireStagingAccess();
  return <main className="mx-auto max-w-3xl space-y-6 px-6 py-16">
    <div className="flex items-center gap-3 text-teal-300"><LockKeyhole/><span className="text-xs font-bold uppercase tracking-widest">EVOLVE · Homologação</span></div>
    <h1 className="text-4xl font-bold">Operação com dados reais</h1>
    {allowed ? <div className="rounded-2xl border border-teal-400/30 bg-teal-400/5 p-6">
      <h2 className="text-xl font-bold">Ambiente restrito habilitado</h2>
      <p className="mt-3 text-slate-300">A sessão de homologação foi reconhecida. O catálogo real permanece desabilitado até a integração OIDC e autorização por organização. Não insira dados sensíveis nesta versão.</p>
    </div> : <div className="rounded-2xl border border-amber-400/30 bg-amber-400/5 p-6">
      <div className="flex items-center gap-2 font-bold text-amber-200"><ShieldAlert/> Acesso restrito</div>
      <p className="mt-3 text-slate-300">O ambiente não está habilitado para esta sessão. A ativação exige autenticação segura e configuração administrativa. Nenhum dado real é disponibilizado.</p>
    </div>}
    <Link href="/operacoes" className="inline-block text-teal-300 hover:underline">Voltar ao painel demonstrativo →</Link>
  </main>;
}
