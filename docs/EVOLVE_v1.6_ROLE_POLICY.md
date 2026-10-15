# EVOLVE v1.6 — matriz de autorização

A biblioteca `ai-service/app/governance.py` implementa uma matriz inicial de permissões para os seis papéis EVOLVE, com verificações de organização, classificação documental e separação entre elaboração e aprovação. Os testes estão em `ai-service/tests/test_governance.py`.

A matriz é uma proposta própria do EVOLVE, alinhada conceitualmente à governança de processos do BPM CBOK, aplicada transversalmente a Assess, Execute, Monitor e Optimize. Não é uma matriz oficial da ABPMP.

Esta implementação ainda não fornece login, validação de identidade, consulta de memberships, endpoints protegidos, autorização por unidade ou integração ao portal. O serviço deverá derivar identidade e organização de fonte confiável, verificar papéis ativos no banco e aplicar autorização antes de cada acesso. Não utilizar com dados reais até essa integração ser validada.

Teste: `cd ai-service && python -m unittest discover -s tests -p test_governance.py -v`.
