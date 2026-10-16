import unittest
from unittest.mock import patch, MagicMock
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.process_api import router
from app.identity import Identity

TENANT = "00000000-0000-4000-8000-000000000001"
PROCESS = "00000000-0000-4000-8000-000000000002"
app = FastAPI()
app.include_router(router)
client = TestClient(app)

class ProcessUpdateTests(unittest.TestCase):
    def url(self):
        return f"/v1/organizations/{TENANT}/processes/{PROCESS}"

    def test_invalid_process_id(self):
        self.assertEqual(client.patch(f"/v1/organizations/{TENANT}/processes/not-a-uuid",json={"name":"Valid"}).status_code,422)

    def test_no_token(self):
        with patch("app.process_api.verify_access_token",side_effect=ValueError("invalid")):
            self.assertEqual(client.patch(self.url(),json={"name":"Valid"}).status_code,401)

    def test_empty_or_null_changes_rejected(self):
        self.assertEqual(client.patch(self.url(),json={}).status_code,422)
        self.assertEqual(client.patch(self.url(),json={"name":None}).status_code,422)

    def test_immutable_fields_rejected(self):
        self.assertEqual(client.patch(self.url(),json={"status":"approved"}).status_code,422)
        self.assertEqual(client.patch(self.url(),json={"tenant_id":TENANT}).status_code,422)

    def test_successful_update_writes_audit(self):
        from contextlib import contextmanager
        conn=MagicMock()
        conn.execute.side_effect=[
            MagicMock(fetchone=lambda:(PROCESS,"SUP-001","Updated","process","active")),
            MagicMock(),
        ]
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="subject-1")
        with patch("app.process_api.verify_access_token",return_value=Identity("subject-1")),patch("app.process_api.tenant_session",side_effect=session):
            result=client.patch(self.url(),json={"name":"Updated"},headers={"Authorization":"Bearer verified"})
        self.assertEqual(result.status_code,200)
        self.assertEqual(result.json()["name"],"Updated")
        self.assertEqual(conn.execute.call_count,2)
        self.assertIn("process.updated",conn.execute.call_args_list[1].args[0])

    def test_missing_process_no_audit(self):
        from contextlib import contextmanager
        conn=MagicMock()
        conn.execute.return_value.fetchone.return_value=None
        @contextmanager
        def session(*args):
            yield conn, MagicMock(subject_id="subject-1")
        with patch("app.process_api.verify_access_token",return_value=Identity("subject-1")),patch("app.process_api.tenant_session",side_effect=session):
            result=client.patch(self.url(),json={"name":"Updated"},headers={"Authorization":"Bearer verified"})
        self.assertEqual(result.status_code,404)
        self.assertEqual(conn.execute.call_count,1)

if __name__=="__main__":
    unittest.main()
