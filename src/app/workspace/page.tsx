import Link from "next/link";
import { redirect } from "next/navigation";
import { auth0 } from "@/lib/auth0";
import { OrganizationSelector } from "@/components/organization-selector";

export const dynamic = "force-dynamic";
export default async function WorkspacePage() {
  const session = await auth0.getSession();
  if (!session?.user?.sub) redirect("/auth/login");
  return <main className="mx-auto max-w-3xl space-y-6 px-6 py-16">
    <p className="text-xs font-bold uppercase tracking-widest text-teal-300">EVOLVE · Acesso autenticado</p>
    <h1 className="text-4xl font-bold">Área de trabalho</h1>
    <p className="text-slate-300">Sessão autenticada{session.user.name ? ` para ${session.user.name}` : ""}. A autorização por organização e o acesso a dados reais permanecem desabilitados.</p>
    <OrganizationSelector organizations={[]} />
    <div className="flex flex-wrap gap-4">
      <Link className="rounded-xl bg-teal-400 px-5 py-3 font-semibold text-slate-950" href="/operacoes">Abrir demonstração</Link>
      {process.env.EVOLVE_PRISMA_RADAR_PILOT_ENABLED === "true" && <Link className="rounded-xl border border-teal-300/50 px-5 py-3" href="/workspace/prisma">Abrir Radar PRISMA (piloto)</Link>}
      {process.env.EVOLVE_DELIVERY_ENABLED === "true" && <Link className="rounded-xl border border-teal-300/50 px-5 py-3" href="/workspace/entregas">Entregas e revisão</Link>}
      <a className="rounded-xl border border-white/20 px-5 py-3" href="/auth/logout">Sair com segurança</a>
    </div>
  </main>;
}
