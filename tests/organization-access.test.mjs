import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const adapter = readFileSync("src/lib/organization-access.ts", "utf8");
const backend = readFileSync("ai-service/app/organization_access_api.py", "utf8");

test("organization access contract matches protected backend", () => {
  assert.ok(backend.includes('"/{tenant_id}/access"'));
  assert.ok(backend.includes('"organization_id": tenant'));
  assert.ok(backend.includes('"authorized": True'));
  assert.match(adapter, /organization_id: string/);
  assert.match(adapter, /authorized: true/);
});
test("organization verification remains server-only and fail-closed", () => {
  assert.match(adapter, /import "server-only"/);
  assert.match(adapter, /if \(!token\)/);
  assert.match(adapter, /cache: "no-store"/);
  assert.match(adapter, /AbortSignal\.timeout\(10000\)/);
  assert.match(adapter, /result\.authorized !== true/);
  assert.match(adapter, /result\.organization_id\.toLowerCase\(\) !== tenantId\.toLowerCase\(\)/);
  assert.match(adapter, /NODE_ENV === "production"/);
});
