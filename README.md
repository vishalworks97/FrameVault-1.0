# 🎬 Cinema Noir (Python + React Edition)

A full-stack **Movie Catalog, Reviews & Watchlist Platform** completely rebuilt with a **Python FastAPI** layered backend, normalized **SQLite** relational database (matching the 10-table 3NF ER design), and a modern **React + Vite + Tailwind CSS** Neo-Noir frontend.

## Architecture

```text
Cinema-Noir/
├── assets/
│   ├── posters/            # 97 film poster images
│   └── actors/             # 101 actor portrait images
├── backend/
│   ├── app/
│   │   ├── core/           # Config, PBKDF2 password hashing, JWT auth, domain exceptions
│   │   ├── db/             # SQLite 3NF DDL schema & auto-seed (97 movies, 101 actors, 49 directors, 17 genres)
│   │   ├── models/         # Domain dataclasses
│   │   ├── schemas/        # Pydantic v2 DTOs
│   │   ├── repositories/   # Parameterized SQL DAO layer
│   │   ├── services/       # Business rules & duplicate/ownership validation
│   │   ├── routers/        # FastAPI REST endpoints
│   │   └── main.py         # App entrypoint, CORS, /assets & React SPA serving
│   ├── tests/
│   │   └── test_api.py     # Pytest end-to-end API & asset test suite
│   └── requirements.txt
└── frontend/               # React 19 + Vite + Tailwind CSS SPA
    ├── src/
    │   ├── components/     # Navbar, MovieCard, FilmographyModal
    │   ├── context/        # AuthContext (JWT session + live Watchlist sync)
    │   ├── pages/          # BrowsePage, MovieDetailsPage, DirectoryPage, WatchlistPage, AuthPage
    │   └── services/       # Centralized API client
    └── package.json
```

## Running the Project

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
