import type { DimensionId } from "./maturity-radar";

export type ComparisonCandidate = {
  assessmentId: string;
  processId: string;
  status: string;
  scope: string;
  periodStart: string;
  periodEnd: string;
  modelVersion: string;
  calculationVersion: string;
  applicability: readonly string[];
  dimensions: readonly {id:DimensionId; score:number|null}[];
};

/** Deny by default: no overlay/aggregate when evidence, version, cohort or scope is not equivalent. */
export function compareRadars(rows: readonly ComparisonCandidate[]) {
  if (rows.length<2 || rows.length>3 || new Set(rows.map(r=>r.processId)).size!==rows.length)
    return {ok:false as const,reason:"select_two_or_three_processes"};
  const eligible = rows.every(row=>row.status==="validated" && row.dimensions.length===4 &&
    row.dimensions.every(d=>d.score!==null && Number.isFinite(d.score) && d.score>=0 && d.score<=6));
  if (!eligible) return {ok:false as const,reason:"validation_required"};
  const compatibility = (r:ComparisonCandidate) => JSON.stringify([
    r.modelVersion,r.calculationVersion,r.scope,r.periodStart,r.periodEnd,[...r.applicability].sort(),r.dimensions.map(d=>d.id)
  ]);
  if (rows.some(row=>compatibility(row)!==compatibility(rows[0]))) return {ok:false as const,reason:"incompatible_context"};
  return {ok:true as const,scale:{min:0,max:6},series:rows.map(row=>({...row,dimensions:row.dimensions.map(d=>({...d}))}))};
}
