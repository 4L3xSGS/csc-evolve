import {prismaRequest} from "@/lib/prisma/radar-http";
export const dynamic="force-dynamic";
type Context={params:Promise<{id:string}>};
export async function GET(request:Request,{params}:Context){
 return prismaRequest(request,{kind:"plan",id:(await params).id});
}
export async function POST(request:Request,{params}:Context){
 return prismaRequest(request,{kind:"planAdd",id:(await params).id});
}
