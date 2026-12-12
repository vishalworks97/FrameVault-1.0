from typing import List, Optional
from fastapi import APIRouter, Query

from app.db.database import get_db
from app.schemas.dto import MovieDetailsDTO, MovieSummaryDTO
from app.services.movie_service import MovieService

router = APIRouter(prefix="/api/movies", tags=["Movies"])


@router.get("", response_model=List[MovieSummaryDTO])
def list_movies(
    keyword: Optional[str] = Query(default=None),
    year: Optional[int] = Query(default=None),
    genreId: Optional[int] = Query(default=None),
    directorId: Optional[int] = Query(default=None),
    sort: str = Query(default="title"),
):
    with get_db() as conn:
        return MovieService(conn).browse_movies(
            keyword=keyword,
            year=year,
            genre_id=genreId,
            director_id=directorId,
            sort=sort,
        )


@router.get("/years", response_model=List[int])
def list_years():
    with get_db() as conn:
        return MovieService(conn).get_years()


@router.get("/details", response_model=MovieDetailsDTO)
def movie_details_query(id: int = Query(..., gt=0)):
    with get_db() as conn:
        return MovieService(conn).get_movie_details(id)


@router.get("/actor", response_model=List[MovieSummaryDTO])
def movies_by_actor(id: int = Query(..., gt=0)):
    with get_db() as conn:
        return MovieService(conn).get_actor_filmography(id)


@router.get("/director", response_model=List[MovieSummaryDTO])
def movies_by_director(id: int = Query(..., gt=0)):
    with get_db() as conn:
        return MovieService(conn).get_director_filmography(id)


@router.get("/{movie_id}", response_model=MovieDetailsDTO)
def movie_details_path(movie_id: int):
    with get_db() as conn:
        return MovieService(conn).get_movie_details(movie_id)
