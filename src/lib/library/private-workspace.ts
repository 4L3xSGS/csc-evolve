import {randomUUID} from "node:crypto";
import {createConnection} from "node:net";
import type {PgTransactionClient} from "../assess-review-postgres";
import {check,fields,str,uuid,type Body,type Download} from "../deliveries/contract";
import {createDocumentWithFile,downloadDocumentVersion,uploadDocumentVersion} from "./document-service";
import {PostgresDocumentRepository,type LibrarySqlPool} from "./postgres-documents";
import {PostgresDocumentVersionReader} from "./postgres-version-reader";
import {validateFile,type PrivateObjectStorage,type StorageFile} from "./private-storage";
import type {DocumentCategory,DocumentClassification} from "./documents";

// Local clamd INSTREAM only. No remote URL, no shell, no user-selected path.
export function inspectPdf(bytes:Uint8Array){
 return new Promise<boolean>(resolve=>{
  const socket=createConnection({host:"127.0.0.1",port:3310});
  const finish=(ok=false)=>{socket.destroy();resolve(ok);};
  const timer=setTimeout(()=>finish(),4500);
  let response="";
  socket.on("close",()=>{clearTimeout(timer);finish();});
  socket.on("error",()=>finish());
  socket.on("data",chunk=>{
   response+=chunk.toString("utf8");
   if(response.includes("\0")||response.length>256)finish(response==="stream: OK\0");
  });
  socket.once("connect",()=>{
   socket.write("zINSTREAM\0");
   for(let i=0;i<bytes.length;i+=65536){
    const block=bytes.subarray(i,i+65536),header=Buffer.alloc(4);
    header.writeUInt32BE(block.length);socket.write(header);socket.write(block);
   }
   socket.write(Buffer.alloc(4));
  });
 });
}
export async function decodeFile(input:unknown,scan=inspectPdf):Promise<StorageFile>{
 fields(input,"name mimeType base64");
 const {mimeType,base64}=input,name=str(input.name,240);
 check(mimeType==="application/pdf"||mimeType==="text/plain");
 check(typeof base64==="string"&&base64.length<=2796204);
 const bytes=Buffer.from(base64,"base64");
 check(bytes.length>0&&bytes.length<=2097152&&bytes.toString("base64")===base64,"O arquivo deve ter até 2 MiB.");
 const file={mimeType,name,bytes} as const;
 try{validateFile(file);}catch{check(false,"Arquivo inválido.");}
 if(mimeType==="text/plain"){
  try{new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{check(false,"Use texto UTF-8.");}
  check(/\.txt$/i.test(name),"Envie um arquivo .txt.");
 }else{
  check(/\.pdf$/i.test(name)&&/%%EOF\s*$/.test(bytes.subarray(-1024).toString("latin1")),"PDF inválido.");
  check(await scan(bytes),"PDF bloqueado ou verificador local indisponível.",409);
 }
 return file;
}
export async function library(client:PgTransactionClient,tenantId:string,actorId:string,p:Body){
 const grant=(await client.query<{can_write:boolean;confidential:boolean}>(
  "SELECT can_write,confidential FROM public.evolve_library_access WHERE tenant_id=$1 AND actor_id=$2",[tenantId,actorId])).rows[0];
 check(grant,"Acesso à biblioteca indisponível.",403);
 const principal={tenantId,actorId,permissions:["library:read",...(grant.can_write?["library:write"]:[]),
   ...(grant.confidential?["library:confidential:read"]:[])]};
 const pool:LibrarySqlPool={withTenantTransaction:async(t,a,work)=>{
  check(t===tenantId&&a===actorId,"Acesso negado.",403);return work(client);
 }};
 // Content, metadata, audit and the deferred FK all commit or roll back together.
 const storage:PrivateObjectStorage={
  async put(key,bytes){await client.query("INSERT INTO public.evolve_library_content (tenant_id,storage_key,content) VALUES($1,$2,$3)",[tenantId,key,Buffer.from(bytes)]);},
  async get(key){return (await client.query<{content:Buffer}>("SELECT content FROM public.evolve_library_content WHERE tenant_id=$1 AND storage_key=$2",[tenantId,key])).rows[0]?.content??null;},
  async remove(){/* Caller propagates the error to the transaction runner. No DELETE privilege. */}
 };
 const deps={documents:new PostgresDocumentRepository(pool,actorId),versions:new PostgresDocumentVersionReader(pool,actorId),storage};
 if(p.op==="library.list"){
  fields(p,"op query offset");
  check(typeof p.query==="string"&&p.query.length<=120&&typeof p.offset==="number"&&Number.isSafeInteger(p.offset)&&p.offset>=0&&p.offset<=100000);
  const {rows}=await client.query(`SELECT id,title,description,category,classification,current_version,owner_id=$2 AS owned
   FROM public.evolve_library_documents WHERE tenant_id=$1 AND strpos(lower(title||' '||description||' '||category),lower($3))>0
   ORDER BY updated_at DESC,id LIMIT 21 OFFSET $4`,[tenantId,actorId,p.query.trim(),p.offset]);
  return {items:rows.slice(0,20),more:rows.length>20,canWrite:grant.can_write};
 }
 if(p.op==="library.download"||p.op==="library.cite"){
  fields(p,p.op==="library.cite"?"op id version term":"op id version");const id=uuid(p.id);
  check(typeof p.version==="number"&&Number.isSafeInteger(p.version)&&p.version>0);
  const metadata=await deps.versions.getVersion(tenantId,id,p.version);
  check(metadata,"Versão indisponível.",404);
  const bytes=await downloadDocumentVersion(deps,principal,id,p.version);
  await client.query(`INSERT INTO public.evolve_library_audit(tenant_id,id,document_id,actor_id,action,accessed_version)
   VALUES($1,$2,$3,$4,'accessed',$5)`,[tenantId,randomUUID(),id,actorId,p.version]);
  if(p.op==="library.cite"){
   check(metadata.mimeType==="text/plain","Para localizar um trecho, selecione uma versão TXT.");
   const term=str(p.term,120);
   check(term.length>=3,"Use pelo menos três caracteres.");
   const content=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
   const start=content.indexOf(term);
   check(start>=0,"Trecho literal ausente nesta versão.",404);
   const line=content.slice(0,start).split("\n").length;
   const doc=await deps.documents.get(tenantId,id);check(doc,"Documento indisponível.",404);
   return {id,title:doc.title,version:p.version,line,checksum:metadata.checksumSha256,
    excerpt:content.slice(Math.max(0,start-100),start+term.length+100)};
  }
  return {bytes,type:metadata.mimeType,filename:"Documento-v"+p.version+(metadata.mimeType==="application/pdf"?".pdf":".txt")} satisfies Download;
 }
 check(grant.can_write,"Sem permissão de escrita.",403);
 if(p.op==="library.new"){
  fields(p,"op title description category classification file");
  const id=randomUUID(),category=str(p.category) as DocumentCategory,classification=str(p.classification) as DocumentClassification;
  check(["metodologia","processos","governanca","melhoria"].includes(category)&&["internal","confidential"].includes(classification));
  check(typeof p.description==="string"&&p.description.length<=4000);
  await createDocumentWithFile(deps,principal,{id,tenantId,ownerId:actorId,title:str(p.title,240),description:p.description,category,classification},await decodeFile(p.file));
  return {id,version:1};
 }
 check(p.op==="library.version");fields(p,"op id expected file");const id=uuid(p.id);
 await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))",[tenantId+":"+id]);
 const doc=await deps.documents.get(tenantId,id);
 check(doc&&doc.ownerId===actorId,"Documento indisponível.",404);
 check(p.expected===doc.currentVersion,"Versão alterada. Atualize a lista.",409);
 const {version}=await uploadDocumentVersion(deps,principal,id,await decodeFile(p.file));
 return {id,version};
}
