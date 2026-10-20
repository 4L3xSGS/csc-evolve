import {authorizeDocument,type DocumentMetadata,type DocumentPrincipal,type DocumentRepository} from "./documents";
/** Authorization is applied before returning list results, not just at the UI. */
export async function listAccessibleDocuments(repo:DocumentRepository,principal:DocumentPrincipal,limit:number):Promise<readonly DocumentMetadata[]> {
 authorizeDocument(principal,principal.tenantId,"library:read");
 if(!Number.isSafeInteger(limit)||limit<1||limit>100)throw new Error("Invalid page size");
 const documents=await repo.list(principal.tenantId,limit);
 if(documents.some(doc=>doc.tenantId!==principal.tenantId))throw new Error("Library scope violation");
 return documents.filter(doc=>doc.classification==="internal"||doc.ownerId===principal.actorId||principal.permissions.includes("library:confidential:read"));
}
