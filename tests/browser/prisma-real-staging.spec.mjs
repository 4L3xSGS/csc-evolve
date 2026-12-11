import { test,expect } from "@playwright/test";
import { realpath,stat } from "node:fs/promises";
import { isAbsolute,relative,sep } from "node:path";
import { fileURLToPath } from "node:url";
import { optedIntoPrismaStaging,prismaStagingSettings } from "../../playwright.prisma-staging.config.mjs";

test.skip(!optedIntoPrismaStaging,"Ensaio opt-in, somente em um ambiente autorizado com Auth0 real.");
test.use({trace:"off",screenshot:"off",video:"off",ignoreHTTPSErrors:false,serviceWorkers:"block"});
const root=fileURLToPath(new URL("../../",import.meta.url));
const radar=(tenant,id=tenant.assessment)=>`/api/prisma/assessments/${encodeURIComponent(id)}/radar?objectiveId=${encodeURIComponent(tenant.objective)}`;
const history=(tenant,process=tenant.process)=>`/api/prisma/processes/${encodeURIComponent(process)}/history?objectiveId=${encodeURIComponent(tenant.objective)}`;
const redirects=new Set([302,303,307,308]);
let settings;

test.beforeAll(async()=>{
  settings=prismaStagingSettings();
  // Do not print file names, read their contents here, or let state live under version control.
  const supplied=[...settings.tenants.map(row=>row.sessionPath),...(settings.guestState?[settings.guestState]:[])];
  const canonical=[];
  for (const filename of supplied) {
    let actual, info;
    try { actual=await realpath(filename); info=await stat(actual); } catch { throw Error("Estado autorizado indisponível."); }
    const rel=relative(root,actual);
    if (!info.isFile() || (process.platform!=="win32" && (info.mode&0o077)!==0) ||
      (!rel || (!rel.startsWith(".."+sep) && rel!==".." && !isAbsolute(rel))))
      throw Error("Proteja os estados Auth0 (somente proprietário) e deixe-os fora do checkout.");
    canonical.push(info.ino+":"+info.dev);
  }
  if (new Set(canonical).size!==canonical.length) throw Error("Os contextos devem ter estados independentes.");
});

async function inContext(browser,state,access) {
  let context;
  try { context=await browser.newContext({storageState:state,baseURL:settings.origin,ignoreHTTPSErrors:false,serviceWorkers:"block"}); }
  catch { throw Error("O navegador não conseguiu carregar o contexto autorizado."); }
  try { return await access(context); } finally { await context.close(); }
}

async function get(api,path) {
  try { return await api.get(new URL(path,settings.origin).href,{maxRedirects:0,timeout:12_000}); }
  catch { throw Error("A origem de homologação não respondeu à consulta segura."); }
}

async function payload(response) {
  try { return await response.json(); } catch { throw Error("Esperava uma resposta JSON da API PRISMA."); }
}

test("convidado: PRISMA rejeita leitura e a área de trabalho encaminha para o emissor Auth0 esperado",async({browser})=>{
  await inContext(browser,settings.guestState,async(context)=>{
    const target=settings.tenants[0];
    for (const path of [radar(target),history(target)]) {
      const res=await get(context.request,path);
      const data=await payload(res);
      expect([401,403].includes(res.status()) && data.error==="access_denied" &&
        !("assessmentId" in data) && !("items" in data),"Leitura anônima deve ser recusada pelo PRISMA.").toBe(true);
    }
    const workspace=await get(context.request,"/workspace/prisma");
    expect(redirects.has(workspace.status()),"A área de trabalho deve redirecionar, não expor conteúdo.").toBe(true);
    const login=new URL(workspace.headers().location??"/",settings.origin);
    expect(login.origin===settings.origin&&login.pathname==="/auth/login","O redirecionamento deve apontar para o login da própria aplicação.").toBe(true);
    const auth=await get(context.request,login.pathname+login.search);
    const oauth=new URL(auth.headers().location??"/",settings.origin);
    // Do not follow the redirect or output authorization parameters.
    expect(redirects.has(auth.status())&&oauth.origin===settings.issuer&&oauth.pathname==="/authorize",
      "O login deve redirecionar ao endpoint de autorização do emissor Auth0 informado.").toBe(true);
  });
});

