"""Administrator endpoints: account management and system-wide counts.

Admins see account details and usage counts only. They cannot open other
users' classrooms, rosters, papers or grades (data minimization under the
Data Privacy Act of 2012); those routes all filter by owner_id.
"""
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.schema import AnswerSheetTemplate, Classroom, Masterlist, ScanResult, User
from app.security.dependencies import require_admin

router = APIRouter(prefix="/api/admin", tags=["Administration"])


class AdminUserUpdate(BaseModel):
    is_active: bool | None = None
    role: Literal["professor", "admin"] | None = None


class AdminUserRow(BaseModel):
    id: int
    email: str
    full_name: str
    school_name: str | None
    department: str | None
    role: str
    is_active: bool
    created_at: datetime | None
    last_login_at: datetime | None
    classroom_count: int
    scan_count: int
    image_count: int


def _count_by_owner(db: Session, column) -> dict:
    """{owner_id: count} for scan rows, optionally only those with images."""
    query = (
        db.query(Classroom.owner_id, func.count(ScanResult.id))
        .join(AnswerSheetTemplate, AnswerSheetTemplate.classroom_id == Classroom.id)
        .join(ScanResult, ScanResult.template_id == AnswerSheetTemplate.id)
    )
    if column is not None:
        query = query.filter(column.isnot(None))
    return dict(query.group_by(Classroom.owner_id).all())


def _rows(db: Session, users) -> list[dict]:
    classrooms = dict(
        db.query(Classroom.owner_id, func.count(Classroom.id))
        .group_by(Classroom.owner_id)
        .all()
    )
    scans = _count_by_owner(db, None)
    images = _count_by_owner(db, ScanResult.cloudinary_public_id)
    return [
        {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "school_name": u.school_name,
            "department": u.department,
            "role": u.role,
            "is_active": u.is_active,
            "created_at": u.created_at,
            "last_login_at": u.last_login_at,
            "classroom_count": classrooms.get(u.id, 0),
            "scan_count": scans.get(u.id, 0),
            "image_count": images.get(u.id, 0),
        }
        for u in users
    ]


@router.get("/stats")
def system_stats(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    return {
        "users": db.query(User).count(),
        "active_users": db.query(User).filter(User.is_active.is_(True)).count(),
        "admins": db.query(User).filter(User.role == "admin").count(),
        "classrooms": db.query(Classroom).count(),
        "students": db.query(Masterlist).count(),
        "assessments": db.query(AnswerSheetTemplate)
        .filter(AnswerSheetTemplate.is_active.is_(True))
        .count(),
        "scans": db.query(ScanResult).count(),
        "images": db.query(ScanResult)
        .filter(ScanResult.cloudinary_public_id.isnot(None))
        .count(),
    }


@router.get("/users", response_model=list[AdminUserRow])
def list_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    users = db.query(User).order_by(User.created_at.desc(), User.id.desc()).all()
    return _rows(db, users)


@router.patch("/users/{user_id}", response_model=AdminUserRow)
def update_user(
    user_id: int,
    data: AdminUserUpdate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    """Activate/deactivate an account or change its role.

    Admins can't change their own account here, so the system always keeps
    at least one active admin. Deactivating revokes the user's sessions.
    """
    if user_id == admin.id:
        raise HTTPException(
            status_code=400,
            detail="You can't change your own account here.",
        )

    user = db.query(User).filter(User.id == user_id).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")

    if data.is_active is not None and data.is_active != user.is_active:
        user.is_active = data.is_active
        if not data.is_active:
            user.token_version = (user.token_version or 0) + 1

    if data.role is not None and data.role != user.role:
        user.role = data.role
        # A demoted admin's open sessions must not keep admin access.
        user.token_version = (user.token_version or 0) + 1

    db.commit()
    db.refresh(user)
    return _rows(db, [user])[0]
