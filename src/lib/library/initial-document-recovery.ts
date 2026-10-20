import type {PrivateObjectStorage} from "./private-storage";
/** Cleanup is a privileged background operation; never expose this to an HTTP client. */
export interface OrphanCandidate {readonly key:string;readonly tenantId:string;readonly createdAt:Date}
export interface OrphanMetadataVerifier {isReferenced(tenantId:string,key:string):Promise<boolean>}
export async function reconcileOrphanedLibraryObjects(storage:PrivateObjectStorage,verifier:OrphanMetadataVerifier,candidates:readonly OrphanCandidate[],now:Date,minimumAgeMs=3600000):Promise<{removed:number;skipped:number;failed:number}> {
 if(!Number.isFinite(minimumAgeMs)||minimumAgeMs<3600000)throw new Error("Minimum retention interval is one hour");
 let removed=0,skipped=0,failed=0;
 for(const candidate of candidates){
  if(!candidate.tenantId||!candidate.key.startsWith(`library/${encodeURIComponent(candidate.tenantId)}/`)||!Number.isFinite(candidate.createdAt.getTime())||now.getTime()-candidate.createdAt.getTime()<minimumAgeMs){skipped++;continue;}
  try{
   if(await verifier.isReferenced(candidate.tenantId,candidate.key)){skipped++;continue;}
   await storage.remove(candidate.key);removed++;
  }catch{failed++;}
 }
 return {removed,skipped,failed};
}
