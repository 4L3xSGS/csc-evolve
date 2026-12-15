import {test,expect} from "@playwright/test";
test.skip(process.env.EVOLVE_PRISMA_LOCAL_BROWSER!=="1","Somente CI descartável");
test.use({ignoreHTTPSErrors:true});
async function open(page,id){
 await page.goto("/workspace/entregas");
 await page.getByLabel("Objetivo de Assess").fill("f1-obj-a");
 await page.getByLabel("Caso de Assess").fill(id);
 await page.getByRole("button",{name:"Abrir caso"}).click();
 await expect(page.getByRole("heading",{name:"Produtos do Assess"})).toBeVisible({timeout:20000});
}
const fits=async page=>expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
for(const width of [390,1365])test("Assess e Optimize com teclado a "+width+"px",async({page})=>{
 await page.setViewportSize({width,height:860});
 await open(page,"delivery-browser");
 for(const label of ["Síntese","Escopo","Achados","Impacto","Limites"])await page.getByLabel(label,{exact:true}).fill("Ensaio "+label);
 await page.getByLabel(/delivery-ref/).check();
 await page.getByRole("button",{name:"Gerar versão"}).focus();
 await page.keyboard.press("Enter");
 await expect(page.getByText("Versão registrada para revisão.")).toBeVisible();
 await expect(page.getByText("A revisão exige outro avaliador autorizado.").first()).toBeVisible();
 await fits(page);
 await open(page,"delivery-case");
 await page.getByRole("button",{name:"Optimize",exact:true}).click();
 await page.getByRole("button",{name:"Buscar indicadores"}).click();
 await page.getByLabel(/Valor hipotético/).fill("4");
 await page.getByLabel("Premissa da simulação").fill("Ensaio de capacidade");
 await page.getByRole("button",{name:"Analisar desempenho"}).click();
 await expect(page.getByText(/AI-09 ·/)).toBeVisible();
 await expect(page.getByText(/AI-08 ·/)).toBeVisible();
 await fits(page);
});
test("Calibração mostra divergências sem atribuir consenso",async({page})=>{
 await page.setViewportSize({width:390,height:840});await open(page,"prisma-calibration");
 await page.getByRole("button",{name:"Calibração"}).click();
 await page.getByLabel("Primeira avaliação").selectOption({index:1});
 await page.getByLabel("Segunda avaliação").selectOption({index:2});
 await page.getByRole("button",{name:"Comparar avaliadores"}).click();
 await expect(page.getByLabel("Consenso de P01")).toHaveValue("");
 await expect(page.getByLabel("Consenso de P02")).toHaveValue("");
 await fits(page);
});
test("Biblioteca restrita oferece download e recusa origem externa",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.goto("/workspace/entregas");
 const forbidden=await page.request.post("/api/evolve/deliveries",{headers:{origin:"https://invalid.test","x-evolve-workspace":"1"},data:{op:"library.list",query:"",offset:0}});
 expect(forbidden.status()).toBe(403);
 await page.getByRole("button",{name:"Biblioteca privada"}).click();
 await page.getByRole("button",{name:"Pesquisar documentos"}).click();
 await page.getByText("Novo documento").click();
 await page.getByLabel("Título do documento").fill("Arquivo fictício isolado");
 await page.getByLabel(/Arquivo TXT/).setInputFiles({name:"teste.txt",mimeType:"text/plain",buffer:Buffer.from("ensaio")});
 await page.getByRole("button",{name:"Salvar documento"}).click();
 await expect(page.getByText("Documento registrado.")).toBeVisible();
 await expect(page.getByText(/Confidencial · metodologia/)).toBeVisible();
 const download=page.waitForEvent("download");
 await page.getByRole("button",{name:"Baixar arquivo"}).click();
 expect((await download).suggestedFilename()).toBe("Documento-v1.txt");await fits(page);
});
