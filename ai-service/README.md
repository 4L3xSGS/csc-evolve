# EVOLVE AI v1.2 — Execute & Optimize

Backend Python/FastAPI com agentes Agno especializados. **Implementação inicial**: dois endpoints de propostas estruturadas, com aprovação humana obrigatória e validação de identificadores de evidências. Não executa automações nem grava iniciativas. Sem autenticação de usuários, multitenancy, ingestão RAG ou times multiagentes ativos ainda; estes itens estão no roadmap.

## Iniciar

```bash
cd ai-service
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Defina OPENAI_API_KEY e EVOLVE_AI_API_KEY no ambiente (não commitar .env)
uvicorn app.main:app --reload
pytest -q
```

`GET /health`; `POST /v1/execute/propose`; `POST /v1/optimize/benchmark`. Endpoints POST exigem `Authorization: Bearer <EVOLVE_AI_API_KEY>`. Em produção: JWT/OIDC, rate limits, budgets, logs com redação de PII e isolamento por tenant. O endpoint é síncrono e depende de credenciais e disponibilidade do modelo.

Exemplo de payload:

```json
{"context":{"process_id":"P-001","process_name":"Reposição de materiais","current_state":"Compras reativas sem indicadores consolidados","business_goal":"Reduzir ruptura de estoque","evidence":[{"source_id":"entrevista-01","title":"Entrevista com gestor","excerpt":"As reposições são registradas em caderno","access":"authorized_internal"}]}}
```

Para benchmarking de Deloitte e Accenture, fornecer evidências **específicas e legitimamente acessíveis de cada organização** no campo `evidence`, com `source_id`, título, URL e data quando disponíveis. O modelo não navega na web; sem evidência, não deve inventar uma prática ou citar fontes. As referências internas não devem ser enviadas a provedores de modelos sem autorização e governança de dados. O sistema ainda não verifica automaticamente se um trecho realmente pertence à fonte citada: essa validação e a curadoria humana são obrigatórias.

## Próximos incrementos

1. RAG com ingestão segura, metadados de fonte e PostgreSQL/pgvector com ACL por tenant.
2. Teams Agno: Execute Designer + Automation Architect + Quality Reviewer; Optimize Researcher + Deloitte Analyst + Accenture Analyst + Improvement Strategist.
3. Persistência de propostas, estados de aprovação, trilha de auditoria e ligação com processos/iniciativas Next.js.
4. Testes end-to-end com mock de LLM, avaliações de qualidade, custo, latência e prompt injection.

Referências: Micheal Lanham, *AI Agents in Action* (2025), especialmente capítulos 4, 5, 8, 9, 10 e 11; Asimov Academy, *Criando Agentes de IA com Agno* (referência complementar de implementação; obra completa não disponibilizada para análise).
