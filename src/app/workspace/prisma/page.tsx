import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth0 } from "@/lib/auth0";
import { CALCULATION_VERSION } from "@/lib/prisma/catalog";
import { PrismaRadarWorkspace } from "@/components/prisma-radar-workspace";

export const dynamic = "force-dynamic";
export default async function PrismaRadarPage() {
  if (process.env.EVOLVE_PRISMA_RADAR_PILOT_ENABLED !== "true") notFound();
  if (!(await auth0.getSession())?.user?.sub) redirect("/auth/login");
  return <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
    <Link href="/workspace" className="text-sm font-semibold text-teal-300 underline">Área de trabalho</Link>
    <header>
      <p className="text-xs font-semibold uppercase tracking-widest text-teal-300">Assess · Piloto técnico</p>
      <h1 className="mt-2 text-3xl font-bold sm:text-4xl">PRISMA Maturity Radar</h1>
      <p className="mt-3 max-w-2xl text-sm text-slate-300">Registre ou consulte um rascunho de maturidade. O resultado fica em rascunho até revisão independente e calibração. Os eixos A/B não são calculados por este radar.</p>
    </header>
    <PrismaRadarWorkspace profilesEnabled={process.env.EVOLVE_DELIVERY_ENABLED==="true"} linksEnabled={process.env.EVOLVE_PRISMA_IMPROVEMENTS_ENABLED==="true"} reviewEnabled={process.env.EVOLVE_PRISMA_REVIEW_CALCULATION_VERSION===CALCULATION_VERSION} />
  </main>;
}
