from sqlalchemy.orm import Session

from app.models.schema import (
    Masterlist,
    AnswerSheetTemplate,
)


def normalize_student_id(value) -> str:
    """Digits only, without leading zeros ("0042" and "42" are the same ID).

    Returns "" when there are no digits. A bubbled ID of all zeros
    normalizes to "0".
    """
    digits = "".join(ch for ch in str(value or "") if ch.isdigit())
    if not digits:
        return ""
    return digits.lstrip("0") or "0"


class StudentMatchingService:
    """
    Responsible for matching a bubbled student ID
    to a student inside a classroom.
    """

    @staticmethod
    def match_student(
        db: Session,
        template_id: int,
        roster_number: str,
    ):

        if not roster_number:
            return {
                "student_name": "Unknown Student",
                "student_id": None,
            }

        if not roster_number.isdigit():
            return {
                "student_name": f"Unreadable ID: {roster_number}",
                "student_id": None,
            }

        parsed_id = normalize_student_id(roster_number)

        template = (
            db.query(AnswerSheetTemplate)
            .filter(
                AnswerSheetTemplate.id == template_id
            )
            .first()
        )

        if not template:
            return {
                "student_name": f"Template {template_id} Not Found",
                "student_id": None,
            }

        roster = (
            db.query(Masterlist)
            .filter(
                Masterlist.classroom_id == template.classroom_id,
            )
            .all()
        )

        # Compare normalized IDs so a roster ID stored as "0123" matches a
        # bubbled "123" (or "000123"). The roster's own spelling is returned,
        # because the gradebook joins scans to students on that exact value.
        for student in roster:
            if normalize_student_id(student.student_id) == parsed_id:
                return {
                    "student_name": student.student_name,
                    "student_id": student.student_id,
                }

        return {
            "student_name": f"Unknown (Bubbled ID: {parsed_id})",
            "student_id": parsed_id,
        }
