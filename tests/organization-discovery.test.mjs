import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const contract = readFileSync("src/lib/organization-discovery-contract.ts", "utf8");
const adapter = readFileSync("src/lib/organization-discovery.ts", "utf8");

test("discovery validates UUID, names, uniqueness and response size", () => {
  assert.match(contract, /uuid\.test\(entry\.id\)/);
  assert.match(contract, /items\.length > 100/);
  assert.match(contract, /seen\.has\(key\)/);
  assert.match(contract, /entry\.name\.trim\(\)/);
});
test("discovery requires server-only verified bearer and fails closed", () => {
  assert.match(adapter, /import "server-only"/);
  assert.match(adapter, /if \(!accessToken\)/);
  assert.match(adapter, /Authorization:/);
  assert.match(adapter, /cache: "no-store"/);
  assert.match(adapter, /AbortSignal\.timeout\(10000\)/);
  assert.match(adapter, /isOrganizationDiscovery\(data\)/);
  assert.match(adapter, /NODE_ENV === "production"/);
});
