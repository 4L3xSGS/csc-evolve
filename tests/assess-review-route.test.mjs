import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const source = readFileSync(new URL("../src/app/api/assess/reviews/route.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
}).outputText;

function loadRoute(mocks) {
  const mod = { exports: {} };
  new Function("require", "module", "exports", "process", compiled)(
    path => {
      if (!(path in mocks)) throw Error("Unexpected dependency: " + path);
      return mocks[path];
    }, mod, mod.exports, { env: {} }
  );
  return mod.exports;
}
test("Next.js ASSESS endpoint is disabled by default before DB or Auth0 initialization", async () => {
  let dbCalls = 0;
  const route = loadRoute({
    "server-only": {},
    pg: { Pool: class { constructor() { dbCalls++; } } },
    "@/lib/assess-review-pg-runner": {},
    "@/lib/assess-review-postgres": {},
    "@/lib/assess-review-f1-postgres": {},
    "@/lib/assess-review-auth0": {},
    "@/lib/assess-review-http": {},
  });
  const response = await route.POST(new Request("https://evolve.example/api/assess/reviews", { method: "POST" }));
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error, "Review endpoint disabled");
  assert.equal(dbCalls, 0);
});
