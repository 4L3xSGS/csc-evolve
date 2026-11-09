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
     const button=card.locator("button[aria-expanded]");
     await button.click();
     await expect(button).toHaveAttribute("aria-expanded","true");
     await expect(card.getByText("Exemplo do produto",{exact:true})).toBeVisible();
     await expect(card.getByText("Exemplos das técnicas e metodologias",{exact:true})).toBeVisible();
     await expect(card.locator("ul li")).toHaveCount(3);
     for(const technique of await card.locator("ul li").allTextContents()){
      await expect(card.getByText(technique.trim(),{exact:true}).last()).toBeVisible();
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
