import type {LibrarySqlPool,LibrarySqlTransaction} from "./postgres-documents";

/** Driver-neutral interfaces. The concrete pg Pool is injected by the server runtime. */
export interface LibraryPgClient extends LibrarySqlTransaction {
 release():void;
}
export interface LibraryPgPool {connect():Promise<LibraryPgClient>}
export type VerifyLibraryActor = (tenantId:string,actorId:string)=>Promise<boolean>;

/**
 * Starts a transaction before setting tenant context; SET LOCAL lasts only
 * for the transaction. The injected DB role MUST have no BYPASSRLS privilege.
 */
export class TenantSqlPool implements LibrarySqlPool {
 constructor(private readonly pool:LibraryPgPool,private readonly verifyActor:VerifyLibraryActor){}
 async withTenantTransaction<T>(tenantId:string,actorId:string,work:(tx:LibrarySqlTransaction)=>Promise<T>):Promise<T>{
  if(!tenantId||tenantId.length>200||!actorId||actorId.length>200)throw new Error("Invalid tenant context");
  if(!(await this.verifyActor(tenantId,actorId)))throw new Error("Unauthenticated tenant actor");
  const client=await this.pool.connect();
  let started=false;
  try{
   await client.query("BEGIN",[]);started=true;
   await client.query("SELECT set_config('app.tenant_id',$1,true)",[tenantId]);
   await client.query("SELECT set_config('app.actor_id',$1,true)",[actorId]);
   const result=await work(client);
   await client.query("COMMIT",[]);
   started=false;
   return result;
  }catch(error){
   if(started){try{await client.query("ROLLBACK",[]);}catch{/* Preserve original failure. */}}
   throw error;
  }finally{client.release();}
 }
}
