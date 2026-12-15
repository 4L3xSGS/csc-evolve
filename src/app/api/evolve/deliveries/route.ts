import "server-only";
import {Pool} from "pg";
import {authenticateAssessReviewSession} from "@/lib/assess-review-auth0";
import {createF1AssessAuthorizationAdapters} from "@/lib/assess-review-f1-postgres";
import {createScopedPgTransactionRunner,type PgScopedPool} from "@/lib/assess-review-pg-runner";
import {workspace} from "@/lib/deliveries/workspace";
import {DeliveryError,check} from "@/lib/deliveries/contract";
import {RadarGateError} from "@/lib/prisma/radar-postgres";

const headers={"cache-control":"private, no-store","x-content-type-options":"nosniff"};
function fail(error:string,status:number){return Response.json({error},{headers,status});}
async function body(request:Request){
 const limit=2900000,reader=request.body?.getReader();
 check(reader&&Number(request.headers.get("content-length")??0)<=limit,"Corpo ausente ou acima do limite.",413);
 const chunks:Uint8Array[]=[];let size=0;
 while(true){
  const {done,value}=await reader.read();if(done)break;
  size+=value.length;
  if(size>limit){await reader.cancel();throw new DeliveryError("Envio acima do limite.",413);}
  chunks.push(value);
 }
 try{
  const data=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(chunks)));
  if(size>196608&&!["library.new","library.version"].includes(data?.op))throw Error();
  return data as unknown;
 }catch{throw new DeliveryError("Confira os dados e o tamanho da solicitação.",400);}
}
export async function POST(request:Request){
 const origin=process.env.ASSESS_REVIEW_ALLOWED_ORIGIN,url=process.env.ASSESS_REVIEW_DATABASE_URL;
 if(process.env.EVOLVE_DELIVERY_ENABLED!=="true"||!url||!origin?.startsWith("https://"))return fail("Área indisponível.",503);
 if(request.headers.get("origin")!==origin||request.headers.get("sec-fetch-site")==="cross-site"||
    request.headers.get("x-evolve-workspace")!=="1")return fail("Origem não autorizada.",403);
 if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json")return fail("Envie JSON.",415);
 const pool=new Pool({connectionString:url,max:2,connectionTimeoutMillis:3000});
 try{
  const runner=createScopedPgTransactionRunner(pool as unknown as PgScopedPool);
  const actor=await authenticateAssessReviewSession(createF1AssessAuthorizationAdapters(runner).membership);
  if(!actor)return fail("Acesso indisponível.",401);
  const input=await body(request);
  const result=await runner.transaction(actor.tenantId,actor.reviewerId,client=>workspace(client,actor,{
   library:process.env.EVOLVE_PRIVATE_LIBRARY_ENABLED==="true",radar:process.env.EVOLVE_PRISMA_RADAR_PILOT_ENABLED==="true",
   reviewVersion:process.env.EVOLVE_PRISMA_REVIEW_CALCULATION_VERSION,optimize:process.env.EVOLVE_MONITOR_OPTIMIZE_HTTP_ENABLED==="true",
   model:process.env.EVOLVE_OPTIMIZE_LOCAL_ENABLED==="true"
  },input));
  if("bytes" in result&&result.bytes&&result.type&&result.filename)return new Response(new Uint8Array(result.bytes),{headers:{...headers,"content-type":result.type,
   "content-security-policy":"sandbox","content-disposition":'attachment; filename="'+result.filename+'"'}});
  return Response.json(result,{headers});
 }catch(e){
  if(e instanceof DeliveryError)return fail(e.message,e.status);
  if(e instanceof RadarGateError)return fail("Confira o recorte, os avaliadores, a versão e as evidências da avaliação.",e.status);
  if(e instanceof Error&&"code" in e&&e.code==="23505")return fail("Registro existente. Atualize a consulta.",409);
  return fail("Operação indisponível. Nenhuma ação externa foi disparada.",503);
 }finally{await pool.end();}
}
