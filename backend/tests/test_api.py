"""API tests with real authentication (register -> login -> bearer token).

Each test is tagged with its test case ID and feature ID; the same IDs are
used in the technical documentation (sections 9.4 and 12).

Feature IDs:
  F-01 Authentication            F-06 Scanning and OMR grading
  F-02 User management (admin)   F-07 Assessment gradebook and review
  F-03 Classroom management      F-08 Analytics
  F-04 Student roster            F-09 Storage and data privacy
  F-05 Templates and answer keys
"""
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models.schema import (
    AnswerSheetTemplate,
    Classroom,
    Masterlist,
    ScanResult,
    User,
)
from app.security.limiter import limiter

PASSWORD = "correct-horse-1"
LAYOUT = {"layout": {"width": 595, "height": 842}, "elements": []}


# ---------------------------------------------------------------- fixtures

@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    limiter.enabled = False
    with TestClient(app) as c:
        yield c
    limiter.enabled = True
    limiter.reset()
    Base.metadata.drop_all(bind=engine)


def register(client, email, password=PASSWORD, name="Prof Test"):
    return client.post(
        "/api/auth/register",
        json={"email": email, "password": password, "full_name": name},
    )


def login(client, email, password=PASSWORD):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def signed_in(client, email="prof@school.edu.ph", role=None):
    """Register (optionally set a role) and log in; return auth headers."""
    assert register(client, email).status_code == 201
    if role:
        db = SessionLocal()
        try:
            db.query(User).filter(User.email == email).update({"role": role})
            db.commit()
        finally:
            db.close()
    res = login(client, email)
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def make_classroom(client, headers, name="BSCS 3A"):
    res = client.post(
        "/api/classrooms/",
        json={"name": name, "subject_name": "CS 413", "academic_term": "1st Sem"},
        headers=headers,
    )
    assert res.status_code == 200, res.text
    return res.json()["id"]


def make_template(client, headers, classroom_id, items=3, choices=4):
    res = client.post(
        "/api/templates/",
        json={
            "name": "Quiz 1",
            "examType": "Quiz",
            "numItems": items,
            "numChoices": choices,
            "classroom_id": classroom_id,
            "layout_data": LAYOUT,
        },
        headers=headers,
    )
    assert res.status_code == 200, res.text
    return res.json()["id"]


def add_scan(template_id, student_id="1", score=2, total=3, image_id=None):
    db = SessionLocal()
    try:
        scan = ScanResult(
            template_id=template_id,
            detected_student_id=student_id,
            matched_student_name="Student",
            score=score,
            total_items=total,
            student_answers_json=["A", "B", "D"][:total],
            item_results_json=[],
            original_image_url="https://img.test/x.jpg" if image_id else None,
            cloudinary_public_id=image_id,
            needs_review=False,
        )
        db.add(scan)
        db.commit()
        return scan.id
    finally:
        db.close()


def count(model):
    db = SessionLocal()
    try:
        return db.query(model).count()
    finally:
        db.close()


# ------------------------------------------------------ F-01 Authentication

def test_tc001_register_with_allowed_email(client):
    """TC-001 / F-01: registration with a university email succeeds."""
    res = register(client, "ana@school.edu.ph")
    assert res.status_code == 201
    body = res.json()
    assert body["email"] == "ana@school.edu.ph"
    assert body["role"] == "professor"
    assert "password" not in body and "password_hash" not in body


def test_tc002_register_rejects_unlisted_domain(client):
    """TC-002 / F-01: emails outside .edu/.edu.ph and known providers are refused."""
    res = register(client, "ana@randomcorp.com")
    assert res.status_code == 400


def test_tc003_register_rejects_short_password_and_duplicate_email(client):
    """TC-003 / F-01: password under 8 characters (422); email already used (400)."""
    assert register(client, "ana@school.edu.ph", password="short").status_code == 422
    assert register(client, "ana@school.edu.ph").status_code == 201
    assert register(client, "ANA@school.edu.ph").status_code == 400


def test_tc004_login_valid_credentials(client):
    """TC-004 / F-01: valid login returns an access token and an HttpOnly refresh cookie."""
    register(client, "ana@school.edu.ph")
    res = login(client, "ana@school.edu.ph")
    assert res.status_code == 200
    assert res.json()["access_token"]
    cookie = res.headers.get("set-cookie", "")
    assert "refresh_token=" in cookie and "httponly" in cookie.lower()


def test_tc005_login_wrong_password(client):
    """TC-005 / F-01: wrong password is rejected with 401."""
    register(client, "ana@school.edu.ph")
    res = login(client, "ana@school.edu.ph", password="wrong-password")
    assert res.status_code == 401


