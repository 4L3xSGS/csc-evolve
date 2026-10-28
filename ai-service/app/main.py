import os
from fastapi import FastAPI, HTTPException, Header
from .models import AgentRequest, ExecuteProposal, OptimizeProposal
from .agents import run_execute, run_optimize
from .process_api import router as process_router
from .initiatives_api import router as initiatives_router
from .monitor_api import router as monitor_router
from .organization_access_api import router as organization_access_router
from .organization_discovery_api import router as organization_discovery_router
from .evidence_permissions_api import router as evidence_permissions_router

app=FastAPI(title="EVOLVE AI Service",version="1.6.0")
app.include_router(process_router)
app.include_router(initiatives_router)
app.include_router(monitor_router)
app.include_router(organization_access_router)
app.include_router(organization_discovery_router)
app.include_router(evidence_permissions_router)

def authorize(authorization: str | None):
    secret=os.getenv("EVOLVE_AI_API_KEY")
    if not secret:
        raise HTTPException(503,"API key is not configured")
    if authorization != "Bearer "+secret:
        raise HTTPException(401,"Unauthorized")

@app.get("/health")
def health(): return {"status":"ok","service":"evolve-ai"}

@app.post("/v1/execute/propose",response_model=ExecuteProposal)
def execute(req:AgentRequest,authorization:str|None=Header(default=None)):
    authorize(authorization)
    try: return run_execute(req)
    except ValueError as exc: raise HTTPException(422,str(exc)) from exc

@app.post("/v1/optimize/benchmark",response_model=OptimizeProposal)
def optimize(req:AgentRequest,authorization:str|None=Header(default=None)):
    authorize(authorization)
    try: return run_optimize(req)
    except ValueError as exc: raise HTTPException(422,str(exc)) from exc
