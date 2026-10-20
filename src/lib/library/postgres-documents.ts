import { randomUUID } from "node:crypto";
import type {DocumentMetadata,DocumentRepository,DocumentVersion} from "./documents";
export interface LibrarySqlTransaction {query<T>(sql:string,params:readonly unknown[]):Promise<{rows:T[];rowCount?:number}>}
export interface LibrarySqlPool {withTenantTransaction<T>(tenantId:string,actorId:string,work:(tx:LibrarySqlTransaction)=>Promise<T>):Promise<T>}
type Row={tenant_id:string;id:string;title:string;description:string;category:DocumentMetadata["category"];classification:DocumentMetadata["classification"];owner_id:string;current_version:number};
function map(row:Row):DocumentMetadata{return {tenantId:row.tenant_id,id:row.id,title:row.title,description:row.description,category:row.category,classification:row.classification,ownerId:row.owner_id,currentVersion:row.current_version};}
/** The pool must verify authenticated identity, SET LOCAL app.tenant_id and use a non-BYPASSRLS role. */
export class PostgresDocumentRepository implements DocumentRepository {
 constructor(private readonly pool:LibrarySqlPool,private readonly actorId:string){}
 async createWithInitialVersion(doc:DocumentMetadata,version:DocumentVersion,actorId:string):Promise<void>{
  if(!actorId||actorId!==this.actorId||version.tenantId!==doc.tenantId||version.documentId!==doc.id||version.version!==1||version.createdBy!==actorId)throw new Error("Invalid initial document version");
  await this.pool.withTenantTransaction(doc.tenantId,actorId,async tx=>{
   await tx.query("INSERT INTO evolve_library_documents(tenant_id,id,title,description,category,classification,owner_id,current_version) VALUES($1,$2,$3,$4,$5,$6,$7,1)",[doc.tenantId,doc.id,doc.title,doc.description,doc.category,doc.classification,doc.ownerId]);
   await tx.query("INSERT INTO evolve_library_versions(tenant_id,document_id,version,storage_key,checksum_sha256,mime_type,size_bytes,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",[version.tenantId,version.documentId,1,version.storageKey,version.checksumSha256,version.mimeType,version.sizeBytes,actorId]);
   await tx.query("INSERT INTO evolve_library_audit(tenant_id,id,document_id,actor_id,action) VALUES($1,$2,$3,$4,'created')",[doc.tenantId,randomUUID(),doc.id,actorId]);
  });
 }
 async create(doc:DocumentMetadata,actorId:string):Promise<void>{
  if(!actorId||actorId!==this.actorId)throw new Error("Actor mismatch");
  await this.pool.withTenantTransaction(doc.tenantId,actorId,async tx=>{
   await tx.query("INSERT INTO evolve_library_documents(tenant_id,id,title,description,category,classification,owner_id,current_version) VALUES($1,$2,$3,$4,$5,$6,$7,1)",[doc.tenantId,doc.id,doc.title,doc.description,doc.category,doc.classification,doc.ownerId]);
   await tx.query("INSERT INTO evolve_library_audit(tenant_id,id,document_id,actor_id,action) VALUES($1,$2,$3,$4,'created')",[doc.tenantId,randomUUID(),doc.id,actorId]);
  });
 }
 async get(tenantId:string,id:string):Promise<DocumentMetadata|null>{
  return this.pool.withTenantTransaction(tenantId,this.actorId,async tx=>{
   const result=await tx.query<Row>("SELECT tenant_id,id,title,description,category,classification,owner_id,current_version FROM evolve_library_documents WHERE tenant_id=$1 AND id=$2",[tenantId,id]);
   if(result.rows.length>1||result.rows.some(row=>row.tenant_id!==tenantId))throw new Error("Library scope violation");
   return result.rows[0]?map(result.rows[0]):null;
  });
 }
 async list(tenantId:string,limit:number):Promise<readonly DocumentMetadata[]>{
  if(!Number.isInteger(limit)||limit<1||limit>100)throw new Error("Invalid page size");
  return this.pool.withTenantTransaction(tenantId,this.actorId,async tx=>{
   const result=await tx.query<Row>("SELECT tenant_id,id,title,description,category,classification,owner_id,current_version FROM evolve_library_documents WHERE tenant_id=$1 ORDER BY updated_at DESC,id LIMIT $2",[tenantId,limit]);
   if(result.rows.some(row=>row.tenant_id!==tenantId))throw new Error("Library scope violation");
   return result.rows.map(map);
  });
 }
 async addVersion(version:DocumentVersion,expectedVersion:number):Promise<void>{
  await this.pool.withTenantTransaction(version.tenantId,this.actorId,async tx=>{
   const updated=await tx.query("UPDATE evolve_library_documents SET current_version=$3,updated_at=now() WHERE tenant_id=$1 AND id=$2 AND current_version=$4",[version.tenantId,version.documentId,version.version,expectedVersion]);
   if(updated.rowCount!==1)throw new Error("Concurrent document version update");
   await tx.query("INSERT INTO evolve_library_versions(tenant_id,document_id,version,storage_key,checksum_sha256,mime_type,size_bytes,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",[version.tenantId,version.documentId,version.version,version.storageKey,version.checksumSha256,version.mimeType,version.sizeBytes,version.createdBy]);
   await tx.query("INSERT INTO evolve_library_audit(tenant_id,id,document_id,actor_id,action) VALUES($1,$2,$3,$4,'version_added')",[version.tenantId,randomUUID(),version.documentId,this.actorId]);
  });
 }
}
