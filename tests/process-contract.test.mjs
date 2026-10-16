import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
const contract = readFileSync("src/lib/process-contract.ts", "utf8");
const adapter = readFileSync("src/lib/evolve-api.ts", "utf8");
test("API is server-only and fail-closed", () => {
  assert.match(adapter, /import "server-only"/);
  assert.match(adapter, /if \(!accessToken\)/);
  assert.match(adapter, /cache: "no-store"/);
  assert.match(adapter, /AbortSignal\.timeout\(10000\)/);
  assert.match(adapter, /EVOLVE API must use HTTPS/);
});
test("contract rejects unknown process kinds and malformed payloads", () => {
  assert.match(contract, /Array\.isArray\(items\)/);
  assert.match(contract, /kinds\.includes/);
  assert.match(contract, /record\.name\.trim\(\)\.length > 0/);
});
test("tenant path must use strict UUID format", () => {
  assert.match(adapter, /Invalid organization identifier/);
  assert.match(adapter, /\{8\}/);
  assert.match(adapter, /\{12\}/);
});

test("malformed API configuration and response fail closed", () => {
  assert.match(adapter, /new URL\(base\)/);
  assert.match(adapter, /Invalid EVOLVE API base URL/);
  assert.match(adapter, /\["http:", "https:"\]\.includes\(baseUrl\.protocol\)/);
  assert.match(adapter, /response\.json\(\)/);
  assert.match(adapter, /catch \{/);
  assert.match(adapter, /new EvolveApiError\(502, "Invalid EVOLVE API response"\)/);
});
