from pathlib import Path
import sys
import time
import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
PROJECT_ROOT = BACKEND_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.db.database import (  # noqa: E402
    INTEGRITY_ERRORS,
    create_connection,
    ensure_initialized,
    set_db_path,
)


@pytest.fixture()
def db_conn(tmp_path):
    test_db = tmp_path / "db_audit.db"
    set_db_path(test_db)
    conn = create_connection(test_db)
    ensure_initialized(conn)
    try:
        yield conn
    finally:
        conn.close()


def test_schema_tables_indexes_and_seed_integrity(db_conn):
    tables = {
        r[0]
        for r in db_conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
        ).fetchall()
    }
    expected_tables = {
        "movies",
        "actors",
        "directors",
        "genres",
        "users",
        "movie_cast",
        "movie_directors",
        "movie_genres",
        "watchlist",
        "reviews",
    }
    assert expected_tables == tables

    indexes = {
        r[0]
        for r in db_conn.execute(
            "SELECT name FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%'"
        ).fetchall()
    }
    assert {
        "idx_movies_title",
        "idx_movies_year",
        "idx_actors_name",
        "idx_reviews_movie",
        "idx_watchlist_user",
        "uq_users_username_nocase",
    }.issubset(indexes)

    # Foreign keys pragma active
    assert db_conn.execute("PRAGMA foreign_keys").fetchone()[0] == 1

    # Seed counts & every movie has >=1 genre and >=1 director
    assert db_conn.execute("SELECT COUNT(*) FROM movies").fetchone()[0] == 97
    assert db_conn.execute("SELECT COUNT(*) FROM actors").fetchone()[0] == 101
    assert db_conn.execute("SELECT COUNT(*) FROM genres").fetchone()[0] == 17

    movies_without_genre = db_conn.execute(
        "SELECT COUNT(*) FROM movies m LEFT JOIN movie_genres mg ON m.MovieID = mg.MovieID WHERE mg.MovieID IS NULL"
    ).fetchone()[0]
    movies_without_director = db_conn.execute(
        "SELECT COUNT(*) FROM movies m LEFT JOIN movie_directors md ON m.MovieID = md.MovieID WHERE md.MovieID IS NULL"
    ).fetchone()[0]
    assert movies_without_genre == 0
    assert movies_without_director == 0

    # Verify all seeded PosterURL and PhotoURL files exist on disk
    for row in db_conn.execute("SELECT PosterURL FROM movies").fetchall():
        rel = row["PosterURL"].lstrip("/")
        assert (PROJECT_ROOT / rel).is_file(), f"Missing poster asset: {rel}"

    for row in db_conn.execute("SELECT PhotoURL FROM actors").fetchall():
        rel = row["PhotoURL"].lstrip("/")
        assert (PROJECT_ROOT / rel).is_file(), f"Missing actor asset: {rel}"


def test_unique_check_and_foreign_key_constraints(db_conn):
    # Duplicate genre rejected
    with pytest.raises(INTEGRITY_ERRORS):
        db_conn.execute("INSERT INTO genres (GenreName) VALUES (?)", ("Sci-Fi",))

    # Case-insensitive duplicate username rejected
    with pytest.raises(INTEGRITY_ERRORS):
        db_conn.execute(
            "INSERT INTO users (Username, Password, JoinDate) VALUES (?, ?, ?)",
            ("NOIR_CRITIC", "hash", "2026-12-13"),
        )

    # CHECK constraints on movies (ReleaseYear >= 1888, Runtime > 0)
    with pytest.raises(INTEGRITY_ERRORS):
        db_conn.execute(
            "INSERT INTO movies (Title, ReleaseYear, Runtime) VALUES (?, ?, ?)",
            ("Invalid Era", 1800, 90),
        )
    with pytest.raises(INTEGRITY_ERRORS):
        db_conn.execute(
            "INSERT INTO movies (Title, ReleaseYear, Runtime) VALUES (?, ?, ?)",
            ("Zero Runtime", 2020, 0),
        )

    # CHECK constraints on reviews (Rating in [1.0, 10.0])
    with pytest.raises(INTEGRITY_ERRORS):
        db_conn.execute(
            "INSERT INTO reviews (UserID, MovieID, Rating, ReviewText, ReviewDate) VALUES (?, ?, ?, ?, ?)",
            (1, 4, 0.5, "Too low", "2026-12-13"),
        )
    with pytest.raises(INTEGRITY_ERRORS):
        db_conn.execute(
            "INSERT INTO reviews (UserID, MovieID, Rating, ReviewText, ReviewDate) VALUES (?, ?, ?, ?, ?)",
            (1, 4, 10.5, "Too high", "2026-12-13"),
        )

    # Foreign key constraint rejects invalid UserID / MovieID
    with pytest.raises(INTEGRITY_ERRORS):
        db_conn.execute(
            "INSERT INTO watchlist (UserID, MovieID) VALUES (?, ?)",
            (99999, 1),
        )
    with pytest.raises(INTEGRITY_ERRORS):
        db_conn.execute(
            "INSERT INTO reviews (UserID, MovieID, Rating, ReviewText, ReviewDate) VALUES (?, ?, ?, ?, ?)",
            (1, 99999, 8.0, "Ghost movie", "2026-12-13"),
        )

    # Unique composite constraints on junction/interaction tables
    with pytest.raises(INTEGRITY_ERRORS):
        db_conn.execute("INSERT INTO movie_cast (MovieID, ActorID) VALUES (?, ?)", (1, 1))
        db_conn.execute("INSERT INTO movie_cast (MovieID, ActorID) VALUES (?, ?)", (1, 1))


def test_cascading_deletes_and_zero_orphans(db_conn):
    # Deleting a movie must cascade across movie_cast, movie_directors, movie_genres, reviews, watchlist
    target_movie = db_conn.execute(
        "SELECT MovieID FROM movies WHERE Title = ?", ("The Dark Knight",)
    ).fetchone()[0]

    assert db_conn.execute("SELECT COUNT(*) FROM reviews WHERE MovieID = ?", (target_movie,)).fetchone()[0] > 0
    assert db_conn.execute("SELECT COUNT(*) FROM movie_cast WHERE MovieID = ?", (target_movie,)).fetchone()[0] > 0

    db_conn.execute("DELETE FROM movies WHERE MovieID = ?", (target_movie,))
    db_conn.commit()

    for table in ("movie_cast", "movie_directors", "movie_genres", "reviews", "watchlist"):
        leftovers = db_conn.execute(
            f"SELECT COUNT(*) FROM {table} WHERE MovieID = ?", (target_movie,)
        ).fetchone()[0]
        assert leftovers == 0, f"Orphan rows remained in {table}"

    # Verify query performance on core catalog + details joins
    start = time.perf_counter()
    rows = db_conn.execute(
        """
        SELECT m.MovieID, m.Title, COALESCE(AVG(r.Rating), 0.0) AS avg_rating
        FROM movies m
        LEFT JOIN reviews r ON m.MovieID = r.MovieID
        GROUP BY m.MovieID
        ORDER BY avg_rating DESC
        """
    ).fetchall()
    elapsed_ms = (time.perf_counter() - start) * 1000
    assert len(rows) == 96
    assert elapsed_ms < 250.0
