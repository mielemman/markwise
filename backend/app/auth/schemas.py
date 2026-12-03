from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, EmailStr, StringConstraints

from app.models.schemas import Name255

# Argon2 handles any length; the upper bound only stops oversized payloads.
Password = Annotated[str, StringConstraints(min_length=8, max_length=128)]
OptionalName = Annotated[str, StringConstraints(strip_whitespace=True, max_length=255)]


class RegisterRequest(BaseModel):
    email: EmailStr
    password: Password
    full_name: Name255
    school_name: OptionalName | None = None
    department: OptionalName | None = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: Annotated[str, StringConstraints(max_length=128)]


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    school_name: str | None = None
    department: str | None = None
    is_verified: bool
    role: str = "professor"
    is_active: bool = True
    created_at: datetime | None = None

    class Config:
        from_attributes = True


class ChangePasswordRequest(BaseModel):
    current_password: Annotated[str, StringConstraints(max_length=128)]
    new_password: Password


class ChangePasswordResponse(BaseModel):
    message: str
    access_token: str
    token_type: str = "bearer"


class DeleteAccountRequest(BaseModel):
    password: Annotated[str, StringConstraints(max_length=128)]
