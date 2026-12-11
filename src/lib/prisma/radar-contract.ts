import { PROCESS_CATALOG } from "./catalog";
import { DIMENSIONS, type DimensionId } from "./maturity-radar";
import type { Observation } from "./process-assessment";

const KEYS = new Set<string>(PROCESS_CATALOG.flatMap(d => d.criteria.map(c => c.id)));
const hasOnly = (record: Record<string, unknown>, keys: string[]) => Object.keys(record).every(key => keys.includes(key));
const object = (v: unknown): v is Record<string, unknown> => Boolean(v && typeof v === "object" && !Array.isArray(v));
export const isId = (v: unknown): v is string => typeof v === "string" && /^[a-zA-Z0-9_:.|@-]{1,128}$/.test(v);
export const isUuid = (v: unknown): v is string => typeof v === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const date = (v: unknown): v is string => {
  if (typeof v !== "string" || !/^20\d\d-\d\d-\d\d$/.test(v)) return false;
  const parsed = new Date(v);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === v;
};

export type DraftInput = { processId: string; scope: string; periodStart: string; periodEnd: string; observations: Observation[] };

export function parseDraft(input: unknown): DraftInput | null {
  if (!object(input) || !hasOnly(input, ["processId", "scope", "periodStart", "periodEnd", "observations"])) return null;
  const { processId, scope, periodStart, periodEnd, observations } = input;
  if (!isId(processId) || typeof scope !== "string" || !scope.trim() || scope.trim().length > 160 ||
      !date(periodStart) || !date(periodEnd) || periodStart > periodEnd || !Array.isArray(observations) ||
      observations.length > KEYS.size) return null;
  const ids = new Set<string>();
  const normalized: Observation[] = [];
  for (const o of observations) {
    if (!object(o) || typeof o.id !== "string" || !KEYS.has(o.id) || ids.has(o.id)) return null;
    ids.add(o.id);
    if (o.status === "scored") {
      if (!hasOnly(o, ["id", "status", "score", "evidenceIds", "rationale"]) || typeof o.score !== "number" ||
          !Number.isInteger(o.score) || o.score < 0 || o.score > 6 || !Array.isArray(o.evidenceIds) ||
          o.evidenceIds.length < 1 || o.evidenceIds.length > 6 || !o.evidenceIds.every(isId) ||
          new Set(o.evidenceIds).size !== o.evidenceIds.length || typeof o.rationale !== "string" || !o.rationale.trim() || o.rationale.trim().length > 500) return null;
      normalized.push({ id: o.id, status: o.status, score: o.score, evidenceIds: [...o.evidenceIds].sort(), rationale:o.rationale.trim() });
    } else if (o.status === "na") {
      if (!hasOnly(o, ["id", "status", "score", "rationale"]) || o.score !== null || typeof o.rationale !== "string" ||
          !o.rationale.trim() || o.rationale.trim().length > 500) return null;
      normalized.push({ id: o.id, status: o.status, score: null, rationale: o.rationale.trim() });
    } else if (o.status === "ne" || o.status === "pending" || o.status === "contradictory") {
      if (!hasOnly(o, ["id", "status", "score"]) || o.score !== null) return null;
      normalized.push({ id: o.id, status: o.status, score: null });
    } else return null;
  }
  return { processId, scope: scope.trim(), periodStart, periodEnd, observations: normalized.sort((a,b) => a.id.localeCompare(b.id,"en")) };
}

export type TargetSet = Partial<Record<DimensionId, number>>;
export function parseTargets(input: unknown): TargetSet | null {
  if (!object(input) || !hasOnly(input, ["targets"]) || !object(input.targets) || !hasOnly(input.targets, [...DIMENSIONS])) return null;
  const targets:TargetSet = {};
  for(const id of DIMENSIONS){
    if (!Object.hasOwn(input.targets,id)) continue;
    const n=input.targets[id];
    if(typeof n!=="number"||!Number.isFinite(n)||n<0||n>6||Number(n.toFixed(2))!==n)return null;
    targets[id]=n;
  }
  return targets;
}

export type ReviewInput = { rationale:string; approvedNA:string[] };
export function parseReview(input:unknown):ReviewInput|null {
  if(!object(input)||!hasOnly(input,["rationale","approvedNA"])||typeof input.rationale!=="string"||
     !input.rationale.trim()||input.rationale.trim().length>1000||!Array.isArray(input.approvedNA)||
     input.approvedNA.length>KEYS.size||!input.approvedNA.every(id=>typeof id==="string"&&KEYS.has(id))||
     new Set(input.approvedNA).size!==input.approvedNA.length)return null;
  return {rationale:input.rationale.trim(),approvedNA:[...input.approvedNA].sort()};
}
