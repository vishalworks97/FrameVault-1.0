import sqlite3

from app.core.exceptions import ConflictError, UnauthorizedError, ValidationError
from app.core.security import create_access_token, hash_password, verify_password
from app.repositories.user_repo import UserRepository


class AuthService:
    def __init__(self, conn: sqlite3.Connection):
        self.user_repo = UserRepository(conn)

    def signup(self, username: str, password: str) -> dict:
        clean_name = (username or "").strip()
        if not clean_name:
            raise ValidationError("Username cannot be empty")
        if len(clean_name) < 3:
            raise ValidationError("Username must be at least 3 characters")
        if not password or len(password) < 4:
            raise ValidationError("Password must be at least 4 characters")

        if self.user_repo.find_by_username(clean_name):
            raise ConflictError("Username already exists")

        created = self.user_repo.create_user(clean_name, hash_password(password))
        token = create_access_token(created["userId"], created["username"])
        return {**created, "token": token}

    def login(self, username: str, password: str) -> dict:
        clean_name = (username or "").strip()
        if not clean_name:
            raise ValidationError("Username cannot be empty")
        if not password:
            raise ValidationError("Password cannot be empty")

        user = self.user_repo.find_by_username(clean_name)
        if not user:
            raise UnauthorizedError("Invalid username or password")
        if not verify_password(password, user["password"]):
            raise UnauthorizedError("Invalid username or password")

        token = create_access_token(user["userId"], user["username"])
        return {
            "userId": user["userId"],
            "username": user["username"],
            "joinDate": user["joinDate"],
            "token": token,
        }
