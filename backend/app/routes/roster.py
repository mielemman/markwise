from fastapi import APIRouter, Body, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Annotated, List
from pydantic import BaseModel
from app.database import get_db
from app.models.schema import (
    User,
    Classroom,
    Masterlist,
)
from app.models.schemas import Name255, StudentIdText
from app.security.dependencies import get_current_user
from app.services.student_matching_service import normalize_student_id

router = APIRouter(prefix="/roster", tags=["Roster"])

def get_owned_classroom(
    classroom_id: int,
    current_user: User,
    db: Session,
) -> Classroom:

    classroom = (
        db.query(Classroom)
        .filter(
            Classroom.id == classroom_id,
            Classroom.owner_id == current_user.id,
        )
        .first()
    )

    if classroom is None:
        raise HTTPException(
            status_code=404,
            detail="Classroom not found.",
        )

    return classroom

def get_owned_student(
    student_id: int,
    current_user: User,
    db: Session,
) -> Masterlist:

    student = (
        db.query(Masterlist)
        .join(
            Classroom,
            Masterlist.classroom_id == Classroom.id,
        )
        .filter(
            Masterlist.id == student_id,
            Classroom.owner_id == current_user.id,
        )
        .first()
    )

    if student is None:
        raise HTTPException(
            status_code=404,
            detail="Student not found.",
        )

    return student

class StudentCreate(BaseModel):
    student_name: Name255
    student_id: StudentIdText = ""


MAX_BULK_STUDENTS = 1000


def _existing_ids(db: Session, classroom_id: int, exclude_id: int | None = None) -> set:
    """Normalized student IDs already in a classroom (blank IDs skipped)."""
    query = db.query(Masterlist).filter(Masterlist.classroom_id == classroom_id)
    if exclude_id is not None:
        query = query.filter(Masterlist.id != exclude_id)
    return {
        normalize_student_id(s.student_id)
        for s in query.all()
        if normalize_student_id(s.student_id)
    }


def _reject_duplicate(db: Session, classroom_id: int, student_id: str, exclude_id: int | None = None):
    key = normalize_student_id(student_id)
    if key and key in _existing_ids(db, classroom_id, exclude_id):
        raise HTTPException(
            status_code=409,
            detail=f"A student with ID {student_id} is already in this class.",
        )

# ROSTER MANAGEMENT 
@router.get("/class/{classroom_id}")
def get_roster(
    classroom_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    get_owned_classroom(
        classroom_id,
        current_user,
        db,
    )
    students = db.query(Masterlist).filter(Masterlist.classroom_id == classroom_id).all()
    return [{"id": s.id, "name": s.student_name, "student_id": s.student_id} for s in students]

@router.post("/class/{classroom_id}")
def add_student(classroom_id: int, student: StudentCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user),):
    """Adds a single student to a classroom's masterlist."""
    # Verify the classroom exists
    get_owned_classroom(
        classroom_id,
        current_user,
        db,
    )

    _reject_duplicate(db, classroom_id, student.student_id)

    new_student = Masterlist(
        classroom_id=classroom_id,
        student_name=student.student_name,
        student_id=student.student_id,
    )
    db.add(new_student)
    db.commit()
    db.refresh(new_student)
    
    return {"id": new_student.id, "message": "Student added successfully!"}

@router.post("/bulk/class/{classroom_id}")
def add_bulk_students(classroom_id: int, students: Annotated[List[StudentCreate], Body(max_length=MAX_BULK_STUDENTS)], db: Session = Depends(get_db), current_user: User = Depends(get_current_user),):
    """Quickly injects a large list of students into a classroom."""
    
    get_owned_classroom(
        classroom_id,
        current_user,
        db,
    )

    # Skip IDs already in the class and repeats inside the upload itself.
    # Students without an ID are always added.
    seen = _existing_ids(db, classroom_id)
    new_records = []
    skipped = 0
    for student in students:
        key = normalize_student_id(student.student_id)
        if key and key in seen:
            skipped += 1
            continue
        if key:
            seen.add(key)
        new_records.append(
            Masterlist(
                classroom_id=classroom_id,
                student_name=student.student_name,
                student_id=student.student_id,
            )
        )

    db.add_all(new_records)
    db.commit()

    return {
        "message": f"Successfully added {len(new_records)} students!",
        "added": len(new_records),
        "skipped_duplicates": skipped,
    }

@router.delete("/class/{classroom_id}")
def clear_roster(
    classroom_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Deletes every student in a classroom roster."""

    get_owned_classroom(
        classroom_id,
        current_user,
        db,
    )

    (
        db.query(Masterlist)
        .filter(Masterlist.classroom_id == classroom_id)
        .delete(synchronize_session=False)
    )

    db.commit()

    return {
        "message": "Roster cleared successfully."
    }

@router.delete("/student/{student_id}")
def delete_student(student_id: int, db: Session = Depends(get_db),current_user: User = Depends(get_current_user),):
    """Removes a student from the database."""
    student = get_owned_student(
        student_id,
        current_user,
        db,
    )
    
    db.delete(student)
    db.commit()
    return {"message": "Student removed successfully"}

@router.put("/student/{student_id}")
def update_student(student_id: int, student_data: StudentCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user),):
    """Updates a student's name or roster number."""
    student = get_owned_student(
        student_id,
        current_user,
        db,
    )
    
    _reject_duplicate(db, student.classroom_id, student_data.student_id, exclude_id=student.id)

    student.student_name = student_data.student_name
    student.student_id = student_data.student_id
    
    db.commit()
    return {"message": "Student updated successfully"}
