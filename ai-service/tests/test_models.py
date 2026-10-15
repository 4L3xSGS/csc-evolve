from app.models import Evidence, ProcessContext, AgentRequest
from app.agents import _validate_sources
import pytest

def request():
    return AgentRequest(context=ProcessContext(process_id="P-001",process_name="Reposição",current_state="Compras reativas e sem registro",business_goal="Reduzir rupturas",evidence=[Evidence(source_id="e1",title="Entrevista",excerpt="Reposição por caderno")]))

def test_valid_source(): _validate_sources(["e1"],request())

def test_hallucinated_source_rejected():
    with pytest.raises(ValueError): _validate_sources(["inventada"],request())

def test_no_evidence_is_not_a_citation():
    with pytest.raises(ValueError): _validate_sources(["e1"],AgentRequest(context=ProcessContext(process_id="p",process_name="P",current_state="Estado atual descrito",business_goal="Melhorar fluxo")))
