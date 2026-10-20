import {createHash,randomUUID} from "node:crypto";
import type {DocumentPrincipal} from "./documents";
export type StorageFile = Readonly<{mimeType:"application/pdf"|"text/plain";bytes:Uint8Array;name:string}>;
export type StoredObject = Readonly<{key:string;sha256:string;sizeBytes:number;mimeType:StorageFile["mimeType"]}>;
export interface PrivateObjectStorage {
 put(key:string,bytes:Uint8Array,mimeType:StorageFile["mimeType"]):Promise<void>;
 get(key:string):Promise<Uint8Array|null>;
 remove(key:string):Promise<void>;
}
export function validateFile(file:StorageFile):void {
 if(!file.name.trim()||file.name.length>240||file.bytes.byteLength<1||file.bytes.byteLength>10485760)throw new Error("Invalid file size or name");
 if(file.mimeType==="application/pdf") {
  if(file.bytes.byteLength<5||String.fromCharCode(...file.bytes.subarray(0,5))!=="%PDF-")throw new Error("Invalid PDF signature");
 }else if(file.mimeType==="text/plain") {
  if(file.bytes.includes(0))throw new Error("Invalid text content");
 }else throw new Error("Unsupported file type");
}
function assertTenant(principal:DocumentPrincipal,tenantId:string,permission:"library:read"|"library:write"):void {
 if(!principal.tenantId||!principal.actorId||principal.tenantId!==tenantId||!principal.permissions.includes(permission))throw new Error("Storage access denied");
}
/** The key is an opaque private locator, never a public URL or a user-provided filename. */
export async function storePrivateFile(storage:PrivateObjectStorage,principal:DocumentPrincipal,tenantId:string,file:StorageFile):Promise<StoredObject> {
 assertTenant(principal,tenantId,"library:write");validateFile(file);
 const key=`library/${encodeURIComponent(tenantId)}/${randomUUID()}`;
 const sha256=createHash("sha256").update(file.bytes).digest("hex");
 await storage.put(key,file.bytes,file.mimeType);
 return {key,sha256,sizeBytes:file.bytes.byteLength,mimeType:file.mimeType};
}
/** Call only after separately authorizing the document and resolving its trusted version metadata. */
export async function retrievePrivateFile(storage:PrivateObjectStorage,principal:DocumentPrincipal,tenantId:string,stored:StoredObject):Promise<Uint8Array> {
 assertTenant(principal,tenantId,"library:read");
 if(!stored.key.startsWith(`library/${encodeURIComponent(tenantId)}/`))throw new Error("Storage scope violation");
 const bytes=await storage.get(stored.key);
 if(!bytes)throw new Error("File not found");
 if(bytes.byteLength!==stored.sizeBytes||createHash("sha256").update(bytes).digest("hex")!==stored.sha256)throw new Error("File integrity violation");
 return bytes;
}
