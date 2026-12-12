from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import ASSETS_DIR, FRONTEND_DIST_DIR
from app.core.exceptions import DomainError
from app.db.database import create_connection, init_schema
from app.db.seed import seed_database
from app.routers import actors, auth, directors, genres, movies, reviews, watchlist


def initialize_database() -> None:
    conn = create_connection()
    try:
        init_schema(conn)
        seed_database(conn)
    finally:
        conn.close()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    initialize_database()
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title="Cinema Noir API",
        description="Python FastAPI backend for Cinema Noir movie catalog, reviews, and watchlists.",
        version="2.0.0",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(DomainError)
    async def domain_error_handler(_request: Request, exc: DomainError):
        return JSONResponse(status_code=exc.status_code, content={"message": exc.message})

    # Register API routers
    app.include_router(auth.router)
    app.include_router(movies.router)
    app.include_router(actors.router)
    app.include_router(directors.router)
    app.include_router(genres.router)
    app.include_router(reviews.router)
    app.include_router(watchlist.router)

    @app.get("/api/health")
    def health_check():
        return {"status": "ok", "service": "cinema-noir-python"}

    # Mount local poster & actor image assets
    if ASSETS_DIR.exists():
        app.mount("/assets", StaticFiles(directory=str(ASSETS_DIR)), name="assets")

    # Mount Vite frontend build assets & SPA fallback if built
    if FRONTEND_DIST_DIR.exists():
        vite_assets = FRONTEND_DIST_DIR / "assets"
        if vite_assets.exists():
            app.mount("/app-assets", StaticFiles(directory=str(vite_assets)), name="app-assets")

        @app.get("/{full_path:path}")
        async def serve_spa(full_path: str):
            if full_path.startswith("api/") or full_path.startswith("assets/"):
                return JSONResponse(status_code=404, content={"message": "Not found"})
            candidate = FRONTEND_DIST_DIR / full_path
            if full_path and candidate.is_file():
                return FileResponse(str(candidate))
            index_file = FRONTEND_DIST_DIR / "index.html"
            if index_file.is_file():
                return FileResponse(str(index_file))
            return JSONResponse(status_code=404, content={"message": "Frontend not built"})

    return app


app = create_app()
