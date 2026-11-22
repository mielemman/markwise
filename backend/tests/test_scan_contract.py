"""Contract tests for POST /api/scans/ error handling.

Runs against a throwaway SQLite database (see conftest.py) with the auth
dependency overridden. VisionEngine, CoordinateGenerator and
CloudinaryService are mocked at their boundaries, so no real Cloudinary or
database credentials are needed. Grading and student matching run for real.
"""
import json
import logging
from unittest.mock import patch

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models.schema import AnswerSheetTemplate, Classroom, ScanResult, User
from app.routes import scans as scans_route
from app.security.dependencies import get_current_user
from tests.test_vision_alignment import misaligned_sheet_png

SCANS = "app.routes.scans"
ANSWER_KEY = ["A", "B", "C"]
SUCCESS_KEYS = {
    "scan_id",
    "file_name",
    "score",
    "total_items",
    "item_results",
    "matched_student_name",
    "original_image_url",
    "annotations_json",
    "status",
}


def _png_bytes() -> bytes:
    ok, buf = cv2.imencode(".png", np.full((50, 50, 3), 255, dtype=np.uint8))
    assert ok
    return buf.tobytes()


@pytest.fixture()
def seeded():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    user = User(email="prof@example.test", password_hash="x", full_name="Prof Test")
    db.add(user)
    db.flush()
    classroom = Classroom(owner_id=user.id, name="Section A", subject_name="CS 413")
    db.add(classroom)
    db.flush()
    template = AnswerSheetTemplate(
        classroom_id=classroom.id,
        name="Quiz 1",
        num_items=3,
        num_choices=4,
        answer_key_json=ANSWER_KEY,
        layout_data={"layout": {"width": 595, "height": 842}},
    )
    db.add(template)
    db.commit()
    ids = {"user": user.id, "template": template.id}
    db.close()
    yield ids
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(seeded):
    def current_user_override():
        db = SessionLocal()
        try:
            return db.get(User, seeded["user"])
        finally:
            db.close()

    app.dependency_overrides[get_current_user] = current_user_override
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def cloud():
    with patch(f"{SCANS}.CloudinaryService") as svc:
        svc.upload_image.return_value = {
            "url": "https://res.cloudinary.test/markwise/scans/abc.jpg",
            "public_id": "markwise/scans/abc",
        }
        yield svc


@pytest.fixture()
def vision():
    """Mock the OMR boundary: a fixed flat image, fixed bubble reads."""

    def detect(img, coords, num_choices, sensitivity, custom_labels=None):
        if custom_labels is not None:
            return ["4", "2"]
        return ["A", "B", "D"]

    with patch(f"{SCANS}.VisionEngine") as engine_mock, patch(
        f"{SCANS}.CoordinateGenerator"
    ) as coords_mock:
        engine_mock.preprocess_image.return_value = np.full((842, 595, 3), 255, dtype=np.uint8)
        engine_mock.detect_bubbles.side_effect = detect
        engine_mock.annotate_image.return_value = [{"x": 1, "y": 2, "status": "correct"}]
        coords_mock.roster_grid.return_value = [[(0, 0)] * 10] * 2
        coords_mock.answer_grid.return_value = [[(0, 0)] * 4] * 3
        yield engine_mock


def _post(client, template_id, *, image=None, test_info=None, answer_key=None):
    if test_info is None:
        test_info = json.dumps(
            {"template_id": template_id, "num_items": 3, "num_choices": 4, "scan_sensitivity": "pencil"}
        )
    return client.post(
        "/api/scans/",
        files={"file": ("paper.png", image if image is not None else _png_bytes(), "image/png")},
        data={"test_info": test_info, "answer_key": answer_key or json.dumps(ANSWER_KEY)},
    )


def _scan_count() -> int:
    db = SessionLocal()
    try:
        return db.query(ScanResult).count()
    finally:
        db.close()


def _assert_error(res, status, code):
    assert res.status_code == status, res.text
    assert res.headers["content-type"].startswith("application/json")
    body = res.json()
    assert set(body) == {"detail", "code"}
    assert body["code"] == code
    assert isinstance(body["detail"], str) and body["detail"]
    return body


