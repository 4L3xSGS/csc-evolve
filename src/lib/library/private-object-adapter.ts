import type {PrivateObjectStorage,StorageFile} from "./private-storage";
/** Provider-neutral bridge for private bucket SDKs. Provider must deny public access. */
export interface PrivateBucketClient {
 write(key:string,body:Uint8Array,contentType:StorageFile["mimeType"]):Promise<void>;
 read(key:string):Promise<Uint8Array|null>;
 delete(key:string):Promise<void>;
}
export class PrivateBucketStorage implements PrivateObjectStorage {
 constructor(private readonly client:PrivateBucketClient){}
 async put(key:string,bytes:Uint8Array,mimeType:StorageFile["mimeType"]):Promise<void>{this.assertKey(key);await this.client.write(key,bytes,mimeType);}
 async get(key:string):Promise<Uint8Array|null>{this.assertKey(key);return this.client.read(key);}
 async remove(key:string):Promise<void>{this.assertKey(key);await this.client.delete(key);}
 private assertKey(key:string):void{if(!/^library\/[A-Za-z0-9%._~-]+\/[0-9a-f-]{36}$/.test(key))throw new Error("Invalid private object key");}
}
