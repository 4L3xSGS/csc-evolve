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
    await expect(guide.getByText("Como a técnica é aplicada na prática")).toBeVisible();
    await expect(guide.getByText("O que acontece durante a análise.")).toBeVisible();
    await expect(guide.getByText("Como os resultados são validados.")).toBeVisible();
    await expect(guide.getByText("Entregável esperado")).toBeVisible();
    await expect(guide.getByText("Critérios para a Inteligência Metodológica")).toBeVisible();
    await expect(guide.locator("textarea")).toHaveCount(0);
    await expect(guide.locator("input")).toHaveCount(0);
    await expect(guide.getByText("Passo a passo")).toHaveCount(0);

   }
   const viewport=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:window.innerWidth}));
   expect(viewport.scroll).toBeLessThanOrEqual(viewport.width+2);
  });
 }
}