def test_tc006_protected_route_requires_token(client):
    """TC-006 / F-01: no token or a forged token cannot reach protected routes."""
    assert client.get("/api/classrooms/").status_code in (401, 403)
    res = client.get("/api/classrooms/", headers={"Authorization": "Bearer not-a-jwt"})
    assert res.status_code == 401


def test_tc007_logout_revokes_tokens(client):
    """TC-007 / F-01: after logout the old access and refresh tokens stop working."""
    register(client, "ana@school.edu.ph")
    res = login(client, "ana@school.edu.ph")
    headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    old_refresh = res.cookies.get("refresh_token")

    assert client.post("/api/auth/refresh").status_code == 200
    assert client.post("/api/auth/logout").status_code == 200

    client.cookies.set("refresh_token", old_refresh)
    assert client.post("/api/auth/refresh").status_code == 401
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_tc008_change_password(client):
    """TC-008 / F-01: password change keeps this session, revokes old tokens."""
    headers = signed_in(client, "ana@school.edu.ph")
    res = client.put(
        "/api/auth/change-password",
        json={"current_password": PASSWORD, "new_password": "new-password-9"},
        headers=headers,
    )
    assert res.status_code == 200, res.text
    new_headers = {"Authorization": f"Bearer {res.json()['access_token']}"}

    assert client.get("/api/auth/me", headers=headers).status_code == 401
    assert client.get("/api/auth/me", headers=new_headers).status_code == 200
    assert login(client, "ana@school.edu.ph").status_code == 401
    assert login(client, "ana@school.edu.ph", "new-password-9").status_code == 200


def test_tc009_change_password_wrong_current(client):
    """TC-009 / F-01: a wrong current password is rejected and nothing changes."""
    headers = signed_in(client, "ana@school.edu.ph")
    res = client.put(
        "/api/auth/change-password",
        json={"current_password": "nope-nope-1", "new_password": "another-pass-1"},
        headers=headers,
    )
    assert res.status_code == 400
    assert client.get("/api/auth/me", headers=headers).status_code == 200


# --------------------------------------------------- F-02 User management

def test_tc010_admin_routes_forbidden_for_professors(client):
    """TC-010 / F-02: a professor gets 403 from every admin endpoint."""
    headers = signed_in(client, "ana@school.edu.ph")
    assert client.get("/api/admin/users", headers=headers).status_code == 403
    assert client.get("/api/admin/stats", headers=headers).status_code == 403
    res = client.patch("/api/admin/users/1", json={"is_active": False}, headers=headers)
    assert res.status_code == 403


def test_tc011_admin_lists_users_and_stats(client):
    """TC-011 / F-02: an admin sees every account with usage counts, not class data."""
    admin = signed_in(client, "admin@school.edu.ph", role="admin")
    prof = signed_in(client, "ana@school.edu.ph")
    make_classroom(client, prof)

    users = client.get("/api/admin/users", headers=admin)
    assert users.status_code == 200
    rows = {u["email"]: u for u in users.json()}
    assert rows["ana@school.edu.ph"]["classroom_count"] == 1
    assert "password_hash" not in rows["ana@school.edu.ph"]

    stats = client.get("/api/admin/stats", headers=admin).json()
    assert stats["users"] == 2 and stats["admins"] == 1 and stats["classrooms"] == 1


def test_tc012_admin_deactivates_and_reactivates_user(client):
    """TC-012 / F-02: deactivation ends sessions and blocks login; activation restores it."""
    admin = signed_in(client, "admin@school.edu.ph", role="admin")
    prof = signed_in(client, "ana@school.edu.ph")
    ana_id = client.get("/api/auth/me", headers=prof).json()["id"]

    res = client.patch(f"/api/admin/users/{ana_id}", json={"is_active": False}, headers=admin)
    assert res.status_code == 200 and res.json()["is_active"] is False
    assert client.get("/api/auth/me", headers=prof).status_code == 401
    assert login(client, "ana@school.edu.ph").status_code == 403

    client.patch(f"/api/admin/users/{ana_id}", json={"is_active": True}, headers=admin)
    assert login(client, "ana@school.edu.ph").status_code == 200


def test_tc013_admin_cannot_change_own_account(client):
    """TC-013 / F-02: admins can't demote or deactivate themselves; unknown user is 404."""
    admin = signed_in(client, "admin@school.edu.ph", role="admin")
    my_id = client.get("/api/auth/me", headers=admin).json()["id"]
    res = client.patch(f"/api/admin/users/{my_id}", json={"role": "professor"}, headers=admin)
    assert res.status_code == 400
    res = client.patch("/api/admin/users/9999", json={"is_active": False}, headers=admin)
    assert res.status_code == 404


