import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
const read = path => readFileSync(path, "utf8");
test("SDK v4 middleware mounts secure auth routes", () => {
  const middleware = read("src/middleware.ts");
  assert.match(middleware, /auth0\.middleware\(request\)/);
  assert.match(middleware, /if \(!isAuth0Configured\(\)\)/);
  assert.match(middleware, /NextResponse\.next\(\)/);
  assert.match(middleware, /status: 503/);
  assert.match(middleware, /await import\("@\/lib\/auth0"\)/);
  assert.match(middleware, /_next\/static/);
  assert.doesNotMatch(middleware, /handleAuth|withPageAuthRequired/);
});
test("workspace has a server-side session guard", () => {
  const layout = read("src/app/workspace/layout.tsx");
  assert.match(layout, /await auth0\.getSession\(\)/);
  assert.match(layout, /if \(!session\?\.user\?\.sub\) redirect\("\/auth\/login"\)/);
});
test("credentials and access tokens are not hardcoded", () => {
  const client = read("src/lib/auth0.ts");
  assert.doesNotMatch(client, /clientSecret\s*:|secret\s*:|AUTH0_BASE_URL|AUTH0_ISSUER_BASE_URL/);
});
test("real-data gate is not bypassed by Auth0 login", () => {
  const real = read("src/app/operacoes/real/page.tsx");
  assert.match(real, /requireStagingAccess/);
});

test("workspace page independently rejects missing authenticated subject", () => {
  const page = read("src/app/workspace/page.tsx");
  assert.match(page, /await auth0\.getSession\(\)/);
  assert.match(page, /if \(!session\?\.user\?\.sub\) redirect\("\/auth\/login"\)/);
  assert.match(page, /autorização por organização e o acesso a dados reais permanecem desabilitados/);
});
