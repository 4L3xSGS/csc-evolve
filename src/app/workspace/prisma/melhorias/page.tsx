import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {auth0} from "@/lib/auth0";
import {isId,isUuid} from "@/lib/prisma/radar-contract";
import {PrismaImprovementPlan} from "@/components/prisma-improvement-plan";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 if(process.env.EVOLVE_PRISMA_RADAR_PILOT_ENABLED!=="true"||process.env.EVOLVE_PRISMA_IMPROVEMENTS_ENABLED!=="true")notFound();
 if(!(await auth0.getSession())?.user?.sub)redirect("/auth/login");
 const {objectiveId,assessmentId}=await searchParams;
 if(!isId(objectiveId)||!isUuid(assessmentId))notFound();
 return <main className="mx-auto max-w-5xl space-y-5 px-4 py-8 sm:px-6">
  <Link href="/workspace/prisma" className="text-sm font-semibold text-teal-300 underline">Voltar ao Radar PRISMA</Link>
  <h1 className="text-3xl font-bold">Plano de ação de melhorias</h1>
  <p className="text-sm text-slate-300">Conecte cada proposta ao critério e à evidência de origem. Os benefícios são esperados, não realizados. Nenhuma ação é executada aqui.</p>
  <PrismaImprovementPlan objectiveId={objectiveId} assessmentId={assessmentId}/>
 </main>;
}
