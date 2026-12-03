import cv2
import logging
import os
import tempfile
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
import json
from app.services.coordinate_generator import CoordinateGenerator
from app.services.vision import SheetAlignmentError, VisionEngine
from app.database import get_db
from app.models.schema import ScanResult, AnswerSheetTemplate, Masterlist
from app.services.grading_service import GradingService
from app.services.student_matching_service import StudentMatchingService
from app.services.gradebook_service import GradebookService
from app.services.missing_students_service import MissingStudentsService
from app.services.item_analysis_service import ItemAnalysisService
from app.services.overview_service import OverviewService
from app.models.schema import User, Classroom
from app.security.dependencies import get_current_user
from app.services.cloudinary_service import CloudinaryService
from app.security.limiter import limiter
from app.services.storage_service import get_image_usage_count, get_record_usage_count
from app.config import settings

router = APIRouter(prefix="/api/scans", tags=["Scanner"])

def get_owned_scan(
    scan_id: int,
    current_user: User,
    db: Session,
) -> ScanResult:

    scan = (
        db.query(ScanResult)
        .join(
            AnswerSheetTemplate,
            ScanResult.template_id == AnswerSheetTemplate.id,
        )
        .join(
            Classroom,
            AnswerSheetTemplate.classroom_id == Classroom.id,
        )
        .filter(
            ScanResult.id == scan_id,
            Classroom.owner_id == current_user.id,
        )
        .first()
    )

    if scan is None:
        raise HTTPException(
            status_code=404,
            detail="Scan not found.",
        )

    return scan


logger = logging.getLogger(__name__)

SCAN_FAILED_MESSAGE = (
    "Something went wrong while grading this paper. Nothing was saved. "
    "Please try again."
)


