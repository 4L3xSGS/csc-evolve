import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const token = readFileSync("src/lib/evolve-access-token.ts", "utf8");

test("API token acquisition is server-only and gated by authenticated session", () => {
  assert.match(token, /import "server-only"/);
  assert.match(token, /requireOperationalApiReadiness\(\)/);
  assert.match(token, /await auth0\.getSession\(\)/);
  assert.match(token, /if \(!session\?\.user\?\.sub\)/);
  assert.match(token, /await auth0\.getAccessToken\(\)/);
  assert.match(token, /requireApiAudienceToken\(result\.token\)/);
});
test("no client token exchange or ID token substitution", () => {
  assert.doesNotMatch(token, /localStorage|sessionStorage|NEXT_PUBLIC_|idToken|session\.accessToken/);
});
