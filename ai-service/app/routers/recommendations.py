"""Recommendations endpoint: GET /recommendations/{user_id}."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth import verify_internal_key
from app.db import get_db
from app.schemas import InsufficientDataResponse, RecommendationsResponse
from app.services.ai_service import run_recommendations

router = APIRouter(
    prefix="/recommendations",
    tags=["recommendations"],
    dependencies=[Depends(verify_internal_key)],
)


@router.get(
    "/{user_id}",
    response_model=RecommendationsResponse | InsufficientDataResponse,
)
def get_recommendations(
    user_id: str,
    limit: int = Query(default=5, ge=1, le=20),
    db: Session = Depends(get_db),
):
    """Return personalized or popularity-based product recommendations (no prices)."""
    return run_recommendations(db=db, user_id=user_id, limit=limit)
