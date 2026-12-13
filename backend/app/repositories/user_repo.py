from datetime import date
import sqlite3
from typing import Optional

from app.core.exceptions import ConflictError


class UserRepository:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    def find_by_id(self, user_id: int) -> Optional[dict]:
        row = self.conn.execute(
            "SELECT UserID, Username, Password, JoinDate FROM users WHERE UserID = ?",
            (user_id,),
        ).fetchone()
        if not row:
            return None
        return {
            "userId": row["UserID"],
            "username": row["Username"],
            "password": row["Password"],
            "joinDate": row["JoinDate"],
        }

    def find_by_username(self, username: str) -> Optional[dict]:
        row = self.conn.execute(
            "SELECT UserID, Username, Password, JoinDate FROM users WHERE LOWER(Username) = LOWER(?)",
            (username.strip(),),
        ).fetchone()
        if not row:
            return None
        return {
            "userId": row["UserID"],
            "username": row["Username"],
            "password": row["Password"],
            "joinDate": row["JoinDate"],
        }

    def create_user(self, username: str, password_hash: str) -> dict:
        today_str = date.today().isoformat()
        try:
            cur = self.conn.execute(
                "INSERT INTO users (Username, Password, JoinDate) VALUES (?, ?, ?)",
                (username.strip(), password_hash, today_str),
            )
        except sqlite3.IntegrityError as exc:
            raise ConflictError("Username already exists") from exc
        return {
            "userId": cur.lastrowid,
            "username": username.strip(),
            "joinDate": today_str,
        }
