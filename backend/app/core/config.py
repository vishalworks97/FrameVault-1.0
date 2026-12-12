import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]  # Cinema-Noir/backend
PROJECT_ROOT = BASE_DIR.parent                  # Cinema-Noir
ASSETS_DIR = PROJECT_ROOT / "assets"
FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"

IS_VERCEL = bool(os.getenv("VERCEL") or os.getenv("VERCEL_ENV"))
DEFAULT_DB_PATH = Path(
    os.getenv(
        "CINEMA_NOIR_DB_PATH",
        "/tmp/cinema_noir.db" if IS_VERCEL else str(BASE_DIR / "cinema_noir.db"),
    )
)

JWT_SECRET = os.getenv("CINEMA_NOIR_SECRET", "cinema-noir-dev-secret-key-change-in-prod")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 72
