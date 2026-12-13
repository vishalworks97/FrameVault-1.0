from contextlib import contextmanager
from pathlib import Path
import sqlite3
import ssl
import threading
from typing import Any, Iterable, Optional
from urllib.parse import parse_qs, unquote, urlparse

import pg8000.dbapi

from app.core.config import DATABASE_URL, DEFAULT_DB_PATH

DB_PATH = Path(DEFAULT_DB_PATH)
_INIT_LOCK = threading.Lock()
_INITIALIZED_DBS: set[str] = set()

INTEGRITY_ERRORS = (sqlite3.IntegrityError, pg8000.dbapi.IntegrityError)


class CaseInsensitiveRow:
    """Row wrapper supporting both positional indexing (row[0]) and case-insensitive key lookup (row['MovieID'])."""

    def __init__(self, columns: list[str], values: tuple[Any, ...]):
        self._values = tuple(values)
        self._by_lower = {col.lower(): val for col, val in zip(columns, values)}

    def __getitem__(self, key: int | str) -> Any:
        if isinstance(key, int):
            return self._values[key]
        return self._by_lower[key.lower()]


class CursorAdapter:
    def __init__(self, raw_cursor: Any, dialect: str):
        self._cur = raw_cursor
        self._dialect = dialect
        self._columns = [d[0] for d in (raw_cursor.description or [])]

    @property
    def lastrowid(self) -> Optional[int]:
        return getattr(self._cur, "lastrowid", None)

    @property
    def rowcount(self) -> int:
        return getattr(self._cur, "rowcount", -1)

    def fetchone(self) -> Optional[CaseInsensitiveRow]:
        row = self._cur.fetchone()
        if row is None:
            return None
        return CaseInsensitiveRow(self._columns, tuple(row))

    def fetchall(self) -> list[CaseInsensitiveRow]:
        rows = self._cur.fetchall()
        return [CaseInsensitiveRow(self._columns, tuple(r)) for r in rows]


def _translate_placeholders(sql: str, dialect: str) -> str:
    if dialect != "postgres":
        return sql
    # Translate ? placeholders to %s outside single-quoted string literals
    out: list[str] = []
    in_quote = False
    i = 0
    while i < len(sql):
        ch = sql[i]
        if ch == "'":
            if in_quote and i + 1 < len(sql) and sql[i + 1] == "'":
                out.append("''")
                i += 2
                continue
            in_quote = not in_quote
            out.append(ch)
        elif ch == "?" and not in_quote:
            out.append("%s")
        else:
            out.append(ch)
        i += 1
    return "".join(out)


class DatabaseConnection:
    """Unified connection facade supporting SQLite locally and Cloud PostgreSQL (Neon/Supabase) via DATABASE_URL."""

    def __init__(self, raw_conn: Any, dialect: str, target_key: str):
        self.raw_conn = raw_conn
        self.dialect = dialect
        self.target_key = target_key

    def execute(self, sql: str, params: Iterable[Any] = ()) -> CursorAdapter:
        translated = _translate_placeholders(sql, self.dialect)
        cur = self.raw_conn.cursor()
        cur.execute(translated, tuple(params))
        return CursorAdapter(cur, self.dialect)

    def insert_returning_id(self, sql: str, params: Iterable[Any], id_col: str) -> int:
        if self.dialect == "postgres":
            cur = self.execute(f"{sql.rstrip().rstrip(';')} RETURNING {id_col}", params)
            row = cur.fetchone()
            return int(row[0])
        cur = self.execute(sql, params)
        return int(cur.lastrowid)

    def executescript(self, script: str) -> None:
        if self.dialect == "sqlite":
            self.raw_conn.executescript(script)
            return
        cur = self.raw_conn.cursor()
        for stmt in script.split(";"):
            clean = stmt.strip()
            if clean:
                cur.execute(clean)

    def commit(self) -> None:
        self.raw_conn.commit()

    def rollback(self) -> None:
        self.raw_conn.rollback()

    def close(self) -> None:
        self.raw_conn.close()


def _is_postgres_url(url: str) -> bool:
    return url.startswith("postgres://") or url.startswith("postgresql://")


def _connect_postgres(url: str) -> DatabaseConnection:
    parsed = urlparse(url)
    query = parse_qs(parsed.query)
    ssl_mode = query.get("sslmode", ["require"])[0]
    ssl_ctx = None
    if ssl_mode != "disable":
        ssl_ctx = ssl.create_default_context()

    conn = pg8000.dbapi.connect(
        user=unquote(parsed.username or ""),
        password=unquote(parsed.password or ""),
        host=parsed.hostname or "localhost",
        port=parsed.port or 5432,
        database=parsed.path.lstrip("/") or "postgres",
        ssl_context=ssl_ctx,
    )
    return DatabaseConnection(conn, "postgres", f"pg:{parsed.hostname}:{parsed.path}")


def get_db_path() -> Path:
    return DB_PATH


def set_db_path(path: Path) -> None:
    global DB_PATH
    DB_PATH = Path(path)
    with _INIT_LOCK:
        _INITIALIZED_DBS.discard(str(DB_PATH.resolve()))


def create_connection(db_path: Path | None = None) -> DatabaseConnection:
    if db_path is None and _is_postgres_url(DATABASE_URL):
        return _connect_postgres(DATABASE_URL)

    target = Path(db_path or DB_PATH)
    target.parent.mkdir(parents=True, exist_ok=True)
    raw = sqlite3.connect(str(target), check_same_thread=False)
    raw.execute("PRAGMA foreign_keys = ON;")
    return DatabaseConnection(raw, "sqlite", str(target.resolve()))


