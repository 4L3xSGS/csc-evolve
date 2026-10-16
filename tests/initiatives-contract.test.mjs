import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const contract = readFileSync("src/lib/initiatives-contract.ts", "utf8");
const adapter = readFileSync("src/lib/initiatives-api.ts", "utf8");
const backend = readFileSync("ai-service/app/initiatives_api.py", "utf8");

test("initiative inventory fields align with FastAPI list", () => {
  for (const key of ["process_id", "title", "status", "expected_benefit", "realized_benefit"]) {
    assert.ok(contract.includes(key));
    assert.ok(backend.includes(key));
  }
  assert.match(contract, /expected_benefit: string \| null/);
  assert.match(contract, /realized_benefit: string \| null/);
  assert.match(contract, /items\.length <= 200/);
});
test("initiative adapter is server-only and fails closed", () => {
  assert.match(adapter, /import "server-only"/);
  assert.match(adapter, /if \(!accessToken\)/);
  assert.match(adapter, /cache: "no-store"/);
  assert.match(adapter, /AbortSignal\.timeout\(10000\)/);
  assert.match(adapter, /isInitiativeInventory\(data\)/);
  assert.match(adapter, /Invalid EVOLVE API base URL/);
  assert.match(adapter, /NODE_ENV === "production"/);
});
