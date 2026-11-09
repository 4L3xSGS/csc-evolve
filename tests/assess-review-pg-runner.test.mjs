import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source = readFileSync(new URL("../src/lib/assess-review-pg-runner.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function("module", "exports", js)(mod, mod.exports);
const { createScopedPgTransactionRunner } = mod.exports;

function fakePool({ failOn } = {}) {
  const calls = []; let released = 0;
  const pool = { connect: async () => ({
    query: async (sql, params) => {
      calls.push({ sql, params });
      if (failOn && sql === failOn) throw Error("simulated failure");
      return { rows: [] };
    },
    release: () => { released++; },
  }) };
  return { pool, calls, get released() { return released; } };
}
test("tenant and actor context are local to transaction and parameterized", async () => {
  const fake = fakePool();
  const value = await createScopedPgTransactionRunner(fake.pool).transaction("tenant-a", "actor-a", async client => {
    await client.query("SELECT 1");
    return 42;
  });
  assert.equal(value, 42);
  assert.deepEqual(fake.calls.map(x => x.sql), [
    "BEGIN", "SELECT set_config('app.tenant_id', $1, true)",
    "SELECT set_config('app.actor_id', $1, true)", "SELECT 1", "COMMIT",
  ]);
  assert.deepEqual(fake.calls[1].params, ["tenant-a"]);
  assert.deepEqual(fake.calls[2].params, ["actor-a"]);
  assert.equal(fake.released, 1);
});
test("transaction failure rolls back and releases connection", async () => {
  const fake = fakePool({ failOn: "INSERT audit" });
  await assert.rejects(() => createScopedPgTransactionRunner(fake.pool).transaction("tenant-a", "actor-a", async client => {
    await client.query("INSERT audit");
  }));
  assert.equal(fake.calls.at(-1).sql, "ROLLBACK");
  assert.equal(fake.released, 1);
});
test("failed actor context rolls back", async () => {
  const fake = fakePool({ failOn: "SELECT set_config('app.actor_id', $1, true)" });
  await assert.rejects(() => createScopedPgTransactionRunner(fake.pool).transaction("tenant-a", "actor-a", async () => {}));
  assert.equal(fake.calls.at(-1).sql, "ROLLBACK");
});
test("invalid identity rejects before opening connection", async () => {
  let connects = 0;
  const pool = { connect: async () => { connects++; throw Error("should not connect"); } };
  await assert.rejects(() => createScopedPgTransactionRunner(pool).transaction("", "actor-a", async () => {}));
  assert.equal(connects, 0);
});
