from contextlib import contextmanager
from pathlib import Path
import sqlite3
import threading

from app.core.config import DEFAULT_DB_PATH

DB_PATH = Path(DEFAULT_DB_PATH)
_INIT_LOCK = threading.Lock()
_INITIALIZED_DBS: set[str] = set()


def get_db_path() -> Path:
    return DB_PATH


def set_db_path(path: Path) -> None:
    global DB_PATH
    DB_PATH = Path(path)
    with _INIT_LOCK:
        _INITIALIZED_DBS.discard(str(DB_PATH.resolve()))


def create_connection(db_path: Path | None = None) -> sqlite3.Connection:
    target = Path(db_path or DB_PATH)
    target.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(target), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def ensure_initialized(conn: sqlite3.Connection, db_path: Path | None = None) -> None:
    key = str((Path(db_path or DB_PATH)).resolve())
    if key in _INITIALIZED_DBS:
        return
    with _INIT_LOCK:
        if key in _INITIALIZED_DBS:
            return
        init_schema(conn)
        from app.db.seed import seed_database
        seed_database(conn)
        _INITIALIZED_DBS.add(key)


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


def init_schema(conn: sqlite3.Connection) -> None:
    """Create the normalized 3NF relational schema matching Phase 1 ER Design."""
    conn.executescript(
        """
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS movies (
            MovieID       INTEGER PRIMARY KEY AUTOINCREMENT,
            Title         TEXT NOT NULL,
            ReleaseYear   INTEGER NOT NULL CHECK (ReleaseYear >= 1888),
            Runtime       INTEGER CHECK (Runtime IS NULL OR Runtime > 0),
            Description   TEXT,
            PosterURL     TEXT,
            ContentRating TEXT
        );

        CREATE TABLE IF NOT EXISTS actors (
            ActorID   INTEGER PRIMARY KEY AUTOINCREMENT,
            FullName  TEXT NOT NULL,
            BirthDate TEXT,
            PhotoURL  TEXT
        );

        CREATE TABLE IF NOT EXISTS directors (
            DirectorID INTEGER PRIMARY KEY AUTOINCREMENT,
            FullName   TEXT NOT NULL,
            BirthDate  TEXT
        );

        CREATE TABLE IF NOT EXISTS genres (
            GenreID   INTEGER PRIMARY KEY AUTOINCREMENT,
            GenreName TEXT NOT NULL UNIQUE
        );

        CREATE TABLE IF NOT EXISTS users (
            UserID   INTEGER PRIMARY KEY AUTOINCREMENT,
            Username TEXT NOT NULL UNIQUE,
            Password TEXT NOT NULL,
            JoinDate TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS movie_cast (
            CastID  INTEGER PRIMARY KEY AUTOINCREMENT,
            MovieID INTEGER NOT NULL,
            ActorID INTEGER NOT NULL,
            UNIQUE (MovieID, ActorID),
            FOREIGN KEY (MovieID) REFERENCES movies(MovieID) ON DELETE CASCADE ON UPDATE CASCADE,
            FOREIGN KEY (ActorID) REFERENCES actors(ActorID) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS movie_directors (
            MovieDirectorID INTEGER PRIMARY KEY AUTOINCREMENT,
            MovieID         INTEGER NOT NULL,
            DirectorID      INTEGER NOT NULL,
            UNIQUE (MovieID, DirectorID),
            FOREIGN KEY (MovieID) REFERENCES movies(MovieID) ON DELETE CASCADE ON UPDATE CASCADE,
            FOREIGN KEY (DirectorID) REFERENCES directors(DirectorID) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS movie_genres (
            MovieGenreID INTEGER PRIMARY KEY AUTOINCREMENT,
            MovieID      INTEGER NOT NULL,
            GenreID      INTEGER NOT NULL,
            UNIQUE (MovieID, GenreID),
            FOREIGN KEY (MovieID) REFERENCES movies(MovieID) ON DELETE CASCADE ON UPDATE CASCADE,
            FOREIGN KEY (GenreID) REFERENCES genres(GenreID) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS watchlist (
            WatchlistID INTEGER PRIMARY KEY AUTOINCREMENT,
            UserID      INTEGER NOT NULL,
            MovieID     INTEGER NOT NULL,
            UNIQUE (UserID, MovieID),
            FOREIGN KEY (UserID) REFERENCES users(UserID) ON DELETE CASCADE ON UPDATE CASCADE,
            FOREIGN KEY (MovieID) REFERENCES movies(MovieID) ON DELETE CASCADE ON UPDATE CASCADE
        );

        CREATE TABLE IF NOT EXISTS reviews (
            ReviewID   INTEGER PRIMARY KEY AUTOINCREMENT,
            UserID     INTEGER NOT NULL,
            MovieID    INTEGER NOT NULL,
            Rating     REAL NOT NULL CHECK (Rating >= 1.0 AND Rating <= 10.0),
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
