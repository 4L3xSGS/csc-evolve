import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const selector = readFileSync("src/components/organization-selector.tsx", "utf8");
const workspace = readFileSync("src/app/workspace/page.tsx", "utf8");

test("selector receives only server-supplied organizations and does not authorize requests", () => {
  assert.match(selector, /organizations: AuthorizedOrganization\[\]/);
  assert.match(selector, /organizations\.map/);
  assert.doesNotMatch(selector, /fetch\(/);
  assert.doesNotMatch(selector, /localStorage|sessionStorage/);
  assert.match(selector, /A seleção não concede acesso/);
});
test("workspace remains closed to real organizational data", () => {
  assert.match(workspace, /if \(!session\?\.user\?\.sub\) redirect/);
  assert.match(workspace, /OrganizationSelector organizations=\{\[\]\}/);
  assert.match(workspace, /acesso a dados reais permanecem desabilitados/);
});
