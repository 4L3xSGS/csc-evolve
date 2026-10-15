import pytest
from app.knowledge import chunk_text, validate_document, SourceDocument
from app.benchmark import build_comparison, Practice
from app.models import Evidence

def test_chunking_overlap():
    chunks=chunk_text("abcdefghij",size=6,overlap=2)
    assert chunks==["abcdef","efghij"]

def test_empty_chunks():
    assert chunk_text("  ")==[]

def test_source_requires_provenance():
    with pytest.raises(ValueError):
        validate_document(SourceDocument(source_id="a",title="T",content="C",provider="Deloitte"))

def test_comparison_rejects_unknown_source():
    practice=Practice(provider="Deloitte",title="A",description="B",source_id="fake",applicability="C",limitations="D")
    with pytest.raises(ValueError): build_comparison("P-1",[],[practice])

def test_comparison_discloses_missing_provider():
    source=Evidence(source_id="s1",title="Artigo",excerpt="Resumo",url="https://example.com",published_at="2026-01-01")
    practice=Practice(provider="Deloitte",title="A",description="B",source_id="s1",applicability="C",limitations="D")
    result=build_comparison("P-1",[source],[practice])
    assert result.coverage=={"Deloitte":True,"Accenture":False}
    assert result.requires_approval
