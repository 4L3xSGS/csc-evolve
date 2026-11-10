import {test,expect} from "@playwright/test";
const sizes=[{name:"desktop",width:1440,height:900},{name:"mobile",width:390,height:844}];
for(const size of sizes){
 for(const stage of ["assess","execute","monitor","optimize"]){
  test(`${size.name}: ${stage} interactive technique guides`,async({page})=>{
   await page.setViewportSize({width:size.width,height:size.height});
   await page.goto("/jornada/"+stage);
   const products=page.locator("article").filter({has:page.getByRole("button",{name:"Ver exemplo de aplicação"})});
   await expect(products).toHaveCount(3);
   for(let i=0;i<3;i++){
    const product=products.nth(i);
    await product.getByRole("button",{name:"Ver exemplo de aplicação"}).click();
    await expect(product.getByText("Caso empresarial real · fonte documentada")).toBeVisible();
    await expect(product.getByText("Resultado documentado")).toBeVisible();
    const guide=product.getByRole("article").first();
    await guide.getByRole("button").first().click();
    await expect(guide.getByText("Passo a passo")).toBeVisible();
    await expect(guide.getByText("Entregável esperado")).toBeVisible();
    await expect(guide.getByText("Pré-avaliação metodológica · simulação local")).toBeVisible();
    await guide.getByPlaceholder("Ex.: reduzir o tempo de expedição").fill("Reduzir atrasos");
    await expect(guide.getByRole("status")).toContainText("validar as evidências");
    await guide.getByLabel("Qualidade das evidências").selectOption("adequate");
    await expect(guide.getByRole("status")).toContainText("abordagem simples");
    await guide.getByLabel("Complexidade do problema").selectOption("high");
    await expect(guide.getByRole("status")).toContainText("Técnica candidata");
   }
   const viewport=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:window.innerWidth}));
   expect(viewport.scroll).toBeLessThanOrEqual(viewport.width+2);
  });
 }
}
