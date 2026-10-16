import unittest
from contextlib import contextmanager
from unittest.mock import MagicMock, patch
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.monitor_api import router
from app.identity import Identity

TENANT="00000000-0000-4000-8000-000000000001"
app=FastAPI()
app.include_router(router)
client=TestClient(app)

class MonitorSummaryTests(unittest.TestCase):
    def url(self): return f"/v1/organizations/{TENANT}/monitor/initiatives/summary"

    def test_bad_tenant(self):
        self.assertEqual(client.get("/v1/organizations/bad/monitor/initiatives/summary").status_code,422)

    def test_missing_token(self):
        with patch("app.process_api.verify_access_token",side_effect=ValueError("missing")):
            self.assertEqual(client.get(self.url()).status_code,401)

    def test_tenant_scoped_aggregate(self):
        conn=MagicMock()
        conn.execute.return_value.fetchone.return_value=(5,1,1,1,2,0,1000,300)
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="reader")
        with patch("app.monitor_api.identity_from_header",return_value=Identity("reader")),patch("app.monitor_api.tenant_session",side_effect=session) as scoped:
            response=client.get(self.url(),headers={"Authorization":"Bearer verified"})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()["completed"],2)
        self.assertEqual(response.json()["realized_benefit"],300)
        self.assertEqual(scoped.call_args.args[1],TENANT)
        self.assertEqual(conn.execute.call_args.args[1],(TENANT,))
