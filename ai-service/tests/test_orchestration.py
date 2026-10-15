from app.models import ProcessContext, Evidence
from app.orchestration import build_context, run_advisory

CTX = ProcessContext(process_id="SUP-001", process_name="Reposição", current_state="Reposição manual e reativa.", business_goal="Reduzir rupturas")

def fake_search(*, tenant_id, query, provider, limit):
    assert tenant_id == "tenant-trusted"
    return [{"source_id": "D1", "title": "Fonte", "excerpt": "Texto de referência", "provider": provider, "distance": 0.2}] if provider == "Deloitte" else []

def test_optimize_flags_missing_accenture():
    result = build_context(stage="optimize", tenant_id="tenant-trusted", context=CTX, search=fake_search)
    assert any("Accenture" in warning for warning in result.warnings)
    assert [source["source_id"] for source in result.sources] == ["D1"]
    assert result.requires_approval

def test_execute_does_not_search_external_sources():
    def no_search(**kwargs): raise AssertionError("Execute should not retrieve external benchmarks")
    result = build_context(stage="execute", tenant_id="tenant-trusted", context=CTX, search=no_search)
    assert not result.sources
    assert result.warnings

def test_rejects_missing_tenant():
    try: build_context(stage="optimize", tenant_id="", context=CTX, search=fake_search)
    except ValueError: pass
    else: raise AssertionError("Missing tenant accepted")

def test_runner_returns_unverified_draft():
    result = run_advisory(stage="optimize", tenant_id="tenant-trusted", context=CTX,
                          search=fake_search, runner=lambda **kwargs: "Draft for human review")
    assert result.draft == "Draft for human review"
    assert result.requires_approval
    assert any("não verificado" in w for w in result.warnings)

def test_manual_evidence_keeps_id():
    context = CTX.model_copy(update={"evidence": [Evidence(source_id="M1", title="Entrevista", excerpt="Fila longa")]})
    result = build_context(stage="execute", tenant_id="tenant-trusted", context=context, search=fake_search)
    assert result.sources[0]["source_id"] == "M1"
