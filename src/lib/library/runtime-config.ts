/** Server-only configuration; never expose secrets through NEXT_PUBLIC_* variables. */
export type LibraryRuntimeConfig=Readonly<{databaseUrl:string;storageBucket:string;storageRegion:string}>;
export function loadLibraryRuntimeConfig(env:Record<string,string|undefined>):LibraryRuntimeConfig {
 const databaseUrl=env.EVOLVE_LIBRARY_DATABASE_URL;
 const storageBucket=env.EVOLVE_LIBRARY_STORAGE_BUCKET;
 const storageRegion=env.EVOLVE_LIBRARY_STORAGE_REGION;
 if(!databaseUrl||!storageBucket||!storageRegion)throw new Error("Library runtime not configured");
 let parsed:URL;
 try{parsed=new URL(databaseUrl);}catch{throw new Error("Invalid database URL");}
 if(!["postgres:","postgresql:"].includes(parsed.protocol)||!parsed.hostname||!parsed.username||!parsed.password)throw new Error("Invalid database connection settings");
 if(!/^[a-z0-9][a-z0-9.-]{2,62}$/.test(storageBucket)||!/^[a-z0-9-]{3,32}$/.test(storageRegion))throw new Error("Invalid storage configuration");
 return {databaseUrl,storageBucket,storageRegion};
}
