from fastapi import APIRouter, Cookie, Depends, HTTPException, Request, Response
from sqlalchemy.orm import Session

from app.auth.schemas import (
    ChangePasswordRequest,
    ChangePasswordResponse,
    DeleteAccountRequest,
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from app.auth.service import AccountDeactivatedError, AuthService
from app.config import settings
from app.database import get_db
from app.models.schema import User
from app.security.dependencies import get_current_user, user_for_token
from app.security.limiter import limiter

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)

REFRESH_COOKIE = "refresh_token"


def _set_refresh_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=REFRESH_COOKIE,
        value=token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        path="/",
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60,
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=REFRESH_COOKIE,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        path="/",
    )


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=201,
)
@limiter.limit("5/minute")
def register(
    request: Request,
    data: RegisterRequest,
    db: Session = Depends(get_db),
):
    try:
        return AuthService.register(db, data)

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e),
        )


@router.post(
    "/login",
    response_model=TokenResponse,
)
@limiter.limit("5/minute")
def login(
    request: Request,
    data: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
):
    try:
        result = AuthService.login(
            db,
            data.email,
            data.password,
        )
    except AccountDeactivatedError as e:
        raise HTTPException(status_code=403, detail=str(e))
    except ValueError as e:
        raise HTTPException(
            status_code=401,
            detail=str(e),
        )

    _set_refresh_cookie(response, result["refresh_token"])

    return {
        "access_token": result["access_token"],
        "token_type": "bearer",
    }


@router.get(
    "/me",
    response_model=UserResponse,
)
def me(
    current_user: User = Depends(get_current_user),
):
    return current_user


@router.post(
    "/refresh",
    response_model=TokenResponse,
)
def refresh(
    refresh_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
):
    if refresh_token is None:
        raise HTTPException(
            status_code=401,
            detail="Missing refresh token.",
        )

    # Rejects expired, revoked (old token_version) and deactivated sessions.
    user = user_for_token(db, refresh_token, "refresh")

    return {
        "access_token": AuthService.refresh(user),
        "token_type": "bearer",
    }


@router.post("/logout")
def logout(
    response: Response,
    refresh_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
):
    """Clear the cookie and revoke the user's sessions.

    Revoking bumps token_version, which signs the user out on every device.
    A missing or already-invalid cookie still logs out cleanly.
    """
    if refresh_token:
        try:
            user = user_for_token(db, refresh_token, "refresh")
            AuthService.revoke_sessions(db, user)
        except HTTPException:
            pass

    _clear_refresh_cookie(response)

    return {
        "message": "Logged out successfully."
    }


@router.put("/change-password", response_model=ChangePasswordResponse)
def change_password(
    data: ChangePasswordRequest,
    response: Response,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        result = AuthService.change_password(
            db,
            current_user,
            data.current_password,
            data.new_password,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e),
        )

    _set_refresh_cookie(response, result["refresh_token"])

    return {
        "message": result["message"],
        "access_token": result["access_token"],
        "token_type": "bearer",
    }


@router.delete("/account")
@limiter.limit("5/minute")
def delete_account(
    request: Request,
    data: DeleteAccountRequest,
    response: Response,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Permanently delete the signed-in account and all of its data."""
    try:
        result = AuthService.delete_account(db, current_user, data.password)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    _clear_refresh_cookie(response)
    return result
