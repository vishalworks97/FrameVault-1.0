from datetime import date
import sqlite3
from typing import List, Optional


class ReviewRepository:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    def find_by_movie(self, movie_id: int) -> List[dict]:
        rows = self.conn.execute(
            """
            SELECT r.ReviewID, r.UserID, r.MovieID, u.Username, r.Rating, r.ReviewText, r.ReviewDate
            FROM reviews r
            INNER JOIN users u ON r.UserID = u.UserID
            WHERE r.MovieID = ?
            ORDER BY r.ReviewDate DESC, r.ReviewID DESC
            """,
            (movie_id,),
        ).fetchall()
        return [
            {
                "reviewId": r["ReviewID"],
                "userId": r["UserID"],
                "movieId": r["MovieID"],
                "username": r["Username"],
                "rating": round(float(r["Rating"]), 1),
                "comment": r["ReviewText"] or "",
                "reviewDate": r["ReviewDate"],
            }
            for r in rows
        ]

    def find_by_id(self, review_id: int) -> Optional[dict]:
        r = self.conn.execute(
            """
            SELECT r.ReviewID, r.UserID, r.MovieID, u.Username, r.Rating, r.ReviewText, r.ReviewDate
            FROM reviews r
            INNER JOIN users u ON r.UserID = u.UserID
            WHERE r.ReviewID = ?
            """,
            (review_id,),
        ).fetchone()
        if not r:
            return None
        return {
            "reviewId": r["ReviewID"],
            "userId": r["UserID"],
            "movieId": r["MovieID"],
            "username": r["Username"],
            "rating": round(float(r["Rating"]), 1),
            "comment": r["ReviewText"] or "",
            "reviewDate": r["ReviewDate"],
        }

    def has_user_reviewed(self, user_id: int, movie_id: int) -> bool:
        row = self.conn.execute(
            "SELECT 1 FROM reviews WHERE UserID = ? AND MovieID = ?",
            (user_id, movie_id),
        ).fetchone()
        return row is not None

    def add_review(self, user_id: int, movie_id: int, rating: float, comment: str) -> dict:
        today_str = date.today().isoformat()
        cur = self.conn.execute(
            """
            INSERT INTO reviews (UserID, MovieID, Rating, ReviewText, ReviewDate)
            VALUES (?, ?, ?, ?, ?)
            """,
            (user_id, movie_id, round(float(rating), 1), comment.strip(), today_str),
        )
        return self.find_by_id(cur.lastrowid)

    def update_review(self, review_id: int, rating: float, comment: str) -> Optional[dict]:
        today_str = date.today().isoformat()
        self.conn.execute(
            """
            UPDATE reviews
            SET Rating = ?, ReviewText = ?, ReviewDate = ?
            WHERE ReviewID = ?
            """,
            (round(float(rating), 1), comment.strip(), today_str, review_id),
        )
        return self.find_by_id(review_id)

    def delete_review(self, review_id: int) -> bool:
        cur = self.conn.execute("DELETE FROM reviews WHERE ReviewID = ?", (review_id,))
        return cur.rowcount > 0

    def get_average_rating(self, movie_id: int) -> float:
        row = self.conn.execute(
            "SELECT COALESCE(AVG(Rating), 0.0) AS avg_rating FROM reviews WHERE MovieID = ?",
            (movie_id,),
        ).fetchone()
        return round(float(row["avg_rating"]), 1) if row else 0.0