class ScanError(Exception):
    """A POST /api/scans/ failure with an HTTP status and a stable code."""

    def __init__(self, status_code: int, code: str, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.code = code
        self.detail = detail


def _scan_error_response(error: ScanError) -> JSONResponse:
    return JSONResponse(
        status_code=error.status_code,
        content={"detail": error.detail, "code": error.code},
    )


def _parse_int(value) -> int:
    if isinstance(value, bool) or (isinstance(value, float) and not value.is_integer()):
        raise ValueError(f"not a whole number: {value!r}")
    return int(value)


def _undo_failed_scan(db: Session, upload) -> None:
    """Roll back and remove the uploaded image. Cleanup errors are logged,
    never raised, so the caller can re-raise the original failure."""
    try:
        db.rollback()
    except Exception:
        logger.exception("Rollback failed while undoing a scan")

    if upload is not None:
        try:
            CloudinaryService.delete_image(upload["public_id"])
        except Exception:
            logger.exception(
                "Could not delete orphaned Cloudinary image %s",
                upload.get("public_id"),
            )


@router.post("/")
@limiter.limit("200/minute")
async def scan_sheet(
    request: Request,
    file: UploadFile = File(...),
    test_info: str = Form(...),
    answer_key: str = Form(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        return await _run_scan(file, test_info, answer_key, db, current_user)
    except ScanError as error:
        return _scan_error_response(error)
    except Exception:
        logger.exception("Unexpected failure in POST /api/scans/")
        return _scan_error_response(
            ScanError(500, "PROCESSING_FAILED", SCAN_FAILED_MESSAGE)
        )


async def _run_scan(file, test_info, answer_key, db, current_user):
    # 1. Parse the incoming JSON data from React. The client still sends
    # num_items, num_choices and answer_key (the request contract is
    # unchanged) and they are validated, but grading uses the values stored
    # on the template so a modified request cannot change the key.
    try:
        parsed_test_info = json.loads(test_info)
        json.loads(answer_key)
        template_id = parsed_test_info.get("template_id")
        _parse_int(parsed_test_info.get("num_items", 0))
        _parse_int(parsed_test_info.get("num_choices", 0))
        sensitivity = parsed_test_info.get("scan_sensitivity", "pencil")
        if sensitivity not in ("pencil", "ink", "strict", "lenient"):
            sensitivity = "pencil"
    except (ValueError, TypeError, AttributeError):
        raise ScanError(
            400,
            "INVALID_PAYLOAD",
            "The scan request was malformed: test_info and answer_key must be "
            "valid JSON, and num_items and num_choices must be whole numbers.",
        )

    template = (
        db.query(AnswerSheetTemplate)
        .join(Classroom, AnswerSheetTemplate.classroom_id == Classroom.id)
        .filter(AnswerSheetTemplate.id == template_id, Classroom.owner_id == current_user.id)
        .first()
    )

    if template is None:
        raise ScanError(
            404,
            "TEMPLATE_NOT_FOUND",
            "This assessment's answer sheet template was not found. "
            "It may have been deleted.",
        )

    num_items = template.num_items
    num_choices = template.num_choices
    parsed_answer_key = list(template.answer_key_json or [])

    if len(parsed_answer_key) < num_items or not all(parsed_answer_key[:num_items]):
        raise ScanError(
            409,
            "ANSWER_KEY_MISSING",
            "Set the full answer key for this assessment before grading papers.",
        )

    if (
        get_image_usage_count(db, current_user.id) >= settings.STORAGE_SCAN_IMAGE_LIMIT
        or get_record_usage_count(db, current_user.id) >= settings.STORAGE_GRADE_RECORD_LIMIT
    ):
        raise ScanError(
            403,
            "STORAGE_QUOTA_EXCEEDED",
            "Your storage limit is reached. Delete old paper images or "
            "records before grading more papers.",
        )

    layout_info = (template.layout_data or {}).get("layout", {})
    paper_w = int(layout_info.get("width", 595))
    paper_h = int(layout_info.get("height", 842))

    # 2. Read the raw image bytes
    image_bytes = await file.read()
    decode_failed = ScanError(
        400,
        "IMAGE_DECODE_FAILED",
        "The file could not be read as an image. Upload a PNG or JPG photo.",
    )
    if not image_bytes:
        raise decode_failed
    if len(image_bytes) > settings.MAX_UPLOAD_BYTES:
        raise ScanError(
            413,
            "FILE_TOO_LARGE",
            f"The photo is larger than {settings.MAX_UPLOAD_BYTES // (1024 * 1024)} MB. "
            "Upload a smaller image.",
        )

    try:
        # 3. Run the Vision Engine FIRST to flatten and crop the image
        img = VisionEngine.preprocess_image(
            image_bytes, paper_w, paper_h, require_markers=True
        )
    except SheetAlignmentError as e:
        raise ScanError(422, "SHEET_NOT_ALIGNED", str(e))
    except ValueError:
        raise decode_failed

    upload = None
    temp_path = None

    try:
        # 4. Save the CROPPED, flat image to a temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as temp_file:
            temp_path = temp_file.name
            cv2.imwrite(temp_file.name, img)

        # 5. Upload the CROPPED image to Cloudinary
        try:
            upload = CloudinaryService.upload_image(temp_path)
        except Exception:
            logger.exception("Cloudinary upload failed in POST /api/scans/")
            raise ScanError(
                502,
                "STORAGE_UNAVAILABLE",
                "Image storage is unavailable right now, so this paper was not "
                "graded. Please try again in a moment.",
            )

        try:
            original_image_url = upload["url"]
            cloudinary_public_id = upload["public_id"]

            # 6. Roster Grid Extraction (2 columns, 10 rows for 0-9)
            roster_coords = CoordinateGenerator.roster_grid(template.layout_data)

            # Detect roster digits using custom numeric labels 0-9
            roster_digits = VisionEngine.detect_bubbles(
                img, roster_coords, 10, sensitivity, custom_labels=[str(d) for d in range(10)]
            )

            # Process the extracted digit tokens into a coherent identifier string
            roster_num_str = "".join([str(d) for d in roster_digits if d is not None])
            student = StudentMatchingService.match_student(
                db=db,
                template_id=template_id,
                roster_number=roster_num_str,
            )
            matched_student_name = student["student_name"]
            matched_student_id = student["student_id"]

            # 7. Main Answer Grid Coordinates
            bubble_coords = CoordinateGenerator.answer_grid(
                template.layout_data,
                num_items,
                num_choices,
            )

            # 8. Execute OMR Engine & Grade Test
            answers = VisionEngine.detect_bubbles(img, bubble_coords, num_choices, sensitivity)

            grading = GradingService.grade(
                answers,
                parsed_answer_key,
            )

            score = grading["score"]
            item_results = grading["item_results"]

            annotations = VisionEngine.annotate_image(
                img,
                bubble_coords,
                answers,
                parsed_answer_key,
            )

            needs_review = (
                matched_student_name.startswith("Unknown")
                or matched_student_name.startswith("Unreadable")
            )

            if matched_student_id and not needs_review:
                existing_scan = (
                    db.query(ScanResult)
                    .filter(
                        ScanResult.template_id == template_id,
                        ScanResult.detected_student_id == matched_student_id
                    )
                    .first()
                )

                if existing_scan:
                    existing_scan.needs_review = True
                    needs_review = True

            db_scan = ScanResult(
                template_id=template_id,
                detected_student_id=matched_student_id,
                matched_student_name=matched_student_name,
                score=score,
                total_items=num_items,
                student_answers_json=answers,
                item_results_json=item_results,
                original_image_url=original_image_url,
                cloudinary_public_id=cloudinary_public_id,
                annotations_json=annotations,
                needs_review=needs_review,
            )

            if hasattr(db_scan, 'matched_student_name'):
                setattr(db_scan, 'matched_student_name', matched_student_name)

            db.add(db_scan)
            db.commit()

        except Exception:
            # Undo the upload and any pending DB work, then re-raise the
            # ORIGINAL error (scan_sheet logs it and returns PROCESSING_FAILED).
            _undo_failed_scan(db, upload)
            raise

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

    db.refresh(db_scan)

    # 10. Return payload matching frontend data models exactly
    return {
        "scan_id": db_scan.id,
        "file_name": file.filename,
        "score": score,
        "total_items": num_items,
        "item_results": item_results,
        "matched_student_name": matched_student_name,
        "original_image_url": original_image_url,
        "annotations_json": annotations,
        "status": "success",
    }


@router.get("/template/{template_id}")
def get_scans_for_template(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    
    template = (
        db.query(AnswerSheetTemplate)
        .join(
            Classroom,
            AnswerSheetTemplate.classroom_id == Classroom.id,
        )
        .filter(
            AnswerSheetTemplate.id == template_id,
            Classroom.owner_id == current_user.id,
        )
        .first()
    )

    if template is None:
        raise HTTPException(
            status_code=404,
            detail="Template not found.",
        )
    
    scans = db.query(ScanResult).filter(ScanResult.template_id == template_id).all()
    return scans

@router.get("/template/{template_id}/missing")
def get_missing_students(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    template = (
        db.query(AnswerSheetTemplate)
        .join(
            Classroom,
            AnswerSheetTemplate.classroom_id == Classroom.id,
        )
        .filter(
            AnswerSheetTemplate.id == template_id,
            Classroom.owner_id == current_user.id,
        )
        .first()
    )

    if template is None:
        raise HTTPException(
            status_code=404,
            detail="Template not found.",
        )
    
    return MissingStudentsService.build(
        db=db,
        template_id=template_id,
    )


@router.get("/{scan_id}/assignable-students")
def get_assignable_students(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scan = get_owned_scan(
        scan_id,
        current_user,
        db,
    )

    template = (
        db.query(AnswerSheetTemplate)
        .filter(
            AnswerSheetTemplate.id == scan.template_id
        )
        .first()
    )

    students = (
        db.query(Masterlist)
        .filter(
            Masterlist.classroom_id == template.classroom_id
        )
        .order_by(Masterlist.student_name)
        .all()
    )

    return [
        {
            "student_id": student.student_id,
            "student_name": student.student_name,
        }
        for student in students
    ]

class AssignStudentRequest(BaseModel):
    student_id: str


@router.put("/{scan_id}/assign-student")
def assign_student(
    scan_id: int,
    payload: AssignStudentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scan = get_owned_scan(
        scan_id,
        current_user,
        db,
    )

    template = (
        db.query(AnswerSheetTemplate)
        .filter(
            AnswerSheetTemplate.id == scan.template_id
        )
        .first()
    )

    student = (
        db.query(Masterlist)
        .filter(
            Masterlist.classroom_id == template.classroom_id,
            Masterlist.student_id == payload.student_id,
        )
        .first()
    )

    if not student:
        raise HTTPException(
            status_code=404,
            detail="Student not found",
        )

    scan.detected_student_id = student.student_id
    scan.matched_student_name = student.student_name
    scan.needs_review = False

    db.commit()
    db.refresh(scan)

    return {
        "status": "success",
        "message": "Student assigned successfully.",
    }


@router.get("/template/{template_id}/gradebook")
def get_assessment_gradebook(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Gradebook for ONE assessment: its roster and only its own scans."""
    template = (
        db.query(AnswerSheetTemplate)
        .join(Classroom, AnswerSheetTemplate.classroom_id == Classroom.id)
        .filter(
            AnswerSheetTemplate.id == template_id,
            Classroom.owner_id == current_user.id,
        )
        .first()
    )

    if template is None:
        raise HTTPException(status_code=404, detail="Template not found.")

    roster = (
        db.query(Masterlist)
        .filter(Masterlist.classroom_id == template.classroom_id)
        .order_by(Masterlist.student_name)
        .all()
    )

    # Oldest first, so when a student has several non-review scans the
    # newest one is kept (GradebookService keeps the last one it sees).
    scans = (
        db.query(ScanResult)
        .filter(ScanResult.template_id == template_id)
        .order_by(ScanResult.created_at.asc(), ScanResult.id.asc())
        .all()
    )

    return GradebookService.build(roster, scans)


@router.get("/template/{template_id}/item-analysis")
def get_item_analysis(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    template = (
        db.query(AnswerSheetTemplate)
        .join(
            Classroom,
            AnswerSheetTemplate.classroom_id == Classroom.id,
        )
        .filter(
            AnswerSheetTemplate.id == template_id,
            Classroom.owner_id == current_user.id,
        )
        .first()
    )

    if template is None:
        raise HTTPException(
            status_code=404,
            detail="Template not found.",
    )

    scans = (
        db.query(ScanResult)
        .filter(
            ScanResult.template_id == template_id
        )
        .all()
    )

    return ItemAnalysisService.build(scans)

@router.get("/template/{template_id}/overview")
def get_assessment_overview(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    template = (
        db.query(AnswerSheetTemplate)
        .join(
            Classroom,
            AnswerSheetTemplate.classroom_id == Classroom.id,
        )
        .filter(
            AnswerSheetTemplate.id == template_id,
            Classroom.owner_id == current_user.id,
        )
        .first()
    )

    if template is None:
        raise HTTPException(
            status_code=404,
            detail="Template not found.",
        )

    roster = (
        db.query(Masterlist)
        .filter(
            Masterlist.classroom_id == template.classroom_id
        )
        .all()
    )

    scans = (
        db.query(ScanResult)
        .filter(
            ScanResult.template_id == template_id
        )
        .all()
    )

    return OverviewService.build(
        template,
        roster,
        scans,
    )


@router.post("/template/{template_id}/regrade")
@limiter.limit("200/minute")
def regrade_assessment(
    request: Request,
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    template = (
        db.query(AnswerSheetTemplate)
        .join(
            Classroom,
            AnswerSheetTemplate.classroom_id == Classroom.id,
        )
        .filter(
            AnswerSheetTemplate.id == template_id,
            Classroom.owner_id == current_user.id,
        )
        .first()
    )

    if template is None:
        raise HTTPException(
            status_code=404,
            detail="Template not found.",
        )

    scans = (
        db.query(ScanResult)
        .filter(
            ScanResult.template_id == template_id
        )
        .all()
    )

    updated = 0

    for scan in scans:

        if scan.needs_review:
            continue
        
        if not scan.student_answers_json:
            continue

        grading = GradingService.grade(
            scan.student_answers_json,
            template.answer_key_json,
        )

        scan.score = grading["score"]
        scan.item_results_json = grading["item_results"]

        updated += 1

    db.commit()

    return {
        "message": f"Successfully regraded {updated} assessments using the latest answer key."
    }

@router.delete("/{scan_id}")
def delete_scan(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scan = get_owned_scan(
        scan_id,
        current_user,
        db,
    )
    
    if scan.cloudinary_public_id:
        CloudinaryService.delete_image(
            scan.cloudinary_public_id,
        )
        
    db.delete(scan)
    db.commit()
    return {"status": "success", "message": "Scan deleted permanently."}

@router.put("/{scan_id}/override")
def override_scan_score(
    scan_id: int,
    payload: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scan = get_owned_scan(
        scan_id,
        current_user,
        db,
    )
    
    new_score = payload.get("score")
    if new_score is None:
        raise HTTPException(status_code=400, detail="Missing score in payload")
        
    try:
        new_score_int = int(new_score)
        if new_score_int < 0 or new_score_int > scan.total_items:
            raise ValueError()
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Score must be an integer between 0 and {scan.total_items}")

    scan.score = new_score_int
    db.commit()
    db.refresh(scan)
    
    return {
        "status": "success", 
        "message": f"Score manually updated to {scan.score}/{scan.total_items}"
    }


@router.delete("/{scan_id}/image")
def delete_scan_image_only(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scan = get_owned_scan(scan_id, current_user, db)
    
    if not scan.cloudinary_public_id:
        raise HTTPException(status_code=400, detail="No image file attached to this record.")
        
    CloudinaryService.delete_image(scan.cloudinary_public_id)
    
    scan.original_image_url = None
    scan.cloudinary_public_id = None
    scan.annotations_json = None
    
    db.commit()
    db.refresh(scan)
    return {"status": "success", "message": "Paper image deleted. Grade records preserved."}

@router.delete("/template/{template_id}/all")
def clear_all_assessment_records(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    template = (
        db.query(AnswerSheetTemplate)
        .join(Classroom, AnswerSheetTemplate.classroom_id == Classroom.id)
        .filter(AnswerSheetTemplate.id == template_id, Classroom.owner_id == current_user.id)
        .first()
    )
    if not template:
        raise HTTPException(status_code=404, detail="Assessment container not found.")

    scans = db.query(ScanResult).filter(ScanResult.template_id == template_id).all()
    
    deleted_images_count = 0
    for scan in scans:
        if scan.cloudinary_public_id:
            try:
                CloudinaryService.delete_image(scan.cloudinary_public_id)
                deleted_images_count += 1
            except Exception as e:
                print(f"Skipped Cloudinary delete for {scan.cloudinary_public_id}: {e}")
            
        db.delete(scan)
        
    db.commit()
    return {
        "status": "success",
        "message": f"Wiped assessment clean. Purged {len(scans)} grade records and {deleted_images_count} cloud images."
    }