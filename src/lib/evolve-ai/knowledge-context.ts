import { retrieveEvidence, type EvidenceRepository } from "./knowledge";
import type { AgentContext, AgentRequest } from "./types";

export type KnowledgeContext = Readonly<{
  tenantId: string;
  citations: readonly { id: string; source: string }[];
  excerpts: readonly { id: string; content: string }[];
  missingReferences: readonly string[];
}>;

/** Trusted evidence identifiers are fetched only after tenant and actor verification. */
export async function assembleKnowledgeContext(
  repo: EvidenceRepository,
  request: AgentRequest,
  principal: AgentContext,
): Promise<KnowledgeContext> {
  if (!principal.tenantId || !principal.actorId || principal.tenantId !== request.tenantId ||
      principal.actorId !== request.actorId || !principal.permissions.includes("ai:evidence:read")) {
    throw new Error("Evidence access denied");
  }
  const records = await retrieveEvidence(repo, principal.tenantId, request.evidence);
  const found = new Set(records.map(item => item.id));
  return {
    tenantId: principal.tenantId,
    citations: records.map(item => ({ id: item.id, source: item.source })),
    excerpts: records.map(item => ({ id: item.id, content: item.content.slice(0, 2000) })),
    missingReferences: [...new Set(request.evidence)].filter(id => !found.has(id)),
  };
}