# ----------------------------------------------- F-03 Classroom management

def test_tc014_classroom_crud_and_duplicate_name(client):
    """TC-014 / F-03: create, rename and delete a class; duplicate names give 409."""
    headers = signed_in(client)
    cid = make_classroom(client, headers)
    dup = client.post(
        "/api/classrooms/", json={"name": "BSCS 3A", "subject_name": "Other"}, headers=headers
    )
    assert dup.status_code == 409

    res = client.put(
        f"/api/classrooms/{cid}",
        json={"name": "BSCS 3B", "subject_name": "CS 413"},
        headers=headers,
    )
    assert res.status_code == 200 and res.json()["name"] == "BSCS 3B"

    assert client.delete(f"/api/classrooms/{cid}", headers=headers).status_code == 200
    assert client.get(f"/api/classrooms/{cid}", headers=headers).status_code == 404


def test_tc015_users_cannot_access_each_others_data(client):
    """TC-015 / F-03: another professor's class, roster and gradebook return 404."""
    ana = signed_in(client, "ana@school.edu.ph")
    ben = signed_in(client, "ben@school.edu.ph")
    cid = make_classroom(client, ana)
    tid = make_template(client, ana, cid)

    assert client.get(f"/api/classrooms/{cid}", headers=ben).status_code == 404
    assert client.get(f"/api/roster/class/{cid}", headers=ben).status_code == 404
    assert client.get(f"/api/scans/template/{tid}/gradebook", headers=ben).status_code == 404
    assert client.delete(f"/api/classrooms/{cid}", headers=ben).status_code == 404
    assert client.get("/api/classrooms/", headers=ben).json() == []


def test_tc016_classroom_input_validation(client):
    """TC-016 / F-03: blank or over-long names are rejected with 422."""
    headers = signed_in(client)
    blank = client.post(
        "/api/classrooms/", json={"name": "   ", "subject_name": "CS"}, headers=headers
    )
    too_long = client.post(
        "/api/classrooms/", json={"name": "x" * 256, "subject_name": "CS"}, headers=headers
    )
    assert blank.status_code == 422 and too_long.status_code == 422


# -------------------------------------------------------- F-04 Roster

def test_tc017_add_student_rejects_duplicate_id(client):
    """TC-017 / F-04: "0123" and "123" are the same ID, so the second add is 409."""
    headers = signed_in(client)
    cid = make_classroom(client, headers)
    first = client.post(
        f"/api/roster/class/{cid}", json={"student_name": "Ana", "student_id": "0123"}, headers=headers
    )
    assert first.status_code == 200
    dup = client.post(
        f"/api/roster/class/{cid}", json={"student_name": "Ben", "student_id": "123"}, headers=headers
    )
    assert dup.status_code == 409
    roster = client.get(f"/api/roster/class/{cid}", headers=headers).json()
    assert [s["name"] for s in roster] == ["Ana"]


def test_tc018_bulk_import_skips_duplicates(client):
    """TC-018 / F-04: CSV import adds new students and reports skipped duplicates."""
    headers = signed_in(client)
    cid = make_classroom(client, headers)
    client.post(
        f"/api/roster/class/{cid}", json={"student_name": "Ana", "student_id": "1"}, headers=headers
    )
    res = client.post(
        f"/api/roster/bulk/class/{cid}",
        json=[
            {"student_name": "Ana again", "student_id": "01"},
            {"student_name": "Ben", "student_id": "2"},
            {"student_name": "Ben twin", "student_id": "2"},
            {"student_name": "Cy", "student_id": ""},
        ],
        headers=headers,
    )
    assert res.status_code == 200
    assert res.json()["added"] == 2 and res.json()["skipped_duplicates"] == 2
    assert count(Masterlist) == 3


def test_tc019_update_and_delete_student(client):
    """TC-019 / F-04: edit a student, then remove them."""
    headers = signed_in(client)
    cid = make_classroom(client, headers)
    sid = client.post(
        f"/api/roster/class/{cid}", json={"student_name": "Ana", "student_id": "1"}, headers=headers
    ).json()["id"]
    res = client.put(
        f"/api/roster/student/{sid}",
        json={"student_name": "Ana Cruz", "student_id": "1"},
        headers=headers,
    )
    assert res.status_code == 200
    assert client.get(f"/api/roster/class/{cid}", headers=headers).json()[0]["name"] == "Ana Cruz"
    assert client.delete(f"/api/roster/student/{sid}", headers=headers).status_code == 200
    assert client.get(f"/api/roster/class/{cid}", headers=headers).json() == []


