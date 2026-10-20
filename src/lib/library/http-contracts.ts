import type {DocumentCategory,DocumentClassification} from "./documents";
export type CreateDocumentRequest=Readonly<{id:string;title:string;description:string;category:DocumentCategory;classification:DocumentClassification}>;
export type LibraryErrorCode="UNAUTHENTICATED"|"FORBIDDEN"|"INVALID_INPUT"|"NOT_FOUND"|"CONFLICT"|"INTERNAL";
export type LibraryErrorResponse=Readonly<{error:LibraryErrorCode;message:string}>;
/** Strictly validate user input before passing it to the authenticated service. */
export function parseCreateDocumentRequest(value:unknown):CreateDocumentRequest{
 if(!value||typeof value!=="object"||Array.isArray(value))throw new Error("Invalid document payload");
 const v=value as Record<string,unknown>;
 const keys=Object.keys(v);
 if(keys.some(key=>!["id","title","description","category","classification"].includes(key)))throw new Error("Unexpected document field");
 if(typeof v.id!=="string"||!/^[A-Za-z0-9_-]{1,100}$/.test(v.id)||typeof v.title!=="string"||!v.title.trim()||v.title.length>240||typeof v.description!=="string"||v.description.length>4000||!["metodologia","processos","governanca","melhoria"].includes(String(v.category))||!["internal","confidential"].includes(String(v.classification)))throw new Error("Invalid document payload");
 return {id:v.id,title:v.title,description:v.description,category:v.category as DocumentCategory,classification:v.classification as DocumentClassification};
}
export function parseVersionNumber(value:string):number{
 if(!/^[1-9][0-9]*$/.test(value))throw new Error("Invalid version");
 const version=Number(value);
 if(!Number.isSafeInteger(version))throw new Error("Invalid version");
 return version;
}
export function classifyLibraryError(error:unknown):{status:number;body:LibraryErrorResponse}{
 const message=error instanceof Error?error.message:"";
 if(message==="Authentication required")return {status:401,body:{error:"UNAUTHENTICATED",message:"Authentication required"}};
 if(/denied|permission|Unauthenticated tenant actor|scope violation/i.test(message))return {status:403,body:{error:"FORBIDDEN",message:"Access denied"}};
 if(/not found/i.test(message))return {status:404,body:{error:"NOT_FOUND",message:"Document not found"}};
 if(/Concurrent|duplicate/i.test(message))return {status:409,body:{error:"CONFLICT",message:"Document conflict"}};
 if(/Invalid|Unexpected|Unsupported/i.test(message))return {status:400,body:{error:"INVALID_INPUT",message:"Invalid request"}};
 return {status:500,body:{error:"INTERNAL",message:"Internal server error"}};
}
