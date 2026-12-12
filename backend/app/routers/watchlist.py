from typing import List, Optional
from fastapi import APIRouter, Depends, Query

from app.core.exceptions import ForbiddenError
from app.db.database import get_db
from app.routers.deps import get_optional_token_user
from app.schemas.dto import WatchlistItemDTO, WatchlistRequest
from app.services.watchlist_service import WatchlistService

router = APIRouter(prefix="/api/watchlist", tags=["Watchlist"])


@router.get("", response_model=List[WatchlistItemDTO])
def get_watchlist(userId: int = Query(..., gt=0)):
    with get_db() as conn:
        return WatchlistService(conn).get_user_watchlist(userId)


@router.get("/check")
def check_watchlist(userId: int = Query(..., gt=0), movieId: int = Query(..., gt=0)):
    with get_db() as conn:
        return {"inWatchlist": WatchlistService(conn).is_in_watchlist(userId, movieId)}


@router.post("")
def update_watchlist(
    payload: WatchlistRequest,
    token_user: Optional[dict] = Depends(get_optional_token_user),
):
    if token_user and token_user["userId"] != payload.userId:
        raise ForbiddenError("Cannot modify another user's watchlist")
    with get_db() as conn:
        return WatchlistService(conn).modify_watchlist(
            user_id=payload.userId,
            movie_id=payload.movieId,
            action=payload.action,
        )
