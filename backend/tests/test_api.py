from pathlib import Path
import sys
import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.db.database import set_db_path
from app.main import create_app


@pytest.fixture()
def client(tmp_path):
    test_db = tmp_path / "test_framevault.db"
    set_db_path(test_db)
    app = create_app()
    with TestClient(app) as test_client:
        yield test_client


def test_health_and_seeded_catalog(client: TestClient):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"
    assert res.json()["service"] == "framevault-python"

    movies = client.get("/api/movies").json()
    actors = client.get("/api/actors").json()
    directors = client.get("/api/directors").json()
    genres = client.get("/api/genres").json()

    assert len(movies) == 97
    assert len(actors) == 101
    assert len(directors) >= 40
    assert len(genres) == 17


def test_auth_signup_login_and_me(client: TestClient):
    # Duplicate / invalid checks
    bad_short = client.post("/api/auth/signup", json={"username": "ab", "password": "secret"})
    assert bad_short.status_code == 400

    # Valid signup
    signup = client.post("/api/auth/signup", json={"username": "tester_noir", "password": "password123"})
    assert signup.status_code == 201
    body = signup.json()
    assert body["username"] == "tester_noir"
    assert body["token"]
    user_id = body["userId"]

    # Duplicate username rejected with 409
    dup = client.post("/api/auth/signup", json={"username": "TESTER_NOIR", "password": "password123"})
    assert dup.status_code == 409

    # Wrong password rejected
    bad_login = client.post("/api/auth/login", json={"username": "tester_noir", "password": "wrong"})
    assert bad_login.status_code == 401

    # Valid login
    login = client.post("/api/auth/login", json={"username": "tester_noir", "password": "password123"})
    assert login.status_code == 200
    token = login.json()["token"]

    # /me check
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["userId"] == user_id


def test_movie_search_filter_and_details(client: TestClient):
    # Search keyword
    res = client.get("/api/movies", params={"keyword": "Inception"})
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 1
    movie_id = data[0]["movieId"]
    assert data[0]["releaseYear"] == 2010

    # Combined year + genre filter
    genres = client.get("/api/genres").json()
    scifi = next(g for g in genres if g["genreName"] == "Sci-Fi")
    filtered = client.get("/api/movies", params={"year": 2010, "genreId": scifi["genreId"]}).json()
    assert any(m["title"] == "Inception" for m in filtered)

    # Sort by rating
    rated = client.get("/api/movies", params={"sort": "rating"}).json()
    assert rated[0]["averageRating"] >= rated[-1]["averageRating"]

    # Movie details
    details = client.get("/api/movies/details", params={"id": movie_id}).json()
    assert details["movie"]["title"] == "Inception"
    assert len(details["actors"]) >= 4
    assert details["directors"][0]["fullName"] == "Christopher Nolan"
    assert any(g["genreName"] == "Sci-Fi" for g in details["genres"])

    # Missing movie
    missing = client.get("/api/movies/details", params={"id": 99999})
    assert missing.status_code == 404


def test_actors_and_directors_filmography(client: TestClient):
    actors = client.get("/api/actors", params={"keyword": "DiCaprio"}).json()
    assert len(actors) == 1
    leo_id = actors[0]["actorId"]

    leo_movies = client.get("/api/movies/actor", params={"id": leo_id}).json()
    titles = {m["title"] for m in leo_movies}
    assert "Inception" in titles
    assert "The Wolf of Wall Street" in titles

    directors = client.get("/api/directors", params={"keyword": "Nolan"}).json()
    assert len(directors) == 1
    nolan_movies = client.get("/api/movies/director", params={"id": directors[0]["directorId"]}).json()
    assert any(m["title"] == "The Dark Knight" for m in nolan_movies)


def test_reviews_crud_and_duplicate_prevention(client: TestClient):
    signup = client.post("/api/auth/signup", json={"username": "reviewer1", "password": "secret123"}).json()
    user_id = signup["userId"]
    token = signup["token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Pick a movie with no reviews yet (e.g., Arrival)
    arrival = client.get("/api/movies", params={"keyword": "Arrival"}).json()[0]
    movie_id = arrival["movieId"]
    assert arrival["averageRating"] == 0.0

    # Add review
    created = client.post(
        "/api/reviews",
        json={"userId": user_id, "movieId": movie_id, "rating": 9.2, "comment": "Brilliant linguistic sci-fi."},
        headers=headers,
    )
    assert created.status_code == 201
    review_id = created.json()["reviewId"]

    # Duplicate review rejected with 409
    dup = client.post(
        "/api/reviews",
        json={"userId": user_id, "movieId": movie_id, "rating": 8.0, "comment": "Second attempt"},
        headers=headers,
    )
    assert dup.status_code == 409

    # Average updated
    updated_movie = client.get("/api/movies/details", params={"id": movie_id}).json()
    assert updated_movie["averageRating"] == 9.2
    assert updated_movie["reviewCount"] == 1

    # Edit review
    edited = client.put(
        f"/api/reviews/{review_id}",
        json={"rating": 9.8, "comment": "Masterpiece on second watch."},
        headers=headers,
    )
    assert edited.status_code == 200
    assert edited.json()["rating"] == 9.8

    # Delete review
    deleted = client.delete(f"/api/reviews/{review_id}", headers=headers)
    assert deleted.status_code == 200
    after_del = client.get("/api/movies/details", params={"id": movie_id}).json()
    assert after_del["reviewCount"] == 0
    assert after_del["averageRating"] == 0.0


def test_watchlist_lifecycle(client: TestClient):
    signup = client.post("/api/auth/signup", json={"username": "watcher1", "password": "secret123"}).json()
    user_id = signup["userId"]
    headers = {"Authorization": f"Bearer {signup['token']}"}

    movie_id = client.get("/api/movies", params={"keyword": "Dune: Part Two"}).json()[0]["movieId"]

    # Add
    r1 = client.post("/api/watchlist", json={"userId": user_id, "movieId": movie_id, "action": "add"}, headers=headers)
    assert r1.status_code == 200
    assert r1.json()["inWatchlist"] is True

    # Idempotent add
    r2 = client.post("/api/watchlist", json={"userId": user_id, "movieId": movie_id, "action": "add"}, headers=headers)
    assert r2.status_code == 200

    wl = client.get("/api/watchlist", params={"userId": user_id}).json()
    assert len(wl) == 1
    assert wl[0]["movieId"] == movie_id

    chk = client.get("/api/watchlist/check", params={"userId": user_id, "movieId": movie_id}).json()
    assert chk["inWatchlist"] is True

    # Remove
    r3 = client.post("/api/watchlist", json={"userId": user_id, "movieId": movie_id, "action": "remove"}, headers=headers)
    assert r3.status_code == 200
    assert r3.json()["inWatchlist"] is False

    wl_after = client.get("/api/watchlist", params={"userId": user_id}).json()
    assert len(wl_after) == 0


def test_spa_and_static_assets_served(client: TestClient):
    import re
    home = client.get("/")
    assert home.status_code == 200
    assert "FrameVault" in home.text

    script_match = re.search(r'src="(/app-assets/[^"]+\.js)"', home.text)
    assert script_match, "Expected built JS bundle reference in index.html"
    js_res = client.get(script_match.group(1))
    assert js_res.status_code == 200

    poster = client.get("/assets/posters/darkknight.jpg")
    assert poster.status_code == 200
    assert poster.headers["content-type"].startswith("image/")

    actor = client.get("/assets/actors/bale.jpg")
    assert actor.status_code == 200
    assert actor.headers["content-type"].startswith("image/")
