import { mkdirSync } from "node:fs";
import { test, expect } from "@playwright/test";

const paths = [
  {name:"ASSESS",path:"/jornada/assess"},
  {name:"EXECUTE",path:"/jornada/execute"},
  {name:"MONITOR",path:"/jornada/monitor"},
  {name:"OPTIMIZE",path:"/jornada/optimize"},
];
for (const viewport of [{name:"mobile",width:390,height:844},{name:"desktop",width:1440,height:900}]) {
 test.describe("EVOLVE public read-only "+viewport.name,()=>{
  test.use({viewport:{width:viewport.width,height:viewport.height}});
  test("home and four journey links",async({page})=>{
   mkdirSync("test-results/public-evidence",{recursive:true});
   const consoleErrors=[];const pageErrors=[];
   page.on("console",msg=>{if(msg.type()==="error")consoleErrors.push(msg.text())});
   page.on("pageerror",error=>pageErrors.push(error.message));
   const home=await page.goto("/",{waitUntil:"domcontentloaded",timeout:30000});
   expect(home?.status(),"home HTTP status").toBeLessThan(400);
   await expect(page.locator("body")).toBeVisible();
   await page.screenshot({path:"test-results/public-evidence/"+viewport.name+"-home.png",fullPage:true});
   for(const item of paths){
    const link=page.locator('.evolve-stage-card[href="'+item.path+'"]').first();
    await expect(link,"navigation link "+item.name).toBeVisible();
    const response=await page.goto(item.path,{waitUntil:"domcontentloaded",timeout:30000});
    expect(response?.status(),item.name+" HTTP status").toBeLessThan(400);
    await expect(page.locator("body")).toBeVisible();
    await expect(page.locator("h1").first()).toBeVisible();
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
    expect(overflow,item.name+" horizontal viewport overflow").toBe(false);
    await page.screenshot({path:"test-results/public-evidence/"+viewport.name+"-"+item.name.toLowerCase()+".png",fullPage:true});
    await page.goto("/",{waitUntil:"domcontentloaded"});
   }
   expect(pageErrors,"uncaught page exceptions").toEqual([]);
   expect(consoleErrors,"browser console errors").toEqual([]);
  });
 });
}
