import {test,expect,devices} from "@playwright/test";
const profiles=[
 {name:"desktop",viewport:{width:1440,height:900},isMobile:false,hasTouch:false},
 {name:"mobile",viewport:devices["Pixel 7"].viewport,isMobile:true,hasTouch:true}
];
for(const profile of profiles){
 test.describe(`EVOLVE ciclo ${profile.name}`,()=>{
  test.use({viewport:profile.viewport,isMobile:profile.isMobile,hasTouch:profile.hasTouch});
  test("renders F3-F6 navigation, labels and responsive layout",async({page})=>{
   await page.goto("/workspace/ciclo");
   await expect(page.getByRole("heading",{name:"Jornada integrada de transformação"})).toBeVisible();
   for(const stage of ["assess","execute","monitor","optimize"]){
    await page.getByRole("button",{name:stage,exact:true}).click();
    await expect(page.getByRole("button",{name:stage,exact:true})).toHaveAttribute("aria-pressed","true");
   }
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
   expect(overflow).toBeLessThanOrEqual(2);
  });
  test("F3-F6 forms switch fields and reject missing objective locally",async({page})=>{
   await page.goto("/workspace/ciclo");
   await page.getByRole("button",{name:"monitor",exact:true}).click();
   await expect(page.getByLabel("Meta")).toBeVisible();
   await page.getByRole("button",{name:"optimize",exact:true}).click();
   await expect(page.getByLabel("Justificativa da proposta")).toBeVisible();
   await page.getByRole("button",{name:"assess",exact:true}).click();
   await page.getByLabel("Identificador do objetivo autorizado").fill("objective-test");
   await page.getByLabel("Identificador único do registro").fill("case-test");
   await page.getByLabel("Título do diagnóstico").fill("Diagnostic test");
   await page.route("**/api/evolve/lifecycle?**",route=>route.fulfill({status:503,contentType:"application/json",body:JSON.stringify({error:"Lifecycle endpoint disabled"})}));
   await page.getByRole("button",{name:"Enviar para API autenticada"}).click();
   await expect(page.getByRole("status")).toContainText("Serviço ainda não habilitado");
  });
 });
}

for(const profile of profiles) test(`Consulta e decisão explícita de Optimize • ${profile.name}`,async({page})=>{
 await page.setViewportSize(profile.viewport);
 let approved=false;
 const reviews=[], lookups=[], cases=[];
 await page.route("**/api/evolve/monitor-optimize?**",async route=>{
  lookups.push(route.request().postDataJSON());
  await route.fulfill({json:{trace:{
   id:"opt-1",caseId:"case-1",observationId:"obs-1",metricId:"metric-1",rationale:"Ajustar o recebimento",
   name:"Tempo de espera",unit:"min",baseline:null,value:"7.25",target:"7.5",delta:"-0.25",
   direction:"decrease",targetMet:true,decision:approved?"approved":"proposed",version:approved?2:1,
   sourceRef:"fonte-1",measuredAt:"2026-12-01T14:00:00.000Z",nextCases:[],
  }}});
 });
 await page.route("**/api/evolve/human-review?**",async route=>{
  reviews.push(route.request().postDataJSON());approved=true;
  await route.fulfill({json:{status:"approved",version:2}});
 });
 await page.route("**/api/evolve/lifecycle?**",async route=>{
  cases.push(route.request().postDataJSON());
  await route.fulfill({status:201,json:{id:"case-2",status:"draft"}});
 });
 await page.goto("/workspace/ciclo");
 await page.getByLabel("Tipo de operação").selectOption("optimize.trace");
 await page.getByLabel("Identificador do objetivo autorizado").fill("obj-1");
 await page.getByLabel("Identificador da proposta").fill("opt-1");
 const lookup=page.getByRole("button",{name:"Consultar proposta",exact:true});
 await lookup.click();
 await expect(page.getByText("Meta atingida",{exact:true})).toBeVisible();
 await expect(page.getByText("-0,25",{exact:true})).toBeVisible();
 await expect(page.getByText("Sem referência",{exact:true})).toBeVisible();
 expect(lookups).toEqual([{operation:"optimize.trace",id:"opt-1"}]);
 await expect(page.getByRole("button",{name:"Preparar novo diagnóstico"})).toHaveCount(0);
 await page.getByLabel("Decisão da revisão").selectOption("approve");
 await page.getByLabel("Justificativa da decisão").fill("Fonte conferida");
 expect(reviews).toHaveLength(0);
 await page.getByRole("button",{name:"Registrar decisão"}).click();
 await expect(page.getByRole("status")).toContainText("Decisão registrada na versão 2");
 expect(reviews).toEqual([{phase:"optimize",entityId:"opt-1",expectedVersion:1,evidenceRefs:["fonte-1"],decision:"approve",rationale:"Fonte conferida"}]);
 await lookup.click();
 await page.getByRole("button",{name:"Preparar novo diagnóstico"}).click();
 await expect(page.getByLabel("Proposta aprovada de origem")).toHaveValue("opt-1");
 expect(cases).toHaveLength(0);
 await page.getByLabel("Identificador único do registro").fill("case-2");
 await page.getByLabel("Título do diagnóstico").fill("Reavaliar");
 await page.getByRole("button",{name:"Enviar para API autenticada"}).click();
 await expect(page.getByRole("status")).toContainText("case-2");
 expect(cases).toEqual([{operation:"assess.create",id:"case-2",title:"Reavaliar",sourceOptimizationId:"opt-1",evidenceRefs:[]}]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2)).toBeTruthy();
});
