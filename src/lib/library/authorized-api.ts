import {createDocumentWithFile,downloadDocumentVersion,uploadDocumentVersion,type DocumentServiceDependencies} from "./document-service";
import {listAuthorizedDocumentPage,type DocumentPage} from "./postgres-authorized-list";
import type {LibrarySqlPool} from "./postgres-documents";
import type {DocumentMetadata,DocumentPrincipal,DocumentVersion} from "./documents";
import type {StorageFile} from "./private-storage";
/** Authenticated server session is resolved by the host application, never from request headers. */
export interface LibrarySessionResolver {resolve():Promise<DocumentPrincipal|null>}
export type AuthorizedLibraryApiDependencies=DocumentServiceDependencies&Readonly<{sql:LibrarySqlPool;session:LibrarySessionResolver}>;
async function requirePrincipal(session:LibrarySessionResolver):Promise<DocumentPrincipal>{
 const principal=await session.resolve();
 if(!principal?.tenantId||!principal.actorId)throw new Error("Authentication required");
 return principal;
}
export async function apiListDocuments(deps:AuthorizedLibraryApiDependencies,limit=20,cursor:string|null=null):Promise<DocumentPage>{
 const principal=await requirePrincipal(deps.session);
 return listAuthorizedDocumentPage(deps.sql,principal,limit,cursor);
}
export async function apiCreateDocument(deps:AuthorizedLibraryApiDependencies,metadata:Omit<DocumentMetadata,"currentVersion"|"tenantId"|"ownerId">,file:StorageFile):Promise<DocumentVersion>{
 const principal=await requirePrincipal(deps.session);
 return createDocumentWithFile(deps,principal,{...metadata,tenantId:principal.tenantId,ownerId:principal.actorId},file);
}
export async function apiUploadDocumentVersion(deps:AuthorizedLibraryApiDependencies,id:string,file:StorageFile):Promise<DocumentVersion>{
 return uploadDocumentVersion(deps,await requirePrincipal(deps.session),id,file);
}
export async function apiDownloadDocumentVersion(deps:AuthorizedLibraryApiDependencies,id:string,version:number):Promise<Uint8Array>{
 return downloadDocumentVersion(deps,await requirePrincipal(deps.session),id,version);
}
