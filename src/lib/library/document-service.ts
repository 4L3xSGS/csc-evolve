import {randomUUID} from "node:crypto";
import {authorizeDocument,findDocument,registerVersion,validateMetadata,type DocumentMetadata,type DocumentPrincipal,type DocumentRepository,type DocumentVersion} from "./documents";
import {retrievePrivateFile,storePrivateFile,type PrivateObjectStorage,type StorageFile,type StoredObject} from "./private-storage";

export interface DocumentVersionReader {
 getVersion(tenantId:string,documentId:string,version:number):Promise<DocumentVersion|null>;
}
export type DocumentServiceDependencies = Readonly<{
 documents:DocumentRepository;
 versions:DocumentVersionReader;
 storage:PrivateObjectStorage;
}>;
function mayRead(principal:DocumentPrincipal,doc:DocumentMetadata):void {
 authorizeDocument(principal,doc.tenantId,"library:read");
 if(doc.classification==="confidential"&&doc.ownerId!==principal.actorId&&!principal.permissions.includes("library:confidential:read"))throw new Error("Confidential document access denied");
}
/** Upload a replacement version. Persist metadata only after the private object is stored. */
export async function uploadDocumentVersion(deps:DocumentServiceDependencies,principal:DocumentPrincipal,documentId:string,file:StorageFile):Promise<DocumentVersion> {
 authorizeDocument(principal,principal.tenantId,"library:write");
 const doc=await deps.documents.get(principal.tenantId,documentId);
 if(!doc||doc.tenantId!==principal.tenantId)throw new Error("Document not found");
 if(doc.ownerId!==principal.actorId&&!principal.permissions.includes("library:admin"))throw new Error("Version permission denied");
 const stored=await storePrivateFile(deps.storage,principal,principal.tenantId,file);
 const version:DocumentVersion={tenantId:principal.tenantId,documentId:doc.id,version:doc.currentVersion+1,storageKey:stored.key,checksumSha256:stored.sha256,mimeType:stored.mimeType,sizeBytes:stored.sizeBytes,createdBy:principal.actorId};
 try {
  await registerVersion(deps.documents,principal,doc,version);
 }catch(error){
  // Best-effort cleanup; never mask the original metadata failure.
  try {await deps.storage.remove(stored.key);}catch { /* Requires orphan reconciliation job. */ }
  throw error;
 }
 return version;
}
/** Fetch trusted version metadata before accessing the private object. */
export async function downloadDocumentVersion(deps:DocumentServiceDependencies,principal:DocumentPrincipal,documentId:string,versionNumber:number):Promise<Uint8Array> {
 if(!Number.isSafeInteger(versionNumber)||versionNumber<1)throw new Error("Invalid version");
 const doc=await findDocument(deps.documents,principal,documentId);
 if(!doc)throw new Error("Document not found");
 mayRead(principal,doc);
 if(versionNumber>doc.currentVersion)throw new Error("Version not found");
 const version=await deps.versions.getVersion(principal.tenantId,doc.id,versionNumber);
 if(!version||version.tenantId!==principal.tenantId||version.documentId!==doc.id||version.version!==versionNumber)throw new Error("Version not found");
 const stored:StoredObject={key:version.storageKey,sha256:version.checksumSha256,sizeBytes:version.sizeBytes,mimeType:version.mimeType};
 return retrievePrivateFile(deps.storage,principal,principal.tenantId,stored);
}
/** Convenience factory for server-side identifiers; does not authenticate requests. */
export function newDocumentId():string {return randomUUID();}

/** Create the document and first version, compensating stored bytes on metadata failure.
 * A failed initial version write leaves a metadata-only draft requiring reconciliation.
 */
export async function createDocumentWithFile(deps:DocumentServiceDependencies,principal:DocumentPrincipal,metadata:Omit<DocumentMetadata,"currentVersion">,file:StorageFile):Promise<DocumentVersion>{
 authorizeDocument(principal,metadata.tenantId,"library:write");
 if(metadata.ownerId!==principal.actorId)throw new Error("Document owner mismatch");
 const document:DocumentMetadata={...metadata,currentVersion:1};
 validateMetadata(document);
 const stored=await storePrivateFile(deps.storage,principal,document.tenantId,file);
 const first:DocumentVersion={tenantId:document.tenantId,documentId:document.id,version:1,storageKey:stored.key,checksumSha256:stored.sha256,mimeType:stored.mimeType,sizeBytes:stored.sizeBytes,createdBy:principal.actorId};
 try {
  await deps.documents.createWithInitialVersion(document,first,principal.actorId);
 }catch(error){
  try{await deps.storage.remove(stored.key);}catch{/* orphan reconciliation required */}
  throw error;
 }
 return first;
}
