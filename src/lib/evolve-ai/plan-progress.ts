import type { AgentPlan } from "./planning";
export type StepProgress = Readonly<{ stepId: string; state: "not_started" | "in_progress" | "completed" | "blocked" }>;
export function summarizePlanProgress(plan: AgentPlan, progress: readonly StepProgress[]) {
 const ids = new Set(plan.steps.map(step => step.id));
 if (progress.length > ids.size || progress.some(item => !ids.has(item.stepId)) || new Set(progress.map(item => item.stepId)).size !== progress.length) throw new Error("Invalid progress");
 const completed = progress.filter(item => item.state === "completed").length;
 return { total: ids.size, completed, percent: Math.round(completed * 100 / ids.size), blocked: progress.filter(item => item.state === "blocked").length };
}
