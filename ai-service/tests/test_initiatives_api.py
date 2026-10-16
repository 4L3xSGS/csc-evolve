import unittest
from contextlib import contextmanager
from unittest.mock import MagicMock, patch
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.initiatives_api import router
from app.identity import Identity

TENANT="00000000-0000-4000-8000-000000000001"
PROCESS="00000000-0000-4000-8000-000000000002"
INITIATIVE="00000000-0000-4000-8000-000000000003"
app=FastAPI()
app.include_router(router)
client=TestClient(app)

class InitiativeApiTests(unittest.TestCase):
    def url(self): return f"/v1/organizations/{TENANT}/initiatives"

    def test_missing_token(self):
        with patch("app.initiatives_api.identity_from_header",side_effect=ValueError("missing")):
            # identity helper rejects invalid bearer credentials in real service.
            with self.assertRaises(ValueError):
                client.get(self.url())

    def test_invalid_tenant(self):
        self.assertEqual(client.get("/v1/organizations/not-a-uuid/initiatives").status_code,422)

    def test_create_validates_fields(self):
        self.assertEqual(client.post(self.url(),json={"process_id":PROCESS,"title":"x"}).status_code,422)
        self.assertEqual(client.post(self.url(),json={"process_id":PROCESS,"title":"Valid","status":"approved"}).status_code,422)

    def test_create_audits_success(self):
        conn=MagicMock()
        conn.execute.side_effect=[
            MagicMock(fetchone=lambda:(INITIATIVE,PROCESS,"Improvement","proposed",None)),
            MagicMock(),
        ]
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="user")
        with patch("app.initiatives_api.identity_from_header",return_value=Identity("user")),patch("app.initiatives_api.tenant_session",side_effect=session):
            result=client.post(self.url(),json={"process_id":PROCESS,"title":"Improvement"},headers={"Authorization":"Bearer verified"})
        self.assertEqual(result.status_code,201)
        self.assertEqual(conn.execute.call_count,2)
        self.assertIn("initiative.created",conn.execute.call_args_list[1].args[0])

    def test_missing_process_no_audit(self):
        conn=MagicMock()
        conn.execute.return_value.fetchone.return_value=None
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="user")
        with patch("app.initiatives_api.identity_from_header",return_value=Identity("user")),patch("app.initiatives_api.tenant_session",side_effect=session):
            result=client.post(self.url(),json={"process_id":PROCESS,"title":"Improvement"},headers={"Authorization":"Bearer verified"})
        self.assertEqual(result.status_code,404)
        self.assertEqual(conn.execute.call_count,1)
