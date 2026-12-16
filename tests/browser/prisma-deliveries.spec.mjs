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
for(const colorScheme of ["light","dark"])test("PRISMA vazio, teclado, acesso negado e indisponibilidade em "+colorScheme,async({page})=>{
 await page.setViewportSize({width:colorScheme==="dark"?390:1365,height:840});
 await page.emulateMedia({colorScheme,reducedMotion:"reduce"});
 await page.goto("/workspace/prisma");
 const objective=page.getByLabel("ID do objetivo de Assess"),processId=page.getByLabel("ID do processo (caso Assess)");
 const history=page.getByRole("button",{name:"Consultar histórico"});
 await objective.fill("f1-obj-a");await page.keyboard.press("Tab");
 await expect(processId).toBeFocused();await processId.fill("delivery-manual");
 await page.keyboard.press("Tab");await expect(history).toBeFocused();await page.keyboard.press("Enter");
 await expect(page.getByText("Nenhuma avaliação registrada neste processo.")).toBeVisible();
 const chart=page.getByRole("article",{name:"Resultado do radar"});
 await expect(chart).toHaveCount(0);
 await processId.fill("prisma-calibration");await history.click();
 await expect(chart).toBeVisible();await expect(chart.getByRole("img")).toHaveAccessibleName(/Direção e resultados/);
 await fits(page);
 await objective.fill("f1-obj-revoked");await history.click();
 await expect(page.getByRole("status")).toHaveText("Acesso ou evidência não autorizada para o objetivo.");
 await expect(chart).toHaveCount(0);await expect(page.getByLabel("Avaliação no histórico")).toHaveCount(0);
 await objective.fill("f1-obj-a");
 await page.route("**/api/prisma/processes/*/history?*",route=>route.fulfill({status:503,json:{error:"unavailable"}}),{times:1});
 await history.click();await expect(page.getByRole("status")).toHaveText("Piloto indisponível.");
 await expect(chart).toHaveCount(0);await history.click();await expect(chart).toBeVisible();
});
test("Revogação da sessão de entregas descarta dados exibidos",async({page})=>{
 await open(page,"delivery-browser");
 await expect(page.getByText(/delivery-browser · 1 fonte/)).toBeVisible();
 await page.route("**/api/evolve/deliveries",route=>route.fulfill({status:403,json:{error:"Acesso indisponível."}}),{times:1});
 await page.getByRole("button",{name:"Consultar versões"}).click();
 await expect(page.getByText(/Os dados anteriores foram removidos da tela/)).toBeVisible();
 await expect(page.getByText(/delivery-browser · 1 fonte/)).toHaveCount(0);
 await expect(page.getByRole("heading",{name:"Produtos do Assess"})).toHaveCount(0);
});

test("A03 móvel · par com evidências, RACI e versão consultável",async({page})=>{
 await page.setViewportSize({width:390,height:840});await open(page,"prisma-calibration");
 await page.getByRole("button",{name:/A03 ·/}).click();
 await page.getByLabel("Avaliação PRISMA").selectOption({index:1});
 for(const label of ["Interpretação dos gaps","Confiança e limitações"])await page.getByLabel(label).fill("Amostra de ensaio");
 await page.getByLabel(/Incluir perfil/).check();
 await page.getByLabel("Universo analisado").fill("Pedidos de ensaio");
 await page.getByLabel("Amostra do recorte").fill("Dois pedidos");
 await expect(page.getByText(/Leitura exploratória · Fora da matriz/)).toBeVisible();
 for(const level of ["A5","B0"]){
  const x=level[0];
  await page.getByLabel("Eixo "+x+" observado").selectOption(level);
  await page.getByLabel("Fonte de "+x).selectOption({index:1});
  await page.getByLabel("Fundamento de "+x).fill("Evidência analisada no ensaio de "+x);
 }
 await page.getByLabel("Incluir matriz RACI").check();
 await page.getByLabel("Atividade ou decisão").fill("Revisar solicitação");
 await page.getByLabel("R · Quem executa").fill("Compras");
 await page.getByLabel(/A · Quem responde/).fill("Gerência");
 await page.getByLabel("Fonte de RACI 1").selectOption({index:1});
 await fits(page);
 await page.getByRole("button",{name:"Gerar versão"}).click();
 await expect(page.getByText("Versão registrada para revisão.")).toBeVisible();
 await expect(page.getByRole("table",{name:/Matriz A × B/}).getByRole("cell",{name:"A5 / B0: posição selecionada"})).toBeVisible();
 await expect(page.getByText("Revisar solicitação",{exact:true})).toBeVisible();
 await fits(page);
});
