from datetime import date
from typing import List, Optional
from pydantic import BaseModel, Field


class AuthRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)
    password: str = Field(..., min_length=1, max_length=255)


class UserResponse(BaseModel):
    userId: int
    username: str
    joinDate: Optional[date] = None
    token: Optional[str] = None


class GenreDTO(BaseModel):
    genreId: int
    genreName: str


class ActorDTO(BaseModel):
    actorId: int
    fullName: str
    birthDate: Optional[date] = None
    photoUrl: str
    movieCount: Optional[int] = None


class DirectorDTO(BaseModel):
    directorId: int
    fullName: str
    birthDate: Optional[date] = None
    movieCount: Optional[int] = None


class MovieSummaryDTO(BaseModel):
    movieId: int
    title: str
    releaseYear: int
    runtime: Optional[int] = None
    contentRating: Optional[str] = None
    averageRating: float
    reviewCount: int = 0
    posterUrl: str
    genres: List[str] = []


class MovieCoreDTO(BaseModel):
    movieId: int
    title: str
    description: Optional[str] = None
    releaseYear: int
    runtime: Optional[int] = None
    contentRating: Optional[str] = None
    posterUrl: str


class ReviewDTO(BaseModel):
    reviewId: int
    userId: int
    movieId: int
    username: str
    rating: float
    comment: str
    reviewDate: date


class ReviewCreateRequest(BaseModel):
    userId: int
    movieId: int
    rating: float = Field(..., ge=1.0, le=10.0)
    comment: str = Field(..., min_length=1, max_length=2000)


class ReviewUpdateRequest(BaseModel):
    rating: float = Field(..., ge=1.0, le=10.0)
    comment: str = Field(..., min_length=1, max_length=2000)


class MovieDetailsDTO(BaseModel):
    movie: MovieCoreDTO
    actors: List[ActorDTO]
    directors: List[DirectorDTO]
    genres: List[GenreDTO]
    reviews: List[ReviewDTO]
    averageRating: float
    reviewCount: int


class WatchlistItemDTO(BaseModel):
    movieId: int
    title: str
    releaseYear: int
    runtime: Optional[int] = None
    contentRating: Optional[str] = None
    averageRating: float
    posterUrl: str
    genres: List[str] = []


class WatchlistRequest(BaseModel):
    userId: int
    movieId: int
    action: str = Field(default="add", pattern="^(add|remove)$")
