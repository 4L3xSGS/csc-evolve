import type {DocumentVersion} from "./documents";
import type {DocumentVersionReader} from "./document-service";
import type {LibrarySqlPool} from "./postgres-documents";
type VersionRow={tenant_id:string;document_id:string;version:number;storage_key:string;checksum_sha256:string;mime_type:DocumentVersion["mimeType"];size_bytes:string|number;created_by:string};
export class PostgresDocumentVersionReader implements DocumentVersionReader {
 constructor(private readonly pool:LibrarySqlPool,private readonly actorId:string){}
 async getVersion(tenantId:string,documentId:string,version:number):Promise<DocumentVersion|null>{
  if(!tenantId||!documentId||!Number.isSafeInteger(version)||version<1)throw new Error("Invalid version query");
  return this.pool.withTenantTransaction(tenantId,this.actorId,async tx=>{
   const result=await tx.query<VersionRow>("SELECT tenant_id,document_id,version,storage_key,checksum_sha256,mime_type,size_bytes,created_by FROM evolve_library_versions WHERE tenant_id=$1 AND document_id=$2 AND version=$3",[tenantId,documentId,version]);
   if(result.rows.length>1)throw new Error("Duplicate version record");
   const row=result.rows[0];if(!row)return null;
   if(row.tenant_id!==tenantId||row.document_id!==documentId||row.version!==version)throw new Error("Library version scope violation");
   const sizeBytes=Number(row.size_bytes);
   if(!Number.isSafeInteger(sizeBytes)||sizeBytes<1||sizeBytes>10485760||!/^[a-f0-9]{64}$/.test(row.checksum_sha256)||!["application/pdf","text/plain"].includes(row.mime_type))throw new Error("Invalid persisted version");
   return {tenantId:row.tenant_id,documentId:row.document_id,version:row.version,storageKey:row.storage_key,checksumSha256:row.checksum_sha256,mimeType:row.mime_type,sizeBytes,createdBy:row.created_by};
  });
 }
}
