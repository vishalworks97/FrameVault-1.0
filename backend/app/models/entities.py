from dataclasses import dataclass
from typing import Optional


@dataclass
class Movie:
    movie_id: int
    title: str
    release_year: int
    runtime: Optional[int]
    description: Optional[str]
    poster_url: str
    content_rating: Optional[str]


@dataclass
class Actor:
    actor_id: int
    full_name: str
    birth_date: Optional[str]
    photo_url: str


@dataclass
class Director:
    director_id: int
    full_name: str
    birth_date: Optional[str]


@dataclass
class Genre:
    genre_id: int
    genre_name: str


@dataclass
class User:
    user_id: int
    username: str
    password: str
    join_date: str


@dataclass
class Review:
    review_id: int
    user_id: int
    movie_id: int
    rating: float
    review_text: Optional[str]
    review_date: str


@dataclass
class WatchlistItem:
    watchlist_id: int
    user_id: int
    movie_id: int
