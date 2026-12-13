# 🎞️ FrameVault

A full-stack **Film Archive, Reviews & Watchlist Platform** built with a **Python FastAPI** layered backend, normalized **MySQL** relational database (via `PyMySQL` + `cryptography`, with automatic **SQLite** fallback for zero-config local/test runs; 10-table 3NF schema), and a modern **React + Vite + Tailwind CSS** editorial gallery frontend.

## Architecture

```text
FrameVault/
├── api/
│   └── index.py            # Vercel Python Serverless entrypoint
├── assets/
│   ├── posters/            # 97 film poster images
│   └── actors/             # 101 actor portrait images
├── backend/
│   ├── app/
│   │   ├── core/           # Config, PBKDF2 password hashing, JWT auth, domain exceptions
│   │   ├── db/             # MySQL & SQLite 3NF DDL schema & auto-seed (97 movies, 101 actors, 49 directors, 17 genres)
│   │   ├── models/         # Domain dataclasses
│   │   ├── schemas/        # Pydantic v2 DTOs
│   │   ├── repositories/   # Parameterized SQL DAO layer
│   │   ├── services/       # Business rules & duplicate/ownership validation
│   │   ├── routers/        # FastAPI REST endpoints
│   │   └── main.py         # App entrypoint, CORS, /assets & React SPA serving
│   ├── tests/
│   │   └── test_api.py     # Pytest end-to-end API & static asset test suite
│   └── requirements.txt
├── frontend/               # React 19 + Vite + Tailwind CSS SPA
│   ├── src/
│   │   ├── components/     # Navbar, MovieCard, FilmographyDrawer
│   │   ├── context/        # AuthContext + ThemeContext (JWT session, Watchlist & Light/Dark sync)
│   │   ├── pages/          # BrowsePage, MovieDetailsPage, DirectoryPage, WatchlistPage, AuthPage
│   │   └── services/       # Centralized API client
│   └── package.json
├── scripts/
│   └── copy-assets.js      # Copies posters & actors into frontend/dist/assets on build
├── requirements.txt        # Root runtime dependencies for Vercel Python
└── vercel.json             # Full-stack Vercel routing & build config
```

## Running the Project Locally

### 1. Start the Python Backend (Serves API + Built Frontend + Assets)
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
```
Open `http://localhost:8000` (or `http://localhost:8000/docs` for interactive Swagger API documentation).

### 2. Frontend Development Mode (Optional Hot Reload)
```bash
cd frontend
npm install
npm run dev
```

### 3. Run Backend Tests
```bash
cd backend
pytest -v
```

## Deploy on Vercel

This repository is pre-configured for one-click deployment on **Vercel** via `vercel.json`, `api/index.py`, and root `requirements.txt`:

1. Import `vishalworks97/FrameVault-1.0` in the Vercel Dashboard.
2. Keep the Root Directory as `./` (Vercel auto-detects `vercel.json`).
3. Add **Environment Variables** in Vercel (`Settings → Environment Variables`) for persistent **Cloud MySQL** (e.g. TiDB Cloud Serverless, Aiven for MySQL, or Railway):
   - `MYSQL_URL` or `DATABASE_URL` = `mysql://user:password@host:port/dbname`
   - `FRAMEVAULT_SECRET` = a strong random JWT signing secret
4. Click **Deploy**:
   - Vercel builds the React + Vite frontend into `frontend/dist` and runs `scripts/copy-assets.js` to bundle `assets/posters` and `assets/actors` for fast CDN serving.
   - Vercel deploys the FastAPI backend as a Python Serverless Function at `api/index.py` serving `/api/*` and `/docs`, connecting to your Cloud MySQL database (or `/tmp/framevault.db` if no MySQL URL is set).
