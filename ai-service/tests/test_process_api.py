import unittest
from unittest.mock import patch
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.process_api import router
from app.identity import Identity
from app.data_access import AccessDenied

TENANT = "00000000-0000-4000-8000-000000000001"
app = FastAPI()
app.include_router(router)
client = TestClient(app)

class ProcessApiTests(unittest.TestCase):
    def test_missing_token_rejected(self):
        with patch("app.process_api.verify_access_token", side_effect=ValueError("missing")):
            response = client.get(f"/v1/organizations/{TENANT}/processes")
        self.assertEqual(response.status_code, 401)

    def test_bad_tenant_rejected(self):
        response = client.get("/v1/organizations/not-a-uuid/processes")
        self.assertEqual(response.status_code, 422)

    def test_denied_membership(self):
        with patch("app.process_api.verify_access_token", return_value=Identity("u1")), \
             patch("app.process_api.list_processes", side_effect=AccessDenied("denied")):
            response = client.get(f"/v1/organizations/{TENANT}/processes", headers={"Authorization": "Bearer x"})
        self.assertEqual(response.status_code, 403)

    def test_authorized_list(self):
        with patch("app.process_api.verify_access_token", return_value=Identity("u1")), \
             patch("app.process_api.list_processes", return_value=[{"code": "SUP-001"}]):
            response = client.get(f"/v1/organizations/{TENANT}/processes", headers={"Authorization": "Bearer x"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["items"][0]["code"], "SUP-001")

    def test_create_validates_input(self):
        with patch("app.process_api.verify_access_token", return_value=Identity("u1")):
            response = client.post(f"/v1/organizations/{TENANT}/processes",
                                   json={"code": "unsafe code", "name": "x", "kind": "other"})
        self.assertEqual(response.status_code, 422)

    def test_create_requires_identity(self):
        with patch("app.process_api.verify_access_token", side_effect=ValueError("invalid")):
            response = client.post(f"/v1/organizations/{TENANT}/processes",
                                   json={"code": "SUP-001", "name": "Reposicao", "kind": "process"})
        self.assertEqual(response.status_code, 401)

if __name__ == "__main__":
    unittest.main()
