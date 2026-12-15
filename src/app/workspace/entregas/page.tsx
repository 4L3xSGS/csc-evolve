import Link from "next/link";
import {notFound,redirect} from "next/navigation";
import {auth0} from "@/lib/auth0";
import {DeliveryWorkspace} from "@/components/deliveries/workspace";
export const dynamic="force-dynamic";
export default async function DeliveryPage(){
 if(process.env.EVOLVE_DELIVERY_ENABLED!=="true")notFound();
 if(!(await auth0.getSession())?.user?.sub)redirect("/auth/login");
 return <main className="mx-auto max-w-6xl px-4 py-10 sm:px-8">
  <Link className="text-sm text-teal-300 underline" href="/workspace">Área de trabalho</Link>
  <h1 className="mb-3 mt-6 text-3xl font-bold">Entregas e revisão</h1>
  <p className="mb-7 text-slate-300">Prepare os produtos do diagnóstico, compare avaliações e encaminhe melhorias para revisão.</p>
  <DeliveryWorkspace library={process.env.EVOLVE_PRIVATE_LIBRARY_ENABLED==="true"} radar={process.env.EVOLVE_PRISMA_RADAR_PILOT_ENABLED==="true"}
   optimize={process.env.EVOLVE_MONITOR_OPTIMIZE_HTTP_ENABLED==="true"} model={process.env.EVOLVE_OPTIMIZE_LOCAL_ENABLED==="true"}/>
 </main>;
}
