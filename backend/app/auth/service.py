import logging
from datetime import datetime

from sqlalchemy.orm import Session

from app.models.schema import (
    AnswerSheetTemplate,
    Classroom,
    ScanResult,
    User,
)
from app.security.jwt import create_token
from app.security.password import hash_password, verify_password
from app.services.cloudinary_service import CloudinaryService

logger = logging.getLogger(__name__)

ALLOWED_PUBLIC_DOMAINS = {"gmail.com", "yahoo.com", "outlook.com", "hotmail.com"}


class AccountDeactivatedError(Exception):
    """Correct credentials, but the account was deactivated by an admin."""


def _issue_tokens(user: User) -> dict:
    version = user.token_version or 0
    return {
        "access_token": create_token(user.id, user.email, "access", version),
        "refresh_token": create_token(user.id, user.email, "refresh", version),
    }


class AuthService:

    @staticmethod
    def register(db: Session, data):
        normalized_email = data.email.strip().lower()

        domain = normalized_email.split("@")[-1]
        is_academic = domain.endswith(".edu") or domain.endswith(".edu.ph")
        is_public = domain in ALLOWED_PUBLIC_DOMAINS

        if not (is_academic or is_public):
            raise ValueError("Registration is restricted to official university emails or verified providers (Gmail, Yahoo, Outlook).")

        existing_user = db.query(User).filter(User.email == normalized_email).first()
        if existing_user:
            raise ValueError("Email already registered.")

        user = User(
            email=normalized_email,
            password_hash=hash_password(data.password),
            full_name=data.full_name,
            school_name=data.school_name or None,
            department=data.department or None,
            is_verified=True,
            role="professor",
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        return user

    @staticmethod
    def login(db: Session, email: str, password: str):
        normalized_email = email.strip().lower()
        user = db.query(User).filter(User.email == normalized_email).first()

        if not user or not verify_password(password, user.password_hash):
            raise ValueError("Invalid email or password.")

        if not user.is_active:
            raise AccountDeactivatedError(
                "This account is deactivated. Contact your administrator."
            )

        user.last_login_at = datetime.utcnow()
        db.commit()

        return {"user": user, **_issue_tokens(user)}

    @staticmethod
    def refresh(user: User) -> str:
        """New access token for a user whose refresh token was validated."""
        return create_token(user.id, user.email, "access", user.token_version or 0)

    @staticmethod
    def revoke_sessions(db: Session, user: User) -> None:
        """Invalidate every access and refresh token issued so far."""
        user.token_version = (user.token_version or 0) + 1
        db.commit()

    @staticmethod
    def change_password(
        db: Session,
        user: User,
        current_password: str,
        new_password: str,
    ):
        if not verify_password(current_password, user.password_hash):
            raise ValueError("Current password is incorrect.")

        if verify_password(new_password, user.password_hash):
            raise ValueError(
                "New password must be different from your current password."
            )

        # A password change signs out every other session; this session
        # gets fresh tokens so the user stays signed in here.
        user.password_hash = hash_password(new_password)
        user.token_version = (user.token_version or 0) + 1
        db.commit()

        return {
            "message": "Password updated successfully.",
            **_issue_tokens(user),
        }

    @staticmethod
    def delete_account(db: Session, user: User, password: str) -> dict:
        """Permanently delete a user, their data and their scan images.

        Covers archived assessments too. Images are removed from Cloudinary
        first; one that cannot be removed is logged and the deletion goes on,
        so a storage outage cannot keep personal data in the database.
        """
        if not verify_password(password, user.password_hash):
            raise ValueError("Password is incorrect.")

        public_ids = [
            row.cloudinary_public_id
            for row in (
                db.query(ScanResult.cloudinary_public_id)
                .join(AnswerSheetTemplate, ScanResult.template_id == AnswerSheetTemplate.id)
                .join(Classroom, AnswerSheetTemplate.classroom_id == Classroom.id)
                .filter(
                    Classroom.owner_id == user.id,
                    ScanResult.cloudinary_public_id.isnot(None),
                )
                .all()
            )
        ]

        deleted = 0
        for public_id in public_ids:
            try:
                CloudinaryService.delete_image(public_id)
                deleted += 1
            except Exception:
                logger.exception("Could not delete Cloudinary image %s", public_id)

        db.delete(user)
        db.commit()

        return {
            "message": "Your account and all of its data were deleted.",
            "images_deleted": deleted,
            "images_failed": len(public_ids) - deleted,
        }
