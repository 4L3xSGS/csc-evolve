from typing import Literal
from pydantic import BaseModel, Field

class Evidence(BaseModel):
    source_id: str = Field(min_length=1)
    title: str = Field(min_length=1)
    excerpt: str = Field(min_length=1)
    url: str | None = None
    published_at: str | None = None
    access: Literal["public", "authorized_internal"] = "public"

class ProcessContext(BaseModel):
    process_id: str = Field(min_length=1)
    process_name: str = Field(min_length=1)
    current_state: str = Field(min_length=10)
    business_goal: str = Field(min_length=5)
    evidence: list[Evidence] = Field(default_factory=list)

class ExecuteProposal(BaseModel):
    process_id: str
    to_be: str
    automation_opportunities: list[str]
    implementation_steps: list[str]
    acceptance_criteria: list[str]
    evidence_ids: list[str]
    requires_approval: bool = True

class BenchmarkItem(BaseModel):
    provider: Literal["Deloitte", "Accenture"]
    practice: str
    source_ids: list[str]
    applicability: str
    limitations: str

class OptimizeProposal(BaseModel):
    process_id: str
    benchmarks: list[BenchmarkItem]
    improvement_opportunities: list[str]
    proposed_kpis: list[str]
    caveats: list[str]
    requires_approval: bool = True

class AgentRequest(BaseModel):
    context: ProcessContext
    model_id: str = "gpt-4.1-mini"
