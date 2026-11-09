import { test, expect, devices } from "@playwright/test";
import { mkdirSync } from "node:fs";

mkdirSync("test-results", { recursive: true });

const baseURL = process.env.EVOLVE_HOMOLOG_BASE_URL ?? "https://csc-evolve.vercel.app";
const routes = [
  ["/", "home"], ["/agentes", "agentes"], ["/agentes/execute", "execute"],
  ["/agentes/optimize", "optimize"], ["/agentes/revisao-assess", "revisao-assess"],
  ["/biblioteca", "biblioteca"], ["/jornada", "jornada"], ["/casos/nextdrop", "nextdrop"],
];
const viewports = [
  { name: "desktop", viewport: { width: 1440, height: 900 } },
  { name: "mobile", viewport: devices["Pixel 7"].viewport, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
];

for (const profile of viewports) {
  test.describe(profile.name, () => {
    test.use({ viewport: profile.viewport, isMobile: !!profile.isMobile, hasTouch: !!profile.hasTouch, deviceScaleFactor: profile.deviceScaleFactor ?? 1 });
    for (const [path, slug] of routes) {
      test(`navegacao e captura ${path}`, async ({ page }) => {
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        const response = await page.goto(path, { waitUntil: "domcontentloaded", timeout: 30000 });
        expect(response, "HTTP response").not.toBeNull();
        expect(response.status(), "HTTP status").toBeLessThan(400);
        await expect(page.locator("main").first()).toBeVisible();
        await expect(page.locator("body")).not.toContainText("Application error");
        const width = await page.evaluate(() => document.documentElement.scrollWidth);
        const viewport = page.viewportSize().width;
        expect(width, "No horizontal overflow").toBeLessThanOrEqual(viewport + 2);
        expect(errors, "Uncaught JS errors").toEqual([]);
        await page.screenshot({ path: `test-results/evolve-${profile.name}-${slug}.png`, fullPage: true, animations: "disabled" });
      });
    }
    test("revisao ASSESS: recomendacao, justificativa e decisao demonstrativa", async ({ page }) => {
      await page.goto("/agentes/revisao-assess");
      await expect(page.getByRole("heading", { name: "Revisão humana do diagnóstico" })).toBeVisible();
      await expect(page.getByText(/Demonstração local/)).toBeVisible();
      const approve = page.getByRole("button", { name: "Aprovar proposta" });
      await expect(approve).toBeDisabled();
      await page.getByLabel("Justificativa da decisão").fill("Homologação demonstrativa: evidências revisadas.");
      await expect(approve).toBeEnabled();
      await approve.click();
      await expect(page.getByRole("status")).toContainText("Proposta aprovada");
      await page.screenshot({ path: `test-results/evolve-${profile.name}-assess-decisao.png`, fullPage: true, animations: "disabled" });
      await page.getByLabel("Objetivo do diagnóstico").fill("Objetivo atualizado para teste de invalidação");
      await expect(approve).toBeDisabled();
      await expect(page.getByRole("status")).toHaveCount(0);
    });
  });
}

test("POST ASSESS desativado responde 503 sem persistencia", async ({ request }) => {
  const response = await request.post("/api/assess/reviews", {
    headers: { Origin: new URL(baseURL).origin, "Content-Type": "application/json" },
    data: { objectiveId: "homologation-no-write", decision: "approved" },
  });
  expect(response.status(), "endpoint must remain disabled").toBe(503);
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect(await response.json()).toEqual({ error: "Review endpoint disabled" });
});
