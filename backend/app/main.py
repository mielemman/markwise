from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import templates, roster, scans
from app.routes import classrooms
from app.auth.router import router as auth_router
from app.routes import storage
from app.routes import admin
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from app.security.limiter import limiter
from app.config import settings

app = FastAPI(title="Markwise API")

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(templates.router, prefix="/api")
app.include_router(roster.router, prefix="/api")
app.include_router(scans.router)
app.include_router(classrooms.router)
app.include_router(auth_router, prefix="/api")
app.include_router(storage.router, prefix="/api")
app.include_router(admin.router)


@app.middleware("http")
async def security_headers(request, call_next):
    """Basic hardening headers on every API response."""
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    return response


@app.get("/")
def read_root():
    return {
        "status": "online",
        "message": "Markwise API is running!"
    }