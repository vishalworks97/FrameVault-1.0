import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]  # Cinema-Noir/backend
PROJECT_ROOT = BASE_DIR.parent                  # Cinema-Noir
ASSETS_DIR = PROJECT_ROOT / "assets"
FRONTEND_DIST_DIR = PROJECT_ROOT / "frontend" / "dist"

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite:///{(BASE_DIR / 'cinema_noir.db').as_posix()}"
)

JWT_SECRET = os.getenv("CINEMA_NOIR_SECRET", "cinema-noir-dev-secret-key-change-in-prod")
JWT_ALGORITHM = "HS256"
JWT_EXPIRY_HOURS = 72
