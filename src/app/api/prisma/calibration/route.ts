import { prismaRequest } from "@/lib/prisma/radar-http";

export const dynamic = "force-dynamic";
export function POST(request:Request) {
  return prismaRequest(request,{kind:"calibration"});
}
