import { prismaRequest } from "@/lib/prisma/radar-http";
export const dynamic = "force-dynamic";
export async function GET(request: Request, {params}: {params:Promise<{id:string}>}) {
  return prismaRequest(request,{kind:"history",id:(await params).id});
}
