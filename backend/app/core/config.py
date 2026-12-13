import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]  # FrameVault/backend
PROJECT_ROOT = BASE_DIR.parent                  # FrameVault
ASSETS_DIR = PROJECT_ROOT / "assets"
FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"

IS_VERCEL = bool(os.getenv("VERCEL") or os.getenv("VERCEL_ENV"))

# Supports Neon / Supabase / Vercel Postgres env vars automatically
DATABASE_URL = (
    os.getenv("DATABASE_URL")
    or os.getenv("POSTGRES_URL")
    or os.getenv("POSTGRES_URL_NON_POOLING")
    or ""
).strip()

DEFAULT_DB_PATH = Path(
    os.getenv(
        "FRAMEVAULT_DB_PATH",
        "/tmp/framevault.db" if IS_VERCEL else str(BASE_DIR / "framevault.db"),
    )
)

JWT_SECRET = os.getenv("FRAMEVAULT_SECRET", "framevault-dev-secret-key-change-in-prod")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 72

ALLOWED_ORIGINS = [
    o.strip()
    for o in os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:8000,http://127.0.0.1:8000,http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if o.strip()
]
ALLOWED_ORIGIN_REGEX = os.getenv("ALLOWED_ORIGIN_REGEX", r"^https://.*\.vercel\.app$")
AUTH_RATE_LIMIT_MAX = int(os.getenv("AUTH_RATE_LIMIT_MAX", "20"))
AUTH_RATE_LIMIT_WINDOW_SEC = int(os.getenv("AUTH_RATE_LIMIT_WINDOW_SEC", "60"))