for (const i of [0,1]) test(`organização ${i+1}: lê seus registros e não recebe dados da outra organização`,async({browser})=>{
  const own=settings.tenants[i], foreign=settings.tenants[1-i];
  await inContext(browser,own.sessionPath,async(context)=>{
    const ownRadar=await get(context.request,radar(own));
    expect(ownRadar.status(),"Sessão da organização precisa ler a própria avaliação.").toBe(200);
    const profile=await payload(ownRadar);
    expect(profile.assessmentId===own.assessment && profile.processId===own.process &&
      profile.scale?.min===0 && profile.scale?.max===6 && profile.dimensions?.length===4,
      "A API deve retornar a avaliação conhecida e o contrato do radar.").toBe(true);
    expect(ownRadar.headers()["cache-control"]?.includes("no-store")===true,"Dados de avaliação não podem ser cacheados.").toBe(true);
    const ownHistory=await get(context.request,history(own));
    expect(ownHistory.status(),"A organização precisa ler seu histórico.").toBe(200);
    const rows=await payload(ownHistory);
    expect(rows.items?.some(row=>row.assessmentId===own.assessment)===true,"Avaliação própria deve constar do histórico.").toBe(true);
    for (const path of [radar(foreign), radar(own,foreign.assessment)]) {
      const cross=await get(context.request,path);
      expect([403,404].includes(cross.status()),"A avaliação externa deve ficar proibida ou invisível.").toBe(true);
      const denial=await payload(cross);
      expect(Object.keys(denial).length===1 && ["access_denied","objective_forbidden","assessment_not_found"].includes(denial.error),
        "A recusa não pode retornar dados da outra organização.").toBe(true);
    }
    for (const path of new Set([history(foreign),history(own,foreign.process)])) {
      const cross=await get(context.request,path);
      const other=await payload(cross);
      expect((cross.status()===200 && Array.isArray(other.items)&&other.items.length===0) ||
        ([403,404].includes(cross.status())&&Object.keys(other).length===1&&
          ["access_denied","objective_forbidden","process_not_found"].includes(other.error)), "O histórico externo deve estar vazio ou ser recusado.").toBe(true);
    }
    const page=await context.newPage();
    // Read-only proof: prevent every browser write and third-party request, even in app/analytics code.
    await page.route("**/*",route=>{
      const req=route.request();
      const origin=new URL(req.url()).origin;
      return origin===settings.origin&&["GET","HEAD"].includes(req.method()) ? route.continue() : route.abort();
    });
    try {
      const document=await page.goto(settings.origin+"/workspace/prisma",{waitUntil:"domcontentloaded",timeout:15_000});
      if(document?.status()!==200) throw Error("Área autenticada indisponível.");
      await page.getByRole("heading",{name:"PRISMA Maturity Radar"}).waitFor({state:"visible"});
      await page.getByLabel("ID do objetivo de Assess").fill(own.objective);
      await page.getByLabel("ID do processo (caso Assess)").fill(own.process);
      await page.getByRole("button",{name:"Consultar histórico"}).click();
      const select=page.getByLabel("Avaliação no histórico");
      await select.locator(`option[value="${own.assessment}"]`).waitFor({state:"attached"});
      await select.selectOption(own.assessment);
      await page.getByText("ID da avaliação: "+own.assessment,{exact:true}).waitFor({state:"visible"});
      await page.getByLabel("ID do objetivo de Assess").fill(foreign.objective);
      await page.getByLabel("ID do processo (caso Assess)").fill(foreign.process);
      const gotHistory=page.waitForResponse(resp=>{
        const url=new URL(resp.url());
        return url.origin===settings.origin && url.pathname===`/api/prisma/processes/${encodeURIComponent(foreign.process)}/history`;
      });
      await page.getByRole("button",{name:"Consultar histórico"}).click();
      const cross=await gotHistory;
      if (![200,403,404].includes(cross.status())) throw Error("Histórico externo não reconhecido.");
      if (cross.status()===200) await page.getByText("Nenhuma avaliação registrada neste processo.",{exact:true}).waitFor({state:"visible"});
      else await page.getByRole("status").waitFor({state:"visible"});
      if(await page.getByRole("article",{name:"Resultado do radar"}).count()) throw Error("Radar não autorizado foi exibido.");
    } catch {
      // Locator errors can contain IDs/UI snapshots. Fail clearly, with no leaked Auth0 state or UI data.
      throw Error("O workspace não confirmou a leitura do histórico próprio e o bloqueio do histórico externo.");
    }
  });
});
