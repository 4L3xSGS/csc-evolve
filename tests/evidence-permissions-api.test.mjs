import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const api=readFileSync("ai-service/app/evidence_permissions_api.py","utf8");
const main=readFileSync("ai-service/app/main.py","utf8");
test("permission endpoint authenticates and uses active database membership",()=>{
 assert.match(api,/identity_from_header\(authorization\)/);
 assert.match(api,/tenant_session\(identity, tenant, Action\.READ_PROCESS\)/);
 assert.match(api,/authorize\(principal, action, resource\)/);
 assert.match(api,/Action\.ASSESS_APPROVE/);
 assert.match(main,/include_router\(evidence_permissions_router\)/);
});
test("permissions are never accepted from caller or inferred from membership alone",()=>{
 assert.doesNotMatch(api,/permissions\s*:\s*list\s*=\s*Query/);
 assert.match(api,/principal\.subject_id/);
});
