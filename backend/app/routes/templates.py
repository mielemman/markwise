import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.services.cloudinary_service import CloudinaryService
from app.services.grading_service import GradingService
from app.security.dependencies import get_current_user


from app.database import get_db
from app.models.schema import (
    User,
    Classroom,
    AnswerSheetTemplate,
    ScanResult,
)
from app.models.schemas import (
    TemplateCreate,
    TemplateResponse,
    AnswerKeyUpdate,
    CHOICE_LABELS,
)

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/templates",
    tags=["Templates"]
)

def get_owned_template(
    template_id: int,
    current_user: User,
    db: Session,
) -> AnswerSheetTemplate:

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

    return template

@router.get("/", response_model=List[TemplateResponse])
def get_templates(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    templates = (
        db.query(AnswerSheetTemplate)
        .join(
            Classroom,
            AnswerSheetTemplate.classroom_id == Classroom.id,
        )
        .filter(
            AnswerSheetTemplate.is_active == True,
            Classroom.owner_id == current_user.id,
        )
        .all()
    )

    for template in templates:
        template.answer_key = (
            template.answer_key_json
            if template.answer_key_json
            else []
        )

    return templates


@router.post("/", response_model=TemplateResponse)
def create_template(
    template: TemplateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    classroom = (
        db.query(Classroom)
        .filter(
            Classroom.id == template.classroom_id,
            Classroom.owner_id == current_user.id,
        )
        .first()
    )

    if not classroom:
        raise HTTPException(
            status_code=404,
            detail="Classroom not found.",
        )
    
    db_template = AnswerSheetTemplate(
        classroom_id=template.classroom_id,
        name=template.name,
        exam_type=template.examType,
        num_items=template.numItems,
        num_choices=template.numChoices,
        layout_data=template.layout_data,
        answer_key_json=[],
    )

    db.add(db_template)
    db.commit()
    db.refresh(db_template)

    db_template.answer_key = []
    return db_template


@router.put("/{template_id}", response_model=TemplateResponse)
def update_template(
    template_id: int,
    template_data: TemplateCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    template = get_owned_template(template_id, current_user, db)

    shape_changed = (
        template_data.numItems != template.num_items
        or template_data.numChoices != template.num_choices
    )
    if shape_changed:
        has_scans = (
            db.query(ScanResult.id)
            .filter(ScanResult.template_id == template_id)
            .first()
            is not None
        )
        if has_scans:
            raise HTTPException(
                status_code=409,
                detail=(
                    "Papers are already graded for this assessment, so its "
                    "number of items and choices can't change. Create a new "
                    "assessment instead."
                ),
            )

    template.name = template_data.name
    template.exam_type = template_data.examType
    template.num_items = template_data.numItems
    template.num_choices = template_data.numChoices
    
    if template_data.layout_data is not None:
        template.layout_data = template_data.layout_data

    db.commit()
    db.refresh(template)

    template.answer_key = (
        template.answer_key_json if template.answer_key_json else []
    )
    return template


@router.put("/{template_id}/answer_key")
def update_answer_key(
    template_id: int,
    key_data: AnswerKeyUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    template = get_owned_template(
        template_id,
        current_user,
        db,
    )

    allowed = set(CHOICE_LABELS[: template.num_choices])
    if len(key_data.answer_key) != template.num_items:
        raise HTTPException(
            status_code=400,
            detail=f"The answer key needs exactly {template.num_items} answers.",
        )
    invalid = [
        str(i + 1)
        for i, answer in enumerate(key_data.answer_key)
        if answer not in allowed
    ]
    if invalid:
        raise HTTPException(
            status_code=400,
            detail="Choose a valid answer for item(s): " + ", ".join(invalid[:20]),
        )

    scans = (
        db.query(ScanResult)
        .filter(ScanResult.template_id == template_id)
        .all()
    )

    if scans and not key_data.confirmed:
        return {
            "requires_confirmation": True,
            "scan_count": len(scans),
        }

    template.answer_key_json = key_data.answer_key

    if key_data.regrade:

        for scan in scans:

            grading = GradingService.grade(
                scan.student_answers_json,
                key_data.answer_key,
            )

            scan.score = grading["score"]
            scan.item_results_json = grading["item_results"]

    db.commit()

    return {
        "message": "Answer key saved successfully!"
    }


@router.delete("/{template_id}")
def delete_template(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Permanently delete an assessment, its graded papers and their images."""
    template = get_owned_template(
        template_id,
        current_user,
        db,
    )

    scans = db.query(ScanResult).filter(ScanResult.template_id == template_id).all()

    images_deleted = 0
    images_failed = 0
    for scan in scans:
        if scan.cloudinary_public_id:
            try:
                CloudinaryService.delete_image(scan.cloudinary_public_id)
                images_deleted += 1
            except Exception:
                images_failed += 1
                logger.exception(
                    "Could not delete image %s while deleting template %s",
                    scan.cloudinary_public_id,
                    template_id,
                )
        db.delete(scan)

    db.delete(template)
    db.commit()

    return {
        "message": "Assessment deleted.",
        "papers_deleted": len(scans),
        "images_deleted": images_deleted,
        "images_failed": images_failed,
    }

@router.get("/{template_id}/summary")
def get_assessment_summary(
    template_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    template = get_owned_template(
        template_id,
        current_user,
        db,
    )

    scans = (
        db.query(ScanResult)
        .filter(ScanResult.template_id == template_id)
        .all()
    )

    if not scans:
        return {
            "assessment": template.name,
            "average": 0,
            "highest": 0,
            "lowest": 0,
            "total_scans": 0,
        }

    scores = [scan.score for scan in scans]

    return {
        "assessment": template.name,
        "average": round(sum(scores) / len(scores), 2),
        "highest": max(scores),
        "lowest": min(scores),
        "total_scans": len(scans),
    }