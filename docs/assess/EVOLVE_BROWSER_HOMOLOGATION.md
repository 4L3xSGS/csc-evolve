# Homologação funcional e visual EVOLVE — roteiro executável

**Alvo publicado de referência:** https://csc-evolve.vercel.app (deployment dpl_5yZdikbnSiHrkgJTQzd5D8YxVzyM; commit 75f4c48).
**Suíte de testes:** `tests/browser/evolve-homologation.spec.mjs`; configuração `playwright.config.mjs`.
**Estado:** preparado no PR #77; **não executado** em navegador real, sem homologação aprovada.

## Pré-requisitos e execução

Em máquina com acesso DNS/HTTPS ao domínio e Node 22+, executar:
```bash
npm install --no-audit --no-fund
npx playwright install chromium
EVOLVE_HOMOLOG_BASE_URL=https://csc-evolve.vercel.app npm run test:browser:homologation
```
Não ativar `ASSESS_REVIEW_HTTP_ENABLED`. Não usar dados ou credenciais reais nos formulários de demonstração.
A suíte não foi adicionada ao CI padrão: executar manualmente, sem deploy nem alterações de produção.

## Matriz de verificação

| ID | Alvo | Desktop | Mobile | Critério |
|---|---|---|---|---|
| H01 | / | screenshot | screenshot | HTTP < 400; main visível; sem erro JS/overflow |
| H02 | /agentes | screenshot | screenshot | Idem |
| H03 | /agentes/execute | screenshot | screenshot | Idem |
| H04 | /agentes/optimize | screenshot | screenshot | Idem |
| H05 | /agentes/revisao-assess | screenshot | screenshot | Idem |
| H06 | /biblioteca | screenshot | screenshot | Idem |
| H07 | /jornada | screenshot | screenshot | Idem |
| H08 | /casos/nextdrop | screenshot | screenshot | Idem |
| H09 | Revisão ASSESS | screenshot após decisão | screenshot após decisão | Sem justificativa: aprovação desabilitada; com justificativa: habilitada; após mudança do objetivo: decisão invalidada |
| H10 | POST /api/assess/reviews | requisição HTTP | — | Status 503, JSON `{"error":"Review endpoint disabled"}`, `cache-control: no-store` |

**Evidências esperadas:** `test-results/evolve-desktop-*.png`, `test-results/evolve-mobile-*.png`, `test-results/homologation-report/index.html`, traces de falha. Guardar resultados fora do repositório caso contenham dados de sessão.
**Critérios de aceite:** H01–H10 verdes em execução real; screenshots revisadas por responsável humano (legibilidade, contraste, alinhamento, foco, menus, toque e ausência de corte); zero erro crítico no console; nenhuma chamada de gravação bem-sucedida ao endpoint; resultado e evidências anexados ao Manual Mestre.
**Limites:** Playwright mede layout básico e interações, mas não substitui revisão visual humana, acessibilidade completa, autenticação Auth0 real nem homologação de persistência PostgreSQL. Sem DNS/acesso externo, registrar BLOQUEADO, não FALHA DA APLICAÇÃO. Não fazer merge ou publicação.