# 1
def test_normal_path_returns_success_shape_and_saves_one_row(client, seeded, cloud, vision):
    res = _post(client, seeded["template"])

    assert res.status_code == 200, res.text
    body = res.json()
    assert set(body) == SUCCESS_KEYS
    assert body["status"] == "success"
    assert body["file_name"] == "paper.png"
    assert body["score"] == 2
    assert body["total_items"] == 3
    assert body["original_image_url"] == "https://res.cloudinary.test/markwise/scans/abc.jpg"
    assert body["annotations_json"] == [{"x": 1, "y": 2, "status": "correct"}]
    assert _scan_count() == 1
    cloud.upload_image.assert_called_once()
    cloud.delete_image.assert_not_called()


# 2
def test_cloudinary_down_returns_502_and_saves_nothing(client, seeded, cloud, vision):
    cloud.upload_image.side_effect = ConnectionError("cloudinary unreachable")

    res = _post(client, seeded["template"])

    body = _assert_error(res, 502, "STORAGE_UNAVAILABLE")
    assert "unreachable" not in body["detail"]
    assert _scan_count() == 0
    cloud.delete_image.assert_not_called()


# 3
def test_later_step_failure_returns_500_and_removes_upload(client, seeded, cloud, vision, caplog):
    with patch(f"{SCANS}.GradingService.grade", side_effect=RuntimeError("secret internal boom")):
        with caplog.at_level(logging.ERROR, logger=scans_route.__name__):
            res = _post(client, seeded["template"])

    body = _assert_error(res, 500, "PROCESSING_FAILED")
    assert "secret internal boom" not in res.text
    assert "secret internal boom" in caplog.text  # logged server-side
    assert _scan_count() == 0
    cloud.delete_image.assert_called_once_with("markwise/scans/abc")


def test_cleanup_failure_still_returns_original_error(client, seeded, cloud, vision, caplog):
    cloud.delete_image.side_effect = ConnectionError("delete failed")

    with patch(f"{SCANS}.GradingService.grade", side_effect=RuntimeError("original failure")):
        with caplog.at_level(logging.ERROR, logger=scans_route.__name__):
            res = _post(client, seeded["template"])

    _assert_error(res, 500, "PROCESSING_FAILED")
    assert "Could not delete orphaned Cloudinary image" in caplog.text
    assert "original failure" in caplog.text
    assert _scan_count() == 0
    cloud.delete_image.assert_called_once()


# 4
def test_non_image_bytes_returns_400_and_skips_cloudinary(client, seeded, cloud):
    res = _post(client, seeded["template"], image=b"this is not an image")

    _assert_error(res, 400, "IMAGE_DECODE_FAILED")
    cloud.upload_image.assert_not_called()
    assert _scan_count() == 0


def test_empty_file_returns_400_and_skips_cloudinary(client, seeded, cloud):
    res = _post(client, seeded["template"], image=b"")

    _assert_error(res, 400, "IMAGE_DECODE_FAILED")
    cloud.upload_image.assert_not_called()


# 5
def test_unknown_template_returns_404(client, seeded, cloud):
    res = _post(client, seeded["template"] + 999)

    _assert_error(res, 404, "TEMPLATE_NOT_FOUND")
    cloud.upload_image.assert_not_called()


# 6 (real VisionEngine, real image)
def test_alignment_failure_returns_422_and_skips_cloudinary(client, seeded, cloud):
    res = _post(client, seeded["template"], image=misaligned_sheet_png())

    _assert_error(res, 422, "SHEET_NOT_ALIGNED")
    cloud.upload_image.assert_not_called()
    assert _scan_count() == 0


# 7
@pytest.mark.parametrize(
    "test_info, answer_key",
    [
        ("{not json", None),
        (json.dumps({"template_id": 1, "num_items": "three", "num_choices": 4}), None),
        (json.dumps({"template_id": 1, "num_items": 3, "num_choices": 2.5}), None),
        (json.dumps(["not", "an", "object"]), None),
        (None, "[unclosed"),
    ],
    ids=["bad-json", "non-int-items", "fractional-choices", "not-an-object", "bad-answer-key"],
)
def test_malformed_payload_returns_400(client, seeded, cloud, test_info, answer_key):
    res = _post(client, seeded["template"], test_info=test_info, answer_key=answer_key)

    _assert_error(res, 400, "INVALID_PAYLOAD")
    cloud.upload_image.assert_not_called()


# Unchanged behavior
def test_missing_auth_still_rejected(seeded):
    with TestClient(app, raise_server_exceptions=False) as c:
        res = _post(c, seeded["template"])
    assert res.status_code in (401, 403)


def test_missing_form_field_still_fastapi_422(client):
    res = client.post("/api/scans/", data={"test_info": "{}"})
    assert res.status_code == 422
    assert isinstance(res.json()["detail"], list)
