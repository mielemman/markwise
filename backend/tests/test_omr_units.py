"""Unit tests for the grading pipeline pieces (no HTTP).

Test case IDs continue from test_api.py; see the feature list there.
"""
from types import SimpleNamespace

import cv2
import numpy as np
import pytest

from app.database import Base, SessionLocal, engine
from app.models.schema import AnswerSheetTemplate, Classroom, Masterlist, User
from app.services.coordinate_generator import CoordinateGenerator
from app.services.grading_service import GradingService
from app.services.item_analysis_service import ItemAnalysisService
from app.services.student_matching_service import (
    StudentMatchingService,
    normalize_student_id,
)
from app.services.vision import VisionEngine

# One row of four bubbles, radius 9, 30 px apart.
ROW = [[(30, 50, 9), (60, 50, 9), (90, 50, 9), (120, 50, 9)]]


def _sheet(filled):
    img = np.full((100, 160, 3), 255, dtype=np.uint8)
    for x in filled:
        cv2.circle(img, (x, 50), 9, (0, 0, 0), -1)
    return img


def test_tc030_grading_service_scores_items():
    """TC-030 / F-06: one point per exact match; blank and double answers are wrong."""
    result = GradingService.grade(
        ["A", "C", None, "Multiple Answers"],
        ["A", "B", "C", "D"],
    )
    assert result["score"] == 1
    assert [r["is_correct"] for r in result["item_results"]] == [True, False, False, False]
    assert result["item_results"][2]["detected_answer"] == ""


@pytest.mark.parametrize("sensitivity", ["pencil", "ink", "lenient"])
def test_tc031_bubble_detection(sensitivity):
    """TC-031 / F-06: a filled bubble is read, a blank row is None, two fills are flagged."""
    assert VisionEngine.detect_bubbles(_sheet([60]), ROW, 4, sensitivity) == ["B"]
    assert VisionEngine.detect_bubbles(_sheet([]), ROW, 4, sensitivity) == [None]
    assert VisionEngine.detect_bubbles(_sheet([30, 90]), ROW, 4, sensitivity) == ["Multiple Answers"]


@pytest.fixture()
def roster_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    user = User(email="p@school.edu.ph", password_hash="x", full_name="P")
    db.add(user)
    db.flush()
    room = Classroom(owner_id=user.id, name="A", subject_name="S")
    db.add(room)
    db.flush()
    template = AnswerSheetTemplate(classroom_id=room.id, name="Q", num_items=1, num_choices=4)
    db.add_all([template, Masterlist(classroom_id=room.id, student_name="Ana", student_id="0123")])
    db.commit()
    yield db, template.id
    db.close()
    Base.metadata.drop_all(bind=engine)


def test_tc032_student_matching_ignores_leading_zeros(roster_db):
    """TC-032 / F-06: bubbled "000123" matches roster "0123"; unknown and unreadable IDs are flagged."""
    db, template_id = roster_db
    found = StudentMatchingService.match_student(db, template_id, "000123")
    assert found == {"student_name": "Ana", "student_id": "0123"}

    unknown = StudentMatchingService.match_student(db, template_id, "999")
    assert unknown["student_name"].startswith("Unknown") and unknown["student_id"] == "999"

    unreadable = StudentMatchingService.match_student(db, template_id, "12Multiple Answers")
    assert unreadable["student_name"].startswith("Unreadable") and unreadable["student_id"] is None

    assert normalize_student_id("2021-00123") == "202100123"
    assert normalize_student_id("000") == "0"
    assert normalize_student_id("") == ""


def test_tc033_item_analysis_skips_review_papers():
    """TC-033 / F-08: item percentages are computed over valid papers only."""

    def scan(results, review=False):
        items = [
            {"number": i + 1, "correct_answer": "A", "is_correct": ok}
            for i, ok in enumerate(results)
        ]
        return SimpleNamespace(needs_review=review, item_results_json=items)

    data = ItemAnalysisService.build(
        [scan([True, False]), scan([True, True]), scan([False, False], review=True)]
    )
    assert data["summary"]["valid_scans"] == 2
    assert [i["correct_percentage"] for i in data["items"]] == [100.0, 50.0]


def test_tc034_answer_grid_coordinates_follow_layout():
    """TC-034 / F-05: bubble centers are derived from the template layout."""
    layout = {
        "elements": [
            {"type": "question_block", "x": 100, "y": 200, "start_q": 1, "end_q": 2, "choices": 4}
        ]
    }
    grid = CoordinateGenerator.answer_grid(layout, num_items=3, num_choices=4)
    assert grid[0][0] == (141, 213, 9)
    assert grid[0][3] == (141 + 3 * 22, 213, 9)
    assert grid[1][0] == (141, 213 + 26, 9)
    assert grid[2] == []  # item 3 is not on the sheet


def test_cloudinary_credentials_are_read_from_url():
    from app.services.cloudinary_service import credentials_from_url

    creds = credentials_from_url("cloudinary://123456:s3cr%2Ft@DemoCloud")
    assert creds == {"cloud_name": "DemoCloud", "api_key": "123456", "api_secret": "s3cr/t", "secure": True}
    assert credentials_from_url("") == {}
