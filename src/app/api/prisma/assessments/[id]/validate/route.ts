import { prismaRequest } from "@/lib/prisma/radar-http";
export const dynamic = "force-dynamic";
export async function POST(request: Request, {params}: {params:Promise<{id:string}>}) {
  return prismaRequest(request,{kind:"validate",id:(await params).id});
}
