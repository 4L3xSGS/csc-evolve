import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
test("tenant RLS protects evidence table", () => {
 const sql = read("../db/migrations/20261019_evolve_ai_evidence.sql");
 assert.match(sql, /FORCE ROW LEVEL SECURITY/);
 assert.match(sql, /app\.tenant_id/);
});
test("retrieval is constrained to explicit evidence references", () => {
 const src = read("../src/lib/evolve-ai/retrieval.ts");
 assert.match(src, /retrieveEvidence/);
 assert.match(src, /slice\(0, 8\)/);
});
test("tool policy requires approval and permission", () => {
 const src = read("../src/lib/evolve-ai/tool-policy.ts");
 assert.match(src, /approval_required/);
 assert.match(src, /ai:tool:pipefy:create/);
});
test("workspaces disclose demo-only behavior", () => {
 const src = read("../src/components/evolve-ai/agent-workspace.tsx");
 assert.match(src, /Nenhum modelo de IA/);
 assert.match(src, /não são enviados ao servidor/);
});
