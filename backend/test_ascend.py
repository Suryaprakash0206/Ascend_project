"""Exercise an isolated database via ASGI. Run with python -m unittest -v."""
import os
import tempfile
from pathlib import Path
import unittest
from unittest.mock import patch

temp = tempfile.TemporaryDirectory()
os.environ.update(DATABASE_URL="sqlite:///" + temp.name + "/test.db", ADMIN_EMAIL="",
                  PASSWORD_HASH="", JWT_SECRET="", FRONTEND_ORIGIN="", ALLOWED_HOSTS="localhost",
                  ANTHROPIC_API_KEY="")
from fastapi.testclient import TestClient
from main import app, streak
from database import Base, Day, engine, initialize, today


def tearDownModule():
    engine.dispose()
    temp.cleanup()


class TestAscend(unittest.TestCase):
    def setUp(self):
        if Path(engine.url.database).resolve().parent != Path(temp.name).resolve():
            raise RuntimeError("Tests require an isolated temporary database")
        Base.metadata.drop_all(engine)
        initialize()
        self.c = TestClient(app, base_url="http://localhost/api", headers={"X-Ascend": "1"})
        self.submit = "/days/" + today() + "/submit"

    def test_header_and_auth(self):
        self.assertEqual(self.c.get("/state", headers={"X-Ascend": "0"}).status_code, 403)
        import bcrypt
        with patch("main.ADMIN", "admin"), patch("main.SECRET", "x" * 48), patch(
            "main.HASH", bcrypt.hashpw(b"some-password", bcrypt.gensalt(4)).decode()
        ):
            self.assertEqual(self.c.get("/state").status_code, 401)
            token = self.c.post("/login", json=dict(email="admin", password="some-password")).json()["token"]
            self.assertEqual(self.c.get("/state", headers={"Authorization": "Bearer " + token}).status_code, 200)

    def test_threshold_and_lock(self):
        for i in range(1, 4):
            self.assertEqual(self.c.post(self.submit).status_code, 400)
            self.c.patch("/tasks/" + str(i), json={"done": True})
        result = self.c.post(self.submit).json()
        self.assertEqual(result["completion"], 60)
        self.assertEqual(self.c.post(self.submit).json(), result)
        self.assertEqual(self.c.delete("/tasks/1").status_code, 409)
        self.assertEqual(self.c.get("/stats/streak").json()["count"], 1)

    def test_no_empty_or_backdated_submissions(self):
        for i in range(1, 6):
            self.c.delete("/tasks/" + str(i))
        self.assertEqual(self.c.post(self.submit).status_code, 400)
        self.assertEqual(self.c.post("/days/" + today(-1) + "/submit").status_code, 400)
        self.assertEqual(self.c.get("/days/today").json(), [])

    def test_streak_freeze(self):
        rows = [Day(date=d, submitted_at=d) for d in ["2026-12-17", "2026-12-15", "2026-12-13"]]
        with patch("main.today", return_value="2026-12-18"):
            self.assertEqual(streak(rows, False)["count"], 1)
            self.assertEqual(streak(rows, True), {"count": 2, "frozen": ["2026-12-16"]})

    def test_notes_and_pipeline(self):
        note = dict(topic="SQL", notes="Tests", date=today(), minutes=25)
        self.c.post("/learnings", json=note)
        self.c.put("/learnings/1", json={**note, "minutes": 42})
        drive = dict(company="Acme", role="Dev", applied_on=today(), status="Applied")
        self.c.post("/drives", json=drive)
        self.c.put("/drives/1", json={**drive, "status": "OA"})
        state = self.c.get("/state").json()
        self.assertEqual(state["learnings"][0]["minutes"], 42)
        self.assertEqual([e["status"] for e in state["drive_events"]], ["Applied", "OA"])

    def test_practice(self):
        self.c.post("/mocks", json=dict(role="Dev", kind="DSA", difficulty="Medium"))
        self.assertEqual(self.c.post("/mocks/1/finish").status_code, 400)
        res = self.c.post("/mocks/1/message", json=dict(text="Hash map"))
        self.assertIn('"done": true', res.text)
        self.assertEqual(len(self.c.post("/mocks/1/finish").json()["actions"]), 3)

    def test_ai_contract(self):
        with patch("interviews.KEY", "placeholder"), patch("interviews.claude") as service:
            service.side_effect = [["Question?"], ["Follow", " up?"],
              ['{"technical":8,"problem_solving":6,"communication":7,"strengths":"Clear","gaps":"Tests","actions":["A","B","C"]}']]
            self.c.post("/mocks", json=dict(role="Dev", kind="Project", difficulty="Hard"))
            self.c.post("/mocks/1/message", json=dict(text="Built a REST API"))
            self.assertEqual(self.c.post("/mocks/1/finish").json()["technical"], 8)
            self.assertEqual(len(self.c.get("/state").json()["mock_messages"]), 3)


if __name__ == "__main__":
    unittest.main()

