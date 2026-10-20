import {authorizeDocument,type DocumentMetadata,type DocumentPrincipal} from "./documents";
import type {LibrarySqlPool} from "./postgres-documents";
type Row={tenant_id:string;id:string;title:string;description:string;category:DocumentMetadata["category"];classification:DocumentMetadata["classification"];owner_id:string;current_version:number};
export type DocumentPage=Readonly<{items:readonly DocumentMetadata[];nextCursor:string|null}>;
function encodeCursor(updatedAt:string,id:string):string{return Buffer.from(JSON.stringify([updatedAt,id]),"utf8").toString("base64url");}
function decodeCursor(cursor:string|null):readonly [string,string]|null{
 if(cursor===null)return null;
 if(cursor.length>1024||!/^[A-Za-z0-9_-]+$/.test(cursor))throw new Error("Invalid page cursor");
 let value:unknown;
 try{value=JSON.parse(Buffer.from(cursor,"base64url").toString("utf8"));}catch{throw new Error("Invalid page cursor");}
 if(!Array.isArray(value)||value.length!==2||typeof value[0]!=="string"||typeof value[1]!=="string"||value[0].length>64||value[1].length>200||!Number.isFinite(Date.parse(value[0])))throw new Error("Invalid page cursor");
 return [value[0],value[1]];
}
/** Confidentiality filter is evaluated in SQL before LIMIT, avoiding short pages and accidental disclosure. */
export async function listAuthorizedDocumentPage(pool:LibrarySqlPool,principal:DocumentPrincipal,limit:number,cursor:string|null=null):Promise<DocumentPage>{
 authorizeDocument(principal,principal.tenantId,"library:read");
 if(!Number.isSafeInteger(limit)||limit<1||limit>100)throw new Error("Invalid page size");
 const parsed=decodeCursor(cursor);
 return pool.withTenantTransaction(principal.tenantId,principal.actorId,async tx=>{
  const sql=`SELECT tenant_id,id,title,description,category,classification,owner_id,current_version,updated_at::text AS updated_at
   FROM evolve_library_documents
   WHERE tenant_id=$1
   AND (classification='internal' OR owner_id=$2 OR $3::boolean)
   AND ($4::timestamptz IS NULL OR (updated_at,id)<($4::timestamptz,$5::text))
   ORDER BY updated_at DESC,id DESC LIMIT $6`;
  const result=await tx.query<Row&{updated_at:string}>(sql,[principal.tenantId,principal.actorId,principal.permissions.includes("library:confidential:read"),parsed?.[0]??null,parsed?.[1]??null,limit+1]);
  if(result.rows.some(r=>r.tenant_id!==principal.tenantId||(r.classification==="confidential"&&r.owner_id!==principal.actorId&&!principal.permissions.includes("library:confidential:read"))))throw new Error("Library scope violation");
  const hasMore=result.rows.length>limit;
  const rows=result.rows.slice(0,limit);
  return {items:rows.map(r=>({tenantId:r.tenant_id,id:r.id,title:r.title,description:r.description,category:r.category,classification:r.classification,ownerId:r.owner_id,currentVersion:r.current_version})),nextCursor:hasMore&&rows.length?encodeCursor(rows[rows.length-1].updated_at,rows[rows.length-1].id):null};
 });
}
