"""Deterministic, source-checked comparison input for Optimize.

No invented practice descriptions; source provenance must be provided.
"""
from pydantic import BaseModel, Field
from .models import Evidence

class Practice(BaseModel):
    provider: str
    title: str = Field(min_length=1)
    description: str = Field(min_length=1)
    source_id: str = Field(min_length=1)
    applicability: str = Field(min_length=1)
    limitations: str = Field(min_length=1)

class BenchmarkComparison(BaseModel):
    process_id: str
    practices: list[Practice]
    coverage: dict[str,bool]
    warnings: list[str]
    requires_approval: bool = True

def build_comparison(process_id: str, evidence: list[Evidence], practices: list[Practice]) -> BenchmarkComparison:
    if not process_id: raise ValueError("Process ID required")
    known={e.source_id:e for e in evidence}
    for p in practices:
        if p.provider not in ("Deloitte","Accenture"): raise ValueError("Unknown benchmark provider")
        if p.source_id not in known: raise ValueError("Missing source for practice")
        source=known[p.source_id]
        if not source.url or not source.published_at:
            raise ValueError("Benchmark source needs URL and date")
    coverage={name:any(p.provider==name for p in practices) for name in ("Deloitte","Accenture")}
    warnings=[f"Sem evidência de prática atribuída a {name}" for name,ok in coverage.items() if not ok]
    return BenchmarkComparison(process_id=process_id,practices=practices,coverage=coverage,warnings=warnings)