# ------------------------------------------ F-05 Templates and answer keys

def test_tc020_answer_key_validation(client):
    """TC-020 / F-05: the key needs exactly one valid choice per item."""
    headers = signed_in(client)
    tid = make_template(client, headers, make_classroom(client, headers), items=3, choices=4)
    url = f"/api/templates/{tid}/answer_key"
    assert client.put(url, json={"answer_key": ["A", "B"]}, headers=headers).status_code == 400
    assert client.put(url, json={"answer_key": ["A", "B", "E"]}, headers=headers).status_code == 400
    assert client.put(url, json={"answer_key": ["A", "B", "C"]}, headers=headers).status_code == 200


def test_tc021_template_shape_locked_after_grading(client):
    """TC-021 / F-05: items/choices can't change once papers are graded; the name can."""
    headers = signed_in(client)
    cid = make_classroom(client, headers)
    tid = make_template(client, headers, cid)
    add_scan(tid)
    body = {"name": "Quiz 1", "examType": "Quiz", "numItems": 5, "numChoices": 4, "classroom_id": cid}
    assert client.put(f"/api/templates/{tid}", json=body, headers=headers).status_code == 409
    body.update(numItems=3, name="Quiz 1 (final)")
    res = client.put(f"/api/templates/{tid}", json=body, headers=headers)
    assert res.status_code == 200 and res.json()["name"] == "Quiz 1 (final)"


def test_tc022_template_limits(client):
    """TC-022 / F-05: item and choice counts outside 1-500 / 2-10 are rejected."""
    headers = signed_in(client)
    cid = make_classroom(client, headers)
    for items, choices in [(0, 4), (501, 4), (10, 1), (10, 11)]:
        res = client.post(
            "/api/templates/",
            json={
                "name": "Q",
                "examType": "Quiz",
                "numItems": items,
                "numChoices": choices,
                "classroom_id": cid,
            },
            headers=headers,
        )
        assert res.status_code == 422, (items, choices)


# --------------------------------------- F-07 Gradebook and review

def test_tc023_score_override_bounds(client):
    """TC-023 / F-07: a manual score must be between 0 and the item count."""
    headers = signed_in(client)
    tid = make_template(client, headers, make_classroom(client, headers))
    sid = add_scan(tid, total=3)
    url = f"/api/scans/{sid}/override"
    assert client.put(url, json={"score": 4}, headers=headers).status_code == 400
    assert client.put(url, json={"score": -1}, headers=headers).status_code == 400
    assert client.put(url, json={"score": 3}, headers=headers).status_code == 200


def test_tc024_assign_student_to_review_paper(client):
    """TC-024 / F-07: a paper needing review is assigned to a roster student."""
    headers = signed_in(client)
    cid = make_classroom(client, headers)
    tid = make_template(client, headers, cid)
    client.post(
        f"/api/roster/class/{cid}", json={"student_name": "Ana", "student_id": "7"}, headers=headers
    )
    sid = add_scan(tid, student_id=None)
    db = SessionLocal()
    try:
        db.query(ScanResult).filter(ScanResult.id == sid).update({"needs_review": True})
        db.commit()
    finally:
        db.close()

    url = f"/api/scans/{sid}/assign-student"
    assert client.put(url, json={"student_id": "99"}, headers=headers).status_code == 404
    assert client.put(url, json={"student_id": "7"}, headers=headers).status_code == 200
    book = client.get(f"/api/scans/template/{tid}/gradebook", headers=headers).json()
    ana = next(r for r in book["records"] if r["student_id"] == "7")
    assert ana["status"] == "Scanned" and book["summary"]["needs_review"] == 0


# ------------------------------------------------------- F-08 Analytics

def test_tc025_overview_and_semester_gradebook(client):
    """TC-025 / F-08: overview progress and semester totals use only valid scans."""
    headers = signed_in(client)
    cid = make_classroom(client, headers)
    client.post(
        f"/api/roster/bulk/class/{cid}",
        json=[{"student_name": "Ana", "student_id": "1"}, {"student_name": "Ben", "student_id": "2"}],
        headers=headers,
    )
    tid = make_template(client, headers, cid)
    add_scan(tid, student_id="1", score=3, total=3)

    overview = client.get(f"/api/scans/template/{tid}/overview", headers=headers).json()
    assert overview["progress"]["scanned_students"] == 1
    assert overview["progress"]["missing_students"] == 1
    assert overview["performance"]["average_percentage"] == 100.0

    semester = client.get(f"/api/classrooms/{cid}/semester-gradebook", headers=headers).json()
    rows = {r["student_id"]: r for r in semester["records"]}
    assert rows["1"]["overall"] == 100.0 and rows["2"]["overall"] is None


