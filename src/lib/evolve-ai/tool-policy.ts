import type { AgentId } from "./types";
export type ToolCommand = Readonly<{ agentId: AgentId; tool: "pipefy.create_card"; proposalId: string; idempotencyKey: string; payload: Readonly<{ pipeId: string; title: string }> }>;
export type ToolDecision = Readonly<{ allowed: boolean; reasons: readonly string[] }>;
/** This is a policy gate, NOT a Pipefy API executor. */
export function evaluateToolCommand(command: ToolCommand, approved: boolean, permissions: readonly string[]): ToolDecision {
 const reasons: string[] = [];
 if (command.agentId !== "execute.execution") reasons.push("tool_not_available_to_agent");
 if (!approved) reasons.push("approval_required");
 if (!permissions.includes("ai:tool:pipefy:create")) reasons.push("permission_denied");
 if (!command.proposalId || !command.idempotencyKey || !command.payload.pipeId || !command.payload.title.trim() ||
     command.payload.title.length > 200) reasons.push("invalid_command");
 return { allowed: reasons.length === 0, reasons };
}
