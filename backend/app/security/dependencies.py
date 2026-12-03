from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.schema import User
from app.security.jwt import decode_token

security = HTTPBearer()

INVALID_CREDENTIALS = "Invalid authentication credentials."


def user_for_token(db: Session, token: str, expected_type: str) -> User:
    """Return the active user a token belongs to, or raise 401.

    Checks the signature and expiry, the token type, that the user still
    exists and is active, and that the token was issued for the user's
    current token_version (so revoked sessions are rejected).
    """
    try:
        payload = decode_token(token)
        user_id = int(payload["sub"])
    except (ValueError, KeyError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=INVALID_CREDENTIALS,
        )

    if payload.get("type") != expected_type:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type.",
        )

    user = db.query(User).filter(User.id == user_id).first()

    if user is None or payload.get("ver", 0) != (user.token_version or 0):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session has ended. Sign in again.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="This account is deactivated.",
        )

    return user


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    return user_for_token(db, credentials.credentials, "access")


def require_admin(
    current_user: User = Depends(get_current_user),
) -> User:
    """Allow the request only for users with the admin role (403 otherwise)."""
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator access is required.",
        )
    return current_user