# ---------------------------------------- F-09 Storage and data privacy

def test_tc026_delete_paper_image_keeps_grade(client):
    """TC-026 / F-09: deleting a paper image frees storage but keeps the score."""
    headers = signed_in(client)
    tid = make_template(client, headers, make_classroom(client, headers))
    sid = add_scan(tid, image_id="markwise/scans/one")
    assert client.get("/api/storage/usage", headers=headers).json()["scans"]["current"] == 1

    with patch("app.routes.scans.CloudinaryService") as cloud:
        res = client.delete(f"/api/scans/{sid}/image", headers=headers)
    assert res.status_code == 200
    cloud.delete_image.assert_called_once_with("markwise/scans/one")
    assert client.get("/api/storage/usage", headers=headers).json()["scans"]["current"] == 0
    assert count(ScanResult) == 1


def test_tc027_delete_account_removes_all_data(client):
    """TC-027 / F-09: account deletion needs the password and erases data and images."""
    headers = signed_in(client)
    cid = make_classroom(client, headers)
    tid = make_template(client, headers, cid)
    client.post(
        f"/api/roster/class/{cid}", json={"student_name": "Ana", "student_id": "1"}, headers=headers
    )
    add_scan(tid, image_id="markwise/scans/a")
    add_scan(tid, student_id="2", image_id="markwise/scans/b")
    # An assessment archived by an earlier version still holds images.
    db = SessionLocal()
    try:
        db.query(AnswerSheetTemplate).filter(AnswerSheetTemplate.id == tid).update({"is_active": False})
        db.commit()
    finally:
        db.close()

    with patch("app.auth.service.CloudinaryService") as cloud:
        wrong = client.request(
            "DELETE", "/api/auth/account", json={"password": "wrong-pass-1"}, headers=headers
        )
        assert wrong.status_code == 400
        res = client.request(
            "DELETE", "/api/auth/account", json={"password": PASSWORD}, headers=headers
        )

    assert res.status_code == 200, res.text
    assert res.json()["images_deleted"] == 2
    deleted = {c.args[0] for c in cloud.delete_image.call_args_list}
    assert deleted == {"markwise/scans/a", "markwise/scans/b"}
    for model in (User, Classroom, AnswerSheetTemplate, Masterlist, ScanResult):
        assert count(model) == 0, model.__name__
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_tc041_delete_assessment_removes_papers_and_images(client):
    """TC-041 / F-05: deleting an assessment removes it, its papers and their images."""
    headers = signed_in(client)
    cid = make_classroom(client, headers)
    tid = make_template(client, headers, cid)
    keep = make_template(client, headers, cid)
    add_scan(tid, image_id="markwise/scans/a")
    add_scan(tid, student_id="2")
    add_scan(keep, image_id="markwise/scans/keep")

    other = signed_in(client, email="other@school.edu.ph")
    assert client.delete(f"/api/templates/{tid}", headers=other).status_code == 404

    with patch("app.routes.templates.CloudinaryService") as cloud:
        res = client.delete(f"/api/templates/{tid}", headers=headers)
    assert res.status_code == 200, res.text
    assert res.json()["papers_deleted"] == 2
    assert res.json()["images_deleted"] == 1
    cloud.delete_image.assert_called_once_with("markwise/scans/a")

    assert count(AnswerSheetTemplate) == 1
    assert count(ScanResult) == 1
    assert client.get(f"/api/scans/template/{tid}/gradebook", headers=headers).status_code == 404
    assert client.get("/api/storage/usage", headers=headers).json()["scans"]["current"] == 1


# ------------------------------------------------------ cross-cutting security

def test_tc028_login_rate_limit(client):
    """TC-028 / F-01: more than 5 logins a minute from one client get 429."""
    register(client, "ana@school.edu.ph")
    limiter.enabled = True
    limiter.reset()
    codes = [login(client, "ana@school.edu.ph", "wrong-password").status_code for _ in range(6)]
    assert codes[:5] == [401] * 5
    assert codes[5] == 429


def test_tc029_security_headers(client):
    """TC-029 / F-01: responses carry nosniff, frame-deny and referrer headers."""
    res = client.get("/")
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["x-frame-options"] == "DENY"
    assert res.headers["referrer-policy"] == "no-referrer"
