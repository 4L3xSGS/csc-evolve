// Separate consented read-only run. Never use the general homologation runner on production.
import { defineConfig } from "@playwright/test";
import { isIP } from "node:net";
import { isAbsolute } from "node:path";

export const optedIntoPrismaStaging = process.env.EVOLVE_PRISMA_STAGING_ENABLED === "1";
// Confirmed Preview branch alias, not the production domain.
const verifiedPreview = "csc-evolve-git-feature-prisma-maturity-radar-4l3xsgs.vercel.app";
const denyHosts = new Set(["csc-evolve.vercel.app", "localhost", "vercel.app"]);
const isTestFlag = value => /^(1|true|yes|on)$/i.test((value??"").trim());

function httpsOrigin(value, label) {
  let url;
  try { url = new URL(value); } catch { throw Error(`Configure ${label} com uma origem HTTPS válida.`); }
  const host = url.hostname;
  const forbidden = denyHosts.has(host) || isIP(host.replace(/^\[|\]$/g,"")) !== 0 ||
    !host.includes(".") || /\.(?:local|localhost|test|invalid|example|internal)$/.test(host) || host.endsWith(".");
  if (url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash ||
      url.pathname !== "/" || forbidden)
    throw Error(`${label} deve identificar somente uma origem HTTPS de homologação autorizada.`);
  return url;
}

export function prismaStagingSettings(env=process.env) {
  if (env.EVOLVE_PRISMA_STAGING_ENABLED !== "1") throw Error("Ensaio real desativado.");
  if (["EVOLVE_CI_AUTH0_MOCK","EVOLVE_CI_ISOLATED_PG16","EVOLVE_PRISMA_LOCAL_BROWSER","EVOLVE_BROWSER_TEST_MODE"]
      .some(key=>isTestFlag(env[key]))) throw Error("Ambientes simulados não são aceitos neste ensaio.");
  const app = httpsOrigin(env.EVOLVE_PRISMA_STAGING_ORIGIN,"EVOLVE_PRISMA_STAGING_ORIGIN");
  // Require a dedicated/test host with an independent exact allowlist, not an arbitrary deployment URL.
  const designated = env.EVOLVE_PRISMA_STAGING_ALLOWED_HOST;
  if (designated!==app.hostname || (designated!==verifiedPreview && !/(?:^|[.-])(?:staging|homolog|homologacao|preview|qa|uat)(?:[.-]|$)/.test(designated??"")) ||
      /(?:^|[.-])(?:prod|production|producao)(?:[.-]|$)/.test(app.hostname))
    throw Error("Host fora da lista explícita de homologação; ausente ou semelhante a produção.");
  const issuer = httpsOrigin(env.EVOLVE_PRISMA_STAGING_AUTH0_ISSUER,"EVOLVE_PRISMA_STAGING_AUTH0_ISSUER");
  if (issuer.hostname===app.hostname) throw Error("O emissor Auth0 precisa ser uma origem distinta.");
  const id=/^[a-zA-Z0-9_:.|@-]{1,128}$/;
  const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
  const tenants=["A","B"].map(side=>{
    const objective=env[`EVOLVE_PRISMA_STAGING_${side}_OBJECTIVE`];
    const process=env[`EVOLVE_PRISMA_STAGING_${side}_PROCESS`];
    const assessment=env[`EVOLVE_PRISMA_STAGING_${side}_ASSESSMENT`];
    const sessionPath=env[`EVOLVE_PRISMA_STAGING_${side}_STATE`];
    if (!objective || !id.test(objective) || !process || !id.test(process) || !assessment || !uuid.test(assessment) ||
        !sessionPath || !isAbsolute(sessionPath))
      throw Error(`Identificadores ou estado autorizado da organização ${side} ausentes ou inválidos.`);
    return { side, objective, process, assessment, sessionPath };
  });
  if (tenants[0].assessment===tenants[1].assessment || tenants[0].process===tenants[1].process ||
      tenants[0].sessionPath===tenants[1].sessionPath)
    throw Error("Forneça processos, avaliações e estados distintos nas duas organizações.");
  const guestState=env.EVOLVE_PRISMA_STAGING_GUEST_STATE;
  if (guestState && (!isAbsolute(guestState) || tenants.some(row=>row.sessionPath===guestState)))
    throw Error("O estado convidado, se necessário para o gateway, deve ser separado e sem login Auth0.");
  return { origin:app.origin, issuer:issuer.origin, tenants, guestState };
}

export default defineConfig({
  testDir:"./tests/browser",
  testMatch:"prisma-real-staging.spec.mjs",
  timeout:45_000,
  retries:0,
  workers:1,
  // Error messages in this suite are generic. Never save browser state, a network trace, or a screenshot.
  reporter:[["line"]],
  preserveOutput:"never",
  use:{trace:"off",screenshot:"off",video:"off",ignoreHTTPSErrors:false,serviceWorkers:"block"},
});
