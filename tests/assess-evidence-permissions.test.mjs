import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const source = readFileSync("src/lib/assess-evidence-permissions.ts","utf8");
const resolver = readFileSync("src/lib/assess-evidence-auth.ts","utf8");
test("provider is server-only and denies unavailable backend",()=>{
 assert.match(source,/import "server-only"/);
 assert.match(source,/if \(!base \|\| !accessToken\)/);
 assert.match(source,/if \(!response\.ok\)/);
});
test("provider validates subject, tenant, and explicit permissions",()=>{
 assert.match(source,/record\.organization_id !== tenantId/);
 assert.match(source,/record\.actor_id !== actorId/);
 assert.match(source,/evidence:review/);
 assert.match(resolver,/verifyOrganizationAccess\(tenantId, token\)/);
 assert.match(resolver,/provider\.authorize/);
});
test("provider never derives privileges from membership",()=>{
 assert.doesNotMatch(source,/permissions:\s*\["evidence:read"/);
 assert.match(source,/record\.permissions/);
});
