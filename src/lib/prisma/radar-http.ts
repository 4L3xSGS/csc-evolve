import "server-only";
import { Pool } from "pg";
import { authenticateAssessReviewSession } from "../assess-review-auth0";
import { createF1AssessAuthorizationAdapters } from "../assess-review-f1-postgres";
import { createScopedPgTransactionRunner, type PgScopedPool } from "../assess-review-pg-runner";
import { isId, isUuid, parseDraft, parseTargets, parseReview } from "./radar-contract";
import { createImprovementStore } from "./improvement-postgres";
import { buildPrismaImprovementXlsx } from "./improvement-xlsx";
import { parsePlanInput } from "./improvement-contract";
import { CALCULATION_VERSION } from "./catalog";
import { createPrismaStore, RadarGateError } from "./radar-postgres";

export const jsonRadar = (status: number, payload: unknown) => Response.json(payload,{status,headers:{"Cache-Control":"private, no-store"}});

type Operation = { kind:"create" | "compare" | "calibration" } | { kind:"radar" | "history" | "targets" | "validate" | "plan" | "planAdd" | "planXlsx"; id: string };
export async function prismaRequest(request: Request, operation: Operation) {
  if (process.env.EVOLVE_PRISMA_RADAR_PILOT_ENABLED !== "true")
    return jsonRadar(503,{error:"pilot_disabled"});
  const url = process.env.ASSESS_REVIEW_DATABASE_URL;
  const origin = process.env.ASSESS_REVIEW_ALLOWED_ORIGIN;
  if (!url || !origin?.startsWith("https://")) return jsonRadar(503,{error:"unavailable"});
  const write = !["radar","history","plan","planXlsx"].includes(operation.kind);
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      (write && request.headers.get("origin") !== origin))
    return jsonRadar(403,{error:"origin_forbidden"});
  const objective = new URL(request.url).searchParams.get("objectiveId");
  if (!isId(objective)) return jsonRadar(400,{error:"objective_required"});
  const pool = new Pool({ connectionString:url,max:2,connectionTimeoutMillis:3000 });
  try {
    const runner = createScopedPgTransactionRunner(pool as unknown as PgScopedPool);
    const principal = await authenticateAssessReviewSession(createF1AssessAuthorizationAdapters(runner).membership);
    if (!principal) return jsonRadar(403,{error:"access_denied"});
    const calibrated = process.env.EVOLVE_PRISMA_REVIEW_CALCULATION_VERSION === CALCULATION_VERSION;
    const store = createPrismaStore(runner,principal,objective,calibrated);
    if (operation.kind==="plan"||operation.kind==="planXlsx"){
      if(process.env.EVOLVE_PRISMA_IMPROVEMENTS_ENABLED!=="true")return jsonRadar(503,{error:"plan_disabled"});
      if(!isUuid(operation.id))return jsonRadar(400,{error:"assessment_invalid"});
      const {context,items,sources}=await createImprovementStore(store,principal,objective).plan(operation.id);
      if(operation.kind==="plan")return jsonRadar(200,{context,items,sources});
      if(!items.length)return jsonRadar(409,{error:"no_improvements"});
      const bytes=buildPrismaImprovementXlsx(context,items);
      return new Response(Uint8Array.from(bytes),{headers:{
        "Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":'attachment; filename="PRISMA-Plano-de-Melhorias.xlsx"',
        "Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
    }
    if (operation.kind === "radar") {
      if (!isUuid(operation.id)) return jsonRadar(400,{error:"assessment_invalid"});
      return jsonRadar(200,await store.radar(operation.id));
    }
    if (operation.kind === "history") {
      if (!isId(operation.id)) return jsonRadar(400,{error:"process_invalid"});
      return jsonRadar(200,await store.history(operation.id));
    }
    const key = request.headers.get("idempotency-key");
    if (operation.kind !== "compare" && operation.kind !== "calibration" && !isUuid(key)) return jsonRadar(400,{error:"idempotency_required"});
    if (!request.headers.get("content-type")?.toLowerCase().match(/^application\/json(?:;|$)/))
      return jsonRadar(415,{error:"json_required"});
    // Enforce byte cap on the stream, even without Content-Length.
    const reader = request.body?.getReader();
    if (!reader) return jsonRadar(400,{error:"json_required"});
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    try {
      for (;;) {
        const {value,done} = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > 16384) { await reader.cancel(); return jsonRadar(413,{error:"payload_too_large"}); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    let parsed: unknown;
    try { parsed = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
    catch { return jsonRadar(400,{error:"invalid_json"}); }
    if(operation.kind==="calibration"){
      if(!Array.isArray(parsed)||parsed.length!==2||!parsed.every(isUuid)||parsed[0]===parsed[1])
        return jsonRadar(422,{error:"distinct_assessments_required"});
      return jsonRadar(200,await store.calibration(parsed[0],parsed[1]));
    }
    if(operation.kind==="compare"){
      if(!Array.isArray(parsed)||parsed.length<2||parsed.length>3||!parsed.every(isUuid)||new Set(parsed).size!==parsed.length)
        return jsonRadar(422,{error:"select_two_or_three_assessments"});
      const comparison=await store.compare(parsed);
      return jsonRadar(comparison.ok?200:409,comparison);
    }
    if(operation.kind==="planAdd"){
      if(process.env.EVOLVE_PRISMA_IMPROVEMENTS_ENABLED!=="true")return jsonRadar(503,{error:"plan_disabled"});
      if(!isUuid(operation.id)||!isUuid(key))return jsonRadar(400,{error:"invalid_request"});
      const input=parsePlanInput(parsed);
      if(!input)return jsonRadar(422,{error:"invalid_improvement"});
      const result=await createImprovementStore(store,principal,objective).add(operation.id,key,input);
      return jsonRadar(result.replayed?200:201,{id:result.id});
    }
    if(operation.kind==="validate"){
      if(!isUuid(operation.id)||!isUuid(key))return jsonRadar(400,{error:"invalid_request"});
      if(!calibrated)return jsonRadar(409,{error:"calibration_required"});
      const review=parseReview(parsed);
      if(!review)return jsonRadar(422,{error:"invalid_review"});
      const result=await store.validate(operation.id,key,review);
      return jsonRadar(result.replayed?200:201,{assessmentId:operation.id,status:"validated"});
    }
    if(operation.kind==="targets"){
      if(!isUuid(operation.id)||!isUuid(key))return jsonRadar(400,{error:"invalid_request"});
      const targets=parseTargets(parsed);
      if(!targets)return jsonRadar(422,{error:"invalid_targets"});
      const saved=await store.setTargets(operation.id,key,targets);
      return jsonRadar(saved.replayed?200:201,{version:saved.version});
    }
    const input = parseDraft(parsed);
    if (!input) return jsonRadar(422,{error:"invalid_draft"});
    const result = await store.createDraft(key!,input);
    return jsonRadar(result.replayed ? 200 : 201, { assessmentId:result.id, status:"draft" });
  } catch (e) {
    if (e instanceof RadarGateError) return jsonRadar(e.status,{error:e.code});
    return jsonRadar(503,{error:"service_unavailable"});
  } finally {
    await pool.end();
  }
}
