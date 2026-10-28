import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { transpileModule, ModuleKind, ScriptTarget } from "typescript";

function loadRoute(path, overrides = {}) {
  const source = readFileSync(path, "utf8");
  const js = transpileModule(source, { compilerOptions: { module: ModuleKind.CommonJS, target: ScriptTarget.ES2022 } }).outputText;
  const loaded = { exports: {} };
  const responses = {
    NextResponse: { json: (body, options = {}) => ({ status: options.status ?? 200, body, headers: options.headers ?? {} }) },
  };
  const defaults = {
    "next/server": responses,
    "@/lib/assess-evidence-auth": { resolveEvidenceAccess: async () => ({ tenantId: "tenant-A", actorId: "reviewer-A", permissions: ["evidence:read", "evidence:write", "evidence:review"] }) },
    "@/lib/assess-evidence-permissions": { createEvidenceAuthorizationProvider: () => ({}) },
    "@/lib/assess-evidence-postgres": { getPostgresEvidenceDatabase: () => ({}) },
    "@/lib/assess-evidence-sql": { SqlEvidenceStore: class {
      async list() { return [{ id: "ev-A" }]; }
      async insert() {}
      async updateReview() {}
    } },
  };
  new Function("module", "exports", "require", js)(loaded, loaded.exports, id => {
    if (Object.hasOwn(overrides, id)) return overrides[id];
    if (Object.hasOwn(defaults, id)) return defaults[id];
    throw new Error("Unexpected module: " + id);
  });
  return loaded.exports;
}
const base = "src/app/api/organizations/[tenantId]/assessments/[assessmentId]/evidence";
const context = { params: Promise.resolve({ tenantId: "tenant-A", assessmentId: "assessment-A", evidenceId: "ev-A" }) };
const request = payload => ({ json: async () => payload });
const valid = { id: "ev-new", tenantId: "tenant-A", assessmentId: "assessment-A", kind: "document", source: "signed record", capturedAt: "2026-10-27T10:00:00Z", review: "pending" };

test("GET evidence returns scoped records without caching", async () => {
  const route = loadRoute(base + "/route.ts");
  const result = await route.GET({}, context);
  assert.equal(result.status, 200);
  assert.equal(result.body.records[0].id, "ev-A");
  assert.equal(result.headers["Cache-Control"], "no-store");
});
test("POST evidence rejects forged review and accepts pending", async () => {
  const route = loadRoute(base + "/route.ts");
  assert.equal((await route.POST(request({ ...valid, reviewerId: "forged" }), context)).status, 422);
  assert.equal((await route.POST(request(valid), context)).status, 201);
  assert.equal((await route.POST({ json: async () => { throw new SyntaxError("bad JSON"); } }, context)).status, 422);
});
test("POST denies missing write permission", async () => {
  const route = loadRoute(base + "/route.ts", { "@/lib/assess-evidence-auth": { resolveEvidenceAccess: async () => ({ tenantId: "tenant-A", actorId: "reader", permissions: ["evidence:read"] }) } });
  assert.equal((await route.POST(request(valid), context)).status, 403);
});
test("GET denies unverified identity", async () => {
  const route = loadRoute(base + "/route.ts", { "@/lib/assess-evidence-auth": { resolveEvidenceAccess: async () => { throw new Error("evidence access denied"); } } });
  assert.equal((await route.GET({}, context)).status, 403);
});
test("review endpoint enforces permission and conflict semantics", async () => {
  const route = loadRoute(base + "/[evidenceId]/review/route.ts", { "@/lib/assess-evidence-sql": { SqlEvidenceStore: class { async updateReview() { throw new Error("evidence not found or already reviewed"); } } } });
  assert.equal((await route.POST(request({ review: "accepted" }), context)).status, 409);
  assert.equal((await route.POST(request({ review: "pending" }), context)).status, 422);
  assert.equal((await route.POST({ json: async () => { throw new SyntaxError("bad JSON"); } }, context)).status, 422);
});

test("POST rejects tenant mismatch and malformed metric metadata", async () => {
  const route = loadRoute(base + "/route.ts");
  assert.equal((await route.POST(request({ ...valid, tenantId: "tenant-B" }), context)).status, 422);
  assert.equal((await route.POST(request({ ...valid, metric: { value: Number.POSITIVE_INFINITY, unit: "ms", period: "month", scope: "all" } }), context)).status, 422);
  assert.equal((await route.POST(request({ ...valid, capturedAt: "not-a-date" }), context)).status, 422);
});
test("GET handles missing database as unavailable without leaking details", async () => {
  const route = loadRoute(base + "/route.ts", { "@/lib/assess-evidence-postgres": { getPostgresEvidenceDatabase: () => { throw new Error("internal secret"); } } });
  const result = await route.GET({}, context);
  assert.equal(result.status, 503);
  assert.deepEqual(result.body, { error: "evidence service unavailable" });
});
test("review denies user without reviewer permission", async () => {
  const route = loadRoute(base + "/[evidenceId]/review/route.ts", { "@/lib/assess-evidence-auth": { resolveEvidenceAccess: async () => ({ tenantId: "tenant-A", actorId: "writer", permissions: ["evidence:write"] }) } });
  assert.equal((await route.POST(request({ review: "accepted" }), context)).status, 403);
});
