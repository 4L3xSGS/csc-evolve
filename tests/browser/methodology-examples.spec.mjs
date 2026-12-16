import {test,expect} from "@playwright/test";
import {mkdirSync} from "node:fs";
const stages=["assess","execute","monitor","optimize"];
for(const viewport of [{name:"mobile",width:390,height:844},{name:"desktop",width:1440,height:900}]){
 test.describe("Methodology examples "+viewport.name,()=>{
  test.use({viewport:{width:viewport.width,height:viewport.height}});
  for(const stage of stages){
   test(stage+" shows all 3 products and their individual technique examples",async({page})=>{
    mkdirSync("test-results/methodology-evidence",{recursive:true});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const response=await page.goto("/jornada/"+stage,{waitUntil:"domcontentloaded"});
    expect(response?.status()).toBe(200);
    const buttons=page.getByRole("button",{name:"Ver exemplo de aplicação"});
    await expect(buttons).toHaveCount(3);
    for(let i=0;i<3;i++){
     const card=page.locator("article").filter({has:page.getByRole("button",{name:"Ver exemplo de aplicação"})}).nth(i);
     const button=card.getByRole("button",{name:"Ver exemplo de aplicação",exact:true});
     const advertised=await card.locator(":scope > div > ul > li").allTextContents();
     expect(advertised.length).toBeGreaterThan(0);
     await button.click();
     await expect(button).toHaveAttribute("aria-expanded","true");
     await expect(card.getByText("Caso empresarial real · fonte documentada",{exact:true})).toBeVisible();
     await expect(card.getByText("Resultado documentado",{exact:true})).toBeVisible();
     await expect(card.getByRole("link",{name:/Consultar fonte original/})).toHaveAttribute("href",/^https:\/\//);
     const guides=card.getByRole("article");
     await expect(guides).toHaveCount(advertised.length);
     for(let g=0;g<advertised.length;g++){
      const guide=guides.nth(g);
      const toggle=guide.getByRole("button").first();
      await expect(toggle).toContainText(advertised[g].trim());
      await toggle.click();
      await expect(guide.getByText("Como a técnica é aplicada na prática")).toBeVisible();
      await expect(guide.getByText("Entregável esperado")).toBeVisible();
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded","false");
     }
     await page.screenshot({path:"test-results/methodology-evidence/"+viewport.name+"-"+stage+"-product-"+(i+1)+".png",fullPage:true});
     await button.click();
     await expect(button).toHaveAttribute("aria-expanded","false");
    }
    expect(errors).toEqual([]);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
    expect(overflow,"horizontal overflow "+viewport.name+" "+stage).toBe(false);
   });
  }
 });
}
