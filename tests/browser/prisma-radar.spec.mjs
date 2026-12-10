import { expect, test } from "@playwright/test";

test.skip(process.env.EVOLVE_TEST_PRISMA_RADAR !== "1", "Piloto PRISMA: executar apenas no ambiente de ensaio.");
if (process.env.EVOLVE_TEST_CHROMIUM_PATH) {
  test.use({ launchOptions: { executablePath: process.env.EVOLVE_TEST_CHROMIUM_PATH } });
}

for (const width of [390, 1365]) {
  test(`Assess → PRISMA → radar no painel a ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 880 });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/operacoes");
    await expect(page.getByText(/Nenhuma avaliação concluída/)).toBeVisible();
    await page.goto("/jornada/assess");
    await page.getByRole("link", { name: "Avaliar processo no PRISMA (piloto)" }).click();
    const finish = page.getByRole("button", { name: "Concluir avaliação e abrir radar" });

    async function fill(processId, levels) {
      await page.getByLabel("Processo avaliado").selectOption(processId);
      await page.getByLabel("Recorte e período").fill("Amostra fictícia · novembro");
      for (const [i, level] of levels.entries()) {
        const id = "P" + String(i + 1).padStart(2, "0");
        await page.getByLabel(new RegExp(`^${id} ·`)).selectOption(level);
        if (level !== "NE") await page.getByLabel(`Referência de ${id}`, { exact: true }).fill("Evidência de ensaio " + id);
      }
    }

    await fill("PR-001", ["5", "3", "4", "4", "4", "5", "3", "5", "2", "3", "1", "2"]);
    await finish.click();
    await expect(page).toHaveURL(/\/operacoes#prisma-radar$/);
    const radar = page.getByRole("region", { name: "Radar de maturidade PRISMA" });
    const graph = radar.getByRole("img", { name: /Radar de/ });
    await expect(graph).toHaveAccessibleName(/Gestão de solicitações: D1 3; D2 4; D3 2; D4 1/);
    await expect(radar.getByTestId("prisma-radar-area")).toBeVisible();
    await expect(radar).toBeInViewport();
    await radar.screenshot({ path: testInfo.outputPath("radar-prisma.png") });
    await radar.getByText("Critérios e referências", { exact: true }).first().click();
    await expect(radar.getByText("Evidência de ensaio P02")).toBeVisible();
    await radar.getByRole("link", { name: "Avaliar processo no PRISMA" }).click();
    await fill("PR-002", ["NE", "2", "2", "NA", "NA", "NA", "3", "2", "0", "3", "3", "5"]);
    await finish.click();
    await expect(page.getByRole("heading", { name: "Avaliação PRISMA" })).toBeVisible();
    await page.getByRole("checkbox", { name: /Revisei as justificativas/ }).check();
    await finish.click();
    await expect(graph).toHaveAccessibleName(/Cadastro de fornecedores: D1 NE; D2 NA; D3 0; D4 3/);
    await expect(radar.getByTestId("prisma-radar-area")).toHaveCount(0);
    await expect(graph.locator("circle[data-axis=D3]")).toHaveAttribute("cx", "136");
    await expect(graph.locator("circle[data-axis=D3]")).toHaveAttribute("cy", "136");
    await expect(graph.locator("circle[data-axis=D1], circle[data-axis=D2]")).toHaveCount(0);
    await radar.getByLabel("Processo com avaliação concluída").selectOption("PR-001");
    await expect(graph).toHaveAccessibleName(/Gestão de solicitações: D1 3; D2 4; D3 2; D4 1/);
    expect(await radar.evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.reload();
    await expect(radar.getByText(/Nenhuma avaliação concluída/)).toBeVisible();
    expect(errors).toEqual([]);
  });
}
