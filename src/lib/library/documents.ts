export type DocumentCategory = "metodologia" | "processos" | "governanca" | "melhoria";
export type DocumentClassification = "internal" | "confidential";
export type DocumentPrincipal = Readonly<{tenantId:string; actorId:string; permissions:readonly string[]}>;
export type DocumentMetadata = Readonly<{tenantId:string; id:string; title:string; description:string; category:DocumentCategory; classification:DocumentClassification; ownerId:string; currentVersion:number}>;
export type DocumentVersion = Readonly<{tenantId:string; documentId:string; version:number; storageKey:string; checksumSha256:string; mimeType:"application/pdf"|"text/plain"; sizeBytes:number; createdBy:string}>;
export interface DocumentRepository {
 create(document:DocumentMetadata, actorId:string):Promise<void>;
 get(tenantId:string,id:string):Promise<DocumentMetadata|null>;
 list(tenantId:string,limit:number):Promise<readonly DocumentMetadata[]>;
 addVersion(version:DocumentVersion, expectedVersion:number):Promise<void>;
 createWithInitialVersion(document:DocumentMetadata,version:DocumentVersion,actorId:string):Promise<void>;
}
export function authorizeDocument(principal:DocumentPrincipal, tenantId:string,permission:"library:read"|"library:write"):void {
 if (!principal.tenantId || !principal.actorId || principal.tenantId!==tenantId || !principal.permissions.includes(permission)) throw new Error("Library access denied");
}
export function validateMetadata(doc:DocumentMetadata):void {
 if (!doc.tenantId || !doc.id || doc.id.length>200 || !doc.ownerId || !doc.title.trim() || doc.title.length>240 || doc.description.length>4000 || !["metodologia","processos","governanca","melhoria"].includes(doc.category) || !["internal","confidential"].includes(doc.classification) || doc.currentVersion!==1) throw new Error("Invalid document metadata");
}
export async function registerDocument(repo:DocumentRepository,principal:DocumentPrincipal,doc:DocumentMetadata):Promise<void>{
 authorizeDocument(principal,doc.tenantId,"library:write");
 if (principal.actorId!==doc.ownerId) throw new Error("Document owner mismatch");
 validateMetadata(doc);
 await repo.create(doc,principal.actorId);
}
export async function findDocument(repo:DocumentRepository,principal:DocumentPrincipal,id:string):Promise<DocumentMetadata|null>{
 authorizeDocument(principal,principal.tenantId,"library:read");
 if (!id || id.length>200) throw new Error("Invalid document id");
 const doc=await repo.get(principal.tenantId,id);
 if (doc && doc.tenantId!==principal.tenantId) throw new Error("Library scope violation");
 if (doc?.classification==="confidential" && doc.ownerId!==principal.actorId && !principal.permissions.includes("library:confidential:read")) throw new Error("Confidential document access denied");
 return doc;
}
export async function registerVersion(repo:DocumentRepository,principal:DocumentPrincipal,doc:DocumentMetadata,version:DocumentVersion):Promise<void>{
 authorizeDocument(principal,doc.tenantId,"library:write");
 if (doc.ownerId!==principal.actorId && !principal.permissions.includes("library:admin")) throw new Error("Version permission denied");
 if (version.tenantId!==doc.tenantId || version.documentId!==doc.id || version.version!==doc.currentVersion+1 || !/^[a-f0-9]{64}$/.test(version.checksumSha256) || version.sizeBytes<1 || version.sizeBytes>10485760 || !["application/pdf","text/plain"].includes(version.mimeType) || !version.storageKey || version.createdBy!==principal.actorId) throw new Error("Invalid document version");
 await repo.addVersion(version,doc.currentVersion);
}
