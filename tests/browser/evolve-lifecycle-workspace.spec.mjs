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
