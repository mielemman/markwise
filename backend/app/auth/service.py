from sqlalchemy.orm import Session

from app.models.schema import User
from app.security.password import hash_password, verify_password
from app.security.jwt import create_token


class AuthService:

    @staticmethod
    def register(db: Session, data):
        normalized_email = data.email.strip().lower()
        
        domain = normalized_email.split("@")[-1]
        allowed_public_domains = {"gmail.com", "yahoo.com", "outlook.com", "hotmail.com"}
        
        is_academic = domain.endswith(".edu") or domain.endswith(".edu.ph")
        is_public = domain in allowed_public_domains

        if not (is_academic or is_public):
            raise ValueError("Registration is restricted to official university emails or verified providers (Gmail, Yahoo, Outlook).")

        if len(data.password) < 8:
            raise ValueError("Password must be at least 8 characters long.")

        existing_user = db.query(User).filter(User.email == normalized_email).first()
        if existing_user:
            raise ValueError("Email already registered.")

        user = User(
            email=normalized_email,
            password_hash=hash_password(data.password),
            full_name=data.full_name,
            school_name=data.school_name,
            department=data.department,
            is_verified=True,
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

        access_token = create_token(user.id, user.email, "access")
        refresh_token = create_token(user.id, user.email, "refresh")

        return {
            "user": user,
            "access_token": access_token,
            "refresh_token": refresh_token,
        }
    
    @staticmethod
    def refresh(refresh_token: str):
        from app.security.jwt import decode_token, create_token

        payload = decode_token(refresh_token)

        if payload.get("type") != "refresh":
            raise ValueError("Invalid refresh token.")

        access_token = create_token(
            user_id=int(payload["sub"]),
            email=payload["email"],
            token_type="access",
        )

        return access_token

    @staticmethod
    def change_password(
        db: Session,
        user: User,
        current_password: str,
        new_password: str,
    ):
        if not verify_password(current_password, user.password_hash):
            raise ValueError("Current password is incorrect.")

        if len(new_password) < 8:
            raise ValueError("Password must be at least 8 characters long.")

        if verify_password(new_password, user.password_hash):
            raise ValueError(
                "New password must be different from your current password."
            )

        user.password_hash = hash_password(new_password)
        db.commit()

        return {
            "message": "Password updated successfully."
        }