def ensure_initialized(conn: DatabaseConnection) -> None:
    if conn.target_key in _INITIALIZED_DBS:
        return
    with _INIT_LOCK:
        if conn.target_key in _INITIALIZED_DBS:
            return
        if conn.dialect == "postgres":
            # Prevent concurrent Vercel cold-start instances from racing on schema/seed
            conn.execute("SELECT pg_advisory_lock(918273645)")
            try:
                init_schema(conn)
                from app.db.seed import seed_database
                seed_database(conn)
                conn.commit()
            finally:
                conn.execute("SELECT pg_advisory_unlock(918273645)")
                conn.commit()
        else:
            init_schema(conn)
            from app.db.seed import seed_database
            seed_database(conn)
        _INITIALIZED_DBS.add(conn.target_key)


@contextmanager
def get_db():
    conn = create_connection()
    try:
        ensure_initialized(conn)
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_schema(conn: DatabaseConnection) -> None:
    """Create the normalized 3NF relational schema for either SQLite or PostgreSQL."""
    pk_type = "SERIAL PRIMARY KEY" if conn.dialect == "postgres" else "INTEGER PRIMARY KEY AUTOINCREMENT"
    float_type = "DOUBLE PRECISION" if conn.dialect == "postgres" else "REAL"
    pragma_line = "" if conn.dialect == "postgres" else "PRAGMA foreign_keys = ON;"

    conn.executescript(
        f"""
        {pragma_line}

        CREATE TABLE IF NOT EXISTS movies (
            MovieID       {pk_type},
            Title         TEXT NOT NULL,
            ReleaseYear   INTEGER NOT NULL CHECK (ReleaseYear >= 1888),
            Runtime       INTEGER CHECK (Runtime IS NULL OR Runtime > 0),
            Description   TEXT,
            PosterURL     TEXT,
            ContentRating TEXT
        );

        CREATE TABLE IF NOT EXISTS actors (
            ActorID   {pk_type},
            FullName  TEXT NOT NULL,
            BirthDate TEXT,
            PhotoURL  TEXT
        );

        CREATE TABLE IF NOT EXISTS directors (
            DirectorID {pk_type},
            FullName   TEXT NOT NULL,
            BirthDate  TEXT
        );

        CREATE TABLE IF NOT EXISTS genres (
            GenreID   {pk_type},
            GenreName TEXT NOT NULL UNIQUE
        );

        CREATE TABLE IF NOT EXISTS users (
            UserID   {pk_type},
            Username TEXT NOT NULL UNIQUE,
            Password TEXT NOT NULL,
            JoinDate TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS movie_cast (
            CastID  {pk_type},
            MovieID INTEGER NOT NULL,
            ActorID INTEGER NOT NULL,
            UNIQUE (MovieID, ActorID),
            FOREIGN KEY (MovieID) REFERENCES movies(MovieID) ON DELETE CASCADE ON UPDATE CASCADE,
            FOREIGN KEY (ActorID) REFERENCES actors(ActorID) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS movie_directors (
            MovieDirectorID {pk_type},
            MovieID         INTEGER NOT NULL,
            DirectorID      INTEGER NOT NULL,
            UNIQUE (MovieID, DirectorID),
            FOREIGN KEY (MovieID) REFERENCES movies(MovieID) ON DELETE CASCADE ON UPDATE CASCADE,
            FOREIGN KEY (DirectorID) REFERENCES directors(DirectorID) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS movie_genres (
            MovieGenreID {pk_type},
            MovieID      INTEGER NOT NULL,
            GenreID      INTEGER NOT NULL,
            UNIQUE (MovieID, GenreID),
            FOREIGN KEY (MovieID) REFERENCES movies(MovieID) ON DELETE CASCADE ON UPDATE CASCADE,
            FOREIGN KEY (GenreID) REFERENCES genres(GenreID) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS watchlist (
            WatchlistID {pk_type},
            UserID      INTEGER NOT NULL,
            MovieID     INTEGER NOT NULL,
            UNIQUE (UserID, MovieID),
            FOREIGN KEY (UserID) REFERENCES users(UserID) ON DELETE CASCADE ON UPDATE CASCADE,
            FOREIGN KEY (MovieID) REFERENCES movies(MovieID) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS reviews (
            ReviewID   {pk_type},
            UserID     INTEGER NOT NULL,
            MovieID    INTEGER NOT NULL,
            Rating     {float_type} NOT NULL CHECK (Rating >= 1.0 AND Rating <= 10.0),
            ReviewText TEXT,
            ReviewDate TEXT NOT NULL,
            UNIQUE (UserID, MovieID),
            FOREIGN KEY (UserID) REFERENCES users(UserID) ON DELETE CASCADE ON UPDATE CASCADE,
            FOREIGN KEY (MovieID) REFERENCES movies(MovieID) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_movies_title ON movies(Title);
        CREATE INDEX IF NOT EXISTS idx_movies_year ON movies(ReleaseYear);
        CREATE INDEX IF NOT EXISTS idx_actors_name ON actors(FullName);
        CREATE INDEX IF NOT EXISTS idx_reviews_movie ON reviews(MovieID);
        CREATE INDEX IF NOT EXISTS idx_watchlist_user ON watchlist(UserID);
        CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username_nocase ON users(LOWER(Username));
        """
    )
    conn.commit()
