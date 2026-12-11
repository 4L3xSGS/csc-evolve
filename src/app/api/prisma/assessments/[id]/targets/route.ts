import { prismaRequest } from "@/lib/prisma/radar-http";
export const dynamic = "force-dynamic";
export async function PUT(request: Request, {params}: {params:Promise<{id:string}>}) {
  return prismaRequest(request,{kind:"targets",id:(await params).id});
}
