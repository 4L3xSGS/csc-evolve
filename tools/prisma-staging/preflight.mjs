/**
 * Read-only provider preflight; not a functional sign-in, F1 or RLS acceptance.
 * Never prints environment values, connection strings, database errors or provider replies.
 */
import { pathToFileURL } from "node:url";
import pg from "pg";
export const REQUIRED = Object.freeze([
  "APP_BASE_URL","ASSESS_REVIEW_ALLOWED_ORIGIN","AUTH0_DOMAIN","AUTH0_CLIENT_ID","AUTH0_CLIENT_SECRET","AUTH0_SECRET",
  "ASSESS_REVIEW_DATABASE_URL","EVOLVE_STAGING_EXPECTED_ORIGIN","EVOLVE_STAGING_EXPECTED_PG_HOST","EVOLVE_STAGING_EXPECTED_DATABASE",
]);
const TABLES=[
 "f1_assess_memberships","f1_assess_objective_reviewers","f1_assess_objective_evidence","evolve_cases","evolve_evidence","evolve_audit",
 "prisma_radar_assessments","prisma_radar_criterion_evidence","prisma_radar_target_versions","prisma_radar_reviews","prisma_radar_improvements",
];
const APPEND_ONLY=new Set(TABLES.filter(s=>s.startsWith("prisma_")));
const SELECT_ONLY=new Set(TABLES.filter(s=>s.startsWith("f1_")||s==="evolve_cases"||s==="evolve_evidence"));
const DANGEROUS_DB_PARAMS=new Set(["host","hostaddr","port","dbname","user","password","service","options","sslcert","sslkey","sslrootcert","sslmode"]);
const NAME=/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/i;
const loopback=(host)=>/^127\.|^(localhost|::1|\[::1\])$/i.test(host);
function origin(raw){
  try{
    const u=new URL(raw);
    if(u.protocol!=="https:"||u.username||u.password||u.pathname!=="/"||u.search||u.hash||u.port||loopback(u.hostname))return null;
    return u.origin;
  }catch{return null;}
}
export function checkConfiguration(env){
  const reasons=[];
  if(env.EVOLVE_STAGING_PREFLIGHT!=="true")reasons.push("staging_opt_in_required");
  if(env.VERCEL_ENV==="production"||env.VERCEL_TARGET_ENV==="production")reasons.push("production_forbidden");
  if(["EVOLVE_CI_AUTH0_MOCK","EVOLVE_CI_ISOLATED_PG16","EVOLVE_BROWSER_TEST_MODE"].some(k=>/^(1|true|yes|on)$/i.test((env[k]??"").trim())))reasons.push("mock_forbidden");
  const missing=REQUIRED.filter(k=>!env[k]?.trim());
  const expected=origin(env.EVOLVE_STAGING_EXPECTED_ORIGIN||"");
  if(!expected||expected==="https://csc-evolve.vercel.app"||
     origin(env.APP_BASE_URL||"")!==expected||origin(env.ASSESS_REVIEW_ALLOWED_ORIGIN||"")!==expected)
    reasons.push("verified_staging_origin_required");
  const authHost=env.AUTH0_DOMAIN||"";
  if(!NAME.test(authHost)||loopback(authHost))reasons.push("auth0_hostname_required");
  if(!/^[0-9a-f]{64}$/i.test(env.AUTH0_SECRET||""))reasons.push("auth0_session_secret_invalid");
  if(env.EVOLVE_PRISMA_RADAR_PILOT_ENABLED!=="true")reasons.push("prisma_flag_disabled");
  let pgUrl;
  try{
    pgUrl=new URL(env.ASSESS_REVIEW_DATABASE_URL||"");
    const expectedHost=env.EVOLVE_STAGING_EXPECTED_PG_HOST;
    const sslmode=pgUrl.searchParams.getAll("sslmode");
    if(!["postgres:","postgresql:"].includes(pgUrl.protocol)||!expectedHost||!NAME.test(expectedHost)||
       loopback(pgUrl.hostname)||pgUrl.hostname!==expectedHost||decodeURIComponent(pgUrl.pathname.slice(1))!==env.EVOLVE_STAGING_EXPECTED_DATABASE||
       !pgUrl.username||!pgUrl.password||pgUrl.hash||sslmode.length>1||(sslmode.length===1&&sslmode[0]!=="verify-full")||
       [...pgUrl.searchParams.keys()].some(k=>DANGEROUS_DB_PARAMS.has(k.toLowerCase())&&k!=="sslmode"))
      reasons.push("isolated_postgres_target_required");
  }catch{reasons.push("isolated_postgres_target_required");}
  return {ok:missing.length===0&&reasons.length===0,missing,reasons};
}
export async function runPreflight(env, {fetchDiscovery=fetch, makePool=(config)=>new pg.Pool(config)}={}){
  const result=checkConfiguration(env);
  if(!result.ok)return {status:"blocked",...result};
  const issuer="https://"+env.AUTH0_DOMAIN.toLowerCase()+"/";
  try {
    const response=await fetchDiscovery(issuer+".well-known/openid-configuration",{signal:AbortSignal.timeout(6000),redirect:"error"});
    if(!response.ok)throw Error();
    const entry=await response.json();
    if(entry.issuer!==issuer||new URL(entry.authorization_endpoint).origin!==new URL(issuer).origin||new URL(entry.token_endpoint).origin!==new URL(issuer).origin)throw Error();
  } catch {return {status:"blocked",reasons:["auth0_issuer_not_verified"]};}
  const url=new URL(env.ASSESS_REVIEW_DATABASE_URL);url.search="";
  const pool=makePool({connectionString:url.href,ssl:{rejectUnauthorized:true},max:1,connectionTimeoutMillis:5000,statement_timeout:6000});
  let client;
  try{
    client=await pool.connect();await client.query("BEGIN READ ONLY");
    const {rows:[role]}=await client.query(`SELECT current_database() AS db,
      r.rolsuper OR r.rolbypassrls OR current_user<>session_user AS unsafe,
      current_setting('transaction_read_only')='on' AS read_only
      FROM pg_roles r WHERE r.rolname=current_user`);
    if(!role||role.unsafe||!role.read_only||role.db!==env.EVOLVE_STAGING_EXPECTED_DATABASE)
      return {status:"blocked",reasons:["postgres_runtime_role_or_database_not_approved"]};
    const {rows}=await client.query(`SELECT c.relname AS name,c.relrowsecurity AND c.relforcerowsecurity AS forced,
      pg_has_role(current_user,c.relowner,'MEMBER') AS can_own,
      has_table_privilege(c.oid,'SELECT') AS readable,has_table_privilege(c.oid,'INSERT') AS insertable,
      has_table_privilege(c.oid,'UPDATE') OR has_table_privilege(c.oid,'DELETE') OR has_table_privilege(c.oid,'TRUNCATE') AS mutable
      FROM pg_class c JOIN pg_namespace n ON c.relnamespace=n.oid WHERE n.nspname='public' AND c.relname=ANY($1::text[])`,[TABLES]);
    const gaps=TABLES.flatMap(name=>{
      const row=rows.find(v=>v.name===name);
      const bad=!row||!row.forced||row.can_own||(name!=="evolve_audit"&&!row.readable)||
        (!SELECT_ONLY.has(name)&&!row.insertable)||(APPEND_ONLY.has(name)&&row.mutable);
      return bad?[name]:[];
    });
    if(gaps.length)return {status:"blocked",reasons:["postgres_schema_or_rls_not_verified"],tables:gaps};
    return {status:"provider_preflight_ok",auth0Issuer:true,postgresRuntime:true,forcedRls:true,
      requires:["auth0_login_logout","f1_org_a_and_b","cross_org_isolation","prisma_persistence_and_navigation"]};
  }catch {return {status:"blocked",reasons:["postgres_connection_or_query_failed"]};}
  finally{if(client){try{await client.query("ROLLBACK");}catch{}client.release()}await pool.end().catch(()=>{});}
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
   const outcome=await runPreflight(process.env);console.log(JSON.stringify(outcome,null,2));
   if(outcome.status!=="provider_preflight_ok")process.exitCode=2;
 }catch{console.log(JSON.stringify({status:"blocked",reasons:["preflight_failed"]}));process.exitCode=2;}
}
