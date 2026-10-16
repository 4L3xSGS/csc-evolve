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
        with patch("app.process_api.verify_access_token",side_effect=ValueError("missing")):
            self.assertEqual(client.get(self.url()).status_code,401)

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

    def test_patch_rejects_immutable_fields_and_empty(self):
        url=f"{self.url()}/{INITIATIVE}"
        self.assertEqual(client.patch(url,json={}).status_code,422)
        self.assertEqual(client.patch(url,json={"status":"approved"}).status_code,422)
        self.assertEqual(client.patch(url,json={"title":None}).status_code,422)

    def test_patch_audits_success(self):
        conn=MagicMock()
        conn.execute.side_effect=[
            MagicMock(fetchone=lambda:(INITIATIVE,PROCESS,"Improved","proposed",None)),
            MagicMock(),
        ]
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="user")
        with patch("app.initiatives_api.identity_from_header",return_value=Identity("user")),patch("app.initiatives_api.tenant_session",side_effect=session):
            result=client.patch(f"{self.url()}/{INITIATIVE}",json={"title":"Improved"},headers={"Authorization":"Bearer verified"})
        self.assertEqual(result.status_code,200)
        self.assertEqual(conn.execute.call_count,2)
        self.assertIn("initiative.updated",conn.execute.call_args_list[1].args[0])

    def test_patch_missing_or_non_proposed_no_audit(self):
        conn=MagicMock()
        conn.execute.return_value.fetchone.return_value=None
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="user")
        with patch("app.initiatives_api.identity_from_header",return_value=Identity("user")),patch("app.initiatives_api.tenant_session",side_effect=session):
            result=client.patch(f"{self.url()}/{INITIATIVE}",json={"title":"Improved"},headers={"Authorization":"Bearer verified"})
        self.assertEqual(result.status_code,404)
        self.assertEqual(conn.execute.call_count,1)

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

    def test_approval_requires_valid_identity(self):
        with patch("app.process_api.verify_access_token",side_effect=ValueError("missing")):
            result=client.post(f"{self.url()}/{INITIATIVE}/approve")
        self.assertEqual(result.status_code,401)

    def test_approval_rejects_unapproved_transition(self):
        conn=MagicMock()
        conn.execute.return_value.fetchone.return_value=None
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="approver")
        with patch("app.initiatives_api.identity_from_header",return_value=Identity("approver")),patch("app.initiatives_api.tenant_session",side_effect=session):
            result=client.post(f"{self.url()}/{INITIATIVE}/approve",headers={"Authorization":"Bearer verified"})
        self.assertEqual(result.status_code,409)
        self.assertEqual(conn.execute.call_count,1)
        self.assertIn("owner_subject_id <> %s",conn.execute.call_args_list[0].args[0])

    def test_approval_writes_audit(self):
        conn=MagicMock()
        conn.execute.side_effect=[MagicMock(fetchone=lambda:(INITIATIVE,"approved","approver")),MagicMock()]
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="approver")
        with patch("app.initiatives_api.identity_from_header",return_value=Identity("approver")),patch("app.initiatives_api.tenant_session",side_effect=session):
            result=client.post(f"{self.url()}/{INITIATIVE}/approve",headers={"Authorization":"Bearer verified"})
        self.assertEqual(result.status_code,200)
        self.assertEqual(conn.execute.call_count,2)
        self.assertIn("initiative.approved",conn.execute.call_args_list[1].args[0])

    def test_start_requires_identity(self):
        with patch("app.process_api.verify_access_token",side_effect=ValueError("missing")):
            result=client.post(f"{self.url()}/{INITIATIVE}/start")
        self.assertEqual(result.status_code,401)

    def test_start_rejects_invalid_transition_without_audit(self):
        conn=MagicMock()
        conn.execute.return_value.fetchone.return_value=None
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="executor")
        with patch("app.initiatives_api.identity_from_header",return_value=Identity("executor")),patch("app.initiatives_api.tenant_session",side_effect=session):
            result=client.post(f"{self.url()}/{INITIATIVE}/start",headers={"Authorization":"Bearer verified"})
        self.assertEqual(result.status_code,409)
        self.assertEqual(conn.execute.call_count,1)

    def test_start_audited(self):
        conn=MagicMock()
        conn.execute.side_effect=[MagicMock(fetchone=lambda:(INITIATIVE,"in_progress")),MagicMock()]
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="executor")
        with patch("app.initiatives_api.identity_from_header",return_value=Identity("executor")),patch("app.initiatives_api.tenant_session",side_effect=session):
            result=client.post(f"{self.url()}/{INITIATIVE}/start",headers={"Authorization":"Bearer verified"})
        self.assertEqual(result.status_code,200)
        self.assertEqual(conn.execute.call_count,2)
        self.assertIn("initiative.started",conn.execute.call_args_list[1].args[0])

    def test_completion_requires_authentication(self):
        with patch("app.process_api.verify_access_token",side_effect=ValueError("missing")):
            response=client.post(f"{self.url()}/{INITIATIVE}/complete",json={"realized_benefit":"100"})
        self.assertEqual(response.status_code,401)

    def test_completion_validates_benefit(self):
        url=f"{self.url()}/{INITIATIVE}/complete"
        self.assertEqual(client.post(url,json={"realized_benefit":-1}).status_code,422)
        self.assertEqual(client.post(url,json={}).status_code,422)
        self.assertEqual(client.post(url,json={"realized_benefit":0,"status":"completed"}).status_code,422)

    def test_completion_invalid_transition_no_audit(self):
        conn=MagicMock()
        conn.execute.return_value.fetchone.return_value=None
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="executor")
        with patch("app.initiatives_api.identity_from_header",return_value=Identity("executor")),patch("app.initiatives_api.tenant_session",side_effect=session):
            response=client.post(f"{self.url()}/{INITIATIVE}/complete",json={"realized_benefit":"100"},headers={"Authorization":"Bearer verified"})
        self.assertEqual(response.status_code,409)
        self.assertEqual(conn.execute.call_count,1)

    def test_completion_audit(self):
        conn=MagicMock()
        conn.execute.side_effect=[MagicMock(fetchone=lambda:(INITIATIVE,"completed",200,150)),MagicMock()]
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="executor")
        with patch("app.initiatives_api.identity_from_header",return_value=Identity("executor")),patch("app.initiatives_api.tenant_session",side_effect=session):
            response=client.post(f"{self.url()}/{INITIATIVE}/complete",json={"realized_benefit":"150"},headers={"Authorization":"Bearer verified"})
        self.assertEqual(response.status_code,200)
        self.assertEqual(response.json()["status"],"completed")
        self.assertEqual(conn.execute.call_count,2)
        self.assertIn("initiative.completed",conn.execute.call_args_list[1].args[0])
