import os
from pathlib import Path
from dotenv import load_dotenv

base_dir = Path(__file__).resolve().parent.parent
load_dotenv(dotenv_path=base_dir / ".env")

class Settings:
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "sqlite:///./markwise.db"
    )

    SECRET_KEY: str = os.getenv(
        "SECRET_KEY",
        "change-this-in-production"
    )

    ALGORITHM: str = "HS256"

    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15

    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    CLOUDINARY_URL: str = os.getenv(
        "CLOUDINARY_URL",
        ""
    )

    BACKEND_CORS_ORIGINS: list[str] = [
    origin.strip()
    for origin in os.getenv(
        "BACKEND_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
]
    COOKIE_SECURE: bool = (
    os.getenv("COOKIE_SECURE", "false").lower() == "true"
    )

    COOKIE_SAMESITE: str = os.getenv(
        "COOKIE_SAMESITE",
        "lax",
    )
    
    # Production Storage Quotas Configuration
    STORAGE_SCAN_IMAGE_LIMIT: int = int(os.getenv("STORAGE_SCAN_IMAGE_LIMIT", "250"))
    STORAGE_GRADE_RECORD_LIMIT: int = int(os.getenv("STORAGE_GRADE_RECORD_LIMIT", "1000"))

    # Largest scan photo accepted by POST /api/scans/ (bytes). Default 10 MB.
    MAX_UPLOAD_BYTES: int = int(os.getenv("MAX_UPLOAD_BYTES", str(10 * 1024 * 1024)))

settings = Settings()