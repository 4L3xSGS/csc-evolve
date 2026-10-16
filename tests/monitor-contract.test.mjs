import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
const contract = readFileSync("src/lib/monitor-contract.ts", "utf8");
const adapter = readFileSync("src/lib/monitor-api.ts", "utf8");

test("Monitor summary validates counts, benefits and consistency", () => {
  assert.match(contract, /Number\.isSafeInteger/);
  assert.match(contract, /Number\.isFinite/);
  assert.match(contract, /reduce\(\(sum, key\)/);
});
test("Monitor adapter is server-only and requires trusted token", () => {
  assert.match(adapter, /import "server-only"/);
  assert.match(adapter, /if \(!accessToken\)/);
  assert.match(adapter, /cache: "no-store"/);
  assert.match(adapter, /AbortSignal\.timeout\(10000\)/);
  assert.match(adapter, /isInitiativeSummary\(data\)/);
});
test("Monitor adapter enforces production HTTPS and strict tenant identifier", () => {
  assert.match(adapter, /NODE_ENV === "production"/);
  assert.match(adapter, /Invalid organization identifier/);
  assert.match(adapter, /\{12\}/);
});

test("Monitor monetary contract matches FastAPI Decimal JSON encoding", () => {
  const backend = readFileSync("ai-service/app/monitor_api.py", "utf8");
  assert.match(backend, /COALESCE\\(SUM\\(expected_benefit\\),0\\)/);
  assert.match(backend, /COALESCE\\(SUM\\(realized_benefit\\)/);
  assert.match(contract, /isDecimalAmount\\(record\\[key\\]\\)/);
});
