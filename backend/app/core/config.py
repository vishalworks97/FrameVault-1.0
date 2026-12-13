import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]  # FrameVault/backend
PROJECT_ROOT = BASE_DIR.parent                  # FrameVault
ASSETS_DIR = PROJECT_ROOT / "assets"
FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"

IS_VERCEL = bool(os.getenv("VERCEL") or os.getenv("VERCEL_ENV"))
DEFAULT_DB_PATH = Path(
    os.getenv(
        "FRAMEVAULT_DB_PATH",
        "/tmp/framevault.db" if IS_VERCEL else str(BASE_DIR / "framevault.db"),
    )
)

JWT_SECRET = os.getenv("FRAMEVAULT_SECRET", "framevault-dev-secret-key-change-in-prod")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 72
