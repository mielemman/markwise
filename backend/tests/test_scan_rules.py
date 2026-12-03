"""POST /api/scans/ business rules and the per-assessment gradebook.

Reuses the fixtures from test_scan_contract.py (throwaway SQLite database,
auth override, mocked Cloudinary and OMR boundary).
"""
import json

from app.config import settings
from app.database import SessionLocal
from app.models.schema import AnswerSheetTemplate, Masterlist, ScanResult
from tests.test_scan_contract import (  # noqa: F401  (pytest fixtures)
    _assert_error,
    _png_bytes,
    _post,
    _scan_count,
    client,
    cloud,
    seeded,
    vision,
)


def _set_template(template_id, **values):
    db = SessionLocal()
    try:
        db.query(AnswerSheetTemplate).filter(AnswerSheetTemplate.id == template_id).update(values)
        db.commit()
    finally:
        db.close()


def test_tc035_grades_with_stored_key_not_client_key(client, seeded, cloud, vision):
    """TC-035 / F-06: a tampered answer key in the request does not change the score."""
    res = _post(client, seeded["template"], answer_key=json.dumps(["D", "D", "D"]))
    assert res.status_code == 200, res.text
    # OMR reads A, B, D; the stored key is A, B, C -> 2 (the sent key would give 1).
    assert res.json()["score"] == 2


def test_tc036_missing_answer_key_is_rejected(client, seeded, cloud, vision):
    """TC-036 / F-06: papers can't be graded before the answer key is complete."""
    _set_template(seeded["template"], answer_key_json=[])
    res = _post(client, seeded["template"])
    _assert_error(res, 409, "ANSWER_KEY_MISSING")
    cloud.upload_image.assert_not_called()


def test_tc037_storage_quota_enforced_by_api(client, seeded, cloud, vision, monkeypatch):
    """TC-037 / F-09: at the image limit the API refuses new scans (not only the UI)."""
    monkeypatch.setattr(settings, "STORAGE_SCAN_IMAGE_LIMIT", 0)
    res = _post(client, seeded["template"])
    _assert_error(res, 403, "STORAGE_QUOTA_EXCEEDED")
    cloud.upload_image.assert_not_called()
    assert _scan_count() == 0


def test_tc038_photo_without_corner_markers_is_rejected(client, seeded, cloud):
    """TC-038 / F-06: a photo with no corner markers is not graded unaligned (real OMR)."""
    res = _post(client, seeded["template"], image=_png_bytes())
    _assert_error(res, 422, "SHEET_NOT_ALIGNED")
    cloud.upload_image.assert_not_called()


def test_tc039_oversized_upload_is_rejected(client, seeded, cloud, vision, monkeypatch):
    """TC-039 / F-06: files above MAX_UPLOAD_BYTES get 413 before any processing."""
    monkeypatch.setattr(settings, "MAX_UPLOAD_BYTES", 10)
    res = _post(client, seeded["template"])
    _assert_error(res, 413, "FILE_TOO_LARGE")
    vision.preprocess_image.assert_not_called()


def test_tc040_assessment_gradebook_only_shows_its_own_scans(client, seeded):
    """TC-040 / F-07: a student's score in Quiz 1 is not taken from another assessment."""
    db = SessionLocal()
    try:
        quiz1 = db.get(AnswerSheetTemplate, seeded["template"])
        quiz2 = AnswerSheetTemplate(
            classroom_id=quiz1.classroom_id, name="Quiz 2", num_items=3, num_choices=4
        )
        db.add_all([quiz2, Masterlist(classroom_id=quiz1.classroom_id, student_name="Ana", student_id="42")])
        db.flush()
        for template_id, score in ((quiz2.id, 0), (quiz1.id, 3), (quiz2.id, 1)):
            db.add(
                ScanResult(
                    template_id=template_id,
                    detected_student_id="42",
                    matched_student_name="Ana",
                    score=score,
                    total_items=3,
                    needs_review=False,
                )
            )
        db.commit()
        quiz1_id, quiz2_id = quiz1.id, quiz2.id
    finally:
        db.close()

    book1 = client.get(f"/api/scans/template/{quiz1_id}/gradebook").json()
    book2 = client.get(f"/api/scans/template/{quiz2_id}/gradebook").json()
    assert [r["score"] for r in book1["records"]] == [3]
    assert [r["score"] for r in book2["records"]] == [1]  # newest of the two Quiz 2 papers
    assert book1["summary"]["scanned_students"] == 1